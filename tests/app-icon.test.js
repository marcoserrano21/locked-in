import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { FAVICON_ICO_SIZES, ICON_GEOMETRY, renderFaviconIco, renderIconPng } from "../scripts/icon-art.mjs";

const REPO = new URL("../", import.meta.url);
const readText = (rel) => readFileSync(new URL(rel, REPO), "utf8");

const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const LEGACY_PNG_RE = /(?<![a-z0-9-])(icon-192\.png|icon-512\.png|apple-touch-icon\.png|favicon-[^"'\s]*\.png)/i;

function decodeRgbPng(buf) {
  assert.ok(buf.subarray(0, 8).equals(PNG_SIG), "PNG signature");
  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  const idatChunks = [];
  let sawIend = false;

  while (offset < buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.subarray(offset + 4, offset + 8).toString("ascii");
    const data = buf.subarray(offset + 8, offset + 8 + length);
    offset += 12 + length;

    if (type === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data.readUInt8(8);
      colorType = data.readUInt8(9);
    } else if (type === "IDAT") {
      idatChunks.push(data);
    } else if (type === "IEND") {
      sawIend = true;
      break;
    }
  }

  assert.ok(sawIend, "PNG has IEND chunk");
  assert.equal(bitDepth, 8, "PNG bit depth is 8");
  assert.equal(colorType, 2, "PNG colorType is 2 (opaque RGB)");

  const raw = inflateSync(Buffer.concat(idatChunks));
  const stride = 1 + width * 3;
  assert.equal(raw.length, height * stride, "raw scanline buffer length");

  return {
    width,
    height,
    pixel(x, y) {
      const row = y * stride;
      assert.equal(raw[row], 0, "filter byte 0");
      const i = row + 1 + x * 3;
      return [raw[i], raw[i + 1], raw[i + 2]];
    },
  };
}

function hexToRgb(hex) {
  const clean = hex.replace(/^#/, "");
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

test("manifest.webmanifest parses with #0B0E14 colors, app-icon paths, separate purposes, and no legacy PNG refs", () => {
  const raw = readText("public/manifest.webmanifest");
  assert.doesNotMatch(raw, LEGACY_PNG_RE, "manifest must not reference legacy PNG filenames");

  const manifest = JSON.parse(raw);
  assert.equal(manifest.background_color, "#0B0E14");
  assert.equal(manifest.theme_color, "#0B0E14");
  assert.ok(
    manifest.description.startsWith("One next block. Check it. Seal the day."),
    `unexpected description: ${manifest.description}`
  );

  assert.deepEqual(
    manifest.icons.map(({ src, sizes, type, purpose }) => ({ src, sizes, type, purpose })),
    [
      { src: "./icons/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "./icons/app-icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "./icons/app-icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "./icons/app-icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ]
  );
  for (const icon of manifest.icons) {
    assert.notEqual(icon.purpose, "any maskable");
  }

  assert.deepEqual(
    manifest.shortcuts.map((s) => s.url),
    ["./index.html#today", "./index.html#fitness", "./index.html#share"]
  );
});

test("renderIconPng produces valid opaque RGB PNGs matching icon.svg geometry", () => {
  const svg = readText("public/icons/icon.svg");
  assert.match(svg, new RegExp(`viewBox="0 0 ${ICON_GEOMETRY.viewBox} ${ICON_GEOMETRY.viewBox}"`));
  assert.ok(svg.includes(ICON_GEOMETRY.background.fill));
  assert.ok(svg.includes(ICON_GEOMETRY.pastBlock.fill));
  assert.ok(svg.includes(ICON_GEOMETRY.coreBlock.fill));
  assert.ok(svg.includes(ICON_GEOMETRY.check.stroke));
  assert.ok(svg.includes(ICON_GEOMETRY.sealBar.fill));

  for (const size of [16, 32, 180, 192, 512]) {
    const png = renderIconPng(size);
    assert.ok(Buffer.isBuffer(png), `renderIconPng(${size}) returns Buffer`);
    assert.ok(png.length > 100, `renderIconPng(${size}) has non-trivial byte length`);
    if (size === 512) {
      assert.ok(png.length > 1000, "renderIconPng(512) > 1000 bytes");
    }
    assert.ok(png.subarray(0, 8).equals(PNG_SIG), `size ${size} PNG signature`);
    assert.equal(png.subarray(12, 16).toString("ascii"), "IHDR", `size ${size} IHDR chunk`);
    assert.equal(png.readUInt32BE(16), size, `size ${size} width`);
    assert.equal(png.readUInt32BE(20), size, `size ${size} height`);
    assert.equal(png.readUInt8(24), 8, `size ${size} bit depth`);
    assert.equal(png.readUInt8(25), 2, `size ${size} opaque RGB colorType`);
    assert.equal(png.subarray(png.length - 8, png.length - 4).toString("ascii"), "IEND", `size ${size} IEND`);
  }

  // Spot-check interior pixels of 180x180 render for all five shapes/colors
  const decoded = decodeRgbPng(renderIconPng(180));
  const at = (canvasX, canvasY) =>
    decoded.pixel(Math.floor((canvasX / 512) * 180), Math.floor((canvasY / 512) * 180));

  assert.deepEqual(at(10, 10), hexToRgb(ICON_GEOMETRY.background.fill), "corner background is full-bleed #0B0E14");
  assert.deepEqual(at(500, 500), hexToRgb(ICON_GEOMETRY.background.fill), "opposite corner is #0B0E14");
  assert.deepEqual(at(200, 115), hexToRgb(ICON_GEOMETRY.pastBlock.fill), "past block slate bar");
  assert.deepEqual(at(150, 220), hexToRgb(ICON_GEOMETRY.coreBlock.fill), "green core block interior");
  assert.deepEqual(at(238, 298), hexToRgb(ICON_GEOMETRY.check.stroke), "check vertex dark stroke");
  assert.deepEqual(at(170, 397), hexToRgb(ICON_GEOMETRY.sealBar.fill), "amber seal bar");
});

test("index.html references app-icon paths, theme-color, OG meta, splash SVG, and no legacy PNG refs", () => {
  const html = readText("index.html");
  assert.doesNotMatch(html, LEGACY_PNG_RE, "index.html must not reference legacy PNG filenames");
  assert.match(html, /<meta\s+name="theme-color"\s+content="#0B0E14"\s*\/>/);
  assert.match(html, /<link\s+rel="icon"\s+href="\/favicon\.ico"\s+sizes="16x16 32x32 48x48"\s*\/>/);
  assert.match(html, /<link\s+rel="icon"\s+href="\/icons\/icon\.svg"\s+type="image\/svg\+xml"\s*\/>/);
  assert.match(html, /<link\s+rel="icon"\s+href="\/icons\/app-icon-32\.png"\s+type="image\/png"\s+sizes="32x32"\s*\/>/);
  assert.match(html, /<link\s+rel="icon"\s+href="\/icons\/app-icon-16\.png"\s+type="image\/png"\s+sizes="16x16"\s*\/>/);
  assert.match(html, /<link\s+rel="apple-touch-icon"\s+sizes="180x180"\s+href="\/icons\/app-icon-180\.png"\s*\/>/);
  assert.match(html, /<meta\s+property="og:image"\s+content="https:\/\/locked-in-marco\.vercel\.app\/icons\/app-icon-512\.png"\s*\/>/);
  assert.match(html, /<meta\s+property="og:image:width"\s+content="512"\s*\/>/);
  assert.match(html, /<meta\s+property="og:image:height"\s+content="512"\s*\/>/);
  assert.match(html, /<meta\s+property="og:image:alt"\s+content="[^"]+"\s*\/>/);
  assert.match(html, /<meta\s+name="twitter:image"\s+content="https:\/\/locked-in-marco\.vercel\.app\/icons\/app-icon-512\.png"\s*\/>/);
  assert.match(html, /<img\b[^>]*src="\/icons\/icon\.svg"/);
});

test("public/icons/icon.svg and icons/icon.svg are identical and contain the checked core block art", () => {
  const pubSvg = readText("public/icons/icon.svg");
  const rootSvg = readText("icons/icon.svg");
  assert.equal(pubSvg, rootSvg);
  assert.match(pubSvg, /aria-label="Locked-In"/);
  assert.match(pubSvg, /<title>Locked-In<\/title>/);
  assert.match(pubSvg, /rx="112"\s+fill="#0B0E14"/);
  assert.match(pubSvg, /fill="#39415A"/);
  assert.match(pubSvg, /fill="#3ECF8E"/);
  assert.match(pubSvg, /<path\b[^>]*stroke="#06231A"/);
  assert.match(pubSvg, /fill="#F5C518"/);
  assert.doesNotMatch(pubSvg, /Marco Tracker/);
});

test("service worker cache is bumped to locked-in-v13 and precaches favicon fallbacks", () => {
  const sw = readText("public/sw.js");
  assert.match(sw, /const\s+CACHE\s*=\s*"locked-in-v13";/);
  for (const url of ["./favicon.ico", "./icons/icon.svg", "./icons/app-icon-16.png", "./icons/app-icon-32.png", "./icons/app-icon-180.png"]) {
    assert.ok(sw.includes(`"${url}"`), `precache includes ${url}`);
  }
});

test("renderFaviconIco produces a valid multi-size ICO with PNG entries", () => {
  const ico = renderFaviconIco();
  assert.equal(ico.readUInt16LE(0), 0, "reserved");
  assert.equal(ico.readUInt16LE(2), 1, "type icon");
  assert.equal(ico.readUInt16LE(4), FAVICON_ICO_SIZES.length, "entry count");
  FAVICON_ICO_SIZES.forEach((size, i) => {
    const entry = 6 + i * 16;
    assert.equal(ico.readUInt8(entry), size, `entry ${i} width`);
    assert.equal(ico.readUInt8(entry + 1), size, `entry ${i} height`);
    assert.equal(ico.readUInt16LE(entry + 6), 32, `entry ${i} bpp`);
    const bytes = ico.readUInt32LE(entry + 8);
    const offset = ico.readUInt32LE(entry + 12);
    assert.ok(offset + bytes <= ico.length, `entry ${i} within file`);
    assert.ok(ico.subarray(offset, offset + 8).equals(PNG_SIG), `entry ${i} PNG signature`);
    assert.equal(ico.readUInt32BE(offset + 16), size, `entry ${i} PNG width`);
    assert.equal(ico.readUInt32BE(offset + 20), size, `entry ${i} PNG height`);
  });
});
