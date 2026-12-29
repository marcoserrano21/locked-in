import { deflateSync } from "node:zlib";

export const ICON_GEOMETRY = {
  viewBox: 512,
  background: { fill: "#0B0E14", svgRx: 112 },
  pastBlock: { x: 116, y: 98, width: 176, height: 34, rx: 17, fill: "#39415A" },
  coreBlock: { x: 116, y: 166, width: 280, height: 180, rx: 38, fill: "#3ECF8E" },
  check: {
    points: [
      { x: 196, y: 256 },
      { x: 238, y: 298 },
      { x: 320, y: 206 },
    ],
    stroke: "#06231A",
    strokeWidth: 36,
    lineCap: "round",
    lineJoin: "round",
  },
  sealBar: { x: 116, y: 380, width: 120, height: 34, rx: 17, fill: "#F5C518" },
};

export const ICON_SIZES = [16, 32, 180, 192, 512];

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[i] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, "ascii");
  const lenBuf = Buffer.allocUnsafe(4);
  lenBuf.writeUInt32BE(data.length, 0);

  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.allocUnsafe(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);

  return Buffer.concat([lenBuf, crcInput, crcBuf]);
}

function hexToRgb(hex) {
  const clean = hex.replace(/^#/, "");
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function sdRoundedRect(px, py, rect) {
  const hx = rect.width * 0.5;
  const hy = rect.height * 0.5;
  const cx = rect.x + hx;
  const cy = rect.y + hy;
  const r = rect.rx;
  const qx = Math.abs(px - cx) - (hx - r);
  const qy = Math.abs(py - cy) - (hy - r);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

function distToSegment(px, py, ax, ay, bx, by) {
  const vx = bx - ax;
  const vy = by - ay;
  const wx = px - ax;
  const wy = py - ay;
  const lenSq = vx * vx + vy * vy;
  const t = lenSq > 0 ? Math.max(0, Math.min(1, (wx * vx + wy * vy) / lenSq)) : 0;
  const dx = px - (ax + t * vx);
  const dy = py - (ay + t * vy);
  return Math.hypot(dx, dy);
}

const BG_RGB = hexToRgb(ICON_GEOMETRY.background.fill);
const PAST_RGB = hexToRgb(ICON_GEOMETRY.pastBlock.fill);
const CORE_RGB = hexToRgb(ICON_GEOMETRY.coreBlock.fill);
const CHECK_RGB = hexToRgb(ICON_GEOMETRY.check.stroke);
const SEAL_RGB = hexToRgb(ICON_GEOMETRY.sealBar.fill);

const { pastBlock, coreBlock, check, sealBar, viewBox } = ICON_GEOMETRY;
const [P0, P1, P2] = check.points;
const CHECK_RADIUS = check.strokeWidth * 0.5;

const CHECK_MIN_X = Math.min(P0.x, P1.x, P2.x) - CHECK_RADIUS;
const CHECK_MAX_X = Math.max(P0.x, P1.x, P2.x) + CHECK_RADIUS;
const CHECK_MIN_Y = Math.min(P0.y, P1.y, P2.y) - CHECK_RADIUS;
const CHECK_MAX_Y = Math.max(P0.y, P1.y, P2.y) + CHECK_RADIUS;

const UNION_MIN_X = Math.min(pastBlock.x, coreBlock.x, CHECK_MIN_X, sealBar.x);
const UNION_MAX_X = Math.max(
  pastBlock.x + pastBlock.width,
  coreBlock.x + coreBlock.width,
  CHECK_MAX_X,
  sealBar.x + sealBar.width
);
const UNION_MIN_Y = Math.min(pastBlock.y, coreBlock.y, CHECK_MIN_Y, sealBar.y);
const UNION_MAX_Y = Math.max(
  pastBlock.y + pastBlock.height,
  coreBlock.y + coreBlock.height,
  CHECK_MAX_Y,
  sealBar.y + sealBar.height
);

function sampleColor(u, v) {
  if (
    u >= CHECK_MIN_X &&
    u <= CHECK_MAX_X &&
    v >= CHECK_MIN_Y &&
    v <= CHECK_MAX_Y
  ) {
    const d0 = distToSegment(u, v, P0.x, P0.y, P1.x, P1.y);
    const d1 = distToSegment(u, v, P1.x, P1.y, P2.x, P2.y);
    if (Math.min(d0, d1) - CHECK_RADIUS <= 0) {
      return CHECK_RGB;
    }
  }

  if (
    u >= coreBlock.x &&
    u <= coreBlock.x + coreBlock.width &&
    v >= coreBlock.y &&
    v <= coreBlock.y + coreBlock.height &&
    sdRoundedRect(u, v, coreBlock) <= 0
  ) {
    return CORE_RGB;
  }

  if (
    u >= pastBlock.x &&
    u <= pastBlock.x + pastBlock.width &&
    v >= pastBlock.y &&
    v <= pastBlock.y + pastBlock.height &&
    sdRoundedRect(u, v, pastBlock) <= 0
  ) {
    return PAST_RGB;
  }

  if (
    u >= sealBar.x &&
    u <= sealBar.x + sealBar.width &&
    v >= sealBar.y &&
    v <= sealBar.y + sealBar.height &&
    sdRoundedRect(u, v, sealBar) <= 0
  ) {
    return SEAL_RGB;
  }

  return BG_RGB;
}

export function renderIconPng(size) {
  if (!Number.isInteger(size) || size <= 0) {
    throw new RangeError(`Icon size must be a positive integer, got ${size}`);
  }

  const ss = size > 256 ? 2 : 4;
  const invSamples = 1 / (ss * ss);
  const scale = viewBox / size;
  const stride = 1 + size * 3;
  const raw = Buffer.allocUnsafe(size * stride);

  for (let iy = 0; iy < size; iy++) {
    const rowOffset = iy * stride;
    raw[rowOffset] = 0; // filter type 0 (None)

    const yMin = iy * scale;
    const yMax = (iy + 1) * scale;
    const rowOutside = yMax < UNION_MIN_Y || yMin > UNION_MAX_Y;

    for (let ix = 0; ix < size; ix++) {
      const pxOffset = rowOffset + 1 + ix * 3;
      const xMin = ix * scale;
      const xMax = (ix + 1) * scale;

      if (rowOutside || xMax < UNION_MIN_X || xMin > UNION_MAX_X) {
        raw[pxOffset] = BG_RGB[0];
        raw[pxOffset + 1] = BG_RGB[1];
        raw[pxOffset + 2] = BG_RGB[2];
        continue;
      }

      let r = 0;
      let g = 0;
      let b = 0;
      for (let sy = 0; sy < ss; sy++) {
        const v = (iy + (sy + 0.5) / ss) * scale;
        for (let sx = 0; sx < ss; sx++) {
          const u = (ix + (sx + 0.5) / ss) * scale;
          const color = sampleColor(u, v);
          r += color[0];
          g += color[1];
          b += color[2];
        }
      }

      raw[pxOffset] = Math.round(r * invSamples);
      raw[pxOffset + 1] = Math.round(g * invSamples);
      raw[pxOffset + 2] = Math.round(b * invSamples);
    }
  }

  const ihdrData = Buffer.allocUnsafe(13);
  ihdrData.writeUInt32BE(size, 0);
  ihdrData.writeUInt32BE(size, 4);
  ihdrData.writeUInt8(8, 8); // bit depth
  ihdrData.writeUInt8(2, 9); // color type 2: RGB (opaque, no alpha)
  ihdrData.writeUInt8(0, 10); // compression
  ihdrData.writeUInt8(0, 11); // filter
  ihdrData.writeUInt8(0, 12); // interlace

  const ihdr = makeChunk("IHDR", ihdrData);
  const idat = makeChunk("IDAT", deflateSync(raw));
  const iend = makeChunk("IEND", Buffer.alloc(0));

  return Buffer.concat([PNG_SIGNATURE, ihdr, idat, iend]);
}

export const FAVICON_ICO_SIZES = [16, 32, 48];

// Multi-size ICO with PNG-compressed entries (supported by all modern
// browsers). Serves as the /favicon.ico fallback for clients that ignore
// the SVG/PNG <link rel="icon"> tags and probe the root path directly.
export function renderFaviconIco(sizes = FAVICON_ICO_SIZES) {
  const pngs = sizes.map((size) => ({ size, png: renderIconPng(size) }));
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(pngs.length, 4);

  let offset = 6 + pngs.length * 16;
  const entries = pngs.map(({ size, png }) => {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0); // width (0 = 256)
    entry.writeUInt8(size >= 256 ? 0 : size, 1); // height
    entry.writeUInt8(0, 2); // palette colors
    entry.writeUInt8(0, 3); // reserved
    entry.writeUInt16LE(1, 4); // color planes
    entry.writeUInt16LE(32, 6); // bits per pixel
    entry.writeUInt32LE(png.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += png.length;
    return entry;
  });

  return Buffer.concat([header, ...entries, ...pngs.map(({ png }) => png)]);
}
