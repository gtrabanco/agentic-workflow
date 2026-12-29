/**
 * Prefix root-relative internal links with the build's base path.
 *
 * Starlight renders a page's own links at its build `base`, but a Markdown link
 * written `/guides/install/` stays root-relative — under a versioned build
 * (`base: "/docs/next"`) that would jump out of the version tree. This rehype
 * pass rewrites exactly the root-relative anchors (`href` starting with `/`) so
 * every link stays inside the tree the page was built for. External URLs,
 * fragment-only links, `mailto:` and already-prefixed links are left alone.
 */

const BASE = (process.env.SITE_LINK_BASE ?? process.env.SITE_BASE ?? "").replace(/\/$/, "");

const isRootRelative = (href) => typeof href === "string" && href.startsWith("/") && !href.startsWith("//");

/** @returns {(tree: import('hast').Root) => void} */
export default function rehypeBaseLinks() {
  if (!BASE) return () => {};
  const walk = (node) => {
    if (!node || typeof node !== "object") return;
    if (node.type === "element" && node.tagName === "a") {
      const href = node.properties?.href;
      if (isRootRelative(href) && !href.startsWith(`${BASE}/`) && href !== BASE) {
        node.properties.href = `${BASE}${href}`;
      }
    }
    if (Array.isArray(node.children)) node.children.forEach(walk);
  };
  return walk;
}
