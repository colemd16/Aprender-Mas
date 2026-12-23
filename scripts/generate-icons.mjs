// Generates the app icon in every size: the iPhone home-screen icon, the browser tab
// icon, and the install icons (including Android's "maskable" one, padded so circle and
// squircle crops keep the whole design).
//   node scripts/generate-icons.mjs
// Edit the design in icon() below, then re-run and commit the PNGs.
import fs from "node:fs";
import { Resvg } from "@resvg/resvg-js";
import satori from "satori";

const fonts = [{ name: "Geist", data: fs.readFileSync("node_modules/geist/dist/fonts/geist-sans/Geist-Black.ttf"), weight: 900 }];
const h = (type, style, ...children) => ({ type, props: { style: { display: "flex", ...style }, children: children.length === 1 ? children[0] : children } });
// Soft light: fades to the same color at zero alpha (fading to transparent black would
// leave a dark ring).
const glow = (x, y, size, [r, g, b], opacity) => h("div", { position: "absolute", left: x - size / 2, top: y - size / 2, width: size, height: size, borderRadius: size,
  backgroundImage: `radial-gradient(circle closest-side, rgba(${r},${g},${b},1) 0%, rgba(${r},${g},${b},0.45) 45%, rgba(${r},${g},${b},0) 100%)`, opacity });

// The mark: a lowercase m in one rounded stroke, its last leg dripping into a tangerine
// drop — white turning into the other color, a shape mid-change. Kept in step with
// <Mark> in src/components/ui/wordmark.tsx (same paths, same 1024 box).
const GLYPH = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024"><g transform="translate(0 -40)">
<path d="M290 730 V470 a111 111 0 0 1 222 0 V730 M512 470 a111 111 0 0 1 222 0 V610" fill="none" stroke="#fff" stroke-width="118" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M734 706 C756 742 794 770 794 806 a60 60 0 0 1 -120 0 C674 770 712 742 734 706 Z" fill="#ff8a5c"/></g></svg>`;
const glyphSrc = `data:image/svg+xml;base64,${Buffer.from(GLYPH).toString("base64")}`;

// Cristal: the mark in white over ultramarine, with soft periwinkle and tangerine light
// behind it. Full-bleed: iOS rounds the corners itself. `rounded` gives the icon its own
// corners, for the launch screens.
function icon({ padding = 0, rounded = false } = {}) {
  const s = 1 - padding * 2; // scale content in for maskable icons (Android crops to a circle)
  return h("div", { width: 1024, height: 1024, position: "relative", overflow: "hidden",
      backgroundImage: "linear-gradient(150deg, #5b6bff 0%, #3346ff 48%, #2230d4 100%)",
      ...(rounded ? { borderRadius: 230 } : {}) },
    glow(230, 180, 900, [180, 189, 255], 0.55),
    glow(880, 900, 900, [255, 107, 61], 0.6),
    glow(930, 260, 600, [143, 227, 200], 0.3),
    { type: "img", props: { src: glyphSrc, width: 1024 * s, height: 1024 * s, style: { position: "absolute", left: 512 - 512 * s, top: 512 - 512 * s } } },
  );
}

async function render(size, opts) {
  const svg = await satori(icon(opts), { width: 1024, height: 1024, fonts });
  return new Resvg(svg, { fitTo: { mode: "width", value: size } }).render().asPng();
}

// iPhone launch screens: the icon, rounded, centered on the app's light ground — one per
// screen size, so opening from the home screen goes straight into the app's colors. [css width, css height, pixel ratio]
// Keep in step with SPLASH_SCREENS in src/app/layout.tsx, which links them.
const SPLASH_SCREENS = [
  [440, 956, 3], [402, 874, 3], [430, 932, 3], [393, 852, 3], [428, 926, 3], [390, 844, 3], [375, 812, 3], [414, 896, 2],
];
async function renderSplash(w, h) {
  const k = (0.3 * w) / 1024;
  const el = { type: "div", props: { style: { display: "flex", width: w, height: h, alignItems: "center", justifyContent: "center",
    backgroundColor: "#f2f3f6", backgroundImage: "radial-gradient(circle at 85% 8%, rgba(154,165,255,0.45) 0%, rgba(242,243,246,0) 45%), radial-gradient(circle at 10% 95%, rgba(143,227,200,0.45) 0%, rgba(242,243,246,0) 45%)" },
    children: { type: "div", props: { style: { display: "flex", width: 1024, height: 1024, flexShrink: 0, transform: `scale(${k})` }, children: icon({ rounded: true }) } } } };
  const svg = await satori(el, { width: w, height: h, fonts });
  return new Resvg(svg, { fitTo: { mode: "width", value: w } }).render().asPng();
}

const outputs = [
  ["src/app/apple-icon.png", 180, {}], // iPhone home screen
  ["src/app/icon.png", 192, {}], // browser tab
  ["public/icons/icon-192.png", 192, {}],
  ["public/icons/icon-512.png", 512, {}],
  ["public/icons/maskable-512.png", 512, { padding: 0.1 }],
];
fs.mkdirSync("public/icons", { recursive: true });
for (const [file, size, opts] of outputs) {
  fs.writeFileSync(file, await render(size, opts));
  console.log(`${file} (${size}×${size})`);
}
fs.mkdirSync("public/splash", { recursive: true });
for (const [cw, ch, dpr] of SPLASH_SCREENS) {
  const file = `public/splash/${cw * dpr}x${ch * dpr}.png`;
  fs.writeFileSync(file, await renderSplash(cw * dpr, ch * dpr));
  console.log(file);
}
