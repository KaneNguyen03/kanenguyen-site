import type { StackLayer } from "../components/stack/types";
import { useNear } from "./useNear";

const Plate = ({ of }: { of: StackLayer | "all" }) => {
	const [ref, near] = useNear<HTMLElement>();
	return <i ref={ref} className="hm-plate" aria-hidden="true" data-plate={of} data-near={near} />;
};

export default Plate;
