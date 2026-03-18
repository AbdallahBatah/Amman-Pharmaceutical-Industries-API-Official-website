#!/usr/bin/env python3
"""
Amman Pharma Product Image Re-Scraper
- Scans all product pages on ammanpharma.com
- Downloads the highest-resolution image available for each product
- Renames with SEO-friendly names
- Updates the database image path
- Outputs product_image_migration.json
"""

import requests
import json
import os
import re
import sys
import time
import hashlib
from urllib.parse import urljoin, urlparse
from bs4 import BeautifulSoup

try:
    from PIL import Image
    import io
    HAS_PIL = True
except ImportError:
    HAS_PIL = False
    print("[WARN] Pillow not available — skipping image validation")

BASE_URL    = "https://ammanpharma.com"
SHOP_URLS   = [
    "https://ammanpharma.com/shop-2/",
    "https://ammanpharma.com/product-category/all-products/beline-en/",
]

SCRIPT_DIR  = os.path.dirname(os.path.abspath(__file__))
PROJECT_DIR = os.path.dirname(SCRIPT_DIR)
UPLOADS_DIR = os.path.join(PROJECT_DIR, "public", "uploads", "products")
OUTPUT_FILE = os.path.join(SCRIPT_DIR, "product_image_migration.json")

os.makedirs(UPLOADS_DIR, exist_ok=True)

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9",
    "Referer": "https://ammanpharma.com/",
}

SESSION = requests.Session()
SESSION.headers.update(HEADERS)


def slugify(text):
    text = text.lower().strip()
    text = re.sub(r"[^\w\s-]", "", text)
    text = re.sub(r"[\s_-]+", "-", text)
    text = re.sub(r"^-+|-+$", "", text)
    return text[:70]


def file_hash(content: bytes) -> str:
    return hashlib.md5(content).hexdigest()[:8]


def is_valid_image(content: bytes) -> bool:
    if len(content) < 1000:
        return False
    if content[:3] == b"\xff\xd8\xff":
        return True
    if content[:8] == b"\x89PNG\r\n\x1a\n":
        return True
    if b"WEBP" in content[:12]:
        return True
    if HAS_PIL:
        try:
            img = Image.open(io.BytesIO(content))
            img.verify()
            return True
        except Exception:
            return False
    return len(content) > 3000


def get_img_dimensions(content: bytes) -> tuple[int, int]:
    """Return (width, height) of image content, or (0,0) if unknown."""
    if HAS_PIL:
        try:
            img = Image.open(io.BytesIO(content))
            return img.size
        except Exception:
            pass
    return (0, 0)


def get_best_img_src(tag) -> str | None:
    """Extract the highest-resolution src from an img tag."""
    candidates = []

    # Direct attributes (highest quality first)
    for attr in ("data-full-url", "data-orig-file", "data-large-file"):
        val = tag.get(attr, "")
        if val and "http" in val and not val.startswith("data:"):
            candidates.append((9999, val))

    for attr in ("data-medium-large-file", "data-src"):
        val = tag.get(attr, "")
        if val and "http" in val and not val.startswith("data:"):
            candidates.append((1000, val))

    # srcset — parse and pick highest width
    srcset = tag.get("srcset", "") or tag.get("data-srcset", "")
    if srcset:
        for part in srcset.split(","):
            part = part.strip()
            pieces = part.rsplit(" ", 1)
            if len(pieces) == 2:
                try:
                    w = int(pieces[1].rstrip("w"))
                    candidates.append((w, pieces[0].strip()))
                except ValueError:
                    candidates.append((500, pieces[0].strip()))
            elif pieces[0]:
                candidates.append((500, pieces[0].strip()))

    # Regular src
    src = tag.get("src", "")
    if src and "http" in src and not src.startswith("data:"):
        candidates.append((300, src))

    if not candidates:
        return None

    # Sort by quality desc
    candidates.sort(key=lambda x: x[0], reverse=True)
    return candidates[0][1]


def download_image(url: str, name_slug: str) -> tuple[str | None, int, int]:
    """
    Download image, save locally with SEO-friendly name.
    Returns (local_path, width, height) or (None, 0, 0)
    """
    if not url:
        return None, 0, 0
    url = url.split("?")[0]
    try:
        resp = SESSION.get(url, timeout=25, stream=True)
        if resp.status_code != 200:
            return None, 0, 0
        content = resp.content
        if not is_valid_image(content):
            print(f"    [INVALID] {url} ({len(content)} bytes)")
            return None, 0, 0

        w, h = get_img_dimensions(content)

        parsed = urlparse(url)
        ext = os.path.splitext(parsed.path)[1].lower()
        if ext not in (".jpg", ".jpeg", ".png", ".webp", ".gif"):
            # Detect from content
            if content[:3] == b"\xff\xd8\xff":
                ext = ".jpg"
            elif content[:8] == b"\x89PNG\r\n\x1a\n":
                ext = ".png"
            elif b"WEBP" in content[:12]:
                ext = ".webp"
            else:
                ext = ".jpg"

        filename = f"{name_slug}-{file_hash(content)}{ext}"
        filepath = os.path.join(UPLOADS_DIR, filename)

        # Check if an existing file is bigger/better
        existing = [f for f in os.listdir(UPLOADS_DIR) if f.startswith(name_slug + "-")]
        if existing:
            existing_path = os.path.join(UPLOADS_DIR, existing[0])
            existing_size = os.path.getsize(existing_path)
            if existing_size >= len(content):
                # Keep existing — it's the same or better quality
                return f"/uploads/products/{existing[0]}", w, h

        with open(filepath, "wb") as f:
            f.write(content)
        print(f"    [DL] {filename} ({len(content)//1024}KB, {w}x{h}px)")
        return f"/uploads/products/{filename}", w, h

    except Exception as e:
        print(f"    [ERR] {url}: {e}")
        return None, 0, 0


