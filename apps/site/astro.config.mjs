import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";
import starlightThemeRapide from "starlight-theme-rapide";
import rehypeDiagrams from "./src/lib/rehype-diagrams.mjs";

const SITE = "https://agwo.party";
const GITHUB = "https://github.com/gtrabanco/agentic-workflow";

// The site renders the repo's doc sources at build time. English is the source
// language and the only committed artifact language (IR9); Spanish is a
// rendering concern and a missing Spanish page falls back to the English
// original with a notice (S17), never a broken route.
export default defineConfig({
  site: SITE,
  trailingSlash: "ignore",
  build: { format: "directory" },
  markdown: {
    // Diagram sources live beside the pages as Mermaid code fences (S2) and are
    // compiled at build time into inline SVG; no external editor artifact.
    rehypePlugins: [rehypeDiagrams],
  },
  integrations: [
    starlight({
      title: "agentic-workflow",
      description:
        "A doc-driven feature and issue workflow for coding agents: design, plan, execute, review and ship with the receipts to prove it.",
      logo: { src: "./src/assets/logo.svg", alt: "agentic-workflow" },
      favicon: "/favicon.svg",
      plugins: [starlightThemeRapide()],
      customCss: ["./src/styles/custom.css"],
      editLink: { baseUrl: `${GITHUB}/edit/main/apps/site/` },
      lastUpdated: true,
      pagefind: true,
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
          ],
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
