import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useLayoutEffect,
	useMemo,
	useReducer,
	useState,
} from "react";
import { vietnamesePack } from "../i18n/pack";

export type Language = "en" | "vi";

interface LanguageContextType {
	language: Language;
	setLanguage: (lang: Language) => void;
	toggleLanguage: () => void;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

let localStorageAvailable: boolean | null = null;

const canUseLocalStorage = (): boolean => {
	if (typeof window === "undefined") return false;
	if (localStorageAvailable !== null) return localStorageAvailable;

	try {
		const testKey = "__portfolio_language_test__";
		window.localStorage.setItem(testKey, "1");
		window.localStorage.removeItem(testKey);
		localStorageAvailable = true;
	} catch {
		localStorageAvailable = false;
	}

	return localStorageAvailable;
};

export const readStoredLanguage = (): Language | null => {
	if (!canUseLocalStorage()) return null;
	try {
		const savedLanguage = window.localStorage.getItem("language");
		if (savedLanguage === "en" || savedLanguage === "vi") return savedLanguage;
		return null;
	} catch {
		localStorageAvailable = false;
		return null;
	}
};

const writeStoredLanguage = (language: Language) => {
	if (!canUseLocalStorage()) return;
	try {
		window.localStorage.setItem("language", language);
	} catch {
		localStorageAvailable = false;
	}
};

export const LanguageProvider: React.FC<{
	children: React.ReactNode;
	loadVietnamese?: (again?: boolean) => Promise<unknown>;
}> = ({ children, loadVietnamese }) => {
	const [choice, setChoice] = useState<Language>(() => {
		if (typeof window !== "undefined") {
			const storedLanguage = readStoredLanguage();
			if (storedLanguage) return storedLanguage;
		}
		// Default to English for first-time visitors — no navigator.language
		// or matchMedia fallback, per explicit product decision.
		return "en";
	});

	const [, refresh] = useReducer((count: number) => count + 1, 0);
	const language = choice === "vi" && !vietnamesePack() ? "en" : choice;

	useLayoutEffect(() => {
		document.documentElement.lang = language;
		writeStoredLanguage(choice);
	}, [language, choice]);

	const askForVietnamese = useCallback(
		(again: boolean) => {
			if (!vietnamesePack()) loadVietnamese?.(again).then(refresh, () => {});
		},
		[loadVietnamese],
	);

	const setLanguage = useCallback(
		(lang: Language) => {
			setChoice(lang);
			refresh();
			if (lang === "vi") askForVietnamese(true);
		},
		[askForVietnamese],
	);

	useEffect(() => {
		if (readStoredLanguage() !== "vi") return;
		refresh();
		askForVietnamese(false);
	}, [askForVietnamese]);

	const toggleLanguage = useCallback(
		() => setLanguage(language === "en" ? "vi" : "en"),
		[language, setLanguage],
	);

	const value = useMemo(
		() => ({ language, setLanguage, toggleLanguage }),
		[language, setLanguage, toggleLanguage],
	);

	return (
		<LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
	);
};

export const useLanguage = () => {
	const context = useContext(LanguageContext);
	if (!context) {
		throw new Error("useLanguage must be used within a LanguageProvider");
	}
	return context;
};
