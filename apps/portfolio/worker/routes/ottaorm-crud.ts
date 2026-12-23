import { getSession } from '@ottabase/auth/backend';
import { hashPassword } from '@ottabase/auth/backend'; // otta:only ottablog
import { createD1Driver } from '@ottabase/db/drizzle-d1';
// otta:begin ottablog
import {
    ContentValidationError,
    mayPublishInMode,
    Post,
    PostCategory,
    PostCategoryLink,
    PostTag,
    PostTagLink,
    validatePostWrite,
    verifyUnlockToken,
} from '@ottabase/ottablog';
import { globalRLS, RLSError } from '@ottabase/ottaorm';
import { getOttabaseConfig } from '../../ottabase/config.loader';
// otta:end ottablog
import {
    executeSecureCrudRequest,
    parseCrudRequest,
    registerConnection,
    type CrudResponse, // otta:only ottablog
    type PrepareAuthorizedMutation, // otta:only ottablog
    type SecurityContext,
} from '@ottabase/ottaorm';
import { Organization, OrganizationMember, UserGroupMember } from '@ottabase/ottaorm/models';
import { errorResponse, redactErrorForLog } from '@ottabase/utils/http-errors';
import { jsonResponse } from '@ottabase/utils/http-response';
import { hasGrantedPermission } from '@ottabase/utils/permissions';
import type { FileRecord } from '@ottabase/ottaupload/server';
import { files } from '../../ottabase/files';
import { getAuthOptions, getSecurityContext, invalidateMembershipCache, secondFactorHeldBack } from '../lib/auth-utils';
import { refuseOutsideGrant, type CrudGrant } from '../lib/crud-grant';

export interface OttaormCrudContext {
    request: Request;
    env: CloudflareEnv;
    url: URL;
}

/**
 * Who is calling the model API. A session caller is resolved by `handleOttaormCrud`; a token
 * holder (an agent's key, the in-app assistant) is resolved by whoever accepted the token and
 * carries a `grant`, which `runOttaormCrud` enforces before any other policy.
 */
export interface CrudCaller {
    userId: string | null;
    securityContext: SecurityContext;
    grant?: CrudGrant;
}

// otta:begin ottablog
/**
 * Blog taxonomy: the vocabulary (series, categories, tags) and a post's links to it. The row
 * rules alone would let ANY caller, even a signed-out one, write all of it: the vocabulary's
 * policy asks for no permission and the link tables are public. Reads stay open (the editor
 * lists them). Writes are gated here, in three steps:
 *
 * 1. Every write needs a content administrator: `org:admin` or `taxonomy:manage`.
 * 2. The vocabulary is one list for the WHOLE APP unless its policy is tenant-scoped (org mode).
 *    A merged permission cannot say where it was granted, and every sign-up owns a workspace, so
 *    `org:admin` there says nothing about the app's list: changing a shared list needs a platform
 *    administrator. In org mode the tenant policy confines the write to the caller's organization.
 * 3. A link is part of its post: adding or removing one needs a post the caller's own posts
 *    policy lets them manage, and a term they can see. Links are never edited in place.
 */
const BLOG_TERM_MODELS = new Set(['series', 'categories', 'tags', 'post_tags']);

const POST_LINK_MODELS = {
    post_tag_links: { Link: PostTagLink, Term: PostTag, termEntity: 'post_tags', termField: 'tagId' },
    post_category_links: {
        Link: PostCategoryLink,
        Term: PostCategory,
        termEntity: 'categories',
        termField: 'categoryId',
    },
} as const;

const isPostLinkModel = (model: string): model is keyof typeof POST_LINK_MODELS =>
    Object.prototype.hasOwnProperty.call(POST_LINK_MODELS, model);

/** A vocabulary whose policy is not tenant-scoped is one list shared by every organization. */
function sharedByWholeApp(model: string): boolean {
    return globalRLS.getPolicy(model)?.policy.level !== 'tenant';
}

/**
 * Whether the row is one the caller's own row rules for `entity` let them reach. The rule's
 * filter is compared with the loaded row here: only plain values are matched (`null` included,
 * which is how "the platform's own posts" are written), and a rule that refuses, or a filter value
 * that is not a plain one (`$or`, a list), answers no rather than being trusted.
 */
