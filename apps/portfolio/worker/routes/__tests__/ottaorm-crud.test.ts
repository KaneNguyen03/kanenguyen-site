import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { handleOttaormCrud } from '../ottaorm-crud';

vi.mock('@ottabase/auth/backend', () => ({
    getSession: vi.fn().mockResolvedValue({ user: { id: 'user-1' } }),
    hashPassword: vi.fn(async (value: string) => `hashed-${value}`), // otta:only ottablog
}));

vi.mock('@ottabase/db/drizzle-d1', () => ({
    createD1Driver: vi.fn(() => ({})),
}));

vi.mock('@ottabase/ottaorm', () => ({
    parseCrudRequest: vi.fn(),
    executeSecureCrudRequest: vi.fn(),
    registerConnection: vi.fn(),
    mediaFileStore: {},
    // The taxonomy gate asks the row rules; its own cases run against the real ones in ottaorm-taxonomy.test.ts.
    globalRLS: { getPolicy: vi.fn(), getReadFilter: vi.fn(() => ({})) },
    RLSError: class RLSError extends Error {},
}));

/**
 * A context shaped like the real getSecurityContext output for signed-in user-1: membership is
 * always resolved, and the active org is one of those memberships. These route tests stub
 * executeSecureCrudRequest, so the RLS engine never sees this — keep it realistic anyway; the
 * real context → RLS path is covered by worker/lib/__tests__/tenant-isolation.test.ts.
 */
function signedInContext(overrides: Record<string, unknown> = {}) {
    return {
        userId: 'user-1',
        organizationId: 'org-1',
        appId: 'otta-web',
        platformAdmin: false,
        memberOrganizationIds: ['org-1'],
        memberGroupIds: [],
        ...overrides,
    };
}

vi.mock('../../lib/auth-utils', () => ({
    getAuthOptions: vi.fn(() => ({})),
    getSecurityContext: vi.fn(async () => signedInContext()),
    invalidateMembershipCache: vi.fn(),
    // No two-factor policy here: its own cases run against a real one in second-factor-target-org.test.ts.
    secondFactorHeldBack: vi.fn(async () => false),
}));

// otta:begin ottablog
// Post is stubbed, but the blurb/photo VALIDATORS are the real ones: this route re-applies them so
// generic CRUD cannot skip the caps the dedicated blog routes enforce. Pulled from the pure types
// module (no ottaorm import) so the mocked ottaorm above does not break the model class it exports.
vi.mock('@ottabase/ottablog', async () => ({
    ...(await vi.importActual<typeof import('../../../../../packages/ottablog/src/types')>(
        '../../../../../packages/ottablog/src/types',
    )),
    // The real unlock-token signer: the comments route verifies what the unlock route mints.
    ...(await vi.importActual<typeof import('../../../../../packages/ottablog/src/preview-token')>(
        '../../../../../packages/ottablog/src/preview-token',
    )),
    // The real publish rule: the CRUD gate must apply exactly what the blog's own paths apply.
    ...(await vi.importActual<typeof import('../../../../../packages/ottablog/src/publish-policy')>(
        '../../../../../packages/ottablog/src/publish-policy',
    )),
    Post: { find: vi.fn(), first: vi.fn() },
    PostTag: { find: vi.fn() },
    PostCategory: { find: vi.fn() },
    PostTagLink: { find: vi.fn() },
    PostCategoryLink: { find: vi.fn() },
}));

// The blog mode the CRUD gate reads; platform is the product default. A test may switch it to org.
const blogMode = vi.hoisted(() => ({ value: 'platform' as 'platform' | 'org' }));
vi.mock('../../../ottabase/config.loader', async (importOriginal) => {
    const actual = await importOriginal<typeof import('../../../ottabase/config.loader')>();
    return {
        ...actual,
        getOttabaseConfig: (env?: Parameters<typeof actual.getOttabaseConfig>[0]) => {
            const config = actual.getOttabaseConfig(env);
            return {
                ...config,
                features: { ...config.features, ottablog: { ...config.features.ottablog, mode: blogMode.value } },
            };
        },
    };
});
// otta:end ottablog


