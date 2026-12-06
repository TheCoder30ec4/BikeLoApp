// Renders app icons and splash images from assets/brand SVGs. Run: node scripts/gen-icons.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const brand = (n) => readFileSync(join(root, 'assets/brand', n), 'utf8');
const out = join(root, 'assets/images');
mkdirSync(out, { recursive: true });

const inner = (svg) => svg.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<title>.*?<\/title>/, '');
const viewBox = (svg) => svg.match(/viewBox="([\d.\s]+)"/)[1].split(/\s+/).map(Number);
const white = (svg) => svg.replace(/fill="#(?:E10600|0B0B0C)"/gi, 'fill="#FFFFFF"').replace(/stroke="#FFFFFF"/g, 'stroke="none"');

/** Place an SVG centered in a size x size canvas, scaled so its longest side is `box` px. */
function canvas(size, svg, box, bg) {
  const [, , w, h] = viewBox(svg);
  const s = box / Math.max(w, h);
  const tx = (size - w * s) / 2;
  const ty = (size - h * s) / 2;
  const rect = bg ? `<rect width="${size}" height="${size}" fill="${bg}"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${rect}<g transform="translate(${tx} ${ty}) scale(${s})">${inner(svg)}</g></svg>`;
}

function write(name, svg, width) {
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: width } }).render().asPng();
  writeFileSync(join(out, name), png);
  console.log(`${name} ${width}px`);
}

const mark = brand('mark-2t.svg');

write('icon.png', canvas(1024, mark, 680, '#FFFFFF'), 1024);
// Adaptive foreground: white silhouette inside the 66% safe zone (676px) over the red background.
write('android-icon-foreground.png', canvas(1024, white(mark), 560), 1024);
write('android-icon-monochrome.png', canvas(1024, white(mark), 560), 1024);
write('favicon.png', canvas(48, mark, 44), 48);

// Splash: logo about 400px wide, canvas sized to the logo's aspect ratio.
for (const [name, file] of [['splash-icon.png', 'logo-full.svg'], ['splash-icon-dark.png', 'logo-full-dark.svg']]) {
  const svg = brand(file);
  const [, , w, h] = viewBox(svg);
  const W = 400;
  const H = Math.round((W * h) / w);
  write(name, `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${viewBox(svg).join(' ')}">${inner(svg)}</svg>`, W);
}
