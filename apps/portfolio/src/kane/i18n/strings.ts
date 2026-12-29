import type { StackLayer } from "../components/stack/types";
import type { Language } from "../contexts/LanguageContext";
import { vi } from "./strings.vi";

export interface Strings {
	nav: {
		home: string;
		about: string;
		projects: string;
		experience: string;
		education: string;
		blog: string;
		contact: string;
	};
	common: {
		readMore: string;
		viewArchitecture: string;
		liveDemo: string;
		sourceCode: string;
		technologies: string;
		keyContributions: string;
		noDemo: string;
		all: string;
		opensInNewTab: string;
		openMenu: string;
		switchToDark: string;
		switchToLight: string;
		playVideo: (title: string) => string;
		close: string;
		menu: string;
		subject: string;
	};
	home: {
		selectedWork: string;
		selectedWorkSubtitle: string;
		viewAllProjects: string;
		fullExperienceTimeline: string;
		techStackTitle: string;
		techStackSubtitle: string;
		technicalLabTitle: string;
		technicalLabSubtitle: string;
		noPostsWithTag: (tag: string) => string;
		credentialsEyebrow: string;
		credentialsTitle: string;
		credentialsSubtitle: string;
		viewAllCredentials: string;
		ctaEyebrow: string;
		ctaTitle: string;
		ctaBody: string;
		ctaPrimary: string;
		ctaSecondary: string;
		heroStatus: string;
		heroWhere: string;
		heroLead: string;
		heroSub: string;
		heroProof: Array<{ value: string; label: string }>;
		stackTitle: string;
		stackHint: string;
		stackHintStatic: string;
		stackLayers: Record<StackLayer, { label: string; tech: string; proof: string }>;
		sendRequest: string;
		pauseMotion: string;
		playMotion: string;
		motionTargetStack: string;
		impact: Array<{ value: string; label: string; source: string }>;
		shipEyebrow: string;
		shipTitle: string;
		shipSubtitle: string;
		shipSteps: Array<{ title: string; body: string }>;
		workEyebrow: string;
		builtWithAgents: string;
		playInBrowser: string;
		recordEyebrow: string;
		recordTitle: string;
		stackEyebrow: string;
		writingEyebrow: string;
		allPosts: string;
	};
	about: {
		eyebrow: string;
		title: string;
		sectionSkills: string;
		sectionAwards: string;
		statExperience: string;
		statStack: string;
		statBasedIn: string;
		statRole: string;
		roleValue: string;
		skillCategories: {
			languages: string;
			frontend: string;
			backend: string;
			databases: string;
			environment: string;
			tools: string;
			architecture: string;
		};
	};
	experience: {
		eyebrow: string;
		title: string;
		subtitle: string;
		clientsLabel: string;
		yearsCompaniesClients: (years: number | null, companies: number, clients: number) => string;
	};
	projects: {
		eyebrow: string;
		title: string;
		subtitle: string;
	};
	education: {
		eyebrow: string;
		title: string;
		subtitle: string;
		academicHeading: string;
		academicSubtitle: string;
		certificationsHeading: string;
		certificationsSubtitle: string;
		honorsHeading: string;
		honorsSubtitle: string;
		statDegrees: string;
		statCertifications: string;
		statHonors: string;
		verify: string;
		issuedBy: string;
		inProgress: string;
		certTypes: { certification: string; specialization: string; professional: string; course: string };
		featured: string;
	};
	contact: {
		eyebrow: string;
		title: string;
		subtitle: string;
		formName: string;
		formNamePlaceholder: string;
		formEmail: string;
		formMessage: string;
		formMessagePlaceholder: string;
		sendMessage: string;
		sending: string;
		contactInfoHeading: string;
		emailLabel: string;
		phoneLabel: string;
		locationLabel: string;
		successMailto: string;
		successSent: string;
		error: string;
	};
	blog: {
		overview: string;
		architectureOverview: string;
		implementation: string;
		results: string;
		backToLab: string;
		postNotFound: string;
		postNotFoundBody: string;
		backToHome: string;
		allPosts: string;
	};
	footer: {
		getInTouch: string;
		quickLinks: string;
		connect: string;
		madeWith: string;
		and: string;
		allRightsReserved: string;
	};
	seo: {
		defaultDescription: string;
		pages: Record<
			"home" | "about" | "projects" | "experience" | "education" | "blog" | "contact",
			{ title: string; description: string }
		>;
	};
	notFound: {
		title: string;
		body: string;
	};
	architectureModal: {
		technologies: string;
		keyContributions: string;
		liveDemo: string;
		sourceCode: string;
	};
	heroSection: {
		awsBadge: string;
		viewProjects: string;
		downloadCv: string;
	};
}

