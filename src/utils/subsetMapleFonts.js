import { hash } from "node:crypto";
import {
  copyFileSync,
  readdirSync,
  readFileSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { decodeHTML } from "entities";

const originals = fileURLToPath(
  new URL("../assets/fonts/maple/", import.meta.url)
);

function collectCharacters(pages, assets) {
  // Keep printable ASCII for dates, code, and text added by client scripts.
  const chars = new Set("…•✕");
  for (let i = 32; i <= 126; i++) chars.add(String.fromCodePoint(i));

  for (const page of pages) {
    for (const char of decodeHTML(readFileSync(page, "utf8"))) chars.add(char);
  }

  // Pagefind renders its translated UI in the browser, after the HTML build.
  for (const file of readdirSync(assets, { recursive: true })) {
    if (!file.endsWith(".js")) continue;
    const script = readFileSync(join(assets, file), "utf8");
    for (const char of script.match(/\p{Script=Han}/gu) ?? []) chars.add(char);
  }
  return [...chars].join("");
}

/** @returns {import("astro").AstroIntegration} */
export function subsetMapleFonts() {
  let assetsDir;
  return {
    name: "subset-maple-fonts",
    hooks: {
      "astro:config:done": ({ config }) => {
        assetsDir = config.build.assets;
      },
      "astro:build:done": async ({ dir, logger }) => {
        // Load the WASM tooling only for builds, after Vite has shut down.
        const subsetFont = createRequire(import.meta.url)("subset-font");
        const root = fileURLToPath(dir);
        const assets = join(root, assetsDir);
        const fonts = join(assets, "fonts");
        const pages = readdirSync(root, { recursive: true })
          .filter(file => file.endsWith(".html"))
          .map(file => join(root, file));
        const text = collectCharacters(pages, assets);

        // Astro hashes local filenames. Match by content to leave other fonts alone.
        const sources = new Set(
          readdirSync(originals)
            .filter(file => file.endsWith(".woff2"))
            .map(file => hash("sha256", readFileSync(join(originals, file))))
        );
        const replacements = new Map();
        let before = 0;
        let after = 0;
        for (const file of readdirSync(fonts)) {
          if (!file.endsWith(".woff2")) continue;
          const full = readFileSync(join(fonts, file));
          if (!sources.has(hash("sha256", full))) continue;

          const subset = await subsetFont(full, text, {
            targetFormat: "woff2",
            preserveNameIds: [0, 13, 14], // Copyright, license, license URL
          });
          const name = hash("sha256", subset).slice(0, 16) + ".woff2";
          writeFileSync(join(fonts, name), subset);
          replacements.set(file, name);
          before += full.length;
          after += subset.length;
        }

        // <Font> inlines the URLs in each page. Change them when the glyphs change.
        for (const page of pages) {
          const html = readFileSync(page, "utf8");
          let updated = html;
          for (const [file, name] of replacements) {
            updated = updated.replaceAll(`/fonts/${file}`, `/fonts/${name}`);
          }
          if (updated !== html) writeFileSync(page, updated);
        }
        for (const file of replacements.keys()) unlinkSync(join(fonts, file));
        copyFileSync(join(originals, "OFL.txt"), join(fonts, "OFL.txt"));
        logger.info(
          `${replacements.size} fonts across ${pages.length} pages: ${before} → ${after} bytes`
        );
      },
    },
  };
}
