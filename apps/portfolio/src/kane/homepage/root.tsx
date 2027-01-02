import { MotionConfig } from "framer-motion";
import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "../fonts";
import "@fontsource-variable/archivo/wdth.css";
import "./archivo.css";
import { whenIdleAfterLoad } from "../components/stack/StackScene";
import { LanguageProvider, readStoredLanguage } from "../contexts/LanguageContext";
import { ThemeProvider } from "../contexts/ThemeContext";
import "../index.css";
import HomePage from "../pages/HomePage";
import Bar from "./Bar";
import { End } from "./Contact";
import "./home.css";
import "./worlds.css";
import "./experience.css";
import "./loop.css";
import "./closing.css";
import { loadVietnamese } from "./loadVietnamese";

const Home = () => {
	const [live, setLive] = useState(false);
	const [worldsLive, setWorldsLive] = useState(false);
	const [paused, setPaused] = useState(false);
	const [loopSeen, setLoopSeen] = useState(false);
	const [held, setHeld] = useState(false);

	useEffect(() => whenIdleAfterLoad(() => loadVietnamese().catch(() => {})), []);

	return (
		<MotionConfig reducedMotion="user">
			<ThemeProvider>
				<LanguageProvider loadVietnamese={loadVietnamese}>
					<div className="flex min-h-screen flex-col">
						<a href="#main" className="hm-skip" lang="en">
							Skip to content
						</a>
						<Bar live={live || worldsLive || loopSeen} paused={paused} onPause={() => setPaused(!paused)} />
						<main id="main" tabIndex={-1} className="flex flex-1 flex-col outline-none">
							<div className="flex-1">
								<HomePage
									live={live}
									paused={paused}
									held={held}
									onLiveChange={setLive}
									onWorldsLiveChange={setWorldsLive}
									onHold={setHeld}
									loopSeen={loopSeen}
									onLoopSeen={setLoopSeen}
								/>
							</div>
						</main>
						<End />
						<div className="grain" aria-hidden="true" />
					</div>
				</LanguageProvider>
			</ThemeProvider>
		</MotionConfig>
	);
};

const LONGEST_WAIT_MS = 2000;

export async function mountHome() {
	if (readStoredLanguage() === "vi")
		await Promise.race([
			loadVietnamese().catch(() => {}),
			new Promise((resolve) => setTimeout(resolve, LONGEST_WAIT_MS)),
		]);
	createRoot(document.getElementById("root")!).render(
		<StrictMode>
			<Home />
		</StrictMode>,
	);
}
