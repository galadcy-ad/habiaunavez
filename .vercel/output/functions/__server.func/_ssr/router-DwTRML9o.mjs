import { i as __toESM } from "../_runtime.mjs";
import { n as require_jsx_runtime, r as require_react, t as QueryClientProvider } from "../_libs/react+tanstack__react-query.mjs";
import { _ as lazyRouteComponent, b as Link, f as Scripts, g as Outlet, h as createRouter, p as HeadContent, v as createFileRoute, x as useRouter, y as createRootRouteWithContext } from "../_libs/@tanstack/react-router+[...].mjs";
import { t as QueryClient } from "../_libs/tanstack__query-core.mjs";
import { t as Toaster } from "../_libs/sonner.mjs";
import { gn as Anthropic, t as zodOutputFormat } from "../_libs/@anthropic-ai/sdk+[...].mjs";
import { n as object, r as string, t as array } from "../_libs/zod.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/book-types-DrY2wHiH.js
function pageCountForAge(ageRange) {
	if (ageRange === "8-10") return 16;
	if (ageRange === "6-7") return 14;
	return 12;
}
//#endregion
//#region node_modules/.nitro/vite/services/ssr/assets/router-DwTRML9o.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var styles_default = "/assets/styles-CbWqPVvF.css";
function reportLovableError(error, context = {}) {
	if (typeof window === "undefined") return;
	window.__lovableEvents?.captureException?.(error, {
		source: "react_error_boundary",
		route: window.location.pathname,
		...context
	}, {
		mechanism: "react_error_boundary",
		handled: false,
		severity: "error"
	});
	const stack = error instanceof Error ? error.stack : void 0;
	window.__lovableReportRuntimeError?.({
		message: describeThrown(error),
		...stack !== void 0 && { stack },
		filename: window.location.pathname
	});
}
var MAX_SERIALIZED_LENGTH = 2e3;
function describeThrown(error) {
	if (error instanceof Response) return `Response ${error.status}${error.url ? ` at ${error.url}` : ""}`;
	if (error instanceof Error) return error.message;
	if (typeof error === "string") return error;
	const { message } = error ?? {};
	if (typeof message === "string" && message.length > 0) return message;
	try {
		return JSON.stringify(error)?.slice(0, MAX_SERIALIZED_LENGTH) ?? String(error);
	} catch {
		return String(error);
	}
}
var Toaster$1 = ({ ...props }) => {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Toaster, {
		className: "toaster group",
		toastOptions: { classNames: {
			toast: "group toast group-[.toaster]:bg-background group-[.toaster]:text-foreground group-[.toaster]:border-border group-[.toaster]:shadow-lg",
			description: "group-[.toast]:text-muted-foreground",
			actionButton: "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground",
			cancelButton: "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground"
		} },
		...props
	});
};
function NotFoundComponent() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "flex min-h-screen items-center justify-center bg-background px-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "max-w-md text-center",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-7xl font-bold text-foreground",
					children: "404"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "mt-4 text-xl font-semibold text-foreground",
					children: "Page not found"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm text-muted-foreground",
					children: "The page you're looking for doesn't exist or has been moved."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-6",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/",
						className: "inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90",
						children: "Go home"
					})
				})
			]
		})
	});
}
function ErrorComponent({ error, reset }) {
	console.error(error);
	const router = useRouter();
	(0, import_react.useEffect)(() => {
		reportLovableError(error, { boundary: "tanstack_root_error_component" });
	}, [error]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "flex min-h-screen items-center justify-center bg-background px-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "max-w-md text-center",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-xl font-semibold tracking-tight text-foreground",
					children: "This page didn't load"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm text-muted-foreground",
					children: "Something went wrong on our end. You can try refreshing or head back home."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-6 flex flex-wrap justify-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: () => {
							router.invalidate();
							reset();
						},
						className: "inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90",
						children: "Try again"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
						href: "/",
						className: "inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent",
						children: "Go home"
					})]
				})
			]
		})
	});
}
var Route$3 = createRootRouteWithContext()({
	head: () => ({
		meta: [
			{ charSet: "utf-8" },
			{
				name: "viewport",
				content: "width=device-width, initial-scale=1"
			},
			{ title: "Había una vez — Libros infantiles personalizados" },
			{
				name: "description",
				content: "Crea un libro ilustrado personalizado con el nombre, la apariencia y la historia de quien amas."
			},
			{
				name: "author",
				content: "Había una vez"
			},
			{
				property: "og:title",
				content: "Había una vez — Libros infantiles personalizados"
			},
			{
				property: "og:description",
				content: "Crea un libro ilustrado personalizado con el nombre, la apariencia y la historia de quien amas."
			},
			{
				property: "og:type",
				content: "website"
			},
			{
				name: "twitter:card",
				content: "summary_large_image"
			}
		],
		links: [
			{
				rel: "preconnect",
				href: "https://fonts.googleapis.com"
			},
			{
				rel: "preconnect",
				href: "https://fonts.gstatic.com",
				crossOrigin: "anonymous"
			},
			{
				rel: "stylesheet",
				href: "https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600;700&display=swap"
			},
			{
				rel: "stylesheet",
				href: styles_default
			},
			{
				rel: "icon",
				href: "/favicon.png",
				type: "image/png"
			}
		]
	}),
	shellComponent: RootShell,
	component: RootComponent,
	notFoundComponent: NotFoundComponent,
	errorComponent: ErrorComponent
});
function RootShell({ children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("html", {
		lang: "es",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("head", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HeadContent, {}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("body", { children: [children, /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Scripts, {})] })]
	});
}
function RootComponent() {
	const { queryClient } = Route$3.useRouteContext();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(QueryClientProvider, {
		client: queryClient,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Outlet, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Toaster$1, { position: "top-center" })]
	});
}
var $$splitComponentImporter = () => import("./routes-ZQJkb2EO.mjs");
/** Ilustraciones que se piden al mismo tiempo al completar el libro. */
var Route$2 = createFileRoute("/")({
	head: () => ({ meta: [
		{ title: "Había una vez — Crea el cuento personalizado de tu pequeño" },
		{
			name: "description",
			content: "Crea en 1 minuto un libro infantil ilustrado personalizado con el nombre, apariencia e historia de tu hijo(a), nieto(a) o sobrino(a)."
		},
		{
			property: "og:title",
			content: "Había una vez — Crea el cuento personalizado de tu pequeño"
		},
		{
			property: "og:description",
			content: "Crea en 1 minuto un libro infantil ilustrado personalizado con el nombre, apariencia e historia de tu pequeño."
		},
		{
			property: "og:type",
			content: "website"
		},
		{
			name: "twitter:card",
			content: "summary_large_image"
		}
	] }),
	component: lazyRouteComponent($$splitComponentImporter, "component")
});
/**
* Durante la beta las rutas de IA pueden protegerse con un código,
* para que nadie más gaste los créditos. Si BETA_ACCESS_CODE no está
* definido, el acceso queda abierto.
*/
function checkBetaAccess(request) {
	const expected = process.env["BETA_ACCESS_CODE"];
	if (!expected) return null;
	if (request.headers.get("x-beta-code") === expected) return null;
	return Response.json({ error: "beta_code_required" }, { status: 401 });
}
var STYLE = "Illustration for a children's picture book in the style of a modern 3D animated family feature film: appealing stylized characters with big expressive eyes and soft rounded shapes, rich detailed textures, cinematic warm lighting with a golden glow, vibrant saturated colors, a lush magical environment with depth, joyful and heartwarming mood. Original characters only. No text, no letters, no numbers, no logos, no watermark anywhere in the image.";
function buildPrompt(req) {
	const parts = [STYLE, `Main character (must look exactly like this on every page): ${req.characterSheet}`];
	if (req.supportingCast.trim()) parts.push(`Recurring characters: ${req.supportingCast}`);
	if (req.reference) parts.push("The attached image is the book's cover. Keep the main character identical to it: same face, hair, skin tone, proportions and outfit, and keep the same rendering style.");
	parts.push(req.kind === "cover" ? `Book cover composition, with calm empty space in the upper third for a title to be added later: ${req.scene}` : `Scene to illustrate: ${req.scene}`);
	return parts.join("\n\n");
}
function parseDataUrl(dataUrl) {
	const match = /^data:([^;]+);base64,(.+)$/s.exec(dataUrl);
	return match?.[1] && match[2] ? {
		mimeType: match[1],
		data: match[2]
	} : null;
}
/** Busca el último bloque de imagen dentro de la respuesta de la Interactions API. */
function findImage(node) {
	let found = null;
	const visit = (value) => {
		if (Array.isArray(value)) {
			value.forEach(visit);
			return;
		}
		if (!value || typeof value !== "object") return;
		const obj = value;
		const data = obj["data"];
		const mimeType = obj["mime_type"];
		if (obj["type"] === "image" && typeof data === "string" && data.length > 100) found = {
			mimeType: typeof mimeType === "string" ? mimeType : "image/jpeg",
			data
		};
		Object.values(obj).forEach(visit);
	};
	visit(node);
	return found;
}
async function generateImage(req) {
	const apiKey = process.env["GEMINI_API_KEY"];
	if (!apiKey) return {
		image: mockImage(req),
		mock: true
	};
	const input = [{
		type: "text",
		text: buildPrompt(req)
	}];
	const reference = req.reference ? parseDataUrl(req.reference) : null;
	if (reference) input.push({
		type: "image",
		mime_type: reference.mimeType,
		data: reference.data
	});
	const response = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
		method: "POST",
		headers: {
			"x-goog-api-key": apiKey,
			"Content-Type": "application/json"
		},
		body: JSON.stringify({
			model: process.env["GEMINI_IMAGE_MODEL"] || "gemini-nano-banana-2.1",
			input,
			response_format: {
				type: "image",
				mime_type: "image/jpeg",
				aspect_ratio: req.kind === "cover" ? "3:4" : "4:3",
				image_size: "1K"
			}
		})
	});
	if (!response.ok) {
		const detail = (await response.text()).slice(0, 500);
		throw new Error(`image_api_${response.status}: ${detail}`);
	}
	const image = findImage(await response.json());
	if (!image) throw new Error("image_missing");
	return { image: `data:${image.mimeType};base64,${image.data}` };
}
/** Imagen de relleno para probar el flujo sin clave de imágenes. */
function mockImage(req) {
	const [w, h] = req.kind === "cover" ? [900, 1200] : [1200, 900];
	const hue = req.scene.length * 47 % 360;
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue} 70% 62%)"/><stop offset="1" stop-color="hsl(${(hue + 60) % 360} 75% 38%)"/></linearGradient></defs>
<rect width="100%" height="100%" fill="url(#g)"/>
<circle cx="${w * .75}" cy="${h * .22}" r="${w * .09}" fill="hsl(48 100% 80%)" opacity="0.9"/>
<text x="50%" y="52%" text-anchor="middle" font-family="sans-serif" font-size="${w * .045}" fill="white" opacity="0.9">Ilustración de demostración</text>
</svg>`;
	return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}
var Route$1 = createFileRoute("/api/image")({ server: { handlers: { POST: async ({ request }) => {
	const denied = checkBetaAccess(request);
	if (denied) return denied;
	try {
		const body = await request.json();
		if (!body || typeof body.scene !== "string" || typeof body.characterSheet !== "string") return Response.json({ error: "bad_request" }, { status: 400 });
		return Response.json(await generateImage(body));
	} catch (error) {
		console.error("image generation failed", error);
		return Response.json({ error: "image_failed" }, { status: 502 });
	}
} } } });
var StorySchema = object({
	title_es: string(),
	title_en: string(),
	character_sheet: string(),
	supporting_cast: string(),
	cover_scene: string(),
	dedication_es: string(),
	dedication_en: string(),
	pages: array(object({
		text_es: string(),
		text_en: string(),
		scene: string()
	}))
});
var AGE_GUIDE = {
	"2-3": "2 to 3 years old: one or two very short sentences per page, simple words, rhythm, rhyme and a repeated refrain the child can shout along with.",
	"4-5": "4 to 5 years old: two or three short sentences per page, playful sounds, a clear refrain, gentle suspense.",
	"6-7": "6 to 7 years old: three to five sentences per page, a real plot with a setback, jokes, dialogue.",
	"8-10": "8 to 10 years old: a short paragraph per page, a fuller adventure with a clever twist, witty dialogue, a mystery the reader can try to solve."
};
var THEME_GUIDE = {
	aventura: "A grand adventure: a journey, obstacles that escalate, a daring final challenge.",
	humor: "A comedy: absurd misunderstandings, running gags, a ridiculous but lovable sidekick, a laugh on nearly every page.",
	misterio: "A mystery: something strange happens, clues appear page by page, and the answer is surprising but fair.",
	magia: "A magical tale: wonder, a rule of magic that matters to the plot, a wish with a twist.",
	ternura: "A tender bedtime story: calm, cozy, reassuring, slowing down toward sleep on the last pages. Humor is soft, there is no scary villain.",
	superheroes: "A superpower story: the child discovers an unusual power tied to their personality and uses it to help others."
};
var MORAL_GUIDE = {
	heroe: "resilience and overcoming challenges",
	amistad: "friendship: helping and letting yourself be helped",
	fe: "faith: believing and trusting even when you cannot see the outcome",
	obediencia: "listening to the people who love you"
};
var SCENARIO_GUIDE = {
	"bosque-navideno": "a snowy Christmas forest with twinkling lights",
	"bosque-encantado": "an enchanted forest full of glowing plants and curious creatures",
	"reino-encantado": "an enchanted kingdom with a castle, bridges and waterfalls",
	"la-granjita": "a cheerful little farm with talkative animals",
	"fondo-del-mar": "the bottom of the sea, with coral cities and friendly sea creatures"
};
var SKIN = {
	clara: "fair skin",
	morena: "warm tan/brown skin",
	oscura: "dark brown skin"
};
var HAIR_COLOR = {
	rubio: "blonde",
	castano: "brown",
	negro: "black",
	pelirrojo: "red"
};
var HAIR_TYPE = {
	liso: "straight",
	rizado: "curly",
	crespo: "afro-textured coily"
};
var EYES = {
	castanos: "brown",
	negros: "dark",
	azules: "blue",
	verdes: "green"
};
var SYSTEM_PROMPT = `You write personalized picture books that a parent buys as a gift, where their own child is the hero. Each book is bilingual: every page has the text in Spanish and the same text in English.

