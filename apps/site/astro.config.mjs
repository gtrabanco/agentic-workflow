import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";
import starlightThemeRapide from "starlight-theme-rapide";
import rehypeBaseLinks from "./src/lib/rehype-base-links.mjs";
import rehypeDiagrams from "./src/lib/rehype-diagrams.mjs";
import rehypeLauncherPin from "./src/lib/rehype-launcher-pin.mjs";
import { buildBase, currentVersion } from "./src/lib/versions.mjs";

const SITE = "https://agwo.party";
const GITHUB = "https://github.com/gtrabanco/agentic-workflow";

// One version per build, driven by the versioner (src/lib/versioner.mjs). The
// base is the version's path prefix (owner grammar: /docs/ stable, /docs/next/
// canary, /docs/<tag>/ archive). The landing build is emitted at the site root
// and carries no version prefix; its links still point into the stable tree.
const LANDING = process.env.SITE_LANDING === "1";
const BASE = LANDING ? "" : buildBase(currentVersion());

// The site renders the repo's doc sources at build time. English is the source
// language and the only committed artifact language (IR9); Spanish is a
// rendering concern and a missing Spanish page falls back to the English
// original with a notice (S17), never a broken route.
export default defineConfig({
  site: SITE,
  base: BASE || "/",
  trailingSlash: "ignore",
  build: { format: "directory" },
  markdown: {
    // Diagram sources live beside the pages as Mermaid code fences (S2) and are
    // compiled at build time into inline SVG; no external editor artifact.
    rehypePlugins: [rehypeDiagrams, rehypeBaseLinks, rehypeLauncherPin],
  },
  integrations: [
    starlight({
      title: "agentic-workflow",
      description:
        "Capability-keyed ceremony for agent-written code — the verification and audit layer whose ceremony is keyed to the executing model's capability.",
      logo: { src: "./src/assets/logo.svg", alt: "agentic-workflow" },
      favicon: "/favicon.svg",
      plugins: [starlightThemeRapide()],
      customCss: ["./src/styles/custom.css"],
      editLink: { baseUrl: `${GITHUB}/edit/main/apps/site/` },
      lastUpdated: true,
      // Starlight's per-build Pagefind index is off: the versioner builds one
      // index over the assembled consultable set (src/lib/search-index.mjs),
      // so a search covers stable + canary together instead of one version tree.
      pagefind: false,
      components: {
        LanguageSelect: "./src/components/LanguageSelect.astro",
        Header: "./src/components/Header.astro",
        Search: "./src/components/Search.astro",
      },
      locales: {
        root: { label: "English", lang: "en" },
        es: { label: "Español" },
      },
      sidebar: [
        {
          label: "Start here",
          translations: { es: "Empieza aquí" },
          items: [
            { label: "Introduction", translations: { es: "Introducción" }, slug: "start/introduction" },
            { label: "Who is this for", translations: { es: "Para quién es esto" }, slug: "start/who-is-this-for" },
            { label: "Install and first run", translations: { es: "Instalar y primera ejecución" }, slug: "guides/install" },
          ],
        },
        {
          label: "Guides",
          translations: { es: "Guías" },
          items: [
            { label: "First feature or fix", translations: { es: "Primera feature o fix" }, slug: "guides/first-feature" },
            { label: "Reading receipts and gates", translations: { es: "Leer recibos y puertas" }, slug: "guides/receipts-and-gates" },
            { label: "Cutting a release", translations: { es: "Cortar una release" }, slug: "guides/release" },
            { label: "Recovering a stuck lane", translations: { es: "Recuperar un carril atascado" }, slug: "guides/recover-stuck-lane" },
            { label: "Choosing your ceremony", translations: { es: "Elige tu ceremonia" }, slug: "guides/choosing-your-ceremony" },
          ],
        },
        {
          label: "Reference",
          translations: { es: "Referencia" },
          items: [
            { label: "Architecture", translations: { es: "Arquitectura" }, slug: "reference/architecture" },
            { label: "Lane flow", translations: { es: "Flujo del carril" }, slug: "reference/lane-flow" },
            { label: "Gate and receipt lifecycle", translations: { es: "Ciclo de puertas y recibos" }, slug: "reference/gate-lifecycle" },
            { label: "Release train", translations: { es: "Tren de releases" }, slug: "reference/release-train" },
            { label: "Skills reference", translations: { es: "Referencia de skills" }, slug: "reference/skills" },
            { label: "Packages reference", translations: { es: "Referencia de paquetes" }, slug: "reference/packages" },
            { label: "Tier-cost ledger", translations: { es: "Registro de coste por tier" }, slug: "reference/tier-cost" },
            { label: "Forge-text trust", translations: { es: "Confianza en el texto de forge" }, slug: "reference/forge-text-trust" },
            { label: "Doc index", translations: { es: "Índice de documentación" }, slug: "reference/doc-index" },
            { label: "Configuration", translations: { es: "Configuración" }, slug: "reference/config" },
            { label: "Presets — NaN", translations: { es: "Presets — NaN" }, slug: "reference/presets/nan" },
            { label: "Presets — QDiv0", translations: { es: "Presets — QDiv0" }, slug: "reference/presets/qdiv0" },
            { label: "Migration notes", translations: { es: "Notas de migración" }, slug: "reference/migration-notes" },
          ],
        },
        {
          label: "What's new",
          translations: { es: "Novedades" },
          items: [{ label: "What's new", translations: { es: "Novedades" }, slug: "whats-new" }],
        },
        {
          label: "Credits",
          translations: { es: "Créditos" },
          items: [{ label: "Prior art", translations: { es: "Trabajo previo" }, slug: "credits/prior-art" }],
        },
      ],
    }),
  ],
});
