import paths from './app-routes.json';

const escape = (segment: string) => segment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const patterns = paths.map((path) => {
    const segments = path.split('/').slice(1);
    const body = segments
        .map((segment) => (segment === '$' ? '(?:/.*)?' : segment.startsWith('$') ? '/[^/]+' : `/${escape(segment)}`))
        .join('');
    return new RegExp(`^${body}$`, 'i');
});

export function isAppRoute(pathname: string): boolean {
    return patterns.some((pattern) => pattern.test(pathname));
}
