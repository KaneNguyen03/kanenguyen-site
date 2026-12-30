import { useLanguage } from "../contexts/LanguageContext";
import { vietnamesePack } from "../i18n/pack";
import type { PortfolioData } from "../types/portfolio";
import { portfolioDataEn } from "./portfolio.en";

export const usePortfolioData = (): PortfolioData => {
	const { language } = useLanguage();
	return (language === "vi" && vietnamesePack()?.portfolio) || portfolioDataEn;
};
