import { type ComponentProps, memo } from "react";
import BlogSection from "../components/BlogSection";
import HomeCredentials from "../components/HomeCredentials";
import HomeCtaBand from "../components/HomeCtaBand";
import HomeShipLoop from "../components/HomeShipLoop";
import SEO from "../components/SEO";
import TechStack from "../components/TechStack";
import Experience from "../homepage/Experience";
import FirstScreen from "../homepage/FirstScreen";
import Worlds from "../homepage/Worlds";
import { useTranslation } from "../i18n/useTranslation";

interface HomePageProps extends ComponentProps<typeof FirstScreen> {
	onWorldsLiveChange: (live: boolean) => void;
	onHold: (held: boolean) => void;
}

const HomePage = ({ onWorldsLiveChange, onHold, ...tower }: HomePageProps) => {
	const { t } = useTranslation();
	return (
		<>
			<SEO description={t.seo.pages.home.description} />
			<FirstScreen {...tower} />
			<Experience />
			<Worlds paused={tower.paused} held={tower.held} onLiveChange={onWorldsLiveChange} onHold={onHold} />
			<HomeShipLoop />
			<TechStack />
			<HomeCredentials />
			<BlogSection />
			<HomeCtaBand />
		</>
	);
};

export default memo(HomePage);
