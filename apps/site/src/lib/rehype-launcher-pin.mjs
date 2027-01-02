/**
 * Pin every launcher command a docs page teaches to the version the tree
 * documents: the source markdown spells the launcher as
 * `@gtrabanco/agentic-workflow@latest` and the Pi installer as
 * `pi install npm:@gtrabanco/pi-agentic-workflow@latest`, and this build-time
 * pass rewrites both tokens to the version's own pin (`@5.0.0` on the stable
 * tree, `@canary` on the canary tree, the tag's version on an archived tree —
 * the one mapping, owned by `versions.mjs` §launcherPin). A prose mention that
 * names no package keeps whatever tag it wrote: only the exact
 * launcher/installer tokens are rewritten.
 */

import { launcherPin } from "./versions.mjs";

const TOKEN = "@gtrabanco/agentic-workflow@latest";
const INSTALLER_TOKEN = "npm:@gtrabanco/pi-agentic-workflow@latest";

/** @returns {(tree: import('hast').Root) => void} */
export default function rehypeLauncherPin() {
  const pin = launcherPin();
  const rewrite = (text) =>
    text.replaceAll(INSTALLER_TOKEN, `npm:@gtrabanco/pi-agentic-workflow@${pin}`).replaceAll(TOKEN, `@gtrabanco/agentic-workflow@${pin}`);
  return (tree) => {
    const walk = (node) => {
      if (!node || typeof node !== "object") return;
      if (node.type === "text" && typeof node.value === "string" && (node.value.includes(TOKEN) || node.value.includes(INSTALLER_TOKEN))) {
        node.value = rewrite(node.value);
        return;
      }
      if (Array.isArray(node.children)) node.children.forEach(walk);
    };
    walk(tree);
  };
}
