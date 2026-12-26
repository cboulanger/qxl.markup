/**
 * Builds the GitHub page in dist/: the text comes from README.md, the source code from the demo, and the compiled demo
 * is copied to dist/demo/.
 */
const fs = require("node:fs");
const path = require("node:path");
const { marked } = require("marked");

const ROOT = path.join(__dirname, "..");
const DIST = path.join(ROOT, "dist");
const REPOSITORY = "https://github.com/cboulanger/qxl.markup";
const EXAMPLES = ["UserDialog.xml", "UserDialog.js", "SearchForm.xml", "SearchForm.js"];

/**
 * @param {string} text
 * @returns {string} the text, escaped for HTML
 */
const escape = text => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/**
 * @param {string} markdown
 * @returns {string} HTML. Links to files of the repository point to GitHub
 */
function render(markdown) {
  return marked.parse(markdown).replace(/href="(?![a-z]+:|#)([^"]*)"/g, `href="${REPOSITORY}/blob/main/$1"`);
}

const readme = fs.readFileSync(path.join(ROOT, "README.md"), "utf8");
const setup = readme.indexOf("\n## Setup");
const development = readme.indexOf("\n## Changing the library");
if (setup < 0 || development < 0) {
  throw new Error("README.md lacks the heading 'Setup' or 'Changing the library'");
}

const examples = EXAMPLES.map(name => {
  const source = fs.readFileSync(path.join(ROOT, "demo/source/class/markupdemo", name), "utf8");
  return `<details><summary>${name}</summary><pre><code>${escape(source)}</code></pre></details>`;
}).join("\n");

fs.rmSync(DIST, { recursive: true, force: true });
// Without the files that the compiler keeps for itself
fs.cpSync(path.join(ROOT, "demo/compiled/build"), path.join(DIST, "demo"), {
  recursive: true,
  filter: source => !["db.json", "transpiled"].includes(path.basename(source))
});

const template = fs.readFileSync(path.join(__dirname, "template.html"), "utf8");
const content = {
  repository: REPOSITORY,
  intro: render(readme.slice(0, setup)),
  examples,
  reference: render(readme.slice(setup, development))
};
fs.writeFileSync(path.join(DIST, "index.html"), template.replace(/\{\{(\w+)\}\}/g, (match, key) => content[key]));
