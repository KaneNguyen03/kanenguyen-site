import packUrl from "../i18n/pack.vi?worker&url";

export function createPackLoader(request: (address: string) => Promise<unknown>) {
	let asked: Promise<unknown> | undefined;
	let failed = false;
	let tries = 0;
	return (again = false) => {
		if (!asked || (again && failed)) {
			tries++;
			failed = false;
			asked = request(tries > 1 ? `${packUrl}?try=${tries}` : packUrl);
			asked.catch(() => {
				failed = true;
			});
		}
		return asked;
	};
}

export const loadVietnamese = createPackLoader((address) => import(/* @vite-ignore */ address));
