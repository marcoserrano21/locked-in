import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../src/style.css", import.meta.url), "utf8");
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const themeJs = readFileSync(new URL("../src/theme.js", import.meta.url), "utf8");

function tokensFor(theme) {
  const blocks = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
  const block = blocks.find(([, sel]) =>
    theme === "dark"
      ? sel.includes('[data-theme="dark"]')
      : sel.trim() === `[data-theme="${theme}"]`
  );
  assert.ok(block, `${theme} theme block exists`);
  const tokens = {};
  for (const [, name, value] of block[2].matchAll(/(--[\w-]+):\s*([^;]+);/g)) {
    tokens[name] = value.trim();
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

const REQUIRED = [
  "--page-bg", "--backdrop", "--toast-bg", "--toast-text", "--modal-bg",
  "--modal-text", "--nav-text", "--nav-mute", "--stats-text", "--stats-strong",
  "--danger-ink", "--milestone-ink", "--welcome-input-bg",
];

for (const theme of ["dark", "light", "high"]) {
  test(`theme background tokens exist and text is AA (${theme})`, () => {
    const t = tokensFor(theme);
    for (const name of REQUIRED) assert.ok(t[name], `${theme} defines ${name}`);
    const pairs = [
      ["--text", "--page-bg"], ["--text-soft", "--page-bg"], ["--mute", "--page-bg"],
      ["--stats-text", "--page-bg"], ["--stats-strong", "--page-bg"],
      ["--build", "--page-bg"],
      ["--text", "--surface"], ["--mute", "--surface"], ["--text-soft", "--surface"],
      ["--toast-text", "--toast-bg"], ["--modal-text", "--modal-bg"],
      ["--nav-text", "--page-bg"], ["--nav-mute", "--page-bg"],
      ["--danger-ink", "--danger"], ["--milestone-ink", "--accent-milestone"],
      ["--header-text", "--header-bg"], ["--header-soft", "--header-bg"],
      ["--header-eyebrow", "--header-bg"],
    ];
    for (const [fg, bg] of pairs) {
      assert.match(t[fg], /^#[0-9a-f]{6}$/i, `${theme} ${fg} is hex`);
      assert.match(t[bg], /^#[0-9a-f]{6}$/i, `${theme} ${bg} is hex`);
      assert.ok(
        ratio(t[fg], t[bg]) >= 4.5,
        `${theme} ${fg} on ${bg} ratio ${ratio(t[fg], t[bg]).toFixed(2)} >= 4.5`
      );
    }
  });
}

test("shell surfaces are token-bound, no fixed dark background leaks", () => {
  const bound = [
    [/html\s*\{[^}]*background-color:\s*var\(--page-bg\)/, "html"],
    [/body\s*\{[^}]*background-color:\s*var\(--page-bg\)/, "body"],
    [/#app\s*\{[^}]*background-color:\s*var\(--page-bg\)/, "#app"],
    [/\.screen\s*\{[^}]*background-color:\s*var\(--page-bg\)/, ".screen"],
    [/\.stats-inline\s*\{[^}]*background-color:\s*var\(--page-bg\)[^}]*color:\s*var\(--stats-text\)/, ".stats-inline"],
    [/\.nav-shell\s*\{[^}]*background:\s*var\(--nav\)[^}]*color:\s*var\(--nav-text\)/, ".nav-shell"],
    [/\.modal-backdrop\s*\{[^}]*background:\s*var\(--backdrop\)/, ".modal-backdrop"],
    [/\.modal-sheet\s*\{[^}]*background:\s*var\(--modal-bg\)[^}]*color:\s*var\(--modal-text\)/, ".modal-sheet"],
    [/\.app-toast\s*\{[^}]*background:\s*var\(--toast-bg\)[^}]*color:\s*var\(--toast-text\)/, ".app-toast"],
    [/\.workout-completion\s*\{[^}]*background:\s*var\(--page-bg\)/, ".workout-completion"],
  ];
  for (const [re, name] of bound) assert.match(css, re, `${name} token-bound`);

  // Outside the three token blocks, no hardcoded background colors remain
  // (shadows and mask gradients are not surfaces).
  const withoutTokens = css
    .replace(/:root,\s*\[data-theme="dark"\]\s*\{[^}]*\}/, "")
    .replace(/\[data-theme="light"\]\s*\{[^}]*\}/, "")
    .replace(/\[data-theme="high"\]\s*\{[^}]*\}/, "");
  assert.doesNotMatch(withoutTokens, /background(?:-color)?:\s*#[0-9a-f]{3,8}/i);
  assert.doesNotMatch(withoutTokens, /background(?:-color)?:\s*rgba?\(/i);
});

test("early theme bootstrap paints canvas before bundle load", () => {
  assert.match(html, /marco-theme:guest:/);
  assert.match(html, /root\.setAttribute\("data-theme", theme\)/);
  assert.match(html, /root\.style\.backgroundColor = bg/);
  assert.match(html, /html\[data-theme="light"\][^{]*\{ background-color: #f3f1eb; \}/);
  assert.match(html, /html\[data-theme="light"\] #app-splash \{ background: #f3f1eb;/);
  assert.doesNotMatch(html, /bg-ink|text-mist/);
});

test("applyTheme syncs canvas inline, never early-returns stale", () => {
  assert.match(themeJs, /root\.style\.backgroundColor = THEME_BG\[next\]/);
  assert.match(themeJs, /document\.body\.style\.backgroundColor = THEME_BG\[next\]/);
  const applyThemeBody = themeJs.slice(themeJs.indexOf("export function applyTheme"));
  assert.doesNotMatch(applyThemeBody, /current === next/);
});