export const { en }: { en: Strings } = {
	en: {
		nav: {
			home: "Home",
			about: "About",
			projects: "Projects",
			experience: "Experience",
			education: "Education",
			blog: "Blog",
			contact: "Contact",
		},
		common: {
			readMore: "Read more",
			viewArchitecture: "View Architecture",
			liveDemo: "Live Demo",
			sourceCode: "Source Code",
			technologies: "Technologies",
			keyContributions: "Key Contributions",
			noDemo: "No Demo",
			all: "All",
			opensInNewTab: "opens in a new tab",
			openMenu: "Open navigation menu",
			switchToDark: "Switch to dark theme",
			switchToLight: "Switch to light theme",
			playVideo: (title) => `Play video: ${title}`,
			close: "Close",
			menu: "Menu",
			subject: "Subject",
		},
		home: {
			selectedWork: "Selected Work",
			selectedWorkSubtitle: "The enterprise e-invoice platform I worked on at Bizzi, then three products I built with a team of coding agents.",
			viewAllProjects: "View All Projects",
			fullExperienceTimeline: "Full Experience Timeline",
			techStackTitle: "Tech Stack",
			techStackSubtitle: "Technologies I work with daily",
			technicalLabTitle: "Technical Lab",
			technicalLabSubtitle: "Notes, deep dives, and architectural decisions",
			noPostsWithTag: (tag) => `No posts with tag #${tag}`,
			credentialsEyebrow: "Credentials",
			credentialsTitle: "Certifications",
			credentialsSubtitle: "AWS Certified Solutions Architect plus verified specializations from Coursera partner universities",
			viewAllCredentials: "View All Credentials",
			ctaEyebrow: "Open to senior fullstack roles",
			ctaTitle: "Let's build something that ships",
			ctaBody: "I'm available for senior fullstack roles, remote or in Ho Chi Minh City. If you're hiring or want to talk architecture, my inbox is open.",
			ctaPrimary: "Get in touch",
			ctaSecondary: "Email me",
			heroStatus: "Open to senior fullstack roles",
			heroWhere: "Ho Chi Minh City · Remote, GMT+7",
			heroLead:
				"Three years shipping production fintech and SaaS. At Bizzi I owned the invoice processing and validation services, architected the GraphQL layer behind multi-client integrations, and built the 3-Way Matching UI that AP teams use daily.",
			heroSub: "AI-driven delivery: I brief coding agents, an independent reviewer agent checks every change, and CI gates the merge.",
			heroProof: [
				{ value: "45 → 5 min", label: "report exports on 1M+ rows, rebuilt with streaming" },
				{ value: "4M+", label: "e-invoices a month on the platform I maintained and scaled" },
				{ value: "AWS SAA", label: "Certified Solutions Architect – Associate" },
			],
			stackTitle: "Explore the stack",
			stackHint: "Drag to turn it. Pick a layer to see what I shipped there, or send a request through it.",
			stackHintStatic: "Pick a layer to see what I shipped there.",
			stackLayers: {
				interface: {
					label: "Interface",
					tech: "React · Next.js · Angular · TypeScript",
					proof: "Built a React 18 + Canvas annotation workspace with sub-50 ms interaction on high-resolution blueprints (Axpara, Project Claritas).",
				},
				api: {
					label: "API",
					tech: "Node.js · NestJS · Fastify · GraphQL",
					proof: "Built the real-time chat and video backend for EveryTalk with NestJS, WebSockets and the Sendbird SDK (Cigro).",
				},
				data: {
					label: "Data",
					tech: "PostgreSQL · streaming · async jobs",
					proof: "Cut report exports on 1M+ record datasets from 45 minutes to 5 with database streaming and async chunked processing.",
				},
				cloud: {
					label: "Cloud",
					tech: "AWS · Docker · Cloudflare · CI/CD",
					proof: "AWS Certified Solutions Architect. Ran YOLO crack detection on AWS Lambda and Docker on EC2; Neon Arcade's online rooms run on Cloudflare Durable Objects.",
				},
			},
			sendRequest: "Send a request",
			pauseMotion: "Pause",
			playMotion: "Play",
			motionTargetStack: "the stack animation",
			impact: [
				{
					value: "45 → 5 min",
					label: "Report exports on 1M+ record datasets after I refactored the Report Service with database streaming and async chunked processing.",
					source: "Bizzi · Report Service",
				},
				{
					value: "4M+ / mo",
					label: "E-invoices through the AP platform I maintained and scaled for Masan Consumer, Wincommerce (WinMart), GS25 and KingFoodMart.",
					source: "Bizzi · B-eInvoice",
				},
				{
					value: "< 50 ms",
					label: "Interaction latency in the React 18 + Canvas annotation workspace I built for high-resolution blueprints.",
					source: "Axpara · Project Claritas",
				},
				{
					value: "+30%",
					label: "On-site engineer productivity once the manual defect-cataloguing bottleneck was gone.",
					source: "Axpara · Project Claritas",
				},
			],
			shipEyebrow: "How I work",
			shipTitle: "AI-driven delivery",
			shipSubtitle: "Every change goes around the same loop. Moon Rabbit Tea Garden and Neon Arcade were both built this way.",
			shipSteps: [
				{ title: "Brief", body: "I write the brief and its acceptance checks, one issue at a time." },
				{ title: "Build", body: "Each issue goes to a builder agent with the written brief. The builders run on different models." },
				{ title: "Review", body: "A separate Claude Opus agent reviews the pull request on its own checkout and posts a pass or fail with evidence." },
				{ title: "Gate", body: "Checks gate the merge. On Neon Arcade that is one check command: lint, a security scan, tests, a release build and a headless-browser check at four screen sizes." },
			],
			workEyebrow: "Selected work",
			builtWithAgents: "Built with coding agents",
			playInBrowser: "Play in browser",
			recordEyebrow: "Production record",
			recordTitle: "Three years of production systems",
			stackEyebrow: "Stack",
			writingEyebrow: "Writing",
			allPosts: "All posts",
		},
		about: {
			eyebrow: "Profile",
			title: "About Me",
			sectionSkills: "Professional Skills",
			sectionAwards: "Awards & Recognition",
			statExperience: "Experience",
			statStack: "Stack",
			statBasedIn: "Based in",
			statRole: "Role",
			roleValue: "Senior Fullstack, AI-driven",
			skillCategories: {
				languages: "Languages",
				frontend: "Frontend",
				backend: "Backend",
				databases: "Databases",
				environment: "Environment",
				tools: "Tools",
				architecture: "Architecture",
			},
		},
		experience: {
			eyebrow: "Career",
			title: "Experience",
			subtitle: "Professional journey and technical impact.",
			clientsLabel: "Clients:",
			yearsCompaniesClients: (years, companies, clients) =>
				`${years}+ years · ${companies} companies · ${clients} enterprise clients`,
		},
		projects: {
			eyebrow: "Portfolio",
			title: "Projects",
			subtitle: "A selection of my work across full-stack and backend development.",
		},
		education: {
			eyebrow: "Learning",
			title: "Education & Credentials",
			subtitle: "Formal degrees, verified certifications and academic honors.",
			academicHeading: "Academic",
			academicSubtitle: "Degrees and ongoing postgraduate study",
			certificationsHeading: "Certifications",
			certificationsSubtitle: "Industry certification and Coursera specializations, each verifiable via its credential link",
			honorsHeading: "Honors & Awards",
			honorsSubtitle: "Academic recognition and competitions",
			statDegrees: "Degrees",
			statCertifications: "Certifications",
			statHonors: "Honors",
			verify: "Verify credential",
			issuedBy: "Issued by",
			inProgress: "In progress",
			certTypes: {
				certification: "Industry Certification",
				specialization: "Specialization",
				professional: "Professional Certificate",
				course: "Course",
			},
			featured: "Featured",
		},
		contact: {
			eyebrow: "Contact",
			title: "Get in Touch",
			subtitle: "Let's connect and build something great.",
			formName: "Name",
			formNamePlaceholder: "Your Name",
			formEmail: "Email",
			formMessage: "Message",
			formMessagePlaceholder: "How can I help you?",
			sendMessage: "Send Message",
			sending: "Sending...",
			contactInfoHeading: "Contact Information",
			emailLabel: "Email",
			phoneLabel: "Phone",
			locationLabel: "Location",
			successMailto: "Email client opened!",
			successSent: "Message sent!",
			error: "Failed to send.",
		},
		blog: {
			overview: "Overview",
			architectureOverview: "System Architecture Overview",
			implementation: "Implementation",
			results: "Results",
			backToLab: "Back to Technical Lab",
			postNotFound: "Post not found",
			postNotFoundBody: "The post you're looking for doesn't exist or has been removed.",
			backToHome: "Back to Home",
			allPosts: "All Posts",
		},
		footer: {
			getInTouch: "Get In Touch",
			quickLinks: "Quick Links",
			connect: "Connect",
			madeWith: "Made with",
			and: "and React",
			allRightsReserved: "All rights reserved.",
		},
		seo: {
			defaultDescription:
				"Kha (Kane) Nguyen — Senior Fullstack Engineer, AI-driven, and AWS Certified Solutions Architect in Ho Chi Minh City. Three years of production fintech and SaaS with React, Node.js, GraphQL and PostgreSQL.",
			pages: {
				home: {
					title: "Home",
					description:
						"Kha (Kane) Nguyen — Senior Fullstack Engineer, AI-driven, in Ho Chi Minh City and remote. Production fintech and SaaS, AWS Certified Solutions Architect. Projects, experience, stack and writing.",
				},
				about: {
					title: "About",
					description:
						"About Kha (Kane) Nguyen: 3 years building fintech and SaaS products with Node.js, NestJS, GraphQL, React and AWS. Skills, awards and how I work.",
				},
				projects: {
					title: "Projects",
					description:
						"Fullstack and backend projects by Kha (Kane) Nguyen — enterprise e-invoicing at scale, games built with a team of coding agents, real-time messaging, IAP payments, AI crack detection and more.",
				},
				experience: {
					title: "Experience",
					description:
						"Professional experience of Kha (Kane) Nguyen — Software Engineer at Bizzi, Cigro, FSoft and Axpara. Node.js, React, AWS and AP automation.",
				},
				education: {
					title: "Education & Certifications",
					description:
						"Academic background and verified credentials of Kha (Kane) Nguyen — B.S. Software Engineering (Honors) at FPT University, MSE at FSB, AWS Solutions Architect Associate and Coursera specializations.",
				},
				blog: {
					title: "Blog",
					description: "Notes, deep dives and architectural decisions from Kha (Kane) Nguyen.",
				},
				contact: {
					title: "Contact",
					description:
						"Contact Kha (Kane) Nguyen for software engineering opportunities, collaboration or freelance projects in Ho Chi Minh City and remote.",
				},
			},
		},
		notFound: {
			title: "Page not found",
			body: "The page you're looking for doesn't exist or has moved.",
		},
		architectureModal: {
			technologies: "Technologies",
			keyContributions: "Key Contributions",
			liveDemo: "Live Demo",
			sourceCode: "Source Code",
		},
		heroSection: {
			awsBadge: "AWS Certified Solutions Architect",
			viewProjects: "View Projects",
			downloadCv: "Download CV",
		},
	},
};

export const strings: Record<Language, Strings> = { en, vi };
