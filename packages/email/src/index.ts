// `./resolve` (resolveMailer) is deliberately NOT re-exported here: it holds the lazy import of the
// Node-only SMTP provider, and this root is imported by browser code (template lists, previews).
// Server code imports it from `@ottabase/email/resolve`.
export * from './mailer';
export * from './providers/cloudflare';
export * from './providers/dev-trap';
export * from './providers/resend';
export * from './providers/ses';
export * from './render';
export * from './streams';
export * from './templates';
export * from './types';