function rowWithinCallerRules(
    entity: string,
    row: { get(field: string): unknown } | null,
    context: SecurityContext,
): boolean {
    if (!row) return false;
    let filter: Record<string, unknown>;
    try {
        filter = globalRLS.getReadFilter(entity, context);
    } catch (error) {
        if (error instanceof RLSError) return false;
        throw error;
    }
    if (!filter) return false;
    return Object.entries(filter).every(([field, wanted]) => {
        if (wanted !== null && typeof wanted === 'object') return false;
        const actual = row.get(field) ?? null;
        return actual === (wanted ?? null);
    });
}

/** The gate for a write to the taxonomy; null lets the request through. See the three steps above. */
async function refuseTaxonomyWrite(
    crudRequest: { model: string; method: string; id?: string; body?: Record<string, unknown> },
    securityContext: SecurityContext,
): Promise<Response | null> {
    const perms = securityContext.permissions as string[] | undefined;
    if (!hasGrantedPermission(perms, 'org:admin') && !hasGrantedPermission(perms, 'taxonomy:manage')) {
        return errorResponse('Blog taxonomy changes require an organization administrator', 403, {
            code: 'FORBIDDEN',
        });
    }

    if (BLOG_TERM_MODELS.has(crudRequest.model)) {
        if (sharedByWholeApp(crudRequest.model) && securityContext.platformAdmin !== true) {
            return errorResponse(
                'This vocabulary is shared by the whole app: a platform administrator manages it',
                403,
                {
                    code: 'FORBIDDEN',
                },
            );
        }
        return null;
    }

    if (!isPostLinkModel(crudRequest.model)) return null;
    const { Link, Term, termEntity, termField } = POST_LINK_MODELS[crudRequest.model];
    const notFound = () => errorResponse('Post or term not found', 404, { code: 'NOT_FOUND' });

    if (crudRequest.method === 'POST') {
        const postId = crudRequest.body?.postId;
        const termId = crudRequest.body?.[termField];
        if (typeof postId !== 'string' || !postId || typeof termId !== 'string' || !termId) {
            return errorResponse(`postId and ${termField} are required`, 400, { code: 'VALIDATION_ERROR' });
        }
        if (!rowWithinCallerRules('posts', await Post.find(postId), securityContext)) return notFound();
        if (!rowWithinCallerRules(termEntity, await Term.find(termId), securityContext)) return notFound();
        return null;
    }

    if (crudRequest.method === 'DELETE') {
        const link = crudRequest.id ? await Link.find(crudRequest.id) : null;
        const postId = link?.get('postId');
        if (typeof postId !== 'string' || !postId) return notFound();
        const post = await Post.find(postId);
        // A link left behind by a post that is gone has no owner to ask: a platform admin clears it.
        if (!post && link && securityContext.platformAdmin === true) return null;
        if (!rowWithinCallerRules('posts', post, securityContext)) return notFound();
        return null;
    }

    return errorResponse('A link is added or removed, never edited', 405, { code: 'METHOD_NOT_ALLOWED' });
}

const CRUD_WRITE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

const POST_SERVER_OWNED_FIELDS = [
    'authorId',
    'userId',
    'organizationId',
    'appId',
    'passwordHash',
    'publishedAt',
    'postedAt',
    'readingTimeMinutes',
    'wordCount',
    'viewCount',
    'createdAt',
    'updatedAt',
] as const;

function postMutationFailure(
    error: string,
    status: number,
    code: string,
    fieldErrors?: Record<string, string[]>,
): CrudResponse {
    return { success: false, error, code, fieldErrors, status };
}

/**
 * Post-specific policy runs inside secure CRUD, after its RLS read-before-write. This is the only
 * place an update may inspect password/updatedAt/publication state: probing with `Post.find()`
 * before RLS both leaked row existence and duplicated the authorized read.
 */
