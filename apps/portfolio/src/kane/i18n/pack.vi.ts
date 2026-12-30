import { blogPostsVi } from "../data/blog.vi";
import { portfolioDataVi } from "../data/portfolio.vi";
import { addVietnamesePack } from "./pack";
import { vi } from "./strings.vi";

addVietnamesePack({ strings: vi, portfolio: portfolioDataVi, posts: blogPostsVi });