What makes these books worth buying is that they read like a small animated family film, not like a template with a name pasted in. The child's real personality should drive the plot: what they love, how they talk and what they are like should be the reason things happen and the reason the problem gets solved.

Story craft:
- Give the hero a wish or a problem on the first page, raise the stakes in the middle, include a moment where everything seems lost, and land an ending that is earned and emotionally warm. The lesson the parent chose should be shown through what the hero does, never stated as a moral at the end.
- Follow the tone the parent chose. Only include a comic sidekick, a villain or magic when it suits that tone and this particular story.
- Be genuinely funny and surprising where the tone allows it. Favor specific, concrete, slightly odd details over generic ones.
- Write for reading aloud: rhythm matters, and each page should end in a way that makes the listener want the page turned.
- The first 2 pages are shown as a free preview before purchase. They must hook hard: open in the middle of something intriguing, and end page 2 on an irresistible open question or cliffhanger, so the reader has to know what happens next. Do not resolve anything important in those pages.
- The Spanish should be neutral Latin American Spanish that sounds natural, and the English should be a natural retelling of the same page, not a word-for-word translation.
- Everything must be safe and kind for young children: no real danger shown graphically, nothing frightening that is left unresolved, no brands, no existing characters from films, books or games.

Illustration notes (all in English, they go to an illustrator who cannot read the story):
- character_sheet: a precise, fixed visual description of the hero used on every page so the child looks identical throughout: age, skin, hair color and texture and hairstyle, eye color, face details, and one specific outfit with colors that stays the same for the whole book.
- supporting_cast: the same kind of fixed description for every recurring secondary character (people, animals, creatures), each with a name. Use an empty string if there are none.
- cover_scene: a striking cover composition featuring the hero in the story's world.
- Each page's scene: one clear moment to illustrate, naming who is in it, what they are doing, their expressions, the setting, time of day and mood. Describe it fully on its own, because the illustrator sees one page at a time. Never ask for text, letters or signs inside the picture.`;
function describeRequest(req) {
	const name = req.childName.trim() || "the child";
	const gender = req.gender === "nino" ? "boy" : req.gender === "nina" ? "girl" : "child";
	const setting = SCENARIO_GUIDE[req.scenario] ?? (req.customScenario.trim() || "a magical world of your invention");
	const pages = pageCountForAge(req.ageRange);
	const extras = req.extraCharacters.filter((c) => c.name.trim()).map((c) => `- ${c.name.trim()} (${c.relation.trim() || "someone special"}): ${c.description.trim() || "no description given, invent a warm, fitting look"}`);
	return [
		`Write the book for this child.`,
		``,
		`Name: ${name}`,
		`Gender: ${gender}`,
		`Age group: ${AGE_GUIDE[req.ageRange] ?? AGE_GUIDE["4-5"]}`,
		`Looks: ${SKIN[req.skinTone] ?? "warm skin"}, ${HAIR_TYPE[req.hairType] ?? ""} ${HAIR_COLOR[req.hairColor] ?? "brown"} hair, ${EYES[req.eyeColor] ?? "brown"} eyes`,
		`Personality, in the parent's words (Spanish): ${req.personality.trim() || "not provided, so invent a vivid, lovable personality"}`,
		`Setting: ${setting}`,
		`Tone: ${THEME_GUIDE[req.theme] ?? THEME_GUIDE.aventura}`,
		`Lesson to show through the story: ${MORAL_GUIDE[req.moral] ?? MORAL_GUIDE.heroe}`,
		extras.length ? `People or pets who must appear as real characters in the story and the pictures:\n${extras.join("\n")}` : ``,
		`Dedication from: ${req.dedicationFrom.trim() || "the family"} (write one short, heartfelt dedication line in each language)`,
		``,
		`Write exactly ${pages} pages.`
	].filter((line) => line !== ``).join("\n");
}
async function generateStory(req) {
	if (!process.env["ANTHROPIC_API_KEY"]) return mockStory(req);
	const response = await new Anthropic().beta.messages.parse({
		model: process.env["STORY_MODEL"] || "claude-opus-5-5",
		max_tokens: 16e3,
		betas: ["server-side-fallback-2026-07-01"],
		fallbacks: "default",
		output_config: {
			effort: "medium",
			format: zodOutputFormat(StorySchema)
		},
		system: SYSTEM_PROMPT,
		messages: [{
			role: "user",
			content: describeRequest(req)
		}]
	});
	if (response.stop_reason === "refusal") throw new Error("story_refused");
	const story = response.parsed_output;
	if (!story || story.pages.length < 3) throw new Error("story_incomplete");
	return {
		titleEs: story.title_es,
		titleEn: story.title_en,
		characterSheet: story.character_sheet,
		supportingCast: story.supporting_cast,
		coverScene: story.cover_scene,
		dedicationEs: story.dedication_es,
		dedicationEn: story.dedication_en,
		pages: story.pages.map((p) => ({
			textEs: p.text_es,
			textEn: p.text_en,
			scene: p.scene
		}))
	};
}
/** Cuento de demostración para probar el flujo sin claves de IA. */
function mockStory(req) {
	const name = req.childName.trim() || "Sofi";
	const total = pageCountForAge(req.ageRange);
	const pages = Array.from({ length: total }, (_, i) => ({
		textEs: i === 0 ? `Esa mañana, ${name} encontró una puerta diminuta detrás del armario. Y la puerta… estaba tosiendo.` : i === 1 ? `—¡Achís! —dijo la puerta—. Perdón. Es que llevo cien años esperándote, ${name}. ¿Trajiste la llave? ${name} miró su mano. ¿Qué llave?` : `Página ${i + 1} de demostración. Aquí continúa la aventura de ${name}.`,
		textEn: i === 0 ? `That morning, ${name} found a tiny door behind the wardrobe. And the door… was coughing.` : i === 1 ? `"Achoo!" said the door. "Sorry. I have been waiting a hundred years for you, ${name}. Did you bring the key?" ${name} looked down. What key?` : `Demo page ${i + 1}. The adventure of ${name} continues here.`,
		scene: `Demo scene ${i + 1}`
	}));
	return {
		titleEs: `${name} y la puerta que tosía`,
		titleEn: `${name} and the Coughing Door`,
		characterSheet: "demo",
		supportingCast: "",
		coverScene: "demo cover",
		dedicationEs: `Para ${name}, con todo el amor de ${req.dedicationFrom.trim() || "tu familia"}.`,
		dedicationEn: `For ${name}, with all the love of ${req.dedicationFrom.trim() || "your family"}.`,
		pages,
		mock: true
	};
}
var Route = createFileRoute("/api/story")({ server: { handlers: { POST: async ({ request }) => {
	const denied = checkBetaAccess(request);
	if (denied) return denied;
	try {
		const body = await request.json();
		if (!body || typeof body.childName !== "string" || !Array.isArray(body.extraCharacters)) return Response.json({ error: "bad_request" }, { status: 400 });
		return Response.json(await generateStory(body));
	} catch (error) {
		console.error("story generation failed", error);
		return Response.json({ error: "story_failed" }, { status: 502 });
	}
} } } });
var rootRouteChildren = {
	IndexRoute: Route$2.update({
		id: "/",
		path: "/",
		getParentRoute: () => Route$3
	}),
	ApiImageRoute: Route$1.update({
		id: "/api/image",
		path: "/api/image",
		getParentRoute: () => Route$3
	}),
	ApiStoryRoute: Route.update({
		id: "/api/story",
		path: "/api/story",
		getParentRoute: () => Route$3
	})
};
var routeTree = Route$3._addFileChildren(rootRouteChildren)._addFileTypes();
var getRouter = () => {
	const queryClient = new QueryClient();
	return createRouter({
		routeTree,
		context: { queryClient },
		scrollRestoration: true,
		defaultPreloadStaleTime: 0
	});
};
//#endregion
export { getRouter };