const prepareAuthorizedPostMutation: PrepareAuthorizedMutation = async (mutation) => {
    if (mutation.model !== 'posts') return { body: mutation.body };

    const next = { ...mutation.body };
    const current = mutation.currentData;
    const suppliedPassword = next.password;
    for (const field of POST_SERVER_OWNED_FIELDS) delete next[field];

    const expectedUpdatedAt = next.expectedUpdatedAt;
    delete next.expectedUpdatedAt;
    if (mutation.method === 'PATCH' && expectedUpdatedAt !== undefined) {
        const expectedTimestamp =
            expectedUpdatedAt instanceof Date ? expectedUpdatedAt.getTime() : Number(expectedUpdatedAt);
        const currentValue = current?.updatedAt;
        const currentTimestamp = currentValue instanceof Date ? currentValue.getTime() : Number(currentValue);
        if (!Number.isFinite(expectedTimestamp)) {
            return postMutationFailure('expectedUpdatedAt must be a valid timestamp', 400, 'VALIDATION_ERROR', {
                expectedUpdatedAt: ['Invalid timestamp'],
            });
        }
        if (!Number.isFinite(currentTimestamp) || currentTimestamp !== expectedTimestamp) {
            return postMutationFailure('Post was updated by another session', 409, 'CONFLICT');
        }
    }

    const currentStatus = current?.status;
    const effectiveStatus = next.status === undefined ? currentStatus : next.status;
    const touchesLivePost =
        currentStatus === 'published' ||
        currentStatus === 'scheduled' ||
        effectiveStatus === 'published' ||
        effectiveStatus === 'scheduled';
    // The one rule the blog's own write paths use. The mode is structural (read from the config file,
    // never from env), so it is the same value the blog router resolves. In platform mode the blog is
    // one public surface for the whole app and only a platform administrator may put a post live.
    const blogMode = getOttabaseConfig().features.ottablog.mode;
    if (touchesLivePost && !mayPublishInMode(mutation.context, blogMode)) {
        return blogMode === 'platform'
            ? postMutationFailure('Only a platform administrator can publish on this blog', 403, 'FORBIDDEN')
            : postMutationFailure('Forbidden', 403, 'FORBIDDEN');
    }

    const hasPasswordInput = Object.prototype.hasOwnProperty.call(next, 'password');
    delete next.password;
    if (hasPasswordInput && (typeof suppliedPassword !== 'string' || suppliedPassword.trim().length === 0)) {
        return postMutationFailure('Password must be a non-empty string', 400, 'VALIDATION_ERROR', {
            password: ['Enter a password'],
        });
    }

    const effectiveProtected =
        next.isProtected === undefined ? current?.isProtected === true : next.isProtected === true;
    if (typeof suppliedPassword === 'string' && suppliedPassword.trim() && !effectiveProtected) {
        return postMutationFailure('A password can only be set on a protected post', 400, 'VALIDATION_ERROR', {
            password: ['Enable password protection first'],
        });
    }
    if (effectiveProtected && typeof suppliedPassword !== 'string' && !current?.passwordHash) {
        return postMutationFailure('Password is required to protect a post', 400, 'VALIDATION_ERROR', {
            password: ['Password is required when enabling protection'],
        });
    }
    if (typeof suppliedPassword === 'string' && suppliedPassword.trim()) {
        next.passwordHash = await hashPassword(suppliedPassword.trim());
    } else if (next.isProtected === false) {
        next.passwordHash = null;
        next.passwordHint = null;
    }

    return { body: next };
};
// otta:end ottablog

/**
 * Methods that mutate or destroy an EXISTING organization row (i.e. everything except create).
 * PUT is included deliberately: secure CRUD treats PUT as a full update exactly like PATCH, so any
 * authorization gate that lists only PATCH/DELETE leaves PUT as a silent bypass.
 */
const ORG_MUTATING_METHODS = new Set(['PATCH', 'PUT', 'DELETE']);

