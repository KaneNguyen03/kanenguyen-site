import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, Plugin } from 'vite';
import tsconfigPaths from 'vite-tsconfig-paths';
import { turnstileDev } from './vite.turnstile-dev';

// Resolve __dirname in ESM
const __dirname = path.dirname(fileURLToPath(import.meta.url));

// `/.well-known` carries the OAuth discovery documents (@ottabase/oauth-server) that MCP clients read.
const BYPASS_PATHS = ['/api', '/s/', '/__bootstrap__', '/.well-known'];

const KANE_PAGES = ['about', 'projects', 'experience', 'education', 'contact', '404', 'blog', 'blog-post'];

const kaneIconsDir = fs.realpathSync(path.resolve(__dirname, 'node_modules/lucide-react-kane'));

function kaneIcons(): Plugin {
    return {
        name: 'kane-icons',
        enforce: 'pre',
        resolveId(source, importer, options) {
            if (source !== 'lucide-react' || !importer?.includes('/src/kane/')) return null;
            return this.resolve('lucide-react-kane', importer, { ...options, skipSelf: true });
        },
    };
}

const SHARED_WITH_KANE = /^(react|react-dom|scheduler|clsx|tailwind-merge|highlight\.js|dompurify)(\/|$)/;

function kaneRenderer(): Plugin {
    return {
        name: 'kane-renderer',
        apply: 'build',
        enforce: 'pre',
        async resolveId(source, importer, options) {
            const own = importer?.endsWith('?kane');
            if (!own && !(source === '@ottabase/ottarenderer' && importer?.includes('/src/kane/'))) return null;
            if (source === '@ottabase/medialibrary/react') return '\0kane-media';
            if (SHARED_WITH_KANE.test(source)) return null;
            const resolved = await this.resolve(source, importer?.replace(/\?kane$/, ''), { ...options, skipSelf: true });
            return resolved && !resolved.id.startsWith('\0') ? { ...resolved, id: `${resolved.id}?kane` } : resolved;
        },
        load: (id) =>
            id === '\0kane-media'
                ? 'export const MediaPreview = () => null;\nexport const useMediaLightboxRegistration = () => ({ open() {}, isEnabled: false });'
                : null,
    };
}

