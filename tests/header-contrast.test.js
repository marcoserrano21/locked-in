import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../src/style.css", import.meta.url), "utf8");

function tokensFor(theme) {
  const blocks = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
  const block = blocks.find(([, sel]) =>
    theme === "dark"
      ? sel.includes('[data-theme="dark"]')
      : sel.trim() === `[data-theme="${theme}"]`
  );
  assert.ok(block, `${theme} theme block exists`);
  const tokens = {};
  for (const [, name, value] of block[2].matchAll(/(--header-[\w-]+):\s*(#[0-9a-f]{6})/gi)) {
    tokens[name] = value;
  }
  return tokens;
}

function luminance(hex) {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = channels.map((c) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function ratio(fg, bg) {
  const a = luminance(fg);
  const b = luminance(bg);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

for (const theme of ["dark", "light", "high"]) {
  test(`page header text is AA on header background (${theme})`, () => {
    const t = tokensFor(theme);
    for (const name of ["--header-bg", "--header-text", "--header-soft", "--header-eyebrow"]) {
      assert.ok(t[name], `${theme} defines ${name}`);
    }
    for (const name of ["--header-text", "--header-soft", "--header-eyebrow"]) {
      assert.ok(
        ratio(t[name], t["--header-bg"]) >= 4.5,
        `${theme} ${name} ratio ${ratio(t[name], t["--header-bg"]).toFixed(2)} >= 4.5`
      );
    }
  });
}

test("page header uses header tokens, body has no fixed dark classes", () => {
  assert.match(css, /\.page-header\s*\{[^}]*background:\s*var\(--header-bg\)/);
  assert.match(css, /\.page-header \.eyebrow\s*\{[^}]*color:\s*var\(--header-eyebrow\)/);
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.doesNotMatch(html, /bg-ink|text-mist/);
});