/**
 * DEFAULT-DENY allowlist for the generic `/api/ottaorm/*` route. ONLY these app-data models may be
 * read/written through generic CRUD; every other model is refused. That deliberately closes:
 *  - grant/auth/system tables (user_roles, user_group_members, accounts, verification_tokens,
 *    audit_logs, kill switches, …) — accessed server-side or via dedicated admin endpoints, never here,
 *  - app-global control-plane data (menus, menu_items, menu_slot_assignments, ottablog_themes/plugins,
 *    shortlinks, scheduled_tasks, …) — managed through their own scope-gated routes.
 *
 * This replaces the old DENYLIST, which repeatedly missed sensitive tables (first `user_roles`, then
 * `user_group_members`): a newly-added model is now closed by default until it is explicitly listed
 * here. The specific hard-blocks above are kept ONLY for their more helpful "use X endpoint" hints.
 * If you add a model that the frontend drives through generic CRUD, add it here (and give it a real
 * RLS policy).
 */
export const GENERIC_CRUD_ALLOWLIST: ReadonlySet<string> = new Set([
    // otta:begin ottablog
    // Blog / content
    'posts',
    'post_versions',
    'series',
    'categories',
    'tags',
    'post_tags',
    'post_tag_links',
    'post_category_links',
    // otta:end ottablog
    // Media library
    'media',
    // Organizations (member-scoped reads; a create also provisions the owner membership below)
    'organizations',
]);

export async function handleOttaormCrud(context: OttaormCrudContext): Promise<Response> {
    const { request, env } = context;

    if (!env.OBCF_D1) {
        return errorResponse('D1 database binding not configured', 500, {
            code: 'CONFIG_ERROR',
        });
    }

    registerConnection('default', createD1Driver(env.OBCF_D1));


    const session = await getSession(request, env as any, getAuthOptions(env));
    const securityContext = await getSecurityContext(request, session, env);
    return runOttaormCrud(context, { userId: session?.user?.id ?? null, securityContext });
}

/**
 * The model API's policy, for any caller: the allowlist, the hard blocks, the post, taxonomy,
 * organization and comment rules, then secure CRUD. The REST route reaches it with a session
 * caller; the agent tools and the assistant reach it in process with a token caller, so every
 * rule here holds for them too. A caller's `grant` is checked first.
 */
