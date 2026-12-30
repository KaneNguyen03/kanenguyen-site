import { type ComponentProps, memo } from "react";
import BlogSection from "../components/BlogSection";
import HomeCredentials from "../components/HomeCredentials";
import HomeCtaBand from "../components/HomeCtaBand";
import HomeImpactStats from "../components/HomeImpactStats";
import HomeShipLoop from "../components/HomeShipLoop";
import SEO from "../components/SEO";
import TechStack from "../components/TechStack";
import FirstScreen from "../homepage/FirstScreen";
import Worlds from "../homepage/Worlds";
import { useTranslation } from "../i18n/useTranslation";

const HomePage = (scene: ComponentProps<typeof FirstScreen>) => {
	const { t } = useTranslation();
	return (
		<>
			<SEO description={t.seo.pages.home.description} />
			<FirstScreen {...scene} />
			<HomeImpactStats />
			<Worlds />
			<HomeShipLoop />
			<TechStack />
			<HomeCredentials />
			<BlogSection />
			<HomeCtaBand />
		</>
	);
};

export default memo(HomePage);
