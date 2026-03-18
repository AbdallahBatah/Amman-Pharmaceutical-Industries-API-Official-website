#!/usr/bin/env python3
"""
Download full-resolution product images from ammanpharma.com WordPress CDN.
Replaces existing small thumbnail images with full-size images.
Also generates SQL to update the products table image paths.
"""

import requests
import json
import os
import re
import sys
import hashlib
import psycopg2
from urllib.parse import urlparse, urljoin

try:
    from PIL import Image
    import io
    HAS_PIL = True
except ImportError:
    HAS_PIL = False

SCRIPT_DIR  = os.path.dirname(os.path.abspath(__file__))
PROJECT_DIR = os.path.dirname(SCRIPT_DIR)
UPLOADS_DIR = os.path.join(PROJECT_DIR, "public", "uploads", "products")
INPUT_FILE  = os.path.join(SCRIPT_DIR, "product_image_map.json")

os.makedirs(UPLOADS_DIR, exist_ok=True)

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36",
    "Referer": "https://ammanpharma.com/",
}

SESS = requests.Session()
SESS.headers.update(HEADERS)


def slugify(text):
    text = text.lower().strip()
    text = re.sub(r"[^\w\s-]", "", text)
    text = re.sub(r"[\s_-]+", "-", text)
    text = re.sub(r"^-+|-+$", "", text)
    return text[:70]


def file_hash(content):
    return hashlib.md5(content).hexdigest()[:8]


def is_valid_image(content):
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
    return len(content) > 5000


def get_image_size(content):
    if HAS_PIL:
        try:
            img = Image.open(io.BytesIO(content))
            return img.size
        except Exception:
            pass
    return (0, 0)


def download_image(url, slug):
    """Download image and return local path, or None if failed."""
    if not url:
        return None

    # Try original URL, then strip dimension suffix
    urls_to_try = [url]
    stripped = re.sub(r"-\d+x\d+(\.\w+)$", r"\1", url)
    if stripped != url:
        urls_to_try = [stripped, url]

    for try_url in urls_to_try:
        try:
            resp = SESS.get(try_url, timeout=20)
            if resp.status_code != 200:
                continue
            content = resp.content
            if not is_valid_image(content):
                continue

            parsed = urlparse(try_url)
            ext = os.path.splitext(parsed.path)[1].lower()
            if ext not in (".jpg", ".jpeg", ".png", ".webp", ".gif"):
                ext = ".jpg"

            h = file_hash(content)
            filename = f"{slug}-{h}{ext}"
            filepath = os.path.join(UPLOADS_DIR, filename)

            w, h_px = get_image_size(content)
            with open(filepath, "wb") as f:
                f.write(content)

            size_kb = len(content) // 1024
            print(f"  [DL] {filename} ({size_kb}KB, {w}x{h_px}px)")
            return f"/uploads/products/{filename}"

        except Exception as e:
            print(f"  [ERR] {try_url}: {e}")
            continue

    return None


def main():
    print("=" * 60)
    print("Product Image High-Resolution Downloader")
    print("=" * 60)

    with open(INPUT_FILE) as f:
        products = json.load(f)

    db_url = os.environ.get("DATABASE_URL")
    if not db_url:
        print("ERROR: DATABASE_URL not set")
        sys.exit(1)

    conn = psycopg2.connect(db_url)
    cur = conn.cursor()

    updated = 0
    skipped = 0
    errors = 0

    for i, product in enumerate(products):
        name = product.get("name", "")
        slug = product.get("slug", "")
        full_url = product.get("fullSizeUrl", "")
        product_id = product.get("id", "")
        existing_path = product.get("image", "")

        print(f"\n[{i+1}/{len(products)}] {name[:55]}")

        if not full_url:
            print(f"  [SKIP] No full-size URL")
            skipped += 1
            continue

        # Check if existing image is already high quality
        if existing_path:
            local = os.path.join(PROJECT_DIR, "public", existing_path.lstrip("/"))
            if os.path.exists(local):
                current_size = os.path.getsize(local)
                if current_size >= 20000:
                    print(f"  [OK] Already good quality ({current_size//1024}KB)")
                    skipped += 1
                    continue

        name_slug = slugify(name)
        local_path = download_image(full_url, name_slug)

        if not local_path:
            print(f"  [FAIL] Could not download image")
            errors += 1
            continue

        # Update the database
        if product_id:
            cur.execute(
                "UPDATE products SET image = %s WHERE id = %s",
                (local_path, product_id)
            )
            conn.commit()
            print(f"  [DB] Updated image path → {local_path}")
            updated += 1
        else:
            print(f"  [WARN] No product ID to update DB")

    print(f"\n{'='*60}")
    print(f"Updated: {updated} | Skipped: {skipped} | Errors: {errors}")

    # Final stats
    all_imgs = [f for f in os.listdir(UPLOADS_DIR)]
    print(f"\nTotal product images: {len(all_imgs)}")

    cur.close()
    conn.close()


if __name__ == "__main__":
    main()
