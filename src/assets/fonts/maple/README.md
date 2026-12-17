# Maple Mono NF CN

These webfonts come from [Maple Mono NF CN v7.9](https://github.com/subframe7536/maple-font/releases/tag/v7.9)
(font version 7.900) installed on the author's Windows machine (`C:\Windows\Fonts`).
[`OFL.txt`](./OFL.txt) is the [license for that release](https://github.com/subframe7536/maple-font/blob/v7.9/OFL.txt).

The Regular (400), Medium (500), SemiBold (600), and Bold (700) TTF files were
compressed to WOFF2 using FontTools. No character subsetting was applied: Chinese
characters, programming ligatures, and Nerd Font icons remain available. The
font's original name, copyright, and license metadata are retained. See OFL.txt.

Astro registers these files in `astro.config.ts` using `fontProviders.local()`.
`src/layouts/Layout.astro` includes the font declaration, and
`src/styles/theme.css` selects it through `--font-app`.

## Development and production

- `npm run dev -- --background` serves the full fonts so new text appears as you
  write. Stop the server with `npm run dev -- stop`.
- `npm run build` runs [subsetMapleFonts](../../../utils/subsetMapleFonts.js)
  after Astro renders the site. Each weight gets one shared WOFF2 containing
  characters from the generated HTML, printable ASCII, Chinese characters from
  client scripts such as Pagefind, and a few UI symbols. The build retains
  OpenType layout features and license metadata and copies the license beside
  the fonts. The source files here stay intact.
- `npm run preview` serves the latest build at `/november-notes/`.

Publishing a post automatically updates the subsets. Each font URL includes
a hash of its contents so browsers can reuse unchanged subsets. Characters
typed into search that are absent from the site use the browser's fallback.
