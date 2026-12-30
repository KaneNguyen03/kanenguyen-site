import { Moon, Sun } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import cvFile from "../assets/Kane_Nguyen_CV.pdf";
import { useLanguage } from "../contexts/LanguageContext";
import { useTheme } from "../contexts/ThemeContext";
import { usePrefersReducedMotion } from "../components/stack/StackScene";
import { useTranslation } from "../i18n/useTranslation";

interface BarProps {
	live: boolean;
	paused: boolean;
	onPause: () => void;
}

const Bar = ({ live, paused, onPause }: BarProps) => {
	const { t } = useTranslation();
	const { theme, toggleTheme } = useTheme();
	const { language, setLanguage } = useLanguage();
	const reduceMotion = usePrefersReducedMotion();
	const [over, setOver] = useState("first");
	const [open, setOpen] = useState(false);
	const menu = useRef<HTMLElement>(null);
	const button = useRef<HTMLButtonElement>(null);

	useEffect(() => {
		const read = () => {
			const section = document.querySelector<HTMLElement>(".hm-worlds");
			const box = section?.getBoundingClientRect();
			const end = section?.dataset.pinned === "true" ? window.innerHeight - 24 : 32;
			if (box && box.top <= 32 && box.bottom > end) setOver("stage");
			else setOver(window.scrollY > 8 ? "page" : "first");
		};
		read();
		window.addEventListener("scroll", read, { passive: true });
		window.addEventListener("resize", read);
		return () => {
			window.removeEventListener("scroll", read);
			window.removeEventListener("resize", read);
		};
	}, []);

	useEffect(() => {
		if (!open) return;
		menu.current?.querySelector("a")?.focus();
		const onKeyDown = (e: KeyboardEvent) => {
			if (e.key !== "Escape") return;
			setOpen(false);
			button.current?.focus();
		};
		const onOutside = (e: Event) => {
			if (!menu.current?.contains(e.target as Node) && !button.current?.contains(e.target as Node)) setOpen(false);
		};
		document.addEventListener("keydown", onKeyDown);
		document.addEventListener("pointerdown", onOutside);
		document.addEventListener("focusin", onOutside);
		return () => {
			document.removeEventListener("keydown", onKeyDown);
			document.removeEventListener("pointerdown", onOutside);
			document.removeEventListener("focusin", onOutside);
		};
	}, [open]);

	const links = [
		["#record-title", t.nav.experience],
		["#work-title", t.nav.projects],
		["#ship-title", t.home.shipEyebrow],
		["#stack-title", t.home.stackEyebrow],
		["#credentials-title", t.home.credentialsEyebrow],
		["#writing-title", t.home.writingEyebrow],
		["#cta-title", t.nav.contact],
	];

	return (
		<header className="hm hm-bar" data-over={over}>
			<a className="hm-who" href="#main">
				Kane Nguyen
			</a>
			<nav ref={menu} id="hm-menu" className="hm-nav" aria-label={t.common.menu} data-open={open}>
				{links.map(([href, label]) => (
					<a key={href} href={href} onClick={() => setOpen(false)}>
						{label}
					</a>
				))}
			</nav>
			<div className="hm-tongue" role="group" aria-label="Language" lang="en">
				{(["en", "vi"] as const).map((lang) => (
					<button key={lang} type="button" aria-pressed={language === lang} onClick={() => setLanguage(lang)}>
						{lang.toUpperCase()}
					</button>
				))}
			</div>
			<div className="hm-knobs">
				{!reduceMotion && (
					<button
						type="button"
						className={live ? undefined : "hm-waits"}
						aria-label={paused ? t.home.playMotion : t.home.pauseMotion}
						onClick={onPause}
					>
						<svg viewBox="0 0 24 24" aria-hidden="true">
							<path d={paused ? "M8 5.5v13l10-6.5z" : "M9 6v12M15 6v12"} />
						</svg>
					</button>
				)}
				<button
					type="button"
					aria-label={theme === "light" ? t.common.switchToDark : t.common.switchToLight}
					onClick={toggleTheme}
				>
					{theme === "light" ? <Moon aria-hidden="true" /> : <Sun aria-hidden="true" />}
				</button>
			</div>
			<a className="hm-cv" href={cvFile} download="Kane_Nguyen_CV.pdf" aria-label={t.heroSection.downloadCv}>
				CV
			</a>
			<button
				ref={button}
				type="button"
				className="hm-more"
				aria-expanded={open}
				aria-controls="hm-menu"
				onClick={() => setOpen(!open)}
			>
				{t.common.menu}
			</button>
		</header>
	);
};

export default Bar;
