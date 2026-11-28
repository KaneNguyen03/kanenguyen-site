// ============================================================
// @ottabase/auth - Providers (public entry point)
// ============================================================
//
// OAuth provider presets (Google, GitHub, Discord, Azure AD, Auth0) and the
// magic-link sender, which mails through the app's transactional provider.
//
// ============================================================

export {
    autoConfigureProviders,
    createAuth0Provider,
    createAzureAdProvider,
    createDiscordProvider,
    createGitHubProvider,
    createGoogleProvider,
    getConfiguredProvider,
} from './providers/presets';

export {
    isDevEmailTrapConfigured,
    resolveMagicLinkSender,
    type MagicLinkSender,
    type MagicLinkSendParams,
    type MagicLinkTemplateOptions,
} from './providers/email';

export type {
    OAuthProfile,
    OAuthProviderConfig,
    OAuthTokenResponse,
    ProviderEnv,
    ProviderOptions,
} from './providers/types';