export async function runOttaormCrud(context: OttaormCrudContext, caller: CrudCaller): Promise<Response> {
    const { request, env, url } = context;
    const { securityContext } = caller;
    // Comments override this per-request below (organizationId must come from the comment's
    // TARGET, never the caller's own ambient/header-supplied org) — every other model uses the
    // ambient securityContext unchanged.
    let effectiveSecurityContext: typeof securityContext = securityContext;
    const crudRequest = await parseCrudRequest(request, url, '/api/ottaorm');

    if (!crudRequest) {
        return errorResponse('Invalid CRUD request', 400, {
            code: 'INVALID_REQUEST',
            hint: 'Use /api/ottaorm/{model}/{id?} format',
        });
    }

    if (caller.grant) {
        const refused = refuseOutsideGrant(caller.grant, crudRequest, env as unknown as Record<string, unknown>);
        if (refused) return refused;
    }

    if (crudRequest.model === 'users') {
        return errorResponse('Users CRUD is disabled', 403, {
            code: 'CRUD_DISABLED',
            hint: 'Use /api/users/me for profile access',
        });
    }

    if (crudRequest.model === 'menus' || crudRequest.model === 'menu_items') {
        return errorResponse('Menus CRUD is disabled via OttaORM', 403, {
            code: 'CRUD_DISABLED',
            hint: 'Use /api/brand/menus for menu CRUD (includes cache invalidation)',
        });
    }


    if (crudRequest.model === 'organization_members') {
        return errorResponse('Organization members CRUD is disabled via OttaORM', 403, {
            code: 'CRUD_DISABLED',
            hint: 'Use /api/admin/organizations/:organizationId/members endpoints (includes last-owner safety guardrails)',
        });
    }

    // RBAC grant + definition tables. These GRANT the very roles/permissions the whole auth layer
    // reads from, so generic CRUD on them is a privilege-escalation vector — `user_roles` in
    // particular is org-scoped (its TenantScoped RLS FUNCTIONS but carries no permission gate), so
    // without this block an anonymous `POST /api/ottaorm/user_roles {roleId:<platform_owner>,
    // organizationId:'system'}` mints a real platform_owner grant, and `GET` dumps every grant.
    // (`roles`/`permissions` are additionally fail-closed today only by an RLS-field/column mismatch
    // — do NOT rely on that; this block is the real gate.) Manage roles via /api/admin/roles and
    // grants via the org-members / promote endpoints, all of which are properly scope-gated.
    //
    // NOTE: this hard-block list is a DENYLIST — every sensitive model must be remembered here. That
    // is fragile (this table was the miss that motivated the block). Treat any new grant-bearing or
    // system table as internal until it has an explicit permission gate.
    if (crudRequest.model === 'user_roles' || crudRequest.model === 'roles' || crudRequest.model === 'permissions') {
        return errorResponse('RBAC role/permission CRUD is disabled via OttaORM', 403, {
            code: 'CRUD_DISABLED',
            hint: 'Use /api/admin/roles (role definitions) and the org-members / platform-owner promote endpoints (grants) — all platform-admin scoped.',
        });
    }

    if (crudRequest.model === 'shortlinks') {
        // The shortlinks RLS policy is platform-admin gated (requirePlatformAdmin, registry.ts), so
        // generic CRUD is no longer open to org owners. This hard-block is retained as API design +
        // defense-in-depth: all shortlink management goes through the dedicated /api/shortlinks
        // routes (requireAdminAccess({ scope: 'system' })), which own analytics and slug handling.
        return errorResponse('Shortlinks CRUD is disabled via OttaORM', 403, {
            code: 'CRUD_DISABLED',
            hint: 'Use /api/shortlinks endpoints (platform-admin scoped)',
        });
    }

    if (crudRequest.model === 'verification_tokens') {
        // PRE-EXISTING, UNRELATED TO PLATFORM_OWNER — surfaced during the platform_owner audit.
        // verification_tokens carries a PublicReadOnly RLS policy (packages/ottaorm rls/registry),
        // which yields an empty filter and no role check, and this generic CRUD route has no auth
        // gate — so anyone could `GET /api/ottaorm/verification_tokens` and read every live
        // password-reset / magic-link / email-verification token (stored in plaintext) and take
        // over accounts. Nothing legitimate reaches these through generic CRUD (they are consumed
        // server-side by the auth flows), so hard-block the model here. The deeper fix is to give
        // the model a non-public RLS policy; tracked separately.
        return errorResponse('Verification tokens are not accessible via OttaORM', 403, {
            code: 'CRUD_DISABLED',
        });
    }

    if (crudRequest.model === 'referral_tracking') {
        // PRE-EXISTING, UNRELATED TO PLATFORM_OWNER — surfaced during the platform_owner audit.
        // referral_tracking uses an app-scoped RLS policy that filters on appId only (no user/org
        // row filter), so any caller could read every user's referral rows (IP, user-agent,
        // referrer graph) and forge/delete them via this unauthenticated generic CRUD route. These
        // rows are written server-side by the referrals package, never by a browser, so hard-block
        // the model here. The deeper fix is a userId/appId-scoped RLS policy; tracked separately.
        return errorResponse('Referral tracking is not accessible via OttaORM', 403, {
            code: 'CRUD_DISABLED',
        });
    }

    // Media rows are written only by the files service (an upload, an edit, a delete through
    // /api/files): a row created or deleted here would point at the wrong object or orphan one.
    // Generic CRUD lists and reads them, nothing more.
    if (crudRequest.model === 'media' && crudRequest.method !== 'GET') {
        return errorResponse('Media is read-only through OttaORM', 403, {
            code: 'CRUD_DISABLED',
            hint: 'Use POST/PATCH/DELETE /api/files',
        });
    }

    if (crudRequest.model === 'scheduled_tasks') {
        // scheduled_tasks carries RLSPolicies.AdminOnly(), which now gates on the scope-aware
        // `platformAdmin` flag (requirePlatformAdmin) rather than a role NAME, so it correctly
        // restricts to platform admins. This hard-block is retained as API design +
        // defense-in-depth: management goes through /api/admin/cron (requireAdminAccess({ scope:
        // 'system' })), which owns run history and scheduling semantics.
        return errorResponse('Scheduled tasks CRUD is disabled via OttaORM', 403, {
            code: 'CRUD_DISABLED',
            hint: 'Use /api/admin/cron endpoints (platform-admin scoped)',
        });
    }

    // DEFAULT-DENY: anything not explicitly allow-listed for generic CRUD is refused. This closes
    // grant/auth/system + app-global control-plane tables (e.g. user_group_members,
    // menu_slot_assignments, ottablog_themes/plugins, audit_logs) by default, instead of relying on
    // the denylist above to remember every one — see GENERIC_CRUD_ALLOWLIST.
    if (!GENERIC_CRUD_ALLOWLIST.has(crudRequest.model)) {
        return errorResponse(`Generic CRUD is not enabled for '${crudRequest.model}'`, 403, {
            code: 'CRUD_NOT_ALLOWED',
            hint: 'This model is not exposed via /api/ottaorm; use its dedicated endpoint.',
        });
    }

    // otta:begin ottablog
    // Posts intentionally expose PATCH semantics only. A generic PUT cannot express the model's
    // omitted-means-unchanged subtype contract and historically bypassed post-specific password,
    // attribution, and publication handling.
    if (crudRequest.model === 'posts' && crudRequest.method === 'PUT') {
        return errorResponse('Posts do not support replacement writes', 405, {
            code: 'METHOD_NOT_ALLOWED',
            hint: 'Use PATCH for post updates',
        });
    }

    // Taxonomy writes: see BLOG_TERM_MODELS. Reads (GET) fall through so the blog editor can list them.
    if (
        (BLOG_TERM_MODELS.has(crudRequest.model) || isPostLinkModel(crudRequest.model)) &&
        CRUD_WRITE_METHODS.has(crudRequest.method)
    ) {
        const refusal = await refuseTaxonomyWrite(crudRequest, securityContext);
        if (refusal) return refusal;
    }
    // otta:end ottablog

    // Mutating or deleting an organization requires owner/admin authority in the TARGET org. The
    // organizations RLS policy only scopes rows to the caller's memberships (ANY role) with no
    // permission/role gate, so without this a plain member could rewrite name/slug/metadata/settings
    // or DELETE the org outright (orphaning every other member + all org-scoped posts/media/comments).
    // Stripping plan/status below is not enough. POST (create) stays open — the creator isn't a
    // member until membership is provisioned right after insert (see the organizations POST block
    // below). Gate on the target org id (crudRequest.id), never the caller's ambient active org.
    // NOTE: PUT must be included — secure CRUD treats PUT as a full update just like PATCH, so
    // listing only PATCH/DELETE here would leave PUT as an unguarded bypass.
    if (
        crudRequest.model === 'organizations' &&
        ORG_MUTATING_METHODS.has(crudRequest.method) &&
        !securityContext.platformAdmin
    ) {
        const actorId = caller.userId;
        const targetOrgId = crudRequest.id;
        if (!actorId || !targetOrgId || !(await OrganizationMember.isOwnerOrAdmin(actorId, targetOrgId))) {
            return errorResponse('Only an organization owner or admin can modify or delete the organization', 403, {
                code: 'FORBIDDEN',
            });
        }
        // The session's two-factor check covered the organization it is active in; the target is
        // named by the request. Its policy is asked here, so an admin it holds back does not
        // rename or delete it from another workspace.
        if (await secondFactorHeldBack(env, request, actorId, targetOrgId)) {
            return errorResponse('This organization requires two-factor authentication', 403, {
                code: 'SECOND_FACTOR_REQUIRED',
            });
        }
    }

    // Organization plan/status are billing/lifecycle fields owned by the PLATFORM, not self-service.
    // The organizations RLS policy scopes rows to the caller's memberships but does not check the
    // membership ROLE, so without this any member could self-upgrade `plan` or flip `status` on
    // their own org. Strip both from non-platform-admin writes (a platform owner passes untouched).
    // PUT is included for the same reason as the guard above.
    if (
        crudRequest.model === 'organizations' &&
        crudRequest.body &&
        (crudRequest.method === 'POST' || crudRequest.method === 'PATCH' || crudRequest.method === 'PUT') &&
        !securityContext.platformAdmin
    ) {
        const body = crudRequest.body as Record<string, unknown>;
        delete body.plan;
        delete body.status;
    }

    // otta:begin ottablog
    // Post.prepareForDatabase runs the content validators on every write, so this route-level pass
    // is NOT what makes the caps hold — it makes failures return a 400 naming the offending field
    // instead of surfacing from inside the ORM. Keep both: delete this and the rules still bind,
    // but the editor stops being able to tell the author what went wrong.
    // Publication authorization cannot run here: it needs the RLS-authorized stored status as well
    // as the requested status. `prepareAuthorizedPostMutation` performs that check inside secure
    // CRUD after the row has been authorized, preventing an unscoped existence probe.
    if (
        crudRequest.model === 'posts' &&
        crudRequest.body &&
        (crudRequest.method === 'POST' || crudRequest.method === 'PATCH' || crudRequest.method === 'PUT')
    ) {
        const body = crudRequest.body as Record<string, unknown>;

        try {
            // Mutated in place: `crudRequest.body` is what executes below, and the validators
            // NORMALIZE as well as check (sanitized photo URLs, trimmed text, blank album → null).
            Object.assign(body, validatePostWrite(body));
        } catch (error) {
            if (error instanceof ContentValidationError) {
                return errorResponse(error.message, 400, { code: 'VALIDATION_ERROR' });
            }
            throw error;
        }
    }

    if (
        crudRequest.model === 'posts' &&
        crudRequest.body &&
        (crudRequest.method === 'POST' || crudRequest.method === 'PATCH')
    ) {
        // A null organizationId means "platform-owned" (see the posts RLS policy in
        // registry.ts) — only a platform admin may author those rows. The custom
        // policy's platformAdmin gate is READ-only (generateFilter), so without this
        // check anyone with no active org (e.g. after clearing activeOrganizationId)
        // could stamp an author-invisible, admin-only draft onto the platform blog.
        const resolvedOrgId = securityContext.organizationId ?? null;
        if (resolvedOrgId === null && !securityContext.platformAdmin) {
            return errorResponse('An active organization is required to create or edit posts', 403, {
                code: 'FORBIDDEN',
            });
        }
    }
    // otta:end ottablog


    if (crudRequest.model === 'organizations' && crudRequest.body && crudRequest.method === 'POST') {
        const userId = caller.userId;
        if (!userId) {
            return errorResponse('Authentication required', 401, { code: 'UNAUTHENTICATED' });
        }

        (crudRequest.body as any).ownerId = userId;
        if ((crudRequest.body as any).status === undefined) {
            (crudRequest.body as any).status = 'active';
        }
        if ((crudRequest.body as any).plan === undefined) {
            (crudRequest.body as any).plan = 'free';
        }
    }

    // Group-membership mutations flow through this generic endpoint (org membership
    // is blocked above in favour of the admin routes, which invalidate directly).
    // Resolve whose membership caches are affected BEFORE executing — a DELETE
    // target row is gone afterwards.
    const affectedMembershipUserIds = await resolveAffectedMembershipUsers(crudRequest, securityContext);

    const result = await executeSecureCrudRequest(crudRequest, effectiveSecurityContext, {
        prepareAuthorizedMutation: prepareAuthorizedPostMutation, // otta:only ottablog
    });

    if (!result.success) {
        // Expected 4xx outcomes are not server errors and RLS denials already have
        // their own redacted audit event. For 5xx, log bounded routing metadata only;
        // result text/details may contain a driver exception.
        if (result.status >= 500) {
            console.error(
                JSON.stringify({
                    event: 'ottaorm_crud_failed',
                    method: crudRequest.method,
                    model: crudRequest.model.slice(0, 128),
                    status: result.status,
                    code: result.code?.slice(0, 64),
                }),
            );
        }

        return errorResponse(result.error || 'Unknown error', result.status, {
            code: result.code,
            details: result.details,
            hint: result.hint,
            messages: result.messages,
            fieldErrors: result.fieldErrors,
        });
    }


    if (affectedMembershipUserIds.length > 0) {
        await Promise.all(affectedMembershipUserIds.map((uid) => invalidateMembershipCache(env.OBCF_KV, uid)));
    }

    if (crudRequest.model === 'organizations' && crudRequest.method === 'POST') {
        const userId = caller.userId;
        const data = result.data as any;
        const orgId = data?.id;
        if (userId && orgId) {
            try {
                await OrganizationMember.create({
                    userId,
                    organizationId: orgId,
                    role: 'owner',
                    status: 'active',
                    invitedBy: userId,
                    joinedAt: Date.now(),
                } as any);
                // getSecurityContext cached this user's PRE-creation membership list
                // earlier in this very request — drop it, or the creator can't use
                // their new org until the cache TTL expires.
                await invalidateMembershipCache(env.OBCF_KV, userId);
            } catch (err) {
                // The org row was inserted but its owner membership was not. Since the tenant
                // boundary (organizationIdsForUser) is membership-only, that would ORPHAN the org —
                // the creator couldn't even reach the org they just made. Compensating-delete the
                // org so creation is all-or-nothing (best-effort atomicity without a cross-table txn).
                try {
                    await Organization.delete(orgId);
                } catch (rollbackErr) {
                    console.error(
                        JSON.stringify({
                            event: 'organization_rollback_failed',
                            organizationId: String(orgId).slice(0, 128),
                            error: redactErrorForLog(rollbackErr),
                        }),
                    );
                }
                console.error(
                    JSON.stringify({
                        event: 'organization_owner_membership_create_failed',
                        organizationId: String(orgId).slice(0, 128),
                        error: redactErrorForLog(err),
                    }),
                );
                return errorResponse(
                    'Failed to create organization; membership setup failed and was rolled back',
                    500,
                    {
                        code: 'ORG_MEMBER_CREATE_FAILED',
                    },
                );
            }
        }
    }


    // URLs are never stored: every media row read here gets the view fields (url, thumbnailUrl,
    // previewUrl) the files service computes from its key, audience and variants.
    if (crudRequest.model === 'media' && result.data) {
        const payload = result.data as { data?: unknown } | Record<string, unknown>;
        const rows = Array.isArray((payload as { data?: unknown }).data)
            ? ((payload as { data: Record<string, unknown>[] }).data as Record<string, unknown>[])
            : crudRequest.id
              ? [payload as Record<string, unknown>]
              : [];
        for (const row of rows) Object.assign(row, files.view(env, row as unknown as FileRecord));
    }

    return jsonResponse(result.data, result.status);
}

