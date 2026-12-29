import { defineCollection } from "astro:content";
import { docsLoader } from "@astrojs/starlight/loaders";
import { docsSchema } from "@astrojs/starlight/schema";

// The site's content collection. Starlight reads `src/content/docs/` and the
// docs schema carries the frontmatter every shipped page must declare.
export const collections = {
  docs: defineCollection({ loader: docsLoader(), schema: docsSchema() }),
};