vi.mock('@ottabase/ottaorm/models', () => ({
    Organization: { delete: vi.fn() },
    OrganizationMember: { create: vi.fn(), isOwnerOrAdmin: vi.fn() },
    User: { whereIn: vi.fn() },
    UserGroupMember: { find: vi.fn() },
}));

function createContext() {
    const request = new Request('https://example.com/api/ottaorm/posts/post-1', { method: 'PATCH' });
    return {
        request,
        env: { OBCF_D1: {} },
        url: new URL(request.url),
    } as any;
}

// otta:begin ottablog
function installAuthorizedPostExecution(
    executeSecureCrudRequest: { mockImplementation: (implementation: (...args: any[]) => unknown) => void },
    currentData?: Record<string, unknown>,
) {
    const captured: { body?: Record<string, unknown> } = {};
    executeSecureCrudRequest.mockImplementation(async (request: any, context: any, hooks: any) => {
        const prepared = await hooks.prepareAuthorizedMutation({
            method: request.method,
            model: request.model,
            id: request.id,
            body: request.body,
            currentData,
            context,
        });
        if ('success' in prepared) return prepared;
        captured.body = prepared.body;
        return { success: true, data: { id: request.id ?? 'post-1', ...prepared.body }, status: 200 };
    });
    return captured;
}
// otta:end ottablog

describe('handleOttaormCrud (posts concurrency)', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    // otta:begin ottablog
    it('returns 409 when expectedUpdatedAt does not match', async () => {
        const { parseCrudRequest, executeSecureCrudRequest } = await import('@ottabase/ottaorm');
        const { Post } = await import('@ottabase/ottablog');

        (parseCrudRequest as any).mockResolvedValue({
            model: 'posts',
            method: 'PATCH',
            id: 'post-1',
            body: { expectedUpdatedAt: 1000 },
        });
        installAuthorizedPostExecution(executeSecureCrudRequest as any, { id: 'post-1', updatedAt: 2000 });

        const response = await handleOttaormCrud(createContext());

        expect(response.status).toBe(409);
        expect(executeSecureCrudRequest as any).toHaveBeenCalledOnce();
        expect(Post.find).not.toHaveBeenCalled();
    });

    it('removes expectedUpdatedAt before executing the update', async () => {
        const { parseCrudRequest, executeSecureCrudRequest } = await import('@ottabase/ottaorm');

        (parseCrudRequest as any).mockResolvedValue({
            model: 'posts',
            method: 'PATCH',
            id: 'post-1',
            body: { expectedUpdatedAt: 1000, title: 'Next title' },
        });
        const captured = installAuthorizedPostExecution(executeSecureCrudRequest as any, {
            id: 'post-1',
            updatedAt: 1000,
            status: 'draft',
        });

        const response = await handleOttaormCrud(createContext());

        expect(response.status).toBe(200);
        expect(captured.body?.expectedUpdatedAt).toBeUndefined();
    });
    // otta:end ottablog

    it('blocks organization_members CRUD and requires admin endpoints', async () => {
        const { parseCrudRequest, executeSecureCrudRequest } = await import('@ottabase/ottaorm');

        (parseCrudRequest as any).mockResolvedValue({
            model: 'organization_members',
            method: 'PATCH',
            id: 'user-2',
            body: { role: 'member' },
        });

        const response = await handleOttaormCrud(createContext());
        const body = (await response.json()) as any;

        expect(response.status).toBe(403);
        expect(body.code).toBe('CRUD_DISABLED');
        expect(executeSecureCrudRequest as any).not.toHaveBeenCalled();
    });

    it.each(['user_roles', 'roles', 'permissions'])(
        'blocks generic CRUD on the RBAC grant/definition table %s (privilege-escalation guard)',
        async (model) => {
            const { parseCrudRequest, executeSecureCrudRequest } = await import('@ottabase/ottaorm');

            // Anonymous-style POST that, unblocked, would mint a platform_owner grant on user_roles.
            (parseCrudRequest as any).mockResolvedValue({
                model,
                method: 'POST',
                body: { userId: 'attacker', roleId: 'platform-owner-role-id', organizationId: 'system' },
            });

            const response = await handleOttaormCrud(createContext());
            const body = (await response.json()) as any;

            expect(response.status).toBe(403);
            expect(body.code).toBe('CRUD_DISABLED');
            expect(executeSecureCrudRequest as any).not.toHaveBeenCalled();
        },
    );

    it.each([
        'user_group_members',
        'user_groups',
        'menu_slot_assignments',
        'ottablog_themes',
        'audit_logs',
        'accounts',
    ])(
        'DEFAULT-DENIES generic CRUD for the non-allowlisted model %s (e.g. self-grant group ownership)',
        async (model) => {
            const { parseCrudRequest, executeSecureCrudRequest } = await import('@ottabase/ottaorm');

            (parseCrudRequest as any).mockResolvedValue({
                model,
                method: 'POST',
                body: { userId: 'attacker', groupId: 'group-1', role: 'owner', status: 'active' },
            });

            const response = await handleOttaormCrud(createContext());
            const body = (await response.json()) as any;

            expect(response.status).toBe(403);
            expect(body.code).toBe('CRUD_NOT_ALLOWED');
            expect(executeSecureCrudRequest as any).not.toHaveBeenCalled();
        },
    );

    it.each([
        'media',
        'posts', // otta:only ottablog
        'categories', // otta:only ottablog
        'series', // otta:only ottablog
    ])('ALLOWS generic CRUD for the allow-listed app-data model %s', async (model) => {
        const { parseCrudRequest, executeSecureCrudRequest } = await import('@ottabase/ottaorm');
        (parseCrudRequest as any).mockResolvedValue({ model, method: 'GET' });
        (executeSecureCrudRequest as any).mockResolvedValue({ success: true, data: [], status: 200 });

        const response = await handleOttaormCrud(createContext());
        expect(response.status).toBe(200);
        expect(executeSecureCrudRequest as any).toHaveBeenCalled();
    });
});

