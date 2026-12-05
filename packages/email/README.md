# @ottabase/email

Edge-friendly email templating + mailer helpers for Ottabase.

## Features

- Header/body/footer templates with a small, edge-safe syntax
- Template registry + rendering helpers
- Mailer abstraction for providers
- Two mail streams, transactional and bulk, each resolved to a provider that may carry it
- Cloudflare Email Service provider (the Worker's `send_email` binding, transactional mail only)
- Resend provider (fetch-based, edge-safe)
- AWS SES provider (HTTP API, edge-safe)
- Dev email trap provider for local workflows

## Installation

```bash
pnpm add @ottabase/email
```

## Quick Start

```ts
import { sendTemplatedEmail } from '@ottabase/email';
import { resolveMailer } from '@ottabase/email/resolve';

const { mailer, from, error } = await resolveMailer(env); // the transactional provider, from env
if (!mailer) throw new Error(error);

await sendTemplatedEmail(mailer, {
    from,
    to: 'user@example.com',
    template: 'default',
    subject: 'Welcome',
    content: { header: 'Welcome', body: '<p>Thanks for joining.</p>' },
});
```

A provider can also be built by hand (`createResendMailer({ apiKey })` and the others below) when you do not want the
env to decide.

## Mail streams

Mail leaves an app on one of two streams, and each stream resolves to its own provider:

| Stream          | What it is                                                              | Examples                                                                         |
| --------------- | ----------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `transactional` | One message to one person because of something they did or must know    | Sign-in link, password reset, invite, receipt, ticket reply, opt-in confirmation |
| `bulk`          | One message to many people, or mail sent on a schedule to win attention | Campaign, newsletter issue, lifecycle sequence, status page post to subscribers  |

The split exists because providers differ in what they accept. Cloudflare Email Service carries transactional mail only;
SES, Resend and SMTP carry both. Sending a newsletter through a transactional-only provider risks the account every
sign-in link depends on, so **the bulk stream never resolves to Cloudflare**: not by default, and not when asked for by
name.

```ts
import { resolveMailer } from '@ottabase/email/resolve';

const transactional = await resolveMailer(env); // default stream
const bulk = await resolveMailer(env, { stream: 'bulk' }); // { mailer: null, error } when nothing may carry it
```

What a mail is decides its stream, not what triggered it: an onboarding sequence that starts when someone signs up is
still bulk mail.

### Which provider a stream uses

| Provider                  | Streams       | Configured by                                      |
| ------------------------- | ------------- | -------------------------------------------------- |
| Dev trap (`dev-trap`)     | both          | `DEV_EMAIL_TRAP_ENABLED` and the `OBCF_KV` binding |
| Cloudflare (`cloudflare`) | transactional | the `OBCF_EMAIL` `send_email` binding              |
| AWS SES (`ses`)           | both          | `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`       |
| Resend (`resend`)         | both          | `EMAIL_RESEND_API_KEY`                             |
| SMTP (`nodemailer`)       | both          | `EMAIL_SERVER` (Node hosts only, not Workers)      |

In order, for each stream:

1. A provider named for the call (`resolveMailer(env, { provider: 'ses' })`, the admin's test send).
2. The dev trap, when it is on. It wins over the env picks, so a production `.env` copied to a laptop mails nobody.
3. The provider the env names: `EMAIL_PROVIDER` for transactional, `EMAIL_BULK_PROVIDER` for bulk.
4. The first configured provider in the table that may carry the stream. SMTP is last: it needs Node, so a Worker with
   SMTP and an HTTP provider both set uses the HTTP one.

A named provider is never swapped for another (the dev trap, which delivers nothing, is the one exception). Named but
not configured, misspelt, or not allowed on the stream (`EMAIL_BULK_PROVIDER=cloudflare`) answers
`{ mailer: null, error }` with the reason: falling back would send mail somewhere nobody chose.

`from` in the result is the stream's sender: `EMAIL_FROM`, or `EMAIL_BULK_FROM` for bulk mail when it is set. With two
providers, each must have its sender's domain verified, and a subdomain for bulk mail keeps a newsletter complaint away
from the reputation sign-in links depend on.

The rule itself is `pickEmailProvider(env, { stream, provider })` in `@ottabase/email/streams`: a pure function that
only reads plain values off the env, safe in a browser bundle. `EMAIL_PROVIDERS` there lists each provider's label,
streams and requirements. `@ottabase/auth` sends sign-in links through the same resolver.

`resolveMailer` lives on its own entry, `@ottabase/email/resolve`, and is not re-exported from the package root: it
holds the lazy import of the Node-only SMTP provider, and the root is imported by browser code.

### Addresses and tags

The Resend, SES and SMTP mailers build every address through one `formatAddress`: `{ email, name }` becomes
`Name <email>`, and a name holding a comma, `<`, `@` or another RFC 5322 special is quoted, so `Acme, Inc.` stays one
recipient and a name cannot add one. Line breaks and control characters never reach a header. The `email` half must be
exactly one mailbox: anything else (`a@b.com>, evil@c.com`) fails the send with `{ success: false }` instead of being
sent. A plain string address is passed through with its line breaks removed.

`tags` are plain strings. Resend needs a name and a value, both limited to letters, digits, `_` and `-`: a tag `kind:id`
is sent as name `kind`, value `id`; a bare tag as a flag (`value: "true"`); any other character becomes `-`.

### App-level Templates

Apps can define templates under `src/email/templates` and register them at runtime.

Example (Vite app):

```ts
// src/email/templates/minimalist.ts
import type { EmailTemplate } from '@ottabase/email';

export const minimalistTemplate: EmailTemplate = {
    name: 'minimalist',
    subject: '{{subject}}',
    layout: '...',
    header: '{{header}}',
    body: '{{{body}}}',
    footer: '{{{footer}}}',
};

// src/email/templates/index.ts
import { registerEmailTemplate } from '@ottabase/email';
import { minimalistTemplate } from './minimalist';

export function registerAppEmailTemplates() {
    registerEmailTemplate(minimalistTemplate);
}
```

Then call `registerAppEmailTemplates()` before rendering or sending emails (for example in your Cloudflare worker or
demo page).

```ts
import { createResendMailer } from '@ottabase/email/providers/resend';
import { sendTemplatedEmail } from '@ottabase/email/mailer';

const mailer = createResendMailer({ apiKey: env.EMAIL_RESEND_API_KEY });

await sendTemplatedEmail(mailer, {
    from: 'Acme <hello@acme.com>',
    to: 'user@example.com',
    template: 'default',
    subject: 'Welcome, {{name}}',
    variables: { name: 'Ada' },
    content: {
        header: 'Welcome to Acme',
        body: '<p>Hi {{name}}, thanks for joining!</p>',
        footer: '<p>— The Acme Team</p>',
    },
});
```

## Template syntax

| Write                           | Gets                                                          |
| ------------------------------- | ------------------------------------------------------------- |
| `{{name}}`, `{{user.name}}`     | The value, HTML-escaped (as written in the subject and text)  |
| `{{{name}}}`                    | The value as it is: only for HTML your own code built         |
| `{{#if name}}…{{else}}…{{/if}}` | A branch. `''`, `0`, `false`, a missing value, `[]` are false |

That is all of it. Anything else (`{{#each}}`, helpers, partials) throws, so a template can never mail its own source.
The syntax is small on purpose: Workers refuse code generated from strings, so an engine that compiles templates cannot
run where mail is sent.

`subject`, `content` and a template's sections are **template source**; `variables` are **values**. Put anything a
person typed (a name, an organization) in `variables`, never into the source string: a value is written out once and
never read as template.

In the built-in `default` template, `variables.header` is text, and `variables.body` and `variables.footer` are HTML. A
`layout` of your own takes the rendered sections as `{{{header}}}`, `{{{body}}}` and `{{{footer}}}`.

## Templates

The default template uses a simple header/body/footer layout. You can register custom templates:

```ts
import { registerEmailTemplate } from '@ottabase/email/templates';

registerEmailTemplate({
    name: 'login',
    subject: 'Your login link',
    body: '<p>Click <a href="{{url}}">here</a> to sign in.</p>',
    footer: '<p>This link expires in {{minutes}} minutes.</p>',
});
```

A registered template renders with its own sections, so `content` is optional. Any `content` field you pass (`header`,
`body`, `footer`) overrides that one section only:

```ts
await sendTemplatedEmail(mailer, {
    from: 'Acme <hello@acme.com>',
    to: 'user@example.com',
    template: 'login',
    variables: { url: 'https://acme.com/magic/abc', minutes: 15 },
});
```

## Cloudflare Email Service

Sends through a Worker's `send_email` binding: no API key and no third party. **Transactional mail only**: Cloudflare
does not accept marketing or bulk mail, and the resolver never hands it any.

```jsonc
// wrangler.jsonc (and again in each env.* block you deploy: bindings are not inherited)
"send_email": [{ "name": "OBCF_EMAIL" }],
```

```ts
import { createCloudflareMailer } from '@ottabase/email/providers/cloudflare';

const mailer = createCloudflareMailer({ binding: env.OBCF_EMAIL });
await mailer.send({ from: 'noreply@yourdomain.com', to: 'user@example.com', subject: 'Hello', html: '<p>Hi</p>' });
```

**Setup:**

1. Onboard the sending domain under Email Sending in the Cloudflare dashboard. The domain must use Cloudflare DNS;
   Cloudflare adds the SPF, DKIM and bounce records itself.
2. Add the binding above and set `EMAIL_FROM` to an address on that domain.
3. Sending to anyone but your account's verified addresses needs the Workers Paid plan.

**What differs from the HTTP providers:**

- **Headers are an allowlist**, and one disallowed header fails the whole send. The mailer drops the headers Cloudflare
  writes itself (`Message-ID`, `Date`, `MIME-Version` and the like: Cloudflare sets its own Message-ID) and moves a
  `Reply-To` header to the `replyTo` field. Threading headers (`In-Reply-To`, `References`), list headers
  (`List-Unsubscribe`) and any `X-` header pass. Anything else is passed on too, so a header Cloudflare refuses is a
  visible error and not a silent drop.
- **No tags.** `tags` on the send input is ignored.
- **A refusal has a code.** The binding throws (`E_SENDER_DOMAIN_NOT_AVAILABLE`, `E_RECIPIENT_SUPPRESSED`,
  `E_DAILY_LIMIT_EXCEEDED`, ...); the mailer reports it as `{ success: false, error: '<code>: <message>' }` like every
  other provider's.
- **Bounces and complaints arrive on a queue**, not a webhook. `@ottabase/postmaster` reads them.
- **Local development** logs the mail instead of sending it (`wrangler dev` simulates the binding).

## AWS SES

Use AWS SES HTTP API (works in Cloudflare Workers):

```ts
import { createSESMailer } from '@ottabase/email/providers/ses';
import { sendTemplatedEmail } from '@ottabase/email/mailer';

const mailer = createSESMailer({
    accessKeyId: env.AWS_ACCESS_KEY_ID,
    secretAccessKey: env.AWS_SECRET_ACCESS_KEY,
    region: 'us-east-1', // optional, defaults to us-east-1
});

await sendTemplatedEmail(mailer, {
    from: 'noreply@example.com',
    to: 'user@example.com',
    template: 'default',
    subject: 'Welcome',
    variables: { name: 'User' },
    content: {
        header: 'Welcome',
        body: '<p>Hello {{name}}!</p>',
    },
});
```

**Setup:**

1. Create AWS IAM user with `ses:SendEmail` permission
2. Add credentials to your Cloudflare Worker environment:
    - `AWS_ACCESS_KEY_ID`
    - `AWS_SECRET_ACCESS_KEY`
    - `AWS_REGION` (optional, defaults to us-east-1)
3. Verify your sending domain/email in SES console

**Note:** SES uses HTTP API (not SMTP), so it works perfectly in Cloudflare Workers without any Node.js dependencies.
Requests go to the SES v2 `SendEmail` endpoint (`POST /v2/email/outbound-emails`, SigV4-signed); `headers` on the send
input become real email headers (`Content.Simple.Headers`), not SES `EmailTags`.

## Nodemailer (SMTP)

Use SMTP in Node environments:

```ts
import { createNodemailerMailer } from '@ottabase/email/providers/nodemailer';
import { sendTemplatedEmail } from '@ottabase/email/mailer';

const mailer = createNodemailerMailer({
    server: 'smtp://localhost:2525',
});

await sendTemplatedEmail(mailer, {
    from: 'Local <hello@local.test>',
    to: 'test@example.com',
    template: 'default',
    subject: 'SMTP test',
    variables: { name: 'Local' },
    content: {
        header: 'SMTP delivery',
        body: '<p>Sent via local SMTP.</p>',
    },
});
```

## Dev Email Trap

Use the built-in dev trap to capture emails in KV during local development without forwarding them to a real SMTP or API
provider.

```ts
import { createDevEmailTrapMailer, createKvEmailTrapStore } from '@ottabase/email/providers/dev-trap';

const store = createKvEmailTrapStore(env.OBCF_KV, {
    prefix: 'dev-email-trap:',
    maxEntries: 50,
});

const mailer = createDevEmailTrapMailer({ store });

await mailer.send({
    from: 'noreply@example.com',
    to: 'user@example.com',
    subject: 'Local sign-in link',
    html: '<p>Use this magic link in local development.</p>',
});
```

The captured messages include subject, recipients, rendered HTML/text, and a short preview so an admin UI can list and
inspect them.
