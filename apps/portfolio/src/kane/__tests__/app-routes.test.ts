import { router } from '@/router';
import { expect, it } from 'vitest';
import { isAppRoute } from '../../../worker/lib/app-routes';

const paths = Object.keys(router.routesByPath).sort();

it("app-routes.json lists the route tree's paths", async () => {
    await expect(`${JSON.stringify(paths, null, 4)}\n`).toMatchFileSnapshot('../../../worker/lib/app-routes.json');
});

it('isAppRoute matches the paths the router matches, and no other', () => {
    const routed = (pathname: string) => !router.matchRoutes(pathname, {}).some((match) => match.globalNotFound);
    const samples = paths.flatMap((path) => {
        const sample = path.replace(/\$[^/]*/g, 'x');
        if (sample === '/') return [sample];
        return [sample, sample.toUpperCase(), `${sample}/x`, `${sample}x`, sample.replace(/\/[^/]*$/, '') || '/'];
    });
    const others = ['/contact', '/about', '/404', '/app', '/no-such-page', '/blog/x/y/z', '/admin/x/y/z/w', '//admin'];
    for (const pathname of [...samples, ...others]) expect(isAppRoute(pathname), pathname).toBe(routed(pathname));
});