// otta:begin ottablog
describe('handleOttaormCrud (posts null-org authoring guard)', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('rejects a non-platform-admin creating a post with no active org (null-org is platform-owned)', async () => {
        const { parseCrudRequest, executeSecureCrudRequest } = await import('@ottabase/ottaorm');
        const { getSecurityContext } = await import('../../lib/auth-utils');

        (getSecurityContext as any).mockResolvedValueOnce(signedInContext({ organizationId: null }));
        (parseCrudRequest as any).mockResolvedValue({
            model: 'posts',
            method: 'POST',
            body: { title: 'Sneaky draft', slug: 'sneaky-draft', status: 'draft' },
        });

        const response = await handleOttaormCrud(createContext());
        const body = (await response.json()) as any;

        expect(response.status).toBe(403);
        expect(body.code).toBe('FORBIDDEN');
        expect(executeSecureCrudRequest as any).not.toHaveBeenCalled();
    });

    it('allows a platform admin to create a null-org (platform-owned) post', async () => {
        const { parseCrudRequest, executeSecureCrudRequest } = await import('@ottabase/ottaorm');
        const { getSecurityContext } = await import('../../lib/auth-utils');

        (getSecurityContext as any).mockResolvedValueOnce(
            signedInContext({ organizationId: null, platformAdmin: true, memberOrganizationIds: [] }),
        );
        (parseCrudRequest as any).mockResolvedValue({
            model: 'posts',
            method: 'POST',
            body: { title: 'Platform post', slug: 'platform-post', status: 'draft' },
        });
        (executeSecureCrudRequest as any).mockResolvedValue({ success: true, data: { id: 'post-1' }, status: 200 });

        const response = await handleOttaormCrud(createContext());
        const call = (executeSecureCrudRequest as any).mock.calls[0];

        expect(response.status).toBe(200);
        expect(call[1].organizationId).toBeNull();
    });

    it('stamps the active org unchanged for a normal member (unaffected by the null-org guard)', async () => {
        const { parseCrudRequest, executeSecureCrudRequest } = await import('@ottabase/ottaorm');

        (parseCrudRequest as any).mockResolvedValue({
            model: 'posts',
            method: 'POST',
            body: { title: 'Org post', slug: 'org-post', status: 'draft' },
        });
        (executeSecureCrudRequest as any).mockResolvedValue({ success: true, data: { id: 'post-1' }, status: 200 });

        const response = await handleOttaormCrud(createContext());
        const call = (executeSecureCrudRequest as any).mock.calls[0];

        expect(response.status).toBe(200);
        expect(call[1].organizationId).toBe('org-1');
    });
});

