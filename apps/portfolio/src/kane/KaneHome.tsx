import { MotionConfig } from 'framer-motion';
import Header from './components/Header';
import HeroSection from './components/HeroSection';
import HomeImpactStats from './components/HomeImpactStats';
import { LanguageProvider } from './contexts/LanguageContext';
import { ThemeProvider } from './contexts/ThemeContext';
import './index.css';

export function KaneHome() {
    return (
        <MotionConfig reducedMotion="user">
            <ThemeProvider>
                <LanguageProvider>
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
                                <HeroSection />
                                <HomeImpactStats />
                            </div>
                        </main>
                        <div className="grain" aria-hidden="true" />
                    </div>
                </LanguageProvider>
            </ThemeProvider>
        </MotionConfig>
    );
}
