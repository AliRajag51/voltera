// Builds assets/checkout-experience.css: NG's checkout styles, Voltera's colours.
const fs = require("fs");
const path = require("path");
const root = __dirname;
const NG =
  "E:/Awon Bhai Work/Headless/Next-Gen-Peptides/integrations/wordpress/nextgen-commerce/assets/checkout-experience.css";

let css = fs.readFileSync(NG, "utf8").replace(/\r\n/g, "\n");
css = css.replace(/@font-face[^\n]*\n/g, "").replace(/\/\*[\s\S]*?\*\//g, "");
const colours = {
  "#1d3347": "#152e4d", "#2d4a63": "#2b4c74", "#1fb5d6": "#eac46e", "#0d7c96": "#2b4c74",
  "#e3f6fb": "#eef4fa", "#f4f8fa": "#f6f9fb", "#e6eef3": "#e4ecf4", "#4a5b6b": "#5b6773",
  "#d3e0e8": "#d9e2e8", "#b3c7d3": "#bccad6", "#b9e6f2": "#c9d9e8", "#c6eef8": "#dbe7f3",
};
for (const from in colours) css = css.split(from).join(colours[from]);
css = css
  .replace(/rgba\(31, 181, 214,/g, "rgba(43, 76, 116,")
  .replace(/rgba\(29, 51, 71,/g, "rgba(21, 46, 77,")
  .replace(/%234a5b6b/g, "%235b6773")
  .replace(/Manrope,/g, '"DM Sans",')
  .replace(/ngx/g, "vco")
  .replace(/nextgen_/g, "voltera_")
  .replace(/\n{3,}/g, "\n\n");

const fonts =
  '@font-face{font-family:"DM Sans";src:url(fonts/dm-sans.woff2) format("woff2");font-weight:100 1000;font-display:swap}\n' +
  [500, 600, 700]
    .map((w) => `@font-face{font-family:Poppins;src:url(fonts/poppins-${w}.woff2) format("woff2");font-weight:${w};font-display:swap}\n`)
    .join("");

fs.writeFileSync(
  path.join(root, "assets/checkout-experience.css"),
  "/* Built by build-css.cjs. */\n" + fonts + css + "\n" + fs.readFileSync(path.join(root, "voltera.css"), "utf8"),
);
console.log("css", fs.statSync(path.join(root, "assets/checkout-experience.css")).size);
