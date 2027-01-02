import { useEffect, useRef, useState } from "react";
import { whenIdleAfterLoad } from "../components/stack/StackScene";

export function useNear<T extends Element>() {
	const ref = useRef<T>(null);
	const [near, setNear] = useState(false);
	useEffect(() => {
		let cancelSchedule = () => {};
		const watch = new IntersectionObserver(
			(entries) => {
				if (!entries.some((entry) => entry.isIntersecting)) return;
				watch.disconnect();
				cancelSchedule = whenIdleAfterLoad(() => setNear(true));
			},
			{ rootMargin: "100% 0px" },
		);
		if (ref.current) watch.observe(ref.current);
		return () => {
			watch.disconnect();
			cancelSchedule();
		};
	}, []);
	return [ref, near] as const;
}
