// Starts a throwaway local WordPress with WooCommerce, the PRISM Gate plugin and
// our mu-plugin, on http://127.0.0.1:9400. See docs/prism-handoff.md.
import { spawn } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";

process.chdir(import.meta.dirname);
if (!existsSync("gate/prism-research-access.php")) {
  console.error(
    "Unzip the PRISM Gate plugin into tests/wordpress/prism/gate first (git-ignored: it holds setup keys).",
  );
  process.exit(1);
}
rmSync(".run", { recursive: true, force: true });
mkdirSync(".run");
cpSync("mocks", ".run", { recursive: true });

// A longer pause than the real 15 s, so the outage checks fit inside it.
const source = readFileSync(
  "../../../integrations/wordpress/mu-plugins/voltera-prism-access.php",
  "utf8",
);
const patched = source.replace(
  /(const DOWN_PAUSE\s*=\s*)15;/,
  (_, start) => `${start}90;`,
);
if (patched === source)
  throw new Error("DOWN_PAUSE not found in the mu-plugin");
writeFileSync(".run/voltera-prism-access.php", patched);

spawn(
  "npx --yes @wp-playground/cli@3.1.72 server --port=9400 --blueprint=blueprint.json" +
    " --mount-before-install=./gate:/wordpress/wp-content/plugins/prism-research-access" +
    " --mount=./.run:/wordpress/wp-content/mu-plugins",
  { shell: true, stdio: "inherit" },
).on("exit", (code) => process.exit(code ?? 0));