describe('handleOttaormCrud (authorized post mutation policy)', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('requires publish permission when editing or leaving an already-live state', async () => {
        const { parseCrudRequest, executeSecureCrudRequest } = await import('@ottabase/ottaorm');
        (parseCrudRequest as any).mockResolvedValue({
            model: 'posts',
            method: 'PATCH',
            id: 'post-1',
            body: { title: 'Changed without mentioning status' },
        });
        installAuthorizedPostExecution(executeSecureCrudRequest as any, {
            id: 'post-1',
            status: 'published',
            updatedAt: 1000,
        });

        const response = await handleOttaormCrud(createContext());
        expect(response.status).toBe(403);
        expect(((await response.json()) as any).code).toBe('FORBIDDEN');
    });

    it('requires publish permission for a draft-to-scheduled transition', async () => {
        const { parseCrudRequest, executeSecureCrudRequest } = await import('@ottabase/ottaorm');
        (parseCrudRequest as any).mockResolvedValue({
            model: 'posts',
            method: 'PATCH',
            id: 'post-1',
            body: { status: 'scheduled', publishAt: Date.now() + 60_000 },
        });
        installAuthorizedPostExecution(executeSecureCrudRequest as any, {
            id: 'post-1',
            status: 'draft',
            updatedAt: 1000,
        });

        expect((await handleOttaormCrud(createContext())).status).toBe(403);
    });

    it('strips server-owned fields and preserves stored attribution for an authorized editor', async () => {
        const { parseCrudRequest, executeSecureCrudRequest } = await import('@ottabase/ottaorm');
        const { getSecurityContext } = await import('../../lib/auth-utils');
        // The blog runs in platform mode here, so the editor who may change a live post is a
        // platform administrator; server-owned fields are stripped for every caller alike.
        (getSecurityContext as any).mockResolvedValueOnce(
            signedInContext({
                userId: 'manager-1',
                permissions: ['posts:publish', 'posts:manage'],
                platformAdmin: true,
            }),
        );
        (parseCrudRequest as any).mockResolvedValue({
            model: 'posts',
            method: 'PATCH',
            id: 'post-1',
            body: {
                title: 'Manager edit',
                authorId: 'attacker',
                userId: 'attacker',
                organizationId: 'org-other',
                appId: 'other-app',
                publishedAt: 1,
                postedAt: 1,
                wordCount: 999_999,
            },
        });
        const captured = installAuthorizedPostExecution(executeSecureCrudRequest as any, {
            id: 'post-1',
            status: 'published',
            authorId: 'original-author',
            userId: 'original-author',
            organizationId: 'org-1',
            appId: 'otta-web',
            updatedAt: 1000,
        });

        expect((await handleOttaormCrud(createContext())).status).toBe(200);
        expect(captured.body).toEqual({ title: 'Manager edit' });
    });

    // An organization member holding posts:publish: in org mode that publishes on the organization's own
    // blog; in platform mode the blog is one public surface and only a platform administrator publishes.
    it.each([
        ['org', 'published', { title: 'Member edit' }, 200],
        ['org', 'draft', { status: 'published' }, 200],
        ['org', 'draft', { status: 'scheduled', publishAt: 4_102_444_800_000 }, 200],
        ['platform', 'published', { title: 'Member edit' }, 403],
        ['platform', 'draft', { status: 'published' }, 403],
        ['platform', 'draft', { status: 'scheduled', publishAt: 4_102_444_800_000 }, 403],
        ['platform', 'draft', { title: 'Still a draft' }, 200],
    ] as const)(
        'in %s mode, a posts:publish member on a %s post sending %j gets %i',
        async (mode, stored, body, expected) => {
            const { parseCrudRequest, executeSecureCrudRequest } = await import('@ottabase/ottaorm');
            const { getSecurityContext } = await import('../../lib/auth-utils');
            blogMode.value = mode;
            try {
                (getSecurityContext as any).mockResolvedValueOnce(
                    signedInContext({ userId: 'manager-1', permissions: ['posts:publish', 'posts:manage'] }),
                );
                (parseCrudRequest as any).mockResolvedValue({ model: 'posts', method: 'PATCH', id: 'post-1', body });
                installAuthorizedPostExecution(executeSecureCrudRequest as any, {
                    id: 'post-1',
                    status: stored,
                    authorId: 'manager-1',
                    userId: 'manager-1',
                    organizationId: 'org-1',
                    appId: 'otta-web',
                    updatedAt: 1000,
                });

                const response = await handleOttaormCrud(createContext());
                expect(response.status).toBe(expected);
                if (expected === 403 && mode === 'platform') {
                    expect(((await response.json()) as { error?: string }).error).toBe(
                        'Only a platform administrator can publish on this blog',
                    );
                }
            } finally {
                blogMode.value = 'platform';
            }
        },
    );

    it('uses the authorized hidden snapshot for password protection', async () => {
        const { parseCrudRequest, executeSecureCrudRequest } = await import('@ottabase/ottaorm');
        (parseCrudRequest as any).mockResolvedValue({
            model: 'posts',
            method: 'PATCH',
            id: 'post-1',
            body: { isProtected: true },
        });
        installAuthorizedPostExecution(executeSecureCrudRequest as any, {
            id: 'post-1',
            status: 'draft',
            passwordHash: null,
            updatedAt: 1000,
        });

        const response = await handleOttaormCrud(createContext());
        expect(response.status).toBe(400);
        expect(((await response.json()) as any).fieldErrors.password).toEqual([
            'Password is required when enabling protection',
        ]);
    });

    it('rejects PUT before secure CRUD because posts use PATCH semantics', async () => {
        const { parseCrudRequest, executeSecureCrudRequest } = await import('@ottabase/ottaorm');
        (parseCrudRequest as any).mockResolvedValue({
            model: 'posts',
            method: 'PUT',
            id: 'post-1',
            body: { title: 'Replacement' },
        });

        const response = await handleOttaormCrud(createContext());
        expect(response.status).toBe(405);
        expect(executeSecureCrudRequest as any).not.toHaveBeenCalled();
    });
});