/**
 * Group-membership models whose generic-CRUD mutations must invalidate the
 * security-context membership cache. (organization_members is blocked from
 * this endpoint; the admin member routes invalidate directly.)
 */
const GROUP_MEMBERSHIP_MODELS = new Set(['user_groups', 'user_group_members']);
const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/**
 * Resolve which users' membership caches a CRUD mutation affects.
 *
 * - user_group_members: the target user (from the body, or read from the row
 *   before an id-based update/delete removes it).
 * - user_groups: the acting user — their created-groups set feeds
 *   groupIdsForUser. Other members of a mutated/deleted group converge via the
 *   cache TTL (their cached group id points at a gone/renamed group — benign).
 *
 * Best-effort: failures return what was resolved so far; the TTL bounds staleness.
 */
async function resolveAffectedMembershipUsers(
    crudRequest: { model: string; method: string; id?: string | number; body?: unknown },
    securityContext: { userId?: string | null },
): Promise<string[]> {
    if (!GROUP_MEMBERSHIP_MODELS.has(crudRequest.model) || !MUTATING_METHODS.has(crudRequest.method)) {
        return [];
    }

    const affected = new Set<string>();
    if (securityContext.userId) {
        affected.add(String(securityContext.userId));
    }

    if (crudRequest.model === 'user_group_members') {
        const bodyUserId = (crudRequest.body as { userId?: unknown } | undefined)?.userId;
        if (typeof bodyUserId === 'string' && bodyUserId) {
            affected.add(bodyUserId);
        } else if (crudRequest.id !== undefined && crudRequest.id !== null) {
            try {
                const record = await UserGroupMember.find(String(crudRequest.id));
                const uid = record?.get('userId');
                if (uid) affected.add(String(uid));
            } catch {
                // Row unreadable — TTL bounds the residual staleness.
            }
        }
    }

    return [...affected];
}
