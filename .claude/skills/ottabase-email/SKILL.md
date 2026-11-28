---
name: ottabase-email
description:
    The Ottabase way to send email (@ottabase/email): provider-agnostic mailer, the transactional and bulk mail
    streams, templated rendering. Use for "send an email", "welcome/verification/notification email", "newsletter or
    campaign mail", "email template", "configure a mail provider", "Cloudflare Email Service". Encodes the
    resolve-mailer-per-request pattern, which stream a mail belongs on, and the template registry.
---

# Email the Ottabase way

`@ottabase/email` separates a **provider-agnostic `Mailer`** from **template rendering**. There is no global mail
singleton — you resolve a mailer from env, then send.

## Send (server)

```ts
import { resolveAppMailer } from '../lib/email-provider'; // app helper
import { sendTemplatedEmail } from '@ottabase/email';

const { mailer, from, provider, error } = await resolveAppMailer(env); // the transactional stream
if (!mailer) return errorResponse(error ?? 'No email provider configured', 500);

await sendTemplatedEmail(mailer, {
    from,
    to,
    template: 'welcome', // a registered template NAME, or an inline EmailTemplate object
    subject: 'Welcome',
    variables: { name },
});
```

`resolveAppMailer(env, { stream?, provider? })` builds a mailer per request from env. It wraps `resolveMailer` from
`@ottabase/email/resolve` (the one rule, shared with `@ottabase/auth`'s sign-in links) and adds the app's demo-mode
hold. `from` is the stream's sender (`EMAIL_FROM`, or `EMAIL_BULK_FROM` for bulk mail when set; fallback
`noreply@example.com`) and is passed on every send: providers have no default sender.

## Streams: pick the right one

Every mail is on one of two streams. **What the mail is decides, not what triggered it.**

| Stream                    | Use for                                                                           |
| ------------------------- | --------------------------------------------------------------------------------- |
| `transactional` (default) | One mail to one person: sign-in link, reset, invite, receipt, ticket reply, alert |
| `bulk`                    | Mail to a list, or scheduled mail that wins attention: campaign, newsletter, drip |

```ts
const bulk = await resolveAppMailer(env, { stream: 'bulk' });
if (!bulk.mailer) return errorResponse(bulk.error ?? 'No bulk mail provider', 409); // never fall back to transactional
```

Resolution order per stream: a provider named for the call → **dev-trap** (`DEV_EMAIL_TRAP_ENABLED`+KV) → the provider
env names (`EMAIL_PROVIDER` / `EMAIL_BULK_PROVIDER`) → the first configured of **cloudflare** (the `OBCF_EMAIL`
`send_email` binding; transactional only) → **ses** (`AWS_*`) → **resend** (`EMAIL_RESEND_API_KEY`) → **nodemailer**
(`EMAIL_SERVER`; Node only, so last). Returns `{ mailer: null, error }` when the stream has no provider.

- **Cloudflare Email Service carries transactional mail only.** The bulk stream never resolves to it, by default or by
  name. Do not work around this (building `createCloudflareMailer` by hand for list mail): it puts the account that
  sends sign-in links at risk.
- **A named provider is never swapped.** Unconfigured, misspelt or not allowed on the stream is an error with the
  reason, not a fallback.
- **A new sender of list mail asks for `bulk` and refuses when it has none**, the way the Pro Campaigns and Lifecycle
  packages do: show the reason in the admin, hold the send, never send through the transactional provider instead.
- **List mail also needs** an unsubscribe link and suppression (`@ottabase/postmaster`).

## Providers

Factories: `createCloudflareMailer({ binding })` (the Worker's `send_email` binding; no API key; drops the headers
Cloudflare writes itself such as `Message-ID`, moves `Reply-To` to the field, ignores `tags`), `createResendMailer`,
`createSESMailer` (SES v2 HTTP API, SigV4-signed, edge-safe), `createNodemailerMailer` (subpath
`@ottabase/email/providers/nodemailer` — Node-only, kept out of the edge bundle), `createDevEmailTrapMailer` (+
`createKvEmailTrapStore`), `createNoopMailer`. Prefer the resolver over building one by hand.

To add a provider: a factory in `packages/email/src/providers/`, an entry in `EMAIL_PROVIDERS` (with the streams its
terms allow) and a case in `isProviderConfigured` (`streams.ts`) and in `build` (`resolve.ts`). The stream table test in
`packages/email/src/__tests__/streams.test.ts` covers it.

## Templates

A module-level registry (`registerEmailTemplate` / `getEmailTemplate` / `listEmailTemplates`). A `'default'` template is
registered at load; the app registers its own via `registerAppEmailTemplates()` (`apps/*/src/email/templates/`).
`template` is `string | EmailTemplate`. Omit `content` to render the template's own header/body/footer; pass
`content: { body }` only to override a section.

## Gotchas

- **Template name is a bare string, not a typed union.** A string that isn't registered makes `renderEmail` **throw
  `Email template not found: <name>`** at runtime — there is no compile-time check. Register the template (add it to the
  app's `APP_TEMPLATES` array) before you reference it, and keep names as shared constants. (Typed template names are a
  roadmap item.)
- **Pass names as `{ email, name }`, never a hand-built `Name <email>` string.** The providers quote a name that needs
  it (`formatAddress`, `packages/email/src/address.ts`); an `email` that is not exactly one mailbox fails the send with
  `{ success: false }`. A plain string is passed through as written.
- **`tags` are strings; `kind:id` reaches Resend as name `kind`, value `id`**, a bare tag as a flag. Characters outside
  letters, digits, `_` and `-` become `-`.
- No `email.defaults` / configured singleton — every send passes a `mailer`.
- Keep provider secrets in env bindings/secrets; never hardcode, and never read `process.env` (lint-banned in edge
  code).

## Authoritative sources

`packages/email/README.md`, `packages/email/src/{streams,resolve,mailer,templates,types}.ts`,
`apps/otta-web/worker/lib/email-provider.ts`. Full docs: `/llms-full.txt`.