describe('handleOttaormCrud (posts blurb/photo-journal shape validation)', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('applies the album cap to a generic CRUD write, not just the dedicated blog route', async () => {
        const { parseCrudRequest, executeSecureCrudRequest } = await import('@ottabase/ottaorm');

        (parseCrudRequest as any).mockResolvedValue({
            model: 'posts',
            method: 'PATCH',
            id: 'post-1',
            body: {
                photoAlbum: Array.from({ length: 61 }, (_, index) => ({
                    id: `p${index}`,
                    image: `https://images.test/${index}.jpg`,
                })),
            },
        });

        const response = await handleOttaormCrud(createContext());
        const body = (await response.json()) as any;

        expect(response.status).toBe(400);
        expect(body.code).toBe('VALIDATION_ERROR');
        expect(executeSecureCrudRequest as any).not.toHaveBeenCalled();
    });

    it('normalizes an accepted album and leaves posts without these columns untouched', async () => {
        const { parseCrudRequest, executeSecureCrudRequest } = await import('@ottabase/ottaorm');

        (parseCrudRequest as any).mockResolvedValue({
            model: 'posts',
            method: 'PATCH',
            id: 'post-1',
            // A javascript: URL must not survive into the stored album.
            body: { blurbText: '  A thought  ', photoAlbum: [{ id: 'p1', image: 'https://images.test/1.jpg' }] },
        });
        (executeSecureCrudRequest as any).mockResolvedValue({ success: true, data: { id: 'post-1' }, status: 200 });

        const response = await handleOttaormCrud(createContext());
        const call = (executeSecureCrudRequest as any).mock.calls[0][0];

        expect(response.status).toBe(200);
        expect(call.body.blurbText).toBe('A thought');
        expect(call.body.photoAlbum).toEqual([expect.objectContaining({ image: 'https://images.test/1.jpg' })]);
    });

    it('validates crossposts on the generic route, which is the only way an article writes them', async () => {
        const { parseCrudRequest, executeSecureCrudRequest } = await import('@ottabase/ottaorm');

        (parseCrudRequest as any).mockResolvedValue({
            model: 'posts',
            method: 'PATCH',
            id: 'post-1',
            body: { contentType: 'blog', crossposts: [{ url: 'javascript:alert(1)' }] },
        });

        const rejected = await handleOttaormCrud(createContext());
        expect(rejected.status).toBe(400);
        expect(((await rejected.json()) as any).code).toBe('VALIDATION_ERROR');
        expect(executeSecureCrudRequest as any).not.toHaveBeenCalled();

        (parseCrudRequest as any).mockResolvedValue({
            model: 'posts',
            method: 'PATCH',
            id: 'post-1',
            body: { contentType: 'blog', crossposts: ['  https://www.instagram.com/p/abc  ', { url: '' }] },
        });
        (executeSecureCrudRequest as any).mockResolvedValue({ success: true, data: { id: 'post-1' }, status: 200 });

        const accepted = await handleOttaormCrud(createContext());
        expect(accepted.status).toBe(200);
        // Trimmed, normalized to objects, blank row dropped — same shape the blog routes store.
        expect((executeSecureCrudRequest as any).mock.calls[0][0].body.crossposts).toEqual([
            { url: 'https://www.instagram.com/p/abc' },
        ]);
    });

    it('applies the post body ceiling to every content type, not just photo journals', async () => {
        const { parseCrudRequest, executeSecureCrudRequest } = await import('@ottabase/ottaorm');
        const { POST_CONTENT_MAX_BYTES } = await import('@ottabase/ottablog');

        (parseCrudRequest as any).mockResolvedValue({
            model: 'posts',
            method: 'PATCH',
            id: 'post-1',
            // A plain article: the body column is shared, so the cap cannot be journal-only.
            body: {
                contentType: 'blog',
                content: { blocks: [{ type: 'paragraph', data: { text: 'x'.repeat(POST_CONTENT_MAX_BYTES + 1) } }] },
            },
        });

        const response = await handleOttaormCrud(createContext());
        const body = (await response.json()) as any;

        expect(response.status).toBe(400);
        expect(body.code).toBe('VALIDATION_ERROR');
        expect(executeSecureCrudRequest as any).not.toHaveBeenCalled();
    });

    it('rejects a post body that is not editor content', async () => {
        const { parseCrudRequest, executeSecureCrudRequest } = await import('@ottabase/ottaorm');

        (parseCrudRequest as any).mockResolvedValue({
            model: 'posts',
            method: 'PATCH',
            id: 'post-1',
            body: { content: { blocks: 'not-an-array' } },
        });

        const response = await handleOttaormCrud(createContext());

        expect(response.status).toBe(400);
        expect(executeSecureCrudRequest as any).not.toHaveBeenCalled();
    });

    it('rejects an unsafe photograph URL', async () => {
        const { parseCrudRequest, executeSecureCrudRequest } = await import('@ottabase/ottaorm');

        (parseCrudRequest as any).mockResolvedValue({
            model: 'posts',
            method: 'PATCH',
            id: 'post-1',
            body: { photoAlbum: [{ id: 'p1', image: 'javascript:alert(1)' }] },
        });

        const response = await handleOttaormCrud(createContext());

        expect(response.status).toBe(400);
        expect(executeSecureCrudRequest as any).not.toHaveBeenCalled();
    });
});
// otta:end ottablog

