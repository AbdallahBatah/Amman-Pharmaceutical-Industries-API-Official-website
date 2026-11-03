import type { RequestHandler } from "express";
import { db } from "./db";
import { newsArticles, products } from "@shared/schema";
import { isHiddenPublicContent } from "@shared/public-content";

// Resolve attachments and language-specific slugs, including filenames that do
// not mention the hidden brand. Refresh to pick up edits made in the admin.
let cache: { expires: number; tokens: Set<string> } | undefined;
let pending: Promise<Set<string>> | undefined;

async function hiddenReferences(): Promise<Set<string>> {
  if (cache && cache.expires > Date.now()) return cache.tokens;
  if (pending) return pending;
  pending = (async () => {
    const [productRows, newsRows] = await Promise.all([
      db.select().from(products),
      db.select().from(newsArticles),
    ]);
    const tokens = new Set<string>();
    for (const row of [...productRows, ...newsRows].filter(isHiddenPublicContent)) {
      for (const [key, value] of Object.entries(row)) {
        if (typeof value !== "string" || value.startsWith("data:")) continue;
        if (["id", "slug", "slugEn", "slugAr"].includes(key)) tokens.add(value);
        // Also collect image/document links embedded in descriptions or HTML.
        for (const match of Array.from(value.matchAll(/\/(?:uploads|attached_assets)\/[^"'<> \n]+/g))) {
          tokens.add(match[0].split("?")[0]);
        }
      }
    }
    cache = { expires: Date.now() + 30_000, tokens };
    return tokens;
  })();
  try {
    return await pending;
  } finally {
    pending = undefined;
  }
}

export const guardPublicContent: RequestHandler = async (req, res, next) => {
  if (!["GET", "HEAD"].includes(req.method)) return next();
  // Original records and previews remain available to administrators.
  if (req.path.startsWith("/api/admin") || req.path.startsWith("/admin")) return next();
  let pathname: string;
  try { pathname = decodeURIComponent(req.path); } catch { return res.sendStatus(400); }
  const blocked = () => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    return res.status(404).send("Not found");
  };
  if (isHiddenPublicContent(pathname)) return blocked();
  if (!/\/(?:uploads|attached_assets|news|الأخبار|product|products|منتج)\//.test(pathname)) return next();
  try {
    const references = await hiddenReferences();
    const segments = pathname.split("/");
    if (Array.from(references).some(token => token.startsWith("/") ? pathname === token : segments.includes(token))) {
      return blocked();
    }
    return next();
  } catch (error) {
    console.error("Public content visibility check failed:", error);
    return res.sendStatus(503);
  }
};
