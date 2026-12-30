import { useLanguage } from "../contexts/LanguageContext";
import { vietnamesePack } from "./pack";
import { en } from "./strings";

export const useTranslation = () => {
	const { language } = useLanguage();
	return { t: (language === "vi" && vietnamesePack()?.strings) || en, language };
};
