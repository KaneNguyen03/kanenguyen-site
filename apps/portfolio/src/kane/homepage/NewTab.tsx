import { useTranslation } from "../i18n/useTranslation";

const NewTab = () => {
	const { t } = useTranslation();
	return <span className="hm-sr"> ({t.common.opensInNewTab})</span>;
};

export default NewTab;