describe('handleOttaormCrud (organization create — owner-membership atomicity)', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('provisions the owner membership after a successful org create (no rollback)', async () => {
        const { parseCrudRequest, executeSecureCrudRequest } = await import('@ottabase/ottaorm');
        const { Organization, OrganizationMember } = await import('@ottabase/ottaorm/models');

        (parseCrudRequest as any).mockResolvedValue({
            model: 'organizations',
            method: 'POST',
            body: { name: 'New Org' },
        });
        (executeSecureCrudRequest as any).mockResolvedValue({
            success: true,
            data: { id: 'org-new' },
            status: 201,
        });
        (OrganizationMember.create as any).mockResolvedValue({ id: 'member-1' });

        const response = await handleOttaormCrud(createContext());

        expect(response.status).toBe(201);
        expect(OrganizationMember.create as any).toHaveBeenCalledWith(
            expect.objectContaining({ userId: 'user-1', organizationId: 'org-new', role: 'owner' }),
        );
        // Success path must NOT roll back the org.
        expect(Organization.delete as any).not.toHaveBeenCalled();
    });

    it('compensating-deletes the orphaned org and returns 500 when the owner-membership insert fails', async () => {
        const { parseCrudRequest, executeSecureCrudRequest } = await import('@ottabase/ottaorm');
        const { Organization, OrganizationMember } = await import('@ottabase/ottaorm/models');

        (parseCrudRequest as any).mockResolvedValue({
            model: 'organizations',
            method: 'POST',
            body: { name: 'New Org' },
        });
        (executeSecureCrudRequest as any).mockResolvedValue({
            success: true,
            data: { id: 'org-new' },
            status: 201,
        });
        // D1 has no cross-table txn: the org row is committed, but the membership insert blows up.
        (OrganizationMember.create as any).mockRejectedValue(new Error('membership insert failed'));
        (Organization.delete as any).mockResolvedValue(undefined);

        const response = await handleOttaormCrud(createContext());
        const body = (await response.json()) as any;

        expect(response.status).toBe(500);
        expect(body.code).toBe('ORG_MEMBER_CREATE_FAILED');
        // The just-created org must be rolled back so it isn't orphaned (unreachable via memberships).
        expect(Organization.delete as any).toHaveBeenCalledWith('org-new');
    });

    it('still returns 500 (does not throw) when the compensating delete itself fails', async () => {
        const { parseCrudRequest, executeSecureCrudRequest } = await import('@ottabase/ottaorm');
        const { Organization, OrganizationMember } = await import('@ottabase/ottaorm/models');

        (parseCrudRequest as any).mockResolvedValue({
            model: 'organizations',
            method: 'POST',
            body: { name: 'New Org' },
        });
        (executeSecureCrudRequest as any).mockResolvedValue({
            success: true,
            data: { id: 'org-new' },
            status: 201,
        });
        (OrganizationMember.create as any).mockRejectedValue(new Error('membership insert failed'));
        (Organization.delete as any).mockRejectedValue(new Error('rollback failed too'));

        const response = await handleOttaormCrud(createContext());
        const body = (await response.json()) as any;

        expect(response.status).toBe(500);
        expect(body.code).toBe('ORG_MEMBER_CREATE_FAILED');
    });
});

