import { type ComponentProps, memo } from "react";
import BlogSection from "../components/BlogSection";
import HomeCredentials from "../components/HomeCredentials";
import HomeCtaBand from "../components/HomeCtaBand";
import SEO from "../components/SEO";
import Experience from "../homepage/Experience";
import FirstScreen from "../homepage/FirstScreen";
import Layers from "../homepage/Layers";
import Loop from "../homepage/Loop";
import Worlds from "../homepage/Worlds";
import { useTranslation } from "../i18n/useTranslation";

interface HomePageProps extends ComponentProps<typeof FirstScreen> {
	onWorldsLiveChange: (live: boolean) => void;
	onHold: (held: boolean) => void;
	loopSeen: boolean;
	onLoopSeen: (seen: boolean) => void;
}

const HomePage = ({ onWorldsLiveChange, onHold, loopSeen, onLoopSeen, ...tower }: HomePageProps) => {
	const { t } = useTranslation();
	return (
		<>
			<SEO description={t.seo.pages.home.description} />
			<FirstScreen {...tower} />
			<Experience />
			<Worlds paused={tower.paused} held={tower.held} onLiveChange={onWorldsLiveChange} onHold={onHold} />
			<Loop seen={loopSeen} paused={tower.paused} onSeen={onLoopSeen} />
			<Layers />
			<HomeCredentials />
			<BlogSection />
			<HomeCtaBand />
		</>
	);
};

export default memo(HomePage);
