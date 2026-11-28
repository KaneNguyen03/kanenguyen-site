import type { ReactNode } from 'react';
import { pickEmailProvider } from '@ottabase/email/streams';
import type { ProviderEnv } from '../providers';

/**
 * A configured social sign-in provider. Declared here, not next to the button component, so
 * this dependency-free `./config` subpath never pulls UI code into backend/edge type-checks.
 */
export interface SocialProvider {
    id: string;
    name: string;
    icon?: ReactNode;
}

/**
 * Provider display configuration
 */
const PROVIDER_CONFIG: Record<string, { name: string; order: number }> = {
    google: { name: 'Google', order: 1 },
    github: { name: 'GitHub', order: 2 },
    discord: { name: 'Discord', order: 3 },
    'azure-ad': { name: 'Microsoft', order: 4 },
    auth0: { name: 'Auth0', order: 5 },
};

/**
 * Auto-detect configured social providers from environment variables
 *
 * @param env - Environment variables
 * @returns Array of social providers that are configured
 *
 * @example
 * ```typescript
 * import { getConfiguredSocialProviders } from "@ottabase/auth/config";
 *
 * const providers = getConfiguredSocialProviders(process.env);
 * // Returns providers that have credentials configured
 * ```
 */
export function getConfiguredSocialProviders(env: ProviderEnv): SocialProvider[] {
    const providers: SocialProvider[] = [];

    // Google
    if (env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) {
        providers.push({
            id: 'google',
            name: PROVIDER_CONFIG.google.name,
        });
    }

    // GitHub
    if (env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET) {
        providers.push({
            id: 'github',
            name: PROVIDER_CONFIG.github.name,
        });
    }

    // Discord
    if (env.DISCORD_CLIENT_ID && env.DISCORD_CLIENT_SECRET) {
        providers.push({
            id: 'discord',
            name: PROVIDER_CONFIG.discord.name,
        });
    }

    // Azure AD
    if (env.AZURE_AD_CLIENT_ID && env.AZURE_AD_CLIENT_SECRET && env.AZURE_AD_TENANT_ID) {
        providers.push({
            id: 'azure-ad',
            name: PROVIDER_CONFIG['azure-ad'].name,
        });
    }

    // Auth0
    if (env.AUTH0_CLIENT_ID && env.AUTH0_CLIENT_SECRET && env.AUTH0_ISSUER) {
        providers.push({
            id: 'auth0',
            name: PROVIDER_CONFIG.auth0.name,
        });
    }

    // Sort by configured order
    return providers.sort((a, b) => {
        const orderA = PROVIDER_CONFIG[a.id]?.order ?? 999;
        const orderB = PROVIDER_CONFIG[b.id]?.order ?? 999;
        return orderA - orderB;
    });
}

/**
 * Check if credentials provider is configured
 * Always returns true since credentials don't require env vars,
 * but validation logic should be provided by the app
 *
 * @returns true
 */
export function isCredentialsConfigured(env?: ProviderEnv): boolean {
    const raw = (env as any)?.AUTH_DISABLE_CREDENTIALS;
    if (typeof raw === 'string') {
        const value = raw.toLowerCase();
        if (value === 'true' || value === '1' || value === 'yes') {
            return false;
        }
    }
    if (raw === true) {
        return false;
    }
    return true; // Credentials don't require env vars unless explicitly disabled
}

/**
 * Whether a mail provider can send sign-in links: any provider that carries transactional mail
 * (the dev trap, Cloudflare Email Service, SMTP, SES or Resend). The rule is `pickEmailProvider`
 * in `@ottabase/email/streams`, the same one the mailer itself follows.
 *
 * @example
 * ```typescript
 * import { isEmailProviderConfigured } from "@ottabase/auth/config";
 *
 * const showMagicLink = isEmailProviderConfigured(env);
 * ```
 */
export function isEmailProviderConfigured(env: ProviderEnv): boolean {
    return pickEmailProvider(env).provider !== null;
}

/**
 * Get login configuration based on environment variables
 *
 * @param env - Environment variables
 * @returns Configuration object for login components
 *
 * @example
 * ```typescript
 * import { getLoginConfig } from "@ottabase/auth/config";
 *
 * const config = getLoginConfig(process.env);
 *
 * <LoginForm
 *   socialProviders={config.socialProviders}
 *   showCredentials={config.showCredentials}
 *   showMagicLink={config.showMagicLink}
 *   // ... other props
 * />
 * ```
 */
export interface LoginConfig {
    socialProviders: SocialProvider[];
    showCredentials: boolean;
    showMagicLink: boolean;
    hasSocialProviders: boolean;
    hasEmailProvider: boolean;
    /**
     * The app can do passkeys at its address (a domain over https, or localhost). Set by the
     * `/api/auth/config` route, which knows the address; `getLoginConfig` alone leaves it unset.
     */
    passkeys?: boolean;
    /** `AUTH_SECRET` is set. Set by the `/api/auth/config` route, for the dev warning. */
    authSecretConfigured?: boolean;
}

export function getLoginConfig(env: ProviderEnv): LoginConfig {
    return {
        socialProviders: getConfiguredSocialProviders(env),
        showCredentials: isCredentialsConfigured(env),
        showMagicLink: isEmailProviderConfigured(env),
        hasSocialProviders: getConfiguredSocialProviders(env).length > 0,
        hasEmailProvider: isEmailProviderConfigured(env),
    };
}
