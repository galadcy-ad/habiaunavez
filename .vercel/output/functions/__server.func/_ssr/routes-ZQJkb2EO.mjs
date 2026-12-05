import { i as __toESM } from "../_runtime.mjs";
import { n as require_jsx_runtime, r as require_react } from "../_libs/react+tanstack__react-query.mjs";
import { _ as BookOpen, a as Sparkles, c as Palette, d as Gift, f as Feather, g as Check, h as Clock, i as Star, l as Lock, m as Compass, n as WandSparkles, o as ShieldCheck, p as Download, r as Users, s as RefreshCw, t as X, u as KeyRound } from "../_libs/lucide-react.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-ZQJkb2EO.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var brand_emblem_default = "/assets/brand-emblem-VGTExMEb.png";
function BrandHeader({ stepNumber, totalSteps = 12, compact = false }) {
	const progressPct = stepNumber ? Math.min(100, Math.round(stepNumber / totalSteps * 100)) : 0;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
		className: "w-full flex flex-col items-center",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: compact ? "flex flex-col items-center gap-0.5" : "flex flex-col items-center gap-1",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
				src: brand_emblem_default,
				alt: "Había una vez — Cuentos personalizados",
				className: compact ? "h-16 w-16 object-contain mix-blend-multiply" : "h-20 w-20 object-contain mix-blend-multiply"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "text-xl font-bold tracking-tight leading-none text-foreground",
				children: ["Había ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-primary",
					children: "una vez"
				})]
			})]
		}), stepNumber !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-full mt-5 mb-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "h-2 w-full rounded-full bg-track overflow-hidden",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "h-full rounded-full bg-primary transition-all duration-300 ease-out",
					style: { width: `${progressPct}%` }
				})
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-2 text-center text-xs font-bold tracking-wider uppercase text-foreground/85",
				children: [
					"PASO ",
					stepNumber,
					" DE ",
					totalSteps
				]
			})]
		})]
	});
}
var BETA_CODE_KEY = "habia_una_vez_beta_code";
var BetaCodeRequiredError = class extends Error {
	constructor() {
		super("beta_code_required");
	}
};
function getBetaCode() {
	if (typeof window === "undefined") return "";
	return window.localStorage.getItem(BETA_CODE_KEY) ?? "";
}
function setBetaCode(code) {
	window.localStorage.setItem(BETA_CODE_KEY, code.trim());
}
async function postJson(url, body) {
	const response = await fetch(url, {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			"x-beta-code": getBetaCode()
		},
		body: JSON.stringify(body)
	});
	if (response.status === 401) throw new BetaCodeRequiredError();
	if (!response.ok) throw new Error(`request_failed_${response.status}`);
	return await response.json();
}
function toStoryRequest(state) {
	return {
		childName: state.childName,
		ageRange: state.ageRange,
		gender: state.gender,
		skinTone: state.skinTone,
		hairColor: state.hairColor,
		hairType: state.hairType,
		eyeColor: state.eyeColor,
		moral: state.moral,
		scenario: state.scenario,
		customScenario: state.customScenario,
		theme: state.theme,
		personality: state.personality,
		dedicationFrom: state.dedicationFrom,
		extraCharacters: state.step11Extras.includes("extras-chars") ? state.extraCharacters : []
	};
}
function fetchStory(state) {
	return postJson("/api/story", toStoryRequest(state));
}
/** Pide una ilustración y reintenta una vez si falla. */
async function fetchImage(request) {
	try {
		return await postJson("/api/image", request);
	} catch (error) {
		if (error instanceof BetaCodeRequiredError) throw error;
		return postJson("/api/image", request);
	}
}
/** Clave de la portada dentro del mapa de imágenes; las páginas usan su índice. */
var COVER_KEY = "cover";
function pageImageRequest(book, pageIndex, cover) {
	return {
		kind: "page",
		scene: book.pages[pageIndex]?.scene ?? "",
		characterSheet: book.characterSheet,
		supportingCast: book.supportingCast,
		...cover ? { reference: cover } : {}
	};
}
/** Ejecuta tareas con un máximo de trabajos simultáneos. */
async function runLimited(items, limit, worker) {
	let next = 0;
	const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
		while (next < items.length) {
			const item = items[next++];
			await worker(item);
		}
	});
	await Promise.all(runners);
}
function Illustration({ src, alt, ratio }) {
	if (!src) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: `${ratio} w-full animate-pulse bg-gradient-to-br from-warm-surface to-accent flex items-center justify-center text-xs font-semibold text-muted-foreground`,
		children: "Ilustrando esta página…"
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
		src,
		alt,
		className: `${ratio} w-full object-cover`
	});
}
function BookViewer({ book, images, visiblePages }) {
	const shown = book.pages.slice(0, visiblePages);
	const lockedCount = book.pages.length - shown.length;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "book w-full space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
				className: "book-page relative overflow-hidden rounded-3xl border-4 border-card bg-card shadow-xl",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Illustration, {
					src: images[COVER_KEY],
					alt: `Portada: ${book.titleEs}`,
					ratio: "aspect-[3/4]"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "absolute inset-x-0 top-0 bg-gradient-to-b from-foreground/75 via-foreground/35 to-transparent px-5 pt-6 pb-16 text-center text-scrim-text",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-3xl font-bold leading-tight drop-shadow-md",
						children: book.titleEs
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1.5 text-sm font-semibold italic text-scrim-text/90 drop-shadow",
						children: book.titleEn
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
				className: "book-page rounded-3xl border border-warm-border bg-warm-surface px-6 py-8 text-center",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-lg font-semibold leading-relaxed text-foreground",
					children: book.dedicationEs
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-3 text-sm italic leading-relaxed text-muted-foreground",
					children: book.dedicationEn
				})]
			}),
			shown.map((page, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
				className: "book-page overflow-hidden rounded-3xl border border-border bg-card shadow-md",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Illustration, {
					src: images[String(index)],
					alt: `Ilustración de la página ${index + 1}`,
					ratio: "aspect-[4/3]"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "px-5 py-5 text-left",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[17px] font-semibold leading-relaxed text-foreground",
							children: page.textEs
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-3 border-t border-border pt-3 text-sm italic leading-relaxed text-muted-foreground",
							children: page.textEn
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-3 text-right text-xs font-bold text-muted-foreground",
							children: index + 1
						})
					]
				})]
			}, index)),
			lockedCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "no-print rounded-3xl border-2 border-dashed border-cta/45 bg-card/80 px-6 py-8 text-center",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/12 text-primary",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "h-7 w-7" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-3 text-xl font-bold text-foreground",
						children: "¿Qué pasará después?"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-1.5 text-sm text-muted-foreground",
						children: [
							"Quedan ",
							lockedCount,
							" páginas ilustradas por descubrir en esta historia."
						]
					})
				]
			})
		]
	});
}
var char_boy_default = "/assets/char-boy-DJEkm8Hj.png";
var char_girl_default = "/assets/char-girl-Dm5iOJAI.png";
var moral_faith_default = "/assets/moral-faith-CVQpj00y.png";
var moral_friendship_default = "/assets/moral-friendship-CXEkN5aa.png";
var moral_hero_default = "/assets/moral-hero-EGbWsRg6.png";
var moral_obedience_default = "/assets/moral-obedience-CkYVPm_w.png";
var scene_christmas_default = "/assets/scene-christmas-kQivtM2j.png";
var scene_farm_default = "/assets/scene-farm-CRjjlIsb.png";
var scene_forest_default = "/assets/scene-forest-DF6m-yay.png";
var scene_kingdom_default = "/assets/scene-kingdom-CfjEGnfT.png";
var scene_ocean_default = "/assets/scene-ocean-BiZg6kCr.png";
var skin_dark_default = "/assets/skin-dark-uOC1Kvn1.png";
var skin_light_default = "/assets/skin-light-BT46zxzY.png";
var skin_medium_default = "/assets/skin-medium-CC0YzR1D.png";
var social_kid_1_default = "/assets/social-kid-1-BWz_5VhT.png";
var social_kid_2_default = "/assets/social-kid-2-CVwNBrba.png";
var social_kid_3_default = "/assets/social-kid-3-CpVOJxtv.png";
var INITIAL_FUNNEL_STATE = {
	childName: "",
	ageRange: "",
	gender: "",
	skinTone: "",
	hairColor: "",
	hairType: "",
	eyeColor: "",
	moral: "",
	scenario: "",
	customScenario: "",
	theme: "",
	personality: "",
	extraCharacters: [],
	email: "",
	dedicationFrom: "",
	discountActivated: false,
	step11Extras: [],
	checkoutBumps: []
};
var PRICING = {
	regularUsd: 29.9,
	christmasDiscountUsd: 16.23,
	promoUsd: 13.67
};
var AGE_OPTIONS = [
	{
		id: "2-3",
		label: "2 – 3 años",
		hint: "Palabras simples"
	},
	{
		id: "4-5",
		label: "4 – 5 años",
		hint: "Frases cortas"
	},
	{
		id: "6-7",
		label: "6 – 7 años",
		hint: "Historias elaboradas"
	},
	{
		id: "8-10",
		label: "8 – 10 años",
		hint: "Aventuras completas"
	}
];
var GENDER_OPTIONS = [{
	id: "nina",
	label: "Niña",
	image: char_girl_default
}, {
	id: "nino",
	label: "Niño",
	image: char_boy_default
}];
var SKIN_TONE_OPTIONS = [
	{
		id: "clara",
		labelF: "CLARA",
		labelM: "CLARO",
		image: skin_light_default
	},
	{
		id: "morena",
		labelF: "MORENA",
		labelM: "MORENO",
		image: skin_medium_default
	},
	{
		id: "oscura",
		labelF: "OSCURA",
		labelM: "OSCURO",
		image: skin_dark_default
	}
];
var HAIR_COLOR_OPTIONS = [
	{
		id: "rubio",
		label: "Rubio",
		swatch: "oklch(0.84 0.14 88)",
		accent: "oklch(0.75 0.14 80)"
	},
	{
		id: "castano",
		label: "Castaño",
		swatch: "oklch(0.46 0.09 55)",
		accent: "oklch(0.36 0.08 50)"
	},
	{
		id: "negro",
		label: "Negro",
		swatch: "oklch(0.24 0.015 260)",
		accent: "oklch(0.16 0.01 260)"
	},
	{
		id: "pelirrojo",
		label: "Pelirrojo",
		swatch: "oklch(0.58 0.17 42)",
		accent: "oklch(0.46 0.15 38)"
	}
];
var HAIR_TYPE_OPTIONS = [
	{
		id: "liso",
		label: "Liso",
		desc: "Suave y recto"
	},
	{
		id: "rizado",
		label: "Rizado",
		desc: "Ondas y rizos definidos"
	},
	{
		id: "crespo",
		label: "Afro / Crespo",
		desc: "Volumen y textura natural"
	}
];
var EYE_COLOR_OPTIONS = [
	{
		id: "castanos",
		label: "Castaños",
		iris: "oklch(0.46 0.1 55)"
	},
	{
		id: "negros",
		label: "Negros",
		iris: "oklch(0.23 0.015 260)"
	},
	{
		id: "azules",
		label: "Azules",
		iris: "oklch(0.58 0.15 245)"
	},
	{
		id: "verdes",
		label: "Verdes",
		iris: "oklch(0.56 0.14 150)"
	}
];
var MORAL_OPTIONS = [
	{
		id: "heroe",
		label: "Héroe",
		desc: "Resiliencia y superación de desafíos",
		image: moral_hero_default
	},
	{
		id: "amistad",
		label: "Amistad",
		desc: "Ayudar y ser ayudado",
		image: moral_friendship_default
	},
	{
		id: "fe",
		label: "Fe",
		desc: "Creer y confiar",
		image: moral_faith_default
	},
	{
		id: "obediencia",
		label: "Obediencia",
		desc: "Escuchar a quien ama",
		image: moral_obedience_default
	}
];
var SCENARIO_OPTIONS = [
	{
		id: "bosque-navideno",
		label: "Bosque Navideño",
		image: scene_christmas_default
	},
	{
		id: "bosque-encantado",
		label: "Bosque Encantado",
		image: scene_forest_default
	},
	{
		id: "reino-encantado",
		label: "Reino Encantado",
		image: scene_kingdom_default
	},
	{
		id: "la-granjita",
		label: "La Granjita",
		image: scene_farm_default
	},
	{
		id: "fondo-del-mar",
		label: "Fondo del Mar",
		image: scene_ocean_default
	}
];
var THEME_OPTIONS = [
	{
		id: "aventura",
		emoji: "🗺️",
		label: "Aventura",
		desc: "Un gran viaje lleno de retos y descubrimientos"
	},
	{
		id: "humor",
		emoji: "😂",
		label: "Divertida",
		desc: "Enredos, travesuras y muchas risas"
	},
	{
		id: "misterio",
		emoji: "🔍",
		label: "Misterio",
		desc: "Pistas, secretos y un enigma por resolver"
	},
	{
		id: "magia",
		emoji: "✨",
		label: "Magia",
		desc: "Hechizos, criaturas fantásticas y deseos"
	},
	{
		id: "ternura",
		emoji: "🌙",
		label: "Tierna para dormir",
		desc: "Una historia dulce y tranquila para soñar"
	},
	{
		id: "superheroes",
		emoji: "🦸",
		label: "Superpoderes",
		desc: "Descubre un poder especial y salva el día"
	}
];
var STEP11_EXTRAS = [{
	id: "colorir",
	badge: "MÁS ELEGIDO",
	title: "Versión para Colorear",
	desc: "Las mismas escenas en trazos para que el niño pinte. Ideal para imprimir y jugar.",
	originalUsd: 9.9,
	priceUsd: 4.9,
	checkLabel: "Quiero la versión para colorear también"
}, {
	id: "extras-chars",
	title: "Hasta 2 personajes extra",
	desc: "Incluye a personas especiales (hermanos, abuelos o mascotas) en la historia e ilustraciones.",
	originalUsd: 8.9,
	priceUsd: 3.9,
	checkLabel: "Quiero agregar personas a la historia también"
}];
var CHECKOUT_BUMPS = [
	{
		id: "dos-libros-extra",
		title: "LLEVA DOS AL PRECIO DE UNO: +2 LIBROS EXTRA 100% PERSONALIZADOS",
		desc: "Crea dos aventuras adicionales para regalar o coleccionar en cualquier momento.",
		priceUsd: 9.9
	},
	{
		id: "dos-canciones",
		title: "2 CANCIONES PERSONALIZADAS DE LA HISTORIA DE TU PEQUEÑO",
		desc: "Dos canciones originales con el nombre y la aventura de tu hijo(a) en MP3.",
		priceUsd: 11.9
	},
	{
		id: "envio-whatsapp",
		title: "ENVÍO DIRECTO POR WHATSAPP",
		desc: "No te preocupes por buscar correos: enviamos todo tu material directo a tu WhatsApp.",
		priceUsd: 3.9
	}
];
var SOCIAL_GALLERY = [
	{
		image: social_kid_1_default,
		caption: "Daniel, 5 años"
	},
	{
		image: social_kid_2_default,
		caption: "Elena, 6 años"
	},
	{
		image: social_kid_3_default,
		caption: "Sofía, 4 años"
	}
];
function formatUsd(amount) {
	return `$${amount.toFixed(2)} USD`;
}
function calculateOrderTotals(discountActivated, step11Ids, checkoutBumpIds) {
	const baseUsd = PRICING.regularUsd;
	const discountUsd = discountActivated ? PRICING.christmasDiscountUsd : 0;
	const step11Usd = STEP11_EXTRAS.filter((e) => step11Ids.includes(e.id)).reduce((sum, item) => sum + item.priceUsd, 0);
	const bumpsUsd = CHECKOUT_BUMPS.filter((b) => checkoutBumpIds.includes(b.id)).reduce((sum, item) => sum + item.priceUsd, 0);
	const totalUsd = Number((baseUsd - discountUsd + step11Usd + bumpsUsd).toFixed(2));
	return {
		baseUsd,
		discountUsd,
		step11Usd: Number(step11Usd.toFixed(2)),
		bumpsUsd: Number(bumpsUsd.toFixed(2)),
		totalUsd
	};
}
var ORDERS_STORAGE_KEY = "habia_una_vez_orders_v1";
function loadSavedOrders() {
	if (typeof window === "undefined") return [];
	try {
		const raw = window.localStorage.getItem(ORDERS_STORAGE_KEY);
		if (!raw) return [];
		const parsed = JSON.parse(raw);
		return Array.isArray(parsed) ? parsed : [];
	} catch {
		return [];
	}
}
function ProgressBar({ label, pct }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex items-center justify-between text-sm font-semibold text-foreground",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: label }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
			className: "text-primary",
			children: [Math.round(pct), "%"]
		})]
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "mt-2 h-3 w-full overflow-hidden rounded-full bg-track",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "h-full rounded-full bg-cta transition-all duration-500 ease-out",
			style: { width: `${pct}%` }
		})
	})] });
}
function BuildError({ status, onRetry }) {
	const [code, setCode] = (0, import_react.useState)("");
	if (status.error === "code") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
		className: "mt-6 w-full rounded-2xl border border-border bg-card p-5 text-left",
		onSubmit: (e) => {
			e.preventDefault();
			setBetaCode(code);
			onRetry();
		},
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "flex items-center gap-2 text-sm font-bold text-foreground",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeyRound, { className: "h-4 w-4 text-primary" }), " Código de acceso a la beta"]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
				type: "password",
				value: code,
				onChange: (e) => setCode(e.target.value),
				"aria-label": "Código de acceso",
				className: "mt-3 w-full rounded-xl border border-input bg-muted/45 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "submit",
				className: "cta-3d mt-3 w-full rounded-2xl py-3 text-sm font-bold uppercase cursor-pointer",
				children: "Continuar"
			})
		]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mt-6 w-full rounded-2xl border border-border bg-card p-5 text-center",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-sm font-semibold text-foreground",
			children: "No pudimos terminar esta parte del libro. Tus respuestas están guardadas."
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
			type: "button",
			onClick: onRetry,
			className: "cta-3d mt-3 inline-flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-bold uppercase cursor-pointer",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "h-4 w-4" }), " Intentar de nuevo"]
		})]
	});
}
/** Pantalla de espera mientras se escribe el cuento y se ilustra la vista previa. */
function BuildingScreen({ state, status, onRetry }) {
	const displayName = state.childName.trim() || "tu pequeño";
	const storyPct = status.phase === "story" ? 55 : status.phase === "idle" ? 0 : 100;
	const artPct = status.artTotal ? status.artDone / status.artTotal * 100 : 0;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "animate-step-in flex flex-col items-center py-6 text-center",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandHeader, { compact: true }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-7 flex h-24 w-24 items-center justify-center rounded-3xl border border-warm-border bg-warm-surface shadow-sm",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookOpen, { className: "h-12 w-12 animate-bounce text-primary" })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", {
				className: "mt-6 text-2xl font-bold leading-snug text-foreground sm:text-3xl",
				children: ["Creando el libro ", /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "text-primary",
					children: ["de ", displayName]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-sm text-muted-foreground",
				children: "Estamos escribiendo una historia única. Tarda cerca de un minuto, no cierres esta pantalla."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-7 w-full space-y-5 text-left",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProgressBar, {
					label: "Escribiendo la aventura",
					pct: storyPct
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProgressBar, {
					label: "Ilustrando la portada y las primeras páginas",
					pct: artPct
				})]
			}),
			status.error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BuildError, {
				status,
				onRetry
			})
		]
	});
}
/** Vista previa gratuita: portada y primeras páginas, con la oferta debajo. */
function PreviewScreen({ state, book, images, status, onUnlock }) {
	const displayName = state.childName.trim() || "tu pequeño";
	const totals = calculateOrderTotals(true, state.step11Extras, []);
	const unlocking = status.phase === "full-art";
	const artPct = status.artTotal ? status.artDone / status.artTotal * 100 : 0;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "animate-step-in flex flex-col items-center text-center",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandHeader, { compact: true }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", {
				className: "mt-4 text-2xl font-bold leading-snug text-foreground sm:text-3xl",
				children: ["Así empieza el libro ", /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "text-primary",
					children: ["de ", displayName]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-sm text-muted-foreground",
				children: "Lee las primeras páginas. El resto de la historia te espera al final."
			}),
			book.mock && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-3 w-full rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-foreground",
				children: "Modo demostración: faltan las claves de IA, por eso el texto y las imágenes son de relleno."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-5 w-full",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookViewer, {
					book,
					images,
					visiblePages: 2
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-5 w-full rounded-2xl border-2 border-cta/35 bg-card p-5 shadow-sm",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-xs font-semibold uppercase tracking-wide text-muted-foreground",
						children: [
							"Libro completo, ilustrado y bilingüe · De",
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "line-through",
								children: formatUsd(PRICING.regularUsd)
							}),
							" por solo"
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-4xl font-bold text-cta",
						children: formatUsd(totals.totalUsd)
					}),
					state.step11Extras.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-1 text-[11px] text-muted-foreground",
						children: [
							"Incluye ",
							state.step11Extras.length,
							" extra(s) que elegiste"
						]
					})
				]
			}),
			unlocking ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-5 w-full text-left",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProgressBar, {
					label: "Ilustrando el resto del libro",
					pct: artPct
				})
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				onClick: onUnlock,
				className: "cta-3d mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-4 text-base font-bold uppercase tracking-wide cursor-pointer",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "h-5 w-5" }), " Ver el libro completo"]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-xs text-muted-foreground",
				children: "Versión beta: por ahora el libro completo se genera sin pago, para revisar cómo queda."
			}),
			status.error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BuildError, {
				status,
				onRetry: onUnlock
			})
		]
	});
}
/** Libro completo, con opción de guardarlo como PDF. */
function FullBookScreen({ book, images, onStartNew }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "animate-step-in flex flex-col items-center text-center",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "no-print w-full",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandHeader, { compact: true }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "mt-4 text-2xl font-bold leading-snug text-foreground sm:text-3xl",
						children: "¡El libro está listo!"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => window.print(),
						className: "cta-3d mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-4 text-base font-bold uppercase tracking-wide cursor-pointer",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-5 w-5" }), " Descargar en PDF"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-xs text-muted-foreground",
						children: "En la ventana que se abre, elige “Guardar como PDF”."
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-5 w-full",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookViewer, {
					book,
					images,
					visiblePages: book.pages.length
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onClick: onStartNew,
				className: "no-print mt-6 text-sm font-semibold text-foreground/80 hover:text-primary cursor-pointer",
				children: "Crear otro libro"
			})
		]
	});
}
function CharacterSteps({ screen, state, onUpdate, onNavigate }) {
	const [sketchReady, setSketchReady] = (0, import_react.useState)(false);
	const displayName = state.childName.trim() || "tu pequeño";
	(0, import_react.useEffect)(() => {
		if (screen !== "fb-face") {
			setSketchReady(false);
			return;
		}
		const timer = window.setTimeout(() => setSketchReady(true), 1200);
		return () => window.clearTimeout(timer);
	}, [screen]);
	if (screen === "step-1") {
		const canContinue = state.childName.trim().length > 0 && state.ageRange !== "";
		return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "animate-step-in flex flex-col items-center",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandHeader, {
					stepNumber: 1,
					compact: true
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", {
					className: "mt-4 text-center text-2xl sm:text-3xl font-bold leading-snug text-foreground",
					children: ["¡Vamos a conocer al ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-primary",
						children: "héroe de la historia!"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-center text-sm text-muted-foreground",
					children: "¿Cómo se llama y cuántos años tiene?"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-6 w-full space-y-5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							htmlFor: "child-name",
							className: "block text-xs font-bold tracking-wider uppercase text-foreground",
							children: "NOMBRE DEL NIÑO O NIÑA"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							id: "child-name",
							type: "text",
							value: state.childName,
							onChange: (e) => onUpdate({ childName: e.target.value }),
							placeholder: "Ej: Sofía, Mateo, Valentina…",
							maxLength: 40,
							className: "mt-2 w-full rounded-2xl border border-input bg-muted/45 px-4 py-3.5 text-base font-medium text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-bold tracking-wider uppercase text-foreground",
							children: "EDAD"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mt-2 grid grid-cols-2 gap-3",
							children: AGE_OPTIONS.map((age) => {
								const selected = state.ageRange === age.id;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => onUpdate({ ageRange: age.id }),
									className: `rounded-2xl border-2 px-3 py-4 text-center transition-all cursor-pointer ${selected ? "border-primary bg-primary/8 shadow-xs" : "border-transparent bg-muted/65 hover:bg-muted"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-base font-bold text-foreground",
										children: age.label
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "mt-0.5 text-xs text-muted-foreground",
										children: age.hint
									})]
								}, age.id);
							})
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: !canContinue,
							onClick: () => onNavigate("step-2"),
							className: "cta-3d w-full rounded-2xl py-4 px-5 text-base font-bold cursor-pointer",
							children: state.childName.trim() ? `¡Vamos a Crear el Personaje de ${state.childName.trim()}!` : "¡Vamos a Crear el Personaje!"
						})
					]
				})
			]
		});
	}
	if (screen === "step-2") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "animate-step-in flex flex-col items-center",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandHeader, {
				stepNumber: 2,
				compact: true
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", {
				className: "mt-4 text-center text-2xl sm:text-3xl font-bold leading-snug text-foreground",
				children: [
					"¿El personaje ",
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-primary",
						children: ["de ", displayName]
					}),
					" es niño o niña?"
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-center text-sm text-muted-foreground",
				children: "Esto define la apariencia del personaje en las siguientes etapas."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-5 w-full space-y-3.5",
				children: GENDER_OPTIONS.map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => {
						onUpdate({ gender: opt.id });
						onNavigate("step-3");
					},
					className: "tile-card block w-full h-48 text-left cursor-pointer",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
						src: opt.image,
						alt: opt.label,
						className: "h-full w-full object-cover object-top"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "tile-card-scrim absolute inset-0 flex items-end p-4",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-xl font-bold text-scrim-text",
							children: opt.label
						})
					})]
				}, opt.id))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onClick: () => onNavigate("step-1"),
				className: "mt-5 self-start text-sm font-semibold text-foreground/80 hover:text-primary cursor-pointer",
				children: "← Volver"
			})
		]
	});
	if (screen === "step-3") {
		const isBoy = state.gender === "nino";
		return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "animate-step-in flex flex-col items-center",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandHeader, {
					stepNumber: 3,
					compact: true
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", {
					className: "mt-4 text-center text-2xl sm:text-3xl font-bold leading-snug text-foreground",
					children: [
						"¿Cuál es el tono de piel ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-primary",
							children: ["de ", displayName]
						}),
						"?"
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-2 text-center text-sm text-muted-foreground",
					children: [
						"Elige el tono más parecido al de ",
						displayName,
						"."
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-5 w-full space-y-3.5",
					children: SKIN_TONE_OPTIONS.map((tone) => {
						const label = isBoy ? tone.labelM : tone.labelF;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => {
								onUpdate({ skinTone: tone.id });
								onNavigate("step-4");
							},
							className: "tile-card block w-full h-44 text-left cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
								src: tone.image,
								alt: label,
								className: "h-full w-full object-cover object-center"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "absolute bottom-3 left-3",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "inline-block rounded-full bg-foreground px-4 py-1.5 text-xs font-bold tracking-wider uppercase text-primary-foreground shadow-sm",
									children: label
								})
							})]
						}, tone.id);
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: () => onNavigate("step-2"),
					className: "mt-5 self-start text-sm font-semibold text-foreground/80 hover:text-primary cursor-pointer",
					children: "← Volver"
				})
			]
		});
	}
	if (screen === "step-4") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "animate-step-in flex flex-col items-center",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandHeader, {
				stepNumber: 4,
				compact: true
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", {
				className: "mt-4 text-center text-2xl sm:text-3xl font-bold leading-snug text-foreground",
				children: [
					"¿Cuál es el color de cabello ",
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-primary",
						children: ["de ", displayName]
					}),
					"?"
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-2 text-center text-sm text-muted-foreground",
				children: [
					"Elige el color más parecido al de ",
					displayName,
					"."
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-6 grid w-full grid-cols-2 gap-3.5",
				children: HAIR_COLOR_OPTIONS.map((hair) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => {
						onUpdate({ hairColor: hair.id });
						onNavigate("step-5");
					},
					className: "group rounded-2xl border-2 border-border/70 bg-card p-5 flex flex-col items-center gap-3 shadow-xs transition-all hover:border-cta hover:-translate-y-0.5 cursor-pointer",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "h-16 w-16 rounded-full shadow-inner ring-4 ring-muted transition-transform group-hover:scale-105",
						style: { background: `radial-gradient(circle at 30% 30%, ${hair.swatch}, ${hair.accent})` }
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-base font-bold text-foreground",
						children: hair.label
					})]
				}, hair.id))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onClick: () => onNavigate("step-3"),
				className: "mt-6 self-start text-sm font-semibold text-foreground/80 hover:text-primary cursor-pointer",
				children: "← Volver"
			})
		]
	});
	if (screen === "step-5") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "animate-step-in flex flex-col items-center",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandHeader, {
				stepNumber: 5,
				compact: true
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", {
				className: "mt-4 text-center text-2xl sm:text-3xl font-bold leading-snug text-foreground",
				children: [
					"¿Y cómo es el tipo de cabello ",
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-primary",
						children: ["de ", displayName]
					}),
					"?"
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-2 text-center text-sm text-muted-foreground",
				children: [
					"Elige el tipo más parecido al de ",
					displayName,
					"."
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-6 w-full space-y-3",
				children: HAIR_TYPE_OPTIONS.map((type) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => {
						onUpdate({ hairType: type.id });
						onNavigate("step-6");
					},
					className: "w-full rounded-2xl border-2 border-border/70 bg-card px-5 py-4 text-left flex items-center justify-between shadow-xs transition-all hover:border-cta hover:-translate-y-0.5 cursor-pointer",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-lg font-bold text-foreground",
						children: type.label
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted-foreground",
						children: type.desc
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "h-5 w-5 text-primary/70" })]
				}, type.id))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onClick: () => onNavigate("step-4"),
				className: "mt-6 self-start text-sm font-semibold text-foreground/80 hover:text-primary cursor-pointer",
				children: "← Volver"
			})
		]
	});
	if (screen === "step-6") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "animate-step-in flex flex-col items-center",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandHeader, {
				stepNumber: 6,
				compact: true
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", {
				className: "mt-4 text-center text-2xl sm:text-3xl font-bold leading-snug text-foreground",
				children: [
					"¿De qué color son los ojitos ",
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-primary",
						children: ["de ", displayName]
					}),
					"?"
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-center text-sm text-muted-foreground",
				children: "El detalle que hace que el personaje cobre vida."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-6 grid w-full grid-cols-2 gap-3.5",
				children: EYE_COLOR_OPTIONS.map((eye) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => {
						onUpdate({ eyeColor: eye.id });
						onNavigate("fb-face");
					},
					className: "group rounded-2xl border-2 border-border/70 bg-card p-5 flex flex-col items-center gap-3 shadow-xs transition-all hover:border-cta hover:-translate-y-0.5 cursor-pointer",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "flex h-14 w-14 items-center justify-center rounded-full bg-muted ring-2 ring-border",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "flex h-10 w-10 items-center justify-center rounded-full transition-transform group-hover:scale-110",
							style: { backgroundColor: eye.iris },
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "h-4 w-4 rounded-full bg-foreground relative",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "absolute top-0.5 left-0.5 h-1.5 w-1.5 rounded-full bg-card" })
							})
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-base font-bold text-foreground",
						children: eye.label
					})]
				}, eye.id))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onClick: () => onNavigate("step-5"),
				className: "mt-6 self-start text-sm font-semibold text-foreground/80 hover:text-primary cursor-pointer",
				children: "← Volver"
			})
		]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "animate-step-in flex flex-col items-center text-center py-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandHeader, { compact: true }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-8 flex h-24 w-24 items-center justify-center rounded-full bg-warm-surface border border-warm-border shadow-sm",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Feather, { className: "h-11 w-11 text-gold animate-pulse" })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", {
				className: "mt-6 text-2xl sm:text-3xl font-bold leading-snug text-foreground",
				children: [
					"¡Genial! Ya estamos bocetando el rostito",
					" ",
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-primary",
						children: ["de ", displayName]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-2.5 text-sm text-muted-foreground",
				children: [
					"Mientras tanto, vamos a definir la historia de ",
					displayName,
					"."
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-7 flex h-12 w-12 items-center justify-center rounded-full bg-accent text-cta",
				children: sketchReady ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "h-6 w-6 stroke-[2.5]" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-5 w-5 rounded-full border-2 border-cta border-t-transparent animate-spin" })
			}),
			sketchReady && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				onClick: () => onNavigate("step-7"),
				className: "cta-3d mt-7 w-full rounded-2xl py-4 px-6 text-base font-bold uppercase tracking-wide cursor-pointer animate-step-in",
				children: ["CONTINUAR LA HISTORIA DE ", displayName.toUpperCase()]
			})
		]
	});
}
var EMPTY_CHARACTER = {
	name: "",
	relation: "",
	description: ""
};
var MAX_EXTRA_CHARACTERS = 2;
function ExtraSteps({ screen, state, onUpdate, onNavigate }) {
	const displayName = state.childName.trim() || "tu pequeño";
	if (screen === "theme") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "animate-step-in flex flex-col items-center",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandHeader, {
				stepNumber: 10,
				compact: true
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", {
				className: "mt-4 text-center text-2xl sm:text-3xl font-bold leading-snug text-foreground",
				children: ["¿Qué tipo de historia ", /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "text-primary",
					children: [
						"le encantaría a ",
						displayName,
						"?"
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-center text-sm text-muted-foreground",
				children: "Elegimos el tono del cuento según lo que más disfruta."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-5 grid w-full grid-cols-2 gap-3",
				children: THEME_OPTIONS.map((theme) => {
					const selected = state.theme === theme.id;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => {
							onUpdate({ theme: theme.id });
							onNavigate("step-10");
						},
						className: `rounded-2xl border-2 bg-card p-4 text-left transition-all cursor-pointer ${selected ? "border-cta shadow-md" : "border-border/80 hover:border-cta/50"}`,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-3xl",
								"aria-hidden": true,
								children: theme.emoji
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mt-2 block text-base font-bold text-foreground",
								children: theme.label
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mt-0.5 block text-xs leading-snug text-muted-foreground",
								children: theme.desc
							})
						]
					}, theme.id);
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onClick: () => onNavigate("step-9"),
				className: "mt-5 self-start text-sm font-semibold text-foreground/80 hover:text-primary cursor-pointer",
				children: "← Volver"
			})
		]
	});
	const characters = Array.from({ length: MAX_EXTRA_CHARACTERS }, (_, i) => state.extraCharacters[i] ?? EMPTY_CHARACTER);
	const canContinue = (characters[0]?.name.trim().length ?? 0) > 0;
	function updateCharacter(index, patch) {
		onUpdate({ extraCharacters: characters.map((c, i) => i === index ? {
			...c,
			...patch
		} : c) });
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "animate-step-in flex flex-col items-center",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandHeader, { compact: true }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", {
				className: "mt-4 text-center text-2xl sm:text-3xl font-bold leading-snug text-foreground",
				children: [
					"¿Quién acompaña a ",
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-primary",
						children: displayName
					}),
					" en la historia?"
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-center text-sm text-muted-foreground",
				children: "Pueden ser hermanos, abuelos, amigos o mascotas. Aparecerán en el cuento y en las ilustraciones."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-5 w-full space-y-4",
				children: characters.map((character, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("fieldset", {
					className: "rounded-2xl border border-border bg-card p-4 text-left",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("legend", {
						className: "px-1 text-xs font-bold tracking-wider uppercase text-foreground",
						children: [
							"Personaje ",
							index + 1,
							" ",
							index > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-medium",
								children: "(opcional)"
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: character.name,
								onChange: (e) => updateCharacter(index, { name: e.target.value }),
								placeholder: "Nombre. Ej: Abuela Rosa, Max",
								maxLength: 40,
								"aria-label": `Nombre del personaje ${index + 1}`,
								className: "w-full rounded-xl border border-input bg-muted/45 px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:ring-2 focus:ring-primary/40"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: character.relation,
								onChange: (e) => updateCharacter(index, { relation: e.target.value }),
								placeholder: "¿Quién es? Ej: su hermano mayor, su perrito",
								maxLength: 60,
								"aria-label": `Parentesco del personaje ${index + 1}`,
								className: "w-full rounded-xl border border-input bg-muted/45 px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:ring-2 focus:ring-primary/40"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
								rows: 2,
								value: character.description,
								onChange: (e) => updateCharacter(index, { description: e.target.value }),
								placeholder: "¿Cómo es? Ej: cabello blanco y lentes, siempre con delantal; o perro salchicha café muy travieso",
								maxLength: 200,
								"aria-label": `Descripción del personaje ${index + 1}`,
								className: "w-full rounded-xl border border-input bg-muted/45 px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:ring-2 focus:ring-primary/40"
							})
						]
					})]
				}, index))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				disabled: !canContinue,
				onClick: () => onNavigate("loading"),
				className: "cta-3d mt-5 w-full rounded-2xl py-4 px-6 text-base font-bold uppercase tracking-wide cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed",
				children: ["CREAR EL LIBRO DE ", displayName.toUpperCase()]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onClick: () => onNavigate("step-11"),
				className: "mt-4 text-sm font-semibold text-foreground/80 hover:text-primary cursor-pointer",
				children: "← Volver"
			})
		]
	});
}
var hero_book_showcase_default = "/assets/hero-book-showcase-BpHVho_0.png";
function IntroScreen({ onStart }) {
	const [ordersOpen, setOrdersOpen] = (0, import_react.useState)(false);
	const [lookupEmail, setLookupEmail] = (0, import_react.useState)("");
	const [searched, setSearched] = (0, import_react.useState)(false);
	const [matchedOrders, setMatchedOrders] = (0, import_react.useState)([]);
	const [legalModal, setLegalModal] = (0, import_react.useState)(null);
	function handleLookup(e) {
		e.preventDefault();
		const clean = lookupEmail.trim().toLowerCase();
		const all = loadSavedOrders();
		setMatchedOrders(clean ? all.filter((o) => o.buyerEmail.toLowerCase() === clean) : all);
		setSearched(true);
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "animate-step-in flex flex-col items-center text-center",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandHeader, {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-5 inline-flex items-center gap-2 rounded-full bg-primary px-4 py-1.5 text-xs font-bold tracking-wide uppercase text-primary-foreground shadow-sm",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Gift, { className: "h-3.5 w-3.5" }), "EDICIÓN ESPECIAL — NAVIDAD"]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", {
				className: "mt-4 text-3xl sm:text-4xl font-bold leading-tight tracking-tight text-foreground",
				children: [
					"El regalo que se convierte en",
					" ",
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "brush-underline text-primary",
						children: "la historia favorita"
					}),
					" de un niño"
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-5 w-full overflow-hidden rounded-2xl bg-card p-2 shadow-sm border border-border/70",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
					src: hero_book_showcase_default,
					alt: "Transformación de foto real a personaje ilustrado en el libro El Pequeño Aventurero",
					className: "w-full h-auto rounded-xl object-cover"
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-5 text-[15px] leading-relaxed text-muted-foreground max-w-md",
				children: [
					"Crea un libro ilustrado personalizado con el nombre, la personalidad y la apariencia de quien amas —",
					" ",
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
						className: "font-semibold text-foreground",
						children: "hijo(a), nieto(a), sobrino(a) o ahijado(a)."
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onClick: onStart,
				className: "cta-3d mt-6 w-full rounded-2xl py-4 px-6 text-base font-bold tracking-wide uppercase cursor-pointer",
				children: "QUIERO CREAR EL LIBRO AHORA"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-3.5 inline-flex items-center gap-1.5 rounded-full bg-muted px-3.5 py-1.5 text-xs font-medium text-muted-foreground",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "h-3.5 w-3.5 text-foreground/70" }), "Toma solo 1 minuto responder"]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-5 w-full rounded-2xl border border-warm-border bg-warm-surface/65 p-4 text-left flex items-start gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "shrink-0 flex h-9 w-9 items-center justify-center rounded-xl bg-warm-border/45 text-primary",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "h-5 w-5" })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-xs leading-relaxed text-muted-foreground",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
						className: "font-semibold text-foreground",
						children: "Satisfacción garantizada."
					}), " Edita tu librito como prefieras y deja cada detalle tal como lo imaginaste."]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onClick: () => {
					setOrdersOpen((prev) => !prev);
					setSearched(false);
				},
				className: "mt-6 text-sm font-semibold underline underline-offset-4 text-foreground/85 hover:text-primary transition-colors cursor-pointer",
				children: "Mis pedidos"
			}),
			ordersOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-4 w-full rounded-2xl border border-border bg-card p-5 text-left shadow-sm",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-base font-bold text-foreground",
							children: "Mis pedidos"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setOrdersOpen(false),
							"aria-label": "Cerrar mis pedidos",
							className: "rounded-lg p-1 text-muted-foreground hover:bg-muted cursor-pointer",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-4 w-4" })
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-xs text-muted-foreground",
						children: "Ingresa el correo electrónico usado en la compra para consultar tus libros guardados aquí."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: handleLookup,
						className: "mt-3 flex flex-col gap-2.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "email",
							value: lookupEmail,
							onChange: (e) => setLookupEmail(e.target.value),
							placeholder: "tucorreo@ejemplo.com",
							className: "w-full rounded-xl border border-input bg-muted/40 px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "submit",
							className: "w-full rounded-xl bg-foreground py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-95 cursor-pointer",
							children: "Ver mis pedidos"
						})]
					}),
					searched && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-4 space-y-2.5",
						children: matchedOrders.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-muted-foreground",
							children: "No encontramos pedidos con ese correo en este navegador todavía."
						}) : matchedOrders.map((order) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-xl border border-border bg-muted/35 p-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "inline-flex items-center gap-1.5 text-sm font-bold text-foreground",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookOpen, { className: "h-4 w-4 text-primary" }), order.bookTitle]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-xs font-bold text-cta",
									children: formatUsd(order.totalUsd)
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "mt-1 text-xs text-muted-foreground",
								children: [
									"Pedido #",
									order.id,
									" · Escenario: ",
									order.scenarioLabel
								]
							})]
						}, order.id))
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("footer", {
				className: "mt-8 pt-4 border-t border-border/60 w-full text-[11px] text-muted-foreground space-y-1",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "font-semibold text-foreground/80",
					children: "Había una vez · Ediciones Digitales"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-center gap-2 flex-wrap",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Atención:" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setLegalModal("ayuda"),
							className: "underline hover:text-foreground cursor-pointer",
							children: "Centro de Ayuda"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "·" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setLegalModal("terminos"),
							className: "underline hover:text-foreground cursor-pointer",
							children: "Términos"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "·" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setLegalModal("privacidad"),
							className: "underline hover:text-foreground cursor-pointer",
							children: "Privacidad"
						})
					]
				})]
			}),
			legalModal && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-center justify-center bg-foreground/50 p-4 backdrop-blur-xs",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-sm rounded-2xl bg-card p-6 text-left shadow-xl border border-border",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-lg font-bold text-foreground",
								children: legalModal === "ayuda" ? "Centro de Ayuda" : legalModal === "terminos" ? "Términos de Compra" : "Política de Privacidad"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setLegalModal(null),
								className: "rounded-lg p-1 text-muted-foreground hover:bg-muted cursor-pointer",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-4 w-4" })
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "mt-3 text-sm leading-relaxed text-muted-foreground",
							children: [
								legalModal === "ayuda" && "¿Necesitas ajustar el nombre, la dedicatoria o algún detalle de tu cuento? Escríbenos a soporte@habiaunavez.com y te ayudamos sin costo adicional.",
								legalModal === "terminos" && "Todos los cuentos de Había una vez se entregan en formato digital PDF de alta resolución listo para leer en cualquier dispositivo o imprimir en casa, con garantía de ajustes.",
								legalModal === "privacidad" && "Los datos del niño(a) y tu correo electrónico se utilizan únicamente para personalizar y entregar tu cuento digital. Nunca compartimos tu información con terceros."
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setLegalModal(null),
							className: "mt-5 w-full rounded-xl bg-foreground py-2.5 text-sm font-semibold text-primary-foreground cursor-pointer",
							children: "Entendido"
						})
					]
				})
			})
		]
	});
}
function SocialProofScreen({ onContinue }) {
	const marqueeItems = [...SOCIAL_GALLERY, ...SOCIAL_GALLERY];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "animate-step-in flex flex-col items-center text-center",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandHeader, { compact: true }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", {
				className: "mt-5 text-2xl sm:text-3xl font-bold leading-snug text-foreground",
				children: [
					"Más de ",
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-primary",
						children: "4.187 libros"
					}),
					" ya fueron creados por familias como la tuya"
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-5 w-full overflow-hidden rounded-2xl py-1",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "marquee-track gap-3",
					children: marqueeItems.map((item, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative h-36 w-36 shrink-0 overflow-hidden rounded-2xl shadow-sm border border-border/60",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
							src: item.image,
							alt: `Niño feliz con su cuento personalizado — ${item.caption}`,
							className: "h-full w-full object-cover"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "tile-card-scrim absolute inset-x-0 bottom-0 px-2.5 py-2 text-left",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs font-semibold text-scrim-text",
								children: item.caption
							})
						})]
					}, `${item.caption}-${idx}`))
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-5 w-full rounded-2xl bg-muted/75 border border-border/70 p-4 text-left",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/15 text-base font-bold text-primary",
							children: "FM"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-bold text-foreground",
							children: "Fernanda M. — mamá de Isabela, 5 años"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mt-0.5 flex items-center gap-0.5 text-gold",
							"aria-label": "5 de 5 estrellas",
							children: Array.from({ length: 5 }).map((_, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Star, { className: "h-3.5 w-3.5 fill-current" }, i))
						})] })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-3 text-sm leading-relaxed text-muted-foreground",
						children: [
							"Mi hija se ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
								className: "font-semibold text-foreground",
								children: "emocionó muchísimo"
							}),
							" cuando vio al personaje con el cabello rizado igual al suyo. ¡Lo leemos todas las noches antes de dormir!"
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-[11px] font-medium text-muted-foreground/85",
						children: "Compradora verificada · Hace 2 días"
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onClick: onContinue,
				className: "cta-3d mt-6 w-full rounded-2xl py-4 px-6 text-base font-bold tracking-wide uppercase cursor-pointer",
				children: "¡VAMOS A EMPEZAR! →"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-4 flex flex-wrap items-center justify-center gap-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs font-medium text-foreground/85",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "h-3.5 w-3.5 text-cta" }), "Compra 100% Segura"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs font-medium text-foreground/85",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "h-3.5 w-3.5 text-cta" }), "Garantía de Ajustes"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs font-medium text-foreground/85",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Star, { className: "h-3.5 w-3.5 text-cta" }), "4.9/5 de Valoración"]
					})
				]
			})
		]
	});
}
function StorySteps({ screen, state, onUpdate, onNavigate }) {
	const [customMode, setCustomMode] = (0, import_react.useState)(state.scenario === "otro");
	const [readyBtn, setReadyBtn] = (0, import_react.useState)(false);
	const [emailError, setEmailError] = (0, import_react.useState)("");
	const displayName = state.childName.trim() || "tu pequeño";
	(0, import_react.useEffect)(() => {
		if (screen !== "fb-adventure" && screen !== "fb-final") {
			setReadyBtn(false);
			return;
		}
		const timer = window.setTimeout(() => setReadyBtn(true), 1100);
		return () => window.clearTimeout(timer);
	}, [screen]);
	if (screen === "step-7") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "animate-step-in flex flex-col items-center",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandHeader, {
				stepNumber: 7,
				compact: true
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", {
				className: "mt-4 text-center text-2xl sm:text-3xl font-bold leading-snug text-foreground",
				children: ["¿Qué enseñanza llevará ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-primary",
					children: "la historia?"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-center text-sm text-muted-foreground",
				children: "La moraleja es el corazón del relato. Elige lo que más importa ahora."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-5 w-full space-y-3.5",
				children: MORAL_OPTIONS.map((moral) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => {
						onUpdate({ moral: moral.id });
						onNavigate("step-8");
					},
					className: "tile-card block w-full h-44 text-left cursor-pointer",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
						src: moral.image,
						alt: moral.label,
						className: "h-full w-full object-cover"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "tile-card-scrim absolute inset-0 flex flex-col justify-end p-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-xl font-bold text-scrim-text leading-tight",
							children: moral.label
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "mt-0.5 text-xs font-medium text-scrim-text/90",
							children: moral.desc
						})]
					})]
				}, moral.id))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onClick: () => onNavigate("step-6"),
				className: "mt-5 self-start text-sm font-semibold text-foreground/80 hover:text-primary cursor-pointer",
				children: "← Volver"
			})
		]
	});
	if (screen === "step-8") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "animate-step-in flex flex-col items-center",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandHeader, {
				stepNumber: 8,
				compact: true
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", {
				className: "mt-4 text-center text-2xl sm:text-3xl font-bold leading-snug text-foreground",
				children: ["¿Dónde ocurrirá la ", /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "text-primary",
					children: [
						"aventura de ",
						displayName,
						"?"
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-2 text-center text-sm text-muted-foreground",
				children: [
					"Elige el escenario donde ",
					displayName,
					" vivirá su historia."
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-5 w-full space-y-3.5",
				children: [
					SCENARIO_OPTIONS.map((sc) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => {
							onUpdate({
								scenario: sc.id,
								customScenario: ""
							});
							onNavigate("fb-adventure");
						},
						className: "tile-card block w-full h-40 text-left cursor-pointer",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
							src: sc.image,
							alt: sc.label,
							className: "h-full w-full object-cover"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "tile-card-scrim absolute inset-0 flex items-end p-4",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xl font-bold text-scrim-text",
								children: sc.label
							})
						})]
					}, sc.id)),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setCustomMode((prev) => !prev),
						className: "w-full rounded-2xl border-2 border-dashed border-primary/45 bg-warm-surface/55 px-4 py-4 flex items-center justify-center gap-2 text-sm font-bold text-primary hover:bg-warm-surface transition-colors cursor-pointer",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Compass, { className: "h-4 w-4" }), "Quiero elegir otro escenario"]
					}),
					customMode && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-2xl border border-border bg-card p-4 space-y-3 animate-step-in",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								htmlFor: "custom-scenario",
								className: "block text-xs font-bold uppercase tracking-wider text-foreground",
								children: "DESCRIBE EL ESCENARIO"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								id: "custom-scenario",
								type: "text",
								value: state.customScenario,
								onChange: (e) => onUpdate({
									scenario: "otro",
									customScenario: e.target.value
								}),
								placeholder: "Ej: Una isla tropical, el espacio, una ciudad de dinosaurios…",
								className: "w-full rounded-xl border border-input bg-muted/40 px-3.5 py-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-muted-foreground",
								children: "Puedes escribir libremente — lo usaremos tal como lo describas."
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: !state.customScenario.trim(),
								onClick: () => onNavigate("fb-adventure"),
								className: "cta-3d w-full rounded-xl py-3.5 px-4 text-sm font-bold uppercase cursor-pointer",
								children: [
									"¡Genial, en ese escenario vive ",
									displayName,
									"!"
								]
							})
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onClick: () => onNavigate("step-7"),
				className: "mt-5 self-start text-sm font-semibold text-foreground/80 hover:text-primary cursor-pointer",
				children: "← Volver"
			})
		]
	});
	if (screen === "fb-adventure") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "animate-step-in flex flex-col items-center text-center py-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandHeader, { compact: true }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-8 flex h-24 w-24 items-center justify-center rounded-full bg-accent border border-border shadow-sm",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WandSparkles, { className: "h-11 w-11 text-primary animate-pulse" })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", {
				className: "mt-6 text-2xl sm:text-3xl font-bold leading-snug text-foreground",
				children: [
					"¡",
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-primary",
						children: displayName
					}),
					" ya tiene un mundo mágico esperándolo!"
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2.5 text-sm text-muted-foreground",
				children: "Solo faltan los últimos detalles para que la historia quede completa."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-7 flex h-12 w-12 items-center justify-center rounded-full bg-accent text-cta",
				children: readyBtn ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "h-6 w-6 stroke-[2.5]" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-5 w-5 rounded-full border-2 border-cta border-t-transparent animate-spin" })
			}),
			readyBtn && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				onClick: () => onNavigate("theme"),
				className: "cta-3d mt-7 w-full rounded-2xl py-4 px-6 text-base font-bold uppercase tracking-wide cursor-pointer animate-step-in",
				children: ["VER LOS ÚLTIMOS DETALLES DE ", displayName.toUpperCase()]
			})
		]
	});
	if (screen === "step-9") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "animate-step-in flex flex-col items-center",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandHeader, {
				stepNumber: 9,
				compact: true
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", {
				className: "mt-4 text-center text-2xl sm:text-3xl font-bold leading-snug text-foreground",
				children: ["¿Cómo es ", /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "text-primary",
					children: [
						"realmente ",
						displayName,
						"?"
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-2 text-center text-sm text-muted-foreground",
				children: [
					"Cuéntanos sobre la personalidad de ",
					displayName,
					" — esto hace la historia aún más real.",
					" ",
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-semibold",
						children: "(Opcional)"
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-6 w-full space-y-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						htmlFor: "personality",
						className: "block text-xs font-bold tracking-wider uppercase text-foreground",
						children: "DESCRIBE SU PERSONALIDAD"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
						id: "personality",
						rows: 4,
						value: state.personality,
						onChange: (e) => onUpdate({ personality: e.target.value }),
						placeholder: "Ej: Es juguetón, valiente, ama los dinosaurios, siempre dice '¡yo puedo!'…",
						maxLength: 320,
						className: "w-full rounded-2xl border border-input bg-muted/45 p-4 text-sm text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:ring-2 focus:ring-primary/40"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted-foreground",
						children: "Mientras más detalles compartas, más única quedará la historia."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => onNavigate("theme"),
						className: "cta-3d mt-2 w-full rounded-2xl py-4 px-5 text-base font-bold cursor-pointer",
						children: [
							"¡Perfecto, ",
							displayName,
							" está cobrando vida! →"
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onClick: () => onNavigate("step-8"),
				className: "mt-5 self-start text-sm font-semibold text-foreground/80 hover:text-primary cursor-pointer",
				children: "← Volver"
			})
		]
	});
	if (screen === "step-10") {
		const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(state.email.trim());
		const canFinish = validEmail && state.dedicationFrom.trim().length > 0;
		function handleSubmit(e) {
			e.preventDefault();
			if (!validEmail) {
				setEmailError("Ingresa un correo electrónico válido para recibir tu libro.");
				return;
			}
			setEmailError("");
			onNavigate("fb-final");
		}
		return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "animate-step-in flex flex-col items-center",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandHeader, {
					stepNumber: 11,
					compact: true
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", {
					className: "mt-4 text-center text-2xl sm:text-3xl font-bold leading-snug text-foreground",
					children: [
						"¡Falta poco! ¿Dónde enviamos el libro",
						" ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-primary",
							children: [
								"de ",
								displayName,
								"?"
							]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-center text-sm text-muted-foreground",
					children: "Recibirás el enlace de descarga y tu libro terminado en este correo electrónico."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSubmit,
					className: "mt-6 w-full space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								htmlFor: "parent-email",
								className: "block text-xs font-bold tracking-wider uppercase text-foreground",
								children: "TU MEJOR CORREO ELECTRÓNICO"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								id: "parent-email",
								type: "email",
								value: state.email,
								onChange: (e) => {
									onUpdate({ email: e.target.value });
									if (emailError) setEmailError("");
								},
								placeholder: "tucorreo@ejemplo.com",
								className: "mt-2 w-full rounded-2xl border border-input bg-muted/45 px-4 py-3.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
							}),
							emailError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1.5 text-xs font-medium text-destructive",
								children: emailError
							})
						] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								htmlFor: "dedication-from",
								className: "block text-xs font-bold tracking-wider uppercase text-foreground",
								children: "TU NOMBRE (PARA LA DEDICATORIA)"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								id: "dedication-from",
								type: "text",
								value: state.dedicationFrom,
								onChange: (e) => onUpdate({ dedicationFrom: e.target.value }),
								placeholder: "Ej: Mamá Ana, Abuela Rosa, Papá Carlos…",
								maxLength: 40,
								className: "mt-2 w-full rounded-2xl border border-input bg-muted/45 px-4 py-3.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "mt-1.5 text-xs italic text-muted-foreground",
								children: [
									"Vista previa: “Con todo mi cariño, ",
									state.dedicationFrom.trim() || "[tu nombre]",
									"”"
								]
							})
						] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "submit",
							disabled: !canFinish,
							className: "cta-3d w-full rounded-2xl py-4 px-5 text-base font-bold cursor-pointer",
							children: "¡Casi listo! Finalizar Personalización"
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: () => onNavigate("theme"),
					className: "mt-5 self-start text-sm font-semibold text-foreground/80 hover:text-primary cursor-pointer",
					children: "← Volver"
				})
			]
		});
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "animate-step-in flex flex-col items-center text-center py-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandHeader, { compact: true }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-8 flex h-24 w-24 items-center justify-center rounded-full bg-warm-surface border border-warm-border shadow-sm",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "h-11 w-11 text-primary animate-pulse" })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", {
				className: "mt-6 text-2xl sm:text-3xl font-bold leading-snug text-foreground",
				children: [
					"¡Listo! Las últimas piezas de la historia",
					" ",
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-primary",
						children: ["de ", displayName]
					}),
					" ya están en su lugar."
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2.5 text-sm text-muted-foreground",
				children: "Solo falta hacer este regalo aún más especial."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-7 flex h-12 w-12 items-center justify-center rounded-full bg-accent text-cta",
				children: readyBtn ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "h-6 w-6 stroke-[2.5]" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-5 w-5 rounded-full border-2 border-cta border-t-transparent animate-spin" })
			}),
			readyBtn && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onClick: () => onNavigate("step-11"),
				className: "cta-3d mt-7 w-full rounded-2xl py-4 px-6 text-base font-bold uppercase tracking-wide cursor-pointer animate-step-in",
				children: "HACERLO AÚN MÁS ESPECIAL"
			})
		]
	});
}
var EXTRA_ICONS = {
	colorir: Palette,
	"extras-chars": Users
};
function UpsellStep({ screen, state, onUpdate, onNavigate }) {
	const [showDiscountModal, setShowDiscountModal] = (0, import_react.useState)(false);
	const [progress, setProgress] = (0, import_react.useState)([
		0,
		0,
		0
	]);
	const displayName = state.childName.trim() || "tu pequeño";
	(0, import_react.useEffect)(() => {
		if (screen !== "step-11" || state.discountActivated) return;
		const timer = window.setTimeout(() => setShowDiscountModal(true), 1200);
		return () => window.clearTimeout(timer);
	}, [screen, state.discountActivated]);
	(0, import_react.useEffect)(() => {
		if (screen !== "loading") {
			setProgress([
				0,
				0,
				0
			]);
			return;
		}
		let tick = 0;
		const interval = window.setInterval(() => {
			tick += 1;
			const p1 = Math.min(100, tick * 12);
			const p2 = tick > 6 ? Math.min(100, (tick - 6) * 12) : 0;
			const p3 = tick > 13 ? Math.min(100, (tick - 13) * 14) : 0;
			setProgress([
				p1,
				p2,
				p3
			]);
			if (p3 >= 100) {
				window.clearInterval(interval);
				window.setTimeout(() => onNavigate("result"), 500);
			}
		}, 180);
		return () => window.clearInterval(interval);
	}, [screen, onNavigate]);
	function toggleExtra(id) {
		onUpdate({ step11Extras: state.step11Extras.includes(id) ? state.step11Extras.filter((item) => item !== id) : [...state.step11Extras, id] });
	}
	if (screen === "loading") {
		const bars = [
			{
				label: "Personalizando la apariencia",
				pct: progress[0]
			},
			{
				label: "Escribiendo la aventura",
				pct: progress[1]
			},
			{
				label: "Ilustrando las páginas",
				pct: progress[2]
			}
		];
		return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "animate-step-in flex flex-col items-center text-center py-6",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandHeader, { compact: true }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-7 flex h-24 w-24 items-center justify-center rounded-3xl bg-warm-surface border border-warm-border shadow-sm",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookOpen, { className: "h-12 w-12 text-primary animate-bounce" })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", {
					className: "mt-6 text-2xl sm:text-3xl font-bold leading-snug text-foreground",
					children: [
						"Preparando el libro personalizado",
						" ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-primary",
							children: ["de ", displayName]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-7 w-full space-y-5 text-left",
					children: bars.map((bar) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between text-sm font-semibold text-foreground",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: bar.label }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-primary",
							children: [bar.pct, "%"]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-2 h-3 w-full rounded-full bg-track overflow-hidden",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "h-full rounded-full bg-cta transition-all duration-200 ease-out",
							style: { width: `${bar.pct}%` }
						})
					})] }, bar.label))
				})
			]
		});
	}
	const totals = calculateOrderTotals(state.discountActivated, state.step11Extras, []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "animate-step-in flex flex-col items-center",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandHeader, {
				stepNumber: 12,
				compact: true
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", {
				className: "mt-4 text-center text-2xl sm:text-3xl font-bold leading-snug text-foreground",
				children: [
					"Haz el regalo ",
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-primary",
						children: ["de ", displayName]
					}),
					" aún más completo"
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-center text-sm text-muted-foreground",
				children: "Aprovecha el descuento especial de Navidad y añade estos extras a tu cuento:"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-4 w-full rounded-2xl border border-warm-border bg-warm-surface px-4 py-3 text-center text-xs font-semibold text-foreground",
				children: "✓ Ya incluido: 1 Libro Personalizado Ilustrado y Bilingüe (español e inglés) · PDF para leer e imprimir"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-3 w-full space-y-3.5",
				children: STEP11_EXTRAS.map((extra) => {
					const checked = state.step11Extras.includes(extra.id);
					const IconComp = EXTRA_ICONS[extra.id];
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						onClick: () => toggleExtra(extra.id),
						role: "checkbox",
						"aria-checked": checked,
						tabIndex: 0,
						onKeyDown: (e) => {
							if (e.key === "Enter" || e.key === " ") {
								e.preventDefault();
								toggleExtra(extra.id);
							}
						},
						className: `rounded-2xl border-2 bg-card overflow-hidden transition-all cursor-pointer ${checked ? "border-cta shadow-md" : "border-border/80 hover:border-cta/50 shadow-xs"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-4 flex items-start gap-3.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "relative shrink-0 flex h-14 w-14 items-center justify-center rounded-2xl bg-warm-surface border border-warm-border text-primary",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IconComp, { className: "h-7 w-7" }), "badge" in extra && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "absolute -top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-cta px-2 py-0.5 text-[9px] font-bold tracking-wide uppercase text-cta-foreground",
									children: extra.badge
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex-1 text-left",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "text-base font-bold text-foreground leading-snug",
										children: extra.title
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 text-xs leading-relaxed text-muted-foreground",
										children: extra.desc
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "mt-2 flex items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-xs line-through text-muted-foreground",
											children: formatUsd(extra.originalUsd)
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-sm font-bold text-cta",
											children: formatUsd(extra.priceUsd)
										})]
									})
								]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `px-4 py-3 flex items-center gap-2.5 text-xs font-semibold ${checked ? "bg-accent text-foreground" : "bg-muted/65 text-foreground/85"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition-colors ${checked ? "border-cta bg-cta text-cta-foreground" : "border-input bg-card"}`,
								children: checked && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "h-3.5 w-3.5 stroke-[3]" })
							}), extra.checkLabel]
						})]
					}, extra.id);
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-5 w-full rounded-2xl border border-border bg-card p-4 space-y-2 text-sm",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between text-muted-foreground",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Libro Ilustrado Personalizado (PDF)" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-semibold text-foreground",
							children: formatUsd(totals.baseUsd)
						})]
					}),
					state.discountActivated && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between text-cta font-semibold",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Descuento de Navidad" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["-", formatUsd(totals.discountUsd)] })]
					}),
					totals.step11Usd > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between text-muted-foreground",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
							"Extras seleccionados (",
							state.step11Extras.length,
							")"
						] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "font-semibold text-foreground",
							children: ["+", formatUsd(totals.step11Usd)]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "pt-2 border-t border-border flex items-center justify-between text-base font-bold text-foreground",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Total a Pagar" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-cta",
							children: formatUsd(totals.totalUsd)
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				onClick: () => {
					if (!state.discountActivated) {
						setShowDiscountModal(true);
						return;
					}
					onNavigate(state.step11Extras.includes("extras-chars") ? "extra-chars" : "loading");
				},
				className: "cta-3d mt-5 w-full rounded-2xl py-4 px-6 text-base font-bold uppercase tracking-wide cursor-pointer",
				children: ["VER EL LIBRO DE ", displayName.toUpperCase()]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onClick: () => onNavigate("step-10"),
				className: "mt-4 text-sm font-semibold text-foreground/80 hover:text-primary cursor-pointer",
				children: "← Volver"
			}),
			showDiscountModal && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-center justify-center bg-foreground/55 p-4 backdrop-blur-xs",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "animate-step-in w-full max-w-sm rounded-3xl bg-card p-6 text-center shadow-2xl border border-border",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/12 text-primary",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Gift, { className: "h-9 w-9" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
							className: "mt-4 text-2xl font-bold leading-tight text-foreground",
							children: ["¡Ganaste un ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-primary",
								children: "descuento de Navidad!"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "mt-2.5 text-sm leading-relaxed text-muted-foreground",
							children: [
								"Para celebrar la Navidad, liberamos",
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", {
									className: "font-bold text-foreground",
									children: [formatUsd(PRICING.christmasDiscountUsd), " de descuento"]
								}),
								" ",
								"en el libro de ",
								displayName,
								" — pero expira al salir de esta pantalla."
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => {
								onUpdate({ discountActivated: true });
								setShowDiscountModal(false);
							},
							className: "cta-3d mt-6 w-full rounded-2xl py-3.5 px-5 text-base font-bold uppercase tracking-wide cursor-pointer",
							children: "ACTIVAR MI DESCUENTO"
						})
					]
				})
			})
		]
	});
}
var IDLE_STATUS = {
	phase: "idle",
	artDone: 0,
	artTotal: 0,
	error: ""
};
/** Ilustraciones que se piden al mismo tiempo al completar el libro. */
var ART_CONCURRENCY = 3;
function HabiaUnaVezFunnel() {
	const [screen, setScreen] = (0, import_react.useState)("intro");
	const [state, setState] = (0, import_react.useState)(INITIAL_FUNNEL_STATE);
	const [book, setBook] = (0, import_react.useState)(null);
	const [images, setImages] = (0, import_react.useState)({});
	const [status, setStatus] = (0, import_react.useState)(IDLE_STATUS);
	const bookRef = (0, import_react.useRef)(null);
	const imagesRef = (0, import_react.useRef)({});
	const runningRef = (0, import_react.useRef)(false);
	(0, import_react.useEffect)(() => {
		window.scrollTo({
			top: 0,
			behavior: "smooth"
		});
	}, [screen]);
	const handleUpdate = (0, import_react.useCallback)((patch) => {
		setState((prev) => ({
			...prev,
			...patch
		}));
	}, []);
	const handleNavigate = (0, import_react.useCallback)((next) => {
		setScreen(next);
	}, []);
	const addImage = (0, import_react.useCallback)((key, image) => {
		imagesRef.current = {
			...imagesRef.current,
			[key]: image
		};
		setImages(imagesRef.current);
		setStatus((prev) => ({
			...prev,
			artDone: prev.artDone + 1
		}));
	}, []);
	const failWith = (0, import_react.useCallback)((error) => {
		setStatus((prev) => ({
			...prev,
			error: error instanceof BetaCodeRequiredError ? "code" : "failed"
		}));
	}, []);
	/** Escribe el cuento e ilustra la portada y las páginas de la vista previa. */
	const buildPreview = (0, import_react.useCallback)(async () => {
		if (runningRef.current) return;
		runningRef.current = true;
		try {
			let current = bookRef.current;
			if (!current) {
				setStatus({
					phase: "story",
					artDone: 0,
					artTotal: 0,
					error: ""
				});
				current = await fetchStory(state);
				bookRef.current = current;
				setBook(current);
			}
			const story = current;
			const pending = Array.from({ length: 2 }, (_, i) => String(i)).filter((key) => !imagesRef.current[key]);
			const needsCover = !imagesRef.current[COVER_KEY];
			setStatus({
				phase: "preview-art",
				artDone: 3 - pending.length - (needsCover ? 1 : 0),
				artTotal: 3,
				error: ""
			});
			if (needsCover) {
				const cover = await fetchImage({
					kind: "cover",
					scene: story.coverScene,
					characterSheet: story.characterSheet,
					supportingCast: story.supportingCast
				});
				addImage(COVER_KEY, cover.image);
			}
			await runLimited(pending, ART_CONCURRENCY, async (key) => {
				const result = await fetchImage(pageImageRequest(story, Number(key), imagesRef.current[COVER_KEY]));
				addImage(key, result.image);
			});
			setStatus((prev) => ({
				...prev,
				phase: "preview-ready"
			}));
			setScreen("result");
		} catch (error) {
			failWith(error);
		} finally {
			runningRef.current = false;
		}
	}, [
		state,
		addImage,
		failWith
	]);
	/** Ilustra el resto de las páginas y abre el libro completo. */
	const buildFullBook = (0, import_react.useCallback)(async () => {
		const story = bookRef.current;
		if (!story || runningRef.current) return;
		runningRef.current = true;
		try {
			const pending = story.pages.map((_, i) => String(i)).filter((key) => !imagesRef.current[key]);
			setStatus({
				phase: "full-art",
				artDone: story.pages.length - pending.length,
				artTotal: story.pages.length,
				error: ""
			});
			await runLimited(pending, ART_CONCURRENCY, async (key) => {
				const result = await fetchImage(pageImageRequest(story, Number(key), imagesRef.current[COVER_KEY]));
				addImage(key, result.image);
			});
			setStatus((prev) => ({
				...prev,
				phase: "done"
			}));
			setScreen("book");
		} catch (error) {
			failWith(error);
		} finally {
			runningRef.current = false;
		}
	}, [addImage, failWith]);
	(0, import_react.useEffect)(() => {
		if (screen === "loading") buildPreview();
	}, [screen]);
	const handleStartNew = (0, import_react.useCallback)(() => {
		setState(INITIAL_FUNNEL_STATE);
		bookRef.current = null;
		imagesRef.current = {};
		setBook(null);
		setImages({});
		setStatus(IDLE_STATUS);
		setScreen("intro");
	}, []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
		className: "funnel-bg min-h-screen w-full px-4 py-6 sm:py-10 flex justify-center",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-full max-w-[460px]",
			children: [
				screen === "intro" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(IntroScreen, { onStart: () => handleNavigate("step-1") }),
				screen === "social" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SocialProofScreen, { onContinue: () => handleNavigate("step-1") }),
				(screen === "step-1" || screen === "step-2" || screen === "step-3" || screen === "step-4" || screen === "step-5" || screen === "step-6" || screen === "fb-face") && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CharacterSteps, {
					screen,
					state,
					onUpdate: handleUpdate,
					onNavigate: handleNavigate
				}),
				(screen === "step-7" || screen === "step-8" || screen === "fb-adventure" || screen === "step-9" || screen === "step-10" || screen === "fb-final") && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StorySteps, {
					screen,
					state,
					onUpdate: handleUpdate,
					onNavigate: handleNavigate
				}),
				(screen === "theme" || screen === "extra-chars") && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExtraSteps, {
					screen,
					state,
					onUpdate: handleUpdate,
					onNavigate: handleNavigate
				}),
				screen === "step-11" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UpsellStep, {
					screen,
					state,
					onUpdate: handleUpdate,
					onNavigate: handleNavigate
				}),
				screen === "loading" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BuildingScreen, {
					state,
					status,
					onRetry: () => void buildPreview()
				}),
				screen === "result" && book && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PreviewScreen, {
					state,
					book,
					images,
					status,
					onUnlock: () => void buildFullBook()
				}),
				screen === "book" && book && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FullBookScreen, {
					book,
					images,
					onStartNew: handleStartNew
				})
			]
		})
	});
}
//#endregion
export { HabiaUnaVezFunnel as component };
