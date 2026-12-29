import rehypeMermaid from "@beoe/rehype-mermaid";

/**
 * Compile Mermaid fences to inline SVG and give every resulting figure an
 * accessible name.
 *
 * `@beoe/rehype-mermaid` resolves its diagram render asynchronously and does
 * not always settle before the next rehype plugin runs, so the labelling
 * happens right here: await the mermaid transformer's own promise, then label
 * its figures in the same pass. The label is the diagram's own `<title>` when
 * the fence declared one, else the nearest preceding heading, so each figure
 * carries `role="img"` and a name instead of a nameless graphic.
 */

/** @returns {(tree: import('hast').Root) => Promise<void>} */
export default function rehypeDiagrams() {
  // `@beoe/rehype-mermaid` applies its defaults inside the exported hook, so
  // calling it with options already returns the transformer itself. Running
  // that transformer without the vfile makes its internals crash on
  // `file.fail` (the code-hook catch), so it receives the tree AND the vfile.
  const mermaidTransformer = rehypeMermaid({ strategy: "inline-svg" });

  return async (tree, file) => {
    await mermaidTransformer(tree, file);
    labelDiagrams(tree);
  };
}

const labelDiagrams = (tree) => {
  const stack = [];
  const figures = [];

  const walk = (node) => {
    if (!node || typeof node !== "object") return;
    if (node.type === "element" && /^h[1-6]$/.test(node.tagName)) {
      stack.push(textOf(node));
    }
    if (node.type === "element" && node.tagName === "figure") {
      const cls = node.properties?.className;
      const isDiagram = Array.isArray(cls) ? cls.includes("beoe") : cls === "beoe";
      if (isDiagram) figures.push({ node, heading: stack[stack.length - 1] ?? "" });
    }
    if (Array.isArray(node.children)) node.children.forEach(walk);
  };
  walk(tree);

  for (const { node, heading } of figures) {
    const svg = findSvg(node);
    if (!svg) continue;
    svg.properties = svg.properties ?? {};
    if (!svg.properties.role) svg.properties.role = "img";
    if (!svg.properties.ariaLabel) {
      svg.properties.ariaLabel = titleOf(svg) || heading || "Diagram";
    }
  }
};

const textOf = (el) => {
  let out = "";
  const visit = (node) => {
    if (!node || typeof node !== "object") return;
    if (node.type === "text") out += node.value;
    else if (Array.isArray(node.children)) node.children.forEach(visit);
  };
  visit(el);
  return out.replace(/\s+/g, " ").trim();
};

const findSvg = (node) => {
  if (!node || typeof node !== "object") return null;
  if (node.type === "element" && node.tagName === "svg") return node;
  if (!Array.isArray(node.children)) return null;
  for (const child of node.children) {
    const found = findSvg(child);
    if (found) return found;
  }
  return null;
};

const titleOf = (svg) => {
  const children = Array.isArray(svg.children) ? svg.children : [];
  const found = children.find(
    (child) => child && child.type === "element" && child.tagName === "title",
  );
  return found ? textOf(found) : "";
};
