import {
    EMAIL_PROVIDERS,
    isEmailProvider,
    isProviderConfigured,
    pickEmailProvider,
    sendTemplatedEmail,
    type EmailProvider,
    type EmailStream,
} from '@ottabase/email';
import { errorResponse } from '@ottabase/utils/http-errors';
import { jsonResponse } from '@ottabase/utils/http-response';
import { readJson } from '../lib/utils';
import { resolveAppMailer } from '../lib/email-provider';
import { requireAdminAccess } from '../lib/admin-guard';
import { registerAppEmailTemplates } from '../../src/email/templates';
import type { TemplateContent, TemplateVariables } from '@ottabase/email';
import type { ApiRouteContext } from './router';

const STREAMS: EmailStream[] = ['transactional', 'bulk'];

/**
 * Which providers are configured, and which one each stream's mail goes through (or why it has
 * none). Labels and what each provider needs are `EMAIL_PROVIDERS` in `@ottabase/email/streams`.
 */
export async function handleEmailProviders(context: ApiRouteContext): Promise<Response> {
    const auth = await requireAdminAccess(context, { scope: 'system' });
    if (auth instanceof Response) return auth;

    const { env } = context;
    const providers = Object.fromEntries(
        (Object.keys(EMAIL_PROVIDERS) as EmailProvider[]).map((provider) => [
            provider,
            { available: isProviderConfigured(env, provider) },
        ]),
    );
    const streams = Object.fromEntries(
        STREAMS.map((stream) => {
            const pick = pickEmailProvider(env, { stream });
            return [stream, { provider: pick.provider, error: pick.error ?? null }];
        }),
    );

    return jsonResponse({ providers, streams });
}

export async function handleEmailTest(context: ApiRouteContext): Promise<Response> {
    const auth = await requireAdminAccess(context, { scope: 'system' });
    if (auth instanceof Response) return auth;

    const { request, env } = context;
    const body = await readJson<{
        recipients?: string[];
        template?: string;
        emailType?: string;
        subject?: string;
        content?: TemplateContent;
        variables?: TemplateVariables;
        provider?: string;
        stream?: string;
    }>(request);
    const recipients = body.recipients || [];

    if (!recipients.length) {
        return errorResponse('Recipients list is required', 400, {
            code: 'VALIDATION_ERROR',
        });
    }
    const selectedProvider = body.provider || 'auto';
    if (selectedProvider !== 'auto' && !isEmailProvider(selectedProvider)) {
        return errorResponse('Unknown mail provider', 400, { code: 'VALIDATION_ERROR' });
    }

    registerAppEmailTemplates();

    // The test goes the way real mail of that stream would: a provider that may not carry the
    // stream (Cloudflare for bulk) or is not configured is refused with the reason, never swapped.
    const { mailer, from, provider, error } = await resolveAppMailer(env, {
        stream: body.stream === 'bulk' ? 'bulk' : 'transactional',
        provider: selectedProvider,
    });

    if (!mailer) {
        return errorResponse(error || 'No email provider configured', 400, {
            code: 'CONFIG_ERROR',
        });
    }

    const results = await Promise.all(
        recipients.map(async (email) => {
            const response = await sendTemplatedEmail(mailer, {
                from,
                to: email,
                template: body.template || 'default',
                subject: body.subject || 'Test Email',
                variables: body.variables,
                content: body.content || {
                    header: 'Test Email',
                    body: '<p>Hello from Ottabase.</p>',
                    footer: '<p>Sent from /api/email/test</p>',
                },
            });

            return {
                email,
                ok: response.success,
                provider: provider || 'unknown',
                // The provider's own reason (a sending domain not onboarded, a suppressed address):
                // this route is for platform admins, and the reason is what they came to see.
                ...(response.success ? {} : { error: response.error }),
            };
        }),
    );

    return jsonResponse(
        {
            ok: true,
            emailType: body.emailType,
            results,
        },
        200,
    );
}