describe('handleOttaormCrud (organization mutation authorization)', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    async function orgWrite(method: 'PATCH' | 'PUT' | 'DELETE', ctxOverride: Record<string, unknown>) {
        const { parseCrudRequest, executeSecureCrudRequest } = await import('@ottabase/ottaorm');
        const { getSecurityContext } = await import('../../lib/auth-utils');
        (getSecurityContext as any).mockResolvedValueOnce(signedInContext(ctxOverride));
        (parseCrudRequest as any).mockResolvedValue({
            model: 'organizations',
            method,
            id: 'org-1',
            body: method === 'DELETE' ? undefined : { name: 'Renamed' },
        });
        (executeSecureCrudRequest as any).mockResolvedValue({ success: true, data: { id: 'org-1' }, status: 200 });
        return handleOttaormCrud(createContext());
    }

    // PUT is covered deliberately — secure CRUD treats it as a full update like PATCH, so a guard
    // listing only PATCH/DELETE would leave PUT as a silent bypass.
    it.each(['PATCH', 'PUT', 'DELETE'] as const)(
        'blocks a non-owner member from %sing an organization',
        async (method) => {
            const { executeSecureCrudRequest } = await import('@ottabase/ottaorm');
            const { OrganizationMember } = await import('@ottabase/ottaorm/models');
            (OrganizationMember.isOwnerOrAdmin as any).mockResolvedValue(false);

            const response = await orgWrite(method, { permissions: [] });
            const body = (await response.json()) as any;

            expect(response.status).toBe(403);
            expect(body.code).toBe('FORBIDDEN');
            expect(executeSecureCrudRequest as any).not.toHaveBeenCalled();
        },
    );

    it.each(['PATCH', 'PUT', 'DELETE'] as const)('allows an owner/admin of the TARGET org to %s it', async (method) => {
        const { executeSecureCrudRequest } = await import('@ottabase/ottaorm');
        const { OrganizationMember } = await import('@ottabase/ottaorm/models');
        (OrganizationMember.isOwnerOrAdmin as any).mockResolvedValue(true);

        const response = await orgWrite(method, { permissions: [] });

        expect(OrganizationMember.isOwnerOrAdmin as any).toHaveBeenCalledWith('user-1', 'org-1');
        expect(executeSecureCrudRequest as any).toHaveBeenCalled();
        expect(response.status).toBe(200);
    });

    // NOTE: this asserts the ROUTE GUARD skips the membership check for a platform admin. Whether
    // they can actually reach a non-member org is decided by the organizations RLS filter, which is
    // covered separately (and unmocked) in packages/ottaorm rls/__tests__/registry.test.ts.
    it('skips the membership check for a platform admin', async () => {
        const { executeSecureCrudRequest } = await import('@ottabase/ottaorm');
        const { OrganizationMember } = await import('@ottabase/ottaorm/models');

        const response = await orgWrite('PATCH', { platformAdmin: true, permissions: ['*:*'] });

        expect(OrganizationMember.isOwnerOrAdmin as any).not.toHaveBeenCalled();
        expect(executeSecureCrudRequest as any).toHaveBeenCalled();
        expect(response.status).toBe(200);
    });
});


