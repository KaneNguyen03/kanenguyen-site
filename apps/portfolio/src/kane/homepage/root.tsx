import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/archivo/wdth.css";
import "./archivo.css";
import { whenIdleAfterLoad } from "../components/stack/StackScene";
import { LanguageProvider, readStoredLanguage } from "../contexts/LanguageContext";
import { ThemeProvider } from "../contexts/ThemeContext";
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
		<ThemeProvider>
			<LanguageProvider loadVietnamese={loadVietnamese}>
				<a href="#main" className="hm-skip" lang="en">
					Skip to content
				</a>
				<Bar live={live || worldsLive || loopSeen} paused={paused} onPause={() => setPaused(!paused)} />
				<main id="main" tabIndex={-1}>
					<HomePage
						live={live}
						paused={paused}
						held={held}
						loopSeen={loopSeen}
						onLiveChange={setLive}
						onWorldsLiveChange={setWorldsLive}
						onHold={setHeld}
						onLoopSeen={setLoopSeen}
					/>
				</main>
				<End />
			</LanguageProvider>
		</ThemeProvider>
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
