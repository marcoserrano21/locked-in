import { defineConfig } from "vite";
import { ICON_SIZES, renderFaviconIco, renderIconPng } from "./scripts/icon-art.mjs";

const ICON_ASSETS = ICON_SIZES.map((size) => ({
  size,
  fileName: `icons/app-icon-${size}.png`,
  urlPath: `/icons/app-icon-${size}.png`,
}));

function lockedInIconsPlugin() {
  const assetByUrl = new Map(ICON_ASSETS.map((asset) => [asset.urlPath, asset]));
  const cache = new Map();

  return {
    name: "locked-in-icons",
    generateBundle() {
      this.emitFile({ type: "asset", fileName: "favicon.ico", source: renderFaviconIco() });
      for (const { size, fileName } of ICON_ASSETS) {
        this.emitFile({
          type: "asset",
          fileName,
          source: renderIconPng(size),
        });
      }
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const pathname = (req.url || "").split("?")[0];
        if (pathname === "/favicon.ico") {
          const ico = renderFaviconIco();
          res.statusCode = 200;
          res.setHeader("Content-Type", "image/x-icon");
          res.setHeader("Content-Length", String(ico.length));
          res.setHeader("Cache-Control", "no-cache");
          if (req.method === "HEAD") res.end();
          else res.end(ico);
          return;
        }
        const asset = assetByUrl.get(pathname);
        if (!asset) return next();

        let png = cache.get(asset.size);
        if (!png) {
          png = renderIconPng(asset.size);
          cache.set(asset.size, png);
        }

        res.statusCode = 200;
        res.setHeader("Content-Type", "image/png");
        res.setHeader("Content-Length", String(png.length));
        res.setHeader("Cache-Control", "no-cache");
        if (req.method === "HEAD") {
          res.end();
        } else {
          res.end(png);
        }
      });
    },
  };
}

export default defineConfig({
  base: "./",
  publicDir: "public",
  plugins: [lockedInIconsPlugin()],
});
