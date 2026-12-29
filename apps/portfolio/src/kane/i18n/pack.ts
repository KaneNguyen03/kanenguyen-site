import type { BlogPost } from "../types/blog";
import type { PortfolioData } from "../types/portfolio";
import type { Strings } from "./strings";

interface VietnamesePack {
	strings: Strings;
	portfolio: PortfolioData;
	posts?: BlogPost[];
}

let pack: VietnamesePack | undefined;

export const vietnamesePack = () => pack;

export const addVietnamesePack = (next: VietnamesePack) => {
	pack = next;
};
