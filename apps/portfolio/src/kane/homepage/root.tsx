import { MotionConfig } from "framer-motion";
import { StrictMode, useEffect } from "react";
import { createRoot } from "react-dom/client";
import "../fonts";
import "@fontsource-variable/archivo/wdth.css";
import "./archivo.css";
import Footer from "../components/Footer";
import Header from "../components/Header";
import { whenIdleAfterLoad } from "../components/stack/StackScene";
import { LanguageProvider } from "../contexts/LanguageContext";
import { ThemeProvider } from "../contexts/ThemeContext";
import "../index.css";
import HomePage from "../pages/HomePage";

const loadVietnamese = () => import("../i18n/pack.vi");

const Home = () => {
	useEffect(() => whenIdleAfterLoad(() => loadVietnamese().catch(() => {})), []);

	return (
		<MotionConfig reducedMotion="user">
			<ThemeProvider>
				<LanguageProvider loadVietnamese={loadVietnamese}>
					<div className="flex min-h-screen flex-col">
						<a
							href="#main"
							className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-paper"
						>
							Skip to content
						</a>
						<Header />
						<main id="main" tabIndex={-1} className="flex flex-1 flex-col outline-none">
							<div className="flex-1">
								<HomePage />
							</div>
						</main>
						<Footer />
						<div className="grain" aria-hidden="true" />
					</div>
				</LanguageProvider>
			</ThemeProvider>
		</MotionConfig>
	);
};

export const mountHome = () =>
	createRoot(document.getElementById("root")!).render(
		<StrictMode>
			<Home />
		</StrictMode>,
	);
