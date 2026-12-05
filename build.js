"use strict";

const { mkdirSync, readFileSync, writeFileSync } = require("node:fs");
const { join } = require("node:path");

const read = (relativePath) => readFileSync(join(__dirname, relativePath), "utf8");
const data = JSON.stringify(JSON.parse(read("data/set19.json"))).replace(/</g, "\\u003c");
const portraits = JSON.stringify(JSON.parse(read("data/portraits.json"))).replace(/</g, "\\u003c");
const icon = "data:image/png;base64," + readFileSync(join(__dirname, "data/collab-icon.png")).toString("base64");
const planner = read("src/planner.js");
const route = read("src/route.js");
const ui = read("src/ui.js");
const styles = read("src/styles.css");
const template = read("src/index.template.html");
const inlineScript = (source) => "\n" + source.replace(/<\/script/gi, "<\\/script");
const sections = [
  ["__COLLAB_FAVICON__", icon],
  ["__COLLAB_BRAND_ICON__", icon],
  ["/* INLINE_STYLES */", "\n" + styles],
  ["<!-- INLINE_DATA -->", data],
  ["<!-- INLINE_PORTRAITS -->", portraits],
  ["/* INLINE_PLANNER */", inlineScript(planner)],
  ["/* INLINE_ROUTE */", inlineScript(route)],
  ["/* INLINE_UI */", inlineScript(ui)],
];
let html = template;
for (const [marker, content] of sections) {
  if (template.indexOf(marker) === -1 || template.indexOf(marker) !== template.lastIndexOf(marker)) {
    throw new Error(`Expected exactly one marker in the HTML template: ${marker}`);
  }
  html = html.replace(marker, () => content);
}

const dist = join(__dirname, "dist");
mkdirSync(dist, { recursive: true });
writeFileSync(join(dist, "index.html"), html, "utf8");
