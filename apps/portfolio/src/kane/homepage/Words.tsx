const TOGETHER =
	/(→|3-Way Matching|multi-client|1M\+ \S+|Ho Chi Minh City|TP\. Hồ Chí Minh|Architect – Associate|hằng ngày|mở rộng)/;

const Words = ({ text }: { text: string }) =>
	text.split(TOGETHER).map((part, i) =>
		i % 2 ? (
			<span key={i} className={part === "→" ? "hm-to" : "hm-nb"}>
				{part}
			</span>
		) : (
			part
		),
	);

export default Words;