def get_all_product_links(shop_url: str) -> list[dict]:
    """Collect all product page links from a shop URL (all pages)."""
    products = []
    page = 1
    while True:
        url = shop_url if page == 1 else f"{shop_url}page/{page}/"
        print(f"  [PAGE {page}] {url}")
        try:
            resp = SESSION.get(url, timeout=20)
            if resp.status_code == 404:
                break
            resp.raise_for_status()
        except Exception as e:
            print(f"  Error: {e}")
            break

        soup = BeautifulSoup(resp.text, "lxml")

        found = []
        # WooCommerce product grid
        for item in soup.select(".product, li.product, .products li"):
            link = item.find("a", href=True)
            name_tag = item.find(["h2", "h3", ".woocommerce-loop-product__title", ".product-title"])
            if link:
                href = link["href"]
                name = name_tag.get_text(strip=True) if name_tag else ""
                if href not in [p["url"] for p in products]:
                    found.append({"url": href, "name": name})

        if not found:
            print(f"  No more products on page {page}")
            break

        print(f"  Found {len(found)} products")
        products.extend(found)
        page += 1
        time.sleep(0.5)

    return products


def scrape_product_image(url: str, name: str) -> dict | None:
    """Visit a product page and get the highest-resolution product image."""
    print(f"  [PRODUCT] {name[:50]} — {url}")
    try:
        resp = SESSION.get(url, timeout=20)
        resp.raise_for_status()
    except Exception as e:
        print(f"    Error: {e}")
        return None

    soup = BeautifulSoup(resp.text, "lxml")

    # Try WooCommerce product image selectors (highest resolution first)
    img_url = None

    # 1. WooCommerce featured product image (full size link)
    for a in soup.select(".woocommerce-product-gallery__image a"):
        href = a.get("href", "")
        if href and "http" in href and not href.startswith("data:"):
            img_url = href
            break

    # 2. WooCommerce product gallery img
    if not img_url:
        for sel in [
            ".woocommerce-product-gallery__image img",
            ".wp-post-image",
            ".product-images img",
            "figure.woocommerce-product-gallery__image img",
        ]:
            img_tag = soup.select_one(sel)
            if img_tag:
                img_url = get_best_img_src(img_tag)
                if img_url:
                    break

    # 3. og:image
    if not img_url:
        og = soup.find("meta", property="og:image")
        if og:
            img_url = og.get("content")

    if not img_url:
        # Try any product-looking image
        for img in soup.find_all("img"):
            src = get_best_img_src(img)
            if src and "product" in src.lower():
                img_url = src
                break

    if not img_url:
        print(f"    [SKIP] No image found")
        return None

    # Get page title as fallback name
    if not name:
        h1 = soup.find("h1")
        name = h1.get_text(strip=True) if h1 else "product"

    slug = slugify(name)
    local_path, w, h = download_image(img_url, slug)

    return {
        "nameEn": name,
        "url": url,
        "imageUrl": img_url,
        "localPath": local_path,
        "width": w,
        "height": h,
        "slug": slug,
    }


def main():
    print("=" * 60)
    print("Amman Pharma Product Image Re-Scraper")
    print("=" * 60)
    print(f"Output dir: {UPLOADS_DIR}")
    print(f"Existing images: {len(os.listdir(UPLOADS_DIR))}")

    # Collect all product links from all shop URLs
    all_products: dict[str, dict] = {}
    for shop_url in SHOP_URLS:
        print(f"\n[SOURCE] {shop_url}")
        links = get_all_product_links(shop_url)
        for p in links:
            if p["url"] not in all_products:
                all_products[p["url"]] = p

    print(f"\nTotal unique products found: {len(all_products)}")

    # Scrape each product page for image
    results = []
    skipped = 0
    for i, (url, info) in enumerate(all_products.items()):
        print(f"\n[{i+1}/{len(all_products)}]")
        data = scrape_product_image(url, info.get("name", ""))
        if data and data.get("localPath"):
            results.append(data)
        else:
            skipped += 1
        time.sleep(0.6)

    # Save migration file
    with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
        json.dump(results, f, ensure_ascii=False, indent=2)

    print(f"\n{'='*60}")
    print(f"Products processed: {len(results)} with images, {skipped} skipped")
    print(f"Migration file: {OUTPUT_FILE}")

    # Show file structure
    all_files = sorted(os.listdir(UPLOADS_DIR))
    print(f"\n/public/uploads/products/ — {len(all_files)} files:")
    for f in all_files[:15]:
        path = os.path.join(UPLOADS_DIR, f)
        size = os.path.getsize(path)
        print(f"  {f} ({size//1024} KB)")
    if len(all_files) > 15:
        print(f"  ... and {len(all_files) - 15} more")


if __name__ == "__main__":
    main()
