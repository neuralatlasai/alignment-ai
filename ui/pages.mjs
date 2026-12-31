// Assembles the deployable static site in ../_site/ for GitHub Pages from the built ui/index.html and ../alignment/*.md.
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const uiDir = fileURLToPath(new URL(".", import.meta.url));
const rootDir = fileURLToPath(new URL("..", import.meta.url));
const siteDir = join(rootDir, "_site");
const alignSrc = join(rootDir, "alignment");
const alignDst = join(siteDir, "alignment");
const uiRedirectDst = join(siteDir, "ui");

const FILES = [
  ["1-research-papers-2026.md", "Research papers, 2026"],
  ["2-company-and-lab-links.md", "Company and lab links"],
  ["3-blogs.md", "Alignment blogs"],
];

rmSync(siteDir, { recursive: true, force: true });
mkdirSync(alignDst, { recursive: true });
mkdirSync(uiRedirectDst, { recursive: true });

const built = readFileSync(join(uiDir, "index.html"), "utf8");
const target = 'href="../alignment/"';
if (!built.includes(target)) {
  throw new Error(`Expected ${target} in ui/index.html for GitHub Pages link rewriting.`);
}

writeFileSync(join(siteDir, ".nojekyll"), "");
writeFileSync(join(siteDir, "index.html"), built.replace(target, 'href="alignment/"'));

for (const [file] of FILES) {
  copyFileSync(join(alignSrc, file), join(alignDst, file));
}

const alignmentIndex = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Alignment links in plain text</title>
<style>
:root{color-scheme:light dark;--bg:#ffb81f;--fg:#1b0c26}
@media(prefers-color-scheme:dark){:root{--bg:#1b0c26;--fg:#ffb81f}}
body{margin:0;padding:40px 28px;background:var(--bg);color:var(--fg);font:500 18px/1.6 system-ui,sans-serif;max-width:640px}
h1{font-size:28px;margin:0 0 12px}
ul{padding-left:20px;margin:20px 0}
a{color:inherit;font-weight:700;text-underline-offset:4px}
p{margin:16px 0}
</style>
</head>
<body>
<h1>Alignment links in plain text</h1>
<p>The three plain-text markdown files behind the page:</p>
<ul>
${FILES.map(([file, label]) => `  <li><a href="./${file}">${label}</a> (<code>${file}</code>)</li>`).join("\n")}
</ul>
<p><a href="../">Back to the interactive page</a></p>
</body>
</html>
`;
writeFileSync(join(alignDst, "index.html"), alignmentIndex);

const uiRedirect = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="refresh" content="0; url=../">
<title>Alignment. Does it want what you want?</title>
<script>location.replace("../" + location.hash);</script>
</head>
<body><p><a href="../">Alignment</a></p></body>
</html>
`;
writeFileSync(join(uiRedirectDst, "index.html"), uiRedirect);

console.log(`_site ready (${(built.length / 1e6).toFixed(2)} MB index.html + 3 alignment markdown files)`);