describe('handleOttaormCrud (media)', () => {
    beforeEach(() => vi.clearAllMocks());

    it.each(['POST', 'PUT', 'PATCH', 'DELETE'])(
        'refuses %s: media rows change only through the files service',
        async (method) => {
            const { parseCrudRequest, executeSecureCrudRequest } = await import('@ottabase/ottaorm');
            (parseCrudRequest as any).mockResolvedValue({
                model: 'media',
                method,
                id: 'm1',
                body: { storageKey: 'x' },
            });
            const response = await handleOttaormCrud(createContext());
            expect(response.status).toBe(403);
            expect(await response.json()).toMatchObject({ code: 'CRUD_DISABLED' });
            expect(executeSecureCrudRequest).not.toHaveBeenCalled();
        },
    );

    it('lists rows with the URLs the files service computes (none are stored)', async () => {
        const { parseCrudRequest, executeSecureCrudRequest } = await import('@ottabase/ottaorm');
        const id = 'c'.repeat(32);
        const row = {
            id,
            appId: 'otta-web',
            audience: 'public',
            storageKey: `otta-web/media/${id}.png`,
            variants: null,
        };
        (parseCrudRequest as any).mockResolvedValue({ model: 'media', method: 'GET' });
        (executeSecureCrudRequest as any).mockResolvedValue({ success: true, status: 200, data: { data: [row] } });
        const body = (await (await handleOttaormCrud(createContext())).json()) as { data: Record<string, string>[] };
        expect(body.data[0]).toMatchObject({
            url: `/api/files/public/otta-web/media/${id}.png`,
            thumbnailUrl: `/api/files/public/otta-web/media/${id}.png`,
        });
    });
});
