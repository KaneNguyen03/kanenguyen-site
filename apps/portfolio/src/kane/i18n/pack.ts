import type { BlogPost } from "../types/blog";
import type { PortfolioData } from "../types/portfolio";
import type { Strings } from "./strings";

interface VietnamesePack {
	strings: Strings;
	portfolio: PortfolioData;
	posts?: BlogPost[];
}

const page = globalThis as typeof globalThis & { vietnamesePack?: VietnamesePack };

export const vietnamesePack = () => page.vietnamesePack;

export const addVietnamesePack = (pack: VietnamesePack) => {
	page.vietnamesePack = pack;
};
