import { router } from '@/router';
import { expect, it } from 'vitest';

const paths = Object.keys(router.routesByPath).sort();

it("app-routes.json lists the route tree's paths", async () => {
    await expect(`${JSON.stringify(paths, null, 4)}\n`).toMatchFileSnapshot('../../../worker/lib/app-routes.json');
});