function spaFallback(): Plugin {
    return {
        name: 'spa-fallback',
        configureServer(server) {
            server.middlewares.use((req, res, next) => {
                const url = req.url || '';
                // Bypass API, Bootstrap, and Redirect routes
                if (BYPASS_PATHS.some((p) => url.startsWith(p))) return next();
                // Strip query/fragment and check for a file extension
                const pathname = url.split(/[?#]/)[0];
                const isFile = pathname.includes('.');
                if (!isFile && req.headers.accept?.includes('text/html')) {
                    const blog = /^(\/vi)?\/blog(\/[^/]+)?$/.exec(pathname);
                    const page = blog ? (blog[2] ? 'blog-post' : 'blog') : pathname.slice(1);
                    req.url =
                        pathname === '/' ? '/index.html' : KANE_PAGES.includes(page) ? `/${page}.html` : '/app.html';
                }
                next();
            });
        },
    };
}

export default defineConfig(({ command }) => ({
    // Base URL – keep it relative for most deployments
    base: '/',
    define: { 'import.meta.env.VITE_SITE_URL': JSON.stringify('https://kanenguyen.com') },
    plugins: [
        kaneRenderer(),
        tsconfigPaths({
            projects: [path.resolve(__dirname, './tsconfig.json')],
            ignoreConfigErrors: true,
        }),
        // React plugin with SWC for fast transforms and automatic Fast Refresh
        react({
            // Enable the new JSX runtime and fast refresh
            jsxRuntime: 'automatic',
        }),
        kaneIcons(),
        spaFallback(),
        turnstileDev(__dirname),
    ],
    resolve: {
        alias: {
            '@': path.resolve(__dirname, './src'),
            '@ottabase/rbac/admin-guard': path.resolve(__dirname, '../../packages/rbac/src/admin-guard.ts'),
            '@ottabase/rbac/request-context': path.resolve(__dirname, '../../packages/rbac/src/request-context.ts'),
            // @ottabase/premium/react holds a React context (PremiumProvider / usePremiumClient), so it
            // must resolve to exactly ONE module in the browser bundle. tsconfig `paths` (above) send the
            // app's own files to source, but a workspace package compiled from its source (webhooks,
            // vault, every Pro package) is outside this tsconfig and resolves through the package's
            // `exports` to dist. The page then mounts the provider of one copy while the hooks read the
            // other's default context: `mounted` stays false and every premium query stays disabled,
            // which shows as empty pages with no error. Aliases apply to every importer.
            // Guard: src/__tests__/premium-single-instance.test.ts.
            '@ottabase/premium/react': path.resolve(__dirname, '../../packages/premium/src/react/index.ts'),
            // Same trap for @ottabase/ottaorm/client (OttaQueryProvider / useApiClient): @ottabase/forms,
            // compiled from its source, would read the dist copy's empty context and every form request
            // would throw "useApiClient must be used within an OttaQueryProvider configured with apiClient".
            '@ottabase/ottaorm/client': path.resolve(__dirname, '../../packages/ottaorm/src/client/index.ts'),
            // Stub @sentry/node in browser build so Vite never bundles it (it uses node:inspector).
            // Logger's SentryTransport will catch and try @sentry/browser or show optional warning.
            '@sentry/node': path.resolve(__dirname, './src/stubs/sentry-node-stub.ts'),
        },
    },
    optimizeDeps: {
        include: ['react/jsx-runtime', 'react/jsx-dev-runtime'],
        // Do not pre-bundle Sentry node; we alias it to a stub in browser
        exclude: ['@sentry/node'],
        esbuildOptions: {
            target: 'esnext',
        },
    },
    esbuild: {
        target: 'esnext',
        legalComments: 'none',
        treeShaking: true,
        // Drop console/debugger only in production build so logger demo works in dev
        ...(command === 'build' ? { drop: ['console', 'debugger'] as const } : {}),
    },
    logLevel: 'info',
    build: {
        outDir: 'dist',
        sourcemap: false,
        // Security‑focused minification
        minify: 'esbuild',
        cssMinify: true,
        cssTarget: 'esnext',
        target: 'esnext',
        // Smaller chunks improve caching and initial load
        chunkSizeWarningLimit: 1500,
        assetsInlineLimit: (file: string, content: Buffer) =>
            !/\.woff2?$/.test(file) && content.length < (file.includes('/src/kane/') ? 4 * 1024 : 96 * 1024),
        cssCodeSplit: true,
        // Enable module preload polyfill for better HTTP/2 performance
        modulePreload: { polyfill: true },
        commonjsOptions: { transformMixedEsModules: true },
        rollupOptions: {
            input: {
                index: path.resolve(__dirname, 'index.html'),
                app: path.resolve(__dirname, 'app.html'),
                ...Object.fromEntries(KANE_PAGES.map((page) => [page, path.resolve(__dirname, `${page}.html`)])),
            },
            output: {
                manualChunks(id: string) {
                    if (/node_modules\/@tanstack\/(react-query|react-query-devtools|react-router)\//.test(id)) return 'tanstack';
                    if (/\/node_modules\/(highlight\.js|dompurify)\//.test(id)) return 'highlight';
                    if (id.includes('/packages/ottaeditor/')) return 'ottaeditor';
                    if (/node_modules\/(react|react-dom|scheduler|clsx|tailwind-merge)\//.test(id)) return 'vendor';
                    if (id.includes('vite/preload-helper')) return 'vendor';
                    if (id.startsWith(kaneIconsDir)) return 'icons';
                    return undefined;
                },
            },
            onwarn(warning) {
                // Suppress ignored-bare-import warnings from @ottabase/* packages...
                if (warning.message.includes('ignored-bare-import')) return;
                console.warn(warning.message);
            },
        },
    },
    server: {
        host: '127.0.0.1',
        port: parseInt(process.env.PORT_FE || '3006'),
        strictPort: true,
        // Proxy API calls to the backend worker
        proxy: Object.fromEntries(
            BYPASS_PATHS.map((p) => [
                p,
                {
                    target: `http://127.0.0.1:${process.env.PORT_BE || 3007}`,
                    changeOrigin: true,
                    secure: false,
                    // The realtime demo upgrades /api/cloudflare/realtime/ws; without this the proxy drops it.
                    ws: true,
                },
            ]),
        ),
        // Allow dev server to read files from repo root (for docs markdown)
        fs: { strict: true, allow: ['../..'] },
    },
    preview: {
        port: 4173,
    },
}));
