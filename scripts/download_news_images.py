#!/usr/bin/env python3
"""
Download news article images from ammanpharma.com WordPress CDN
Reads scripts/news_import.json and downloads imageUrl for each article.
Outputs updated news_import_local.json with localImage paths.
"""

import requests
import json
import os
import re
import hashlib
from urllib.parse import urlparse

try:
    from PIL import Image
    import io
    HAS_PIL = True
except ImportError:
    HAS_PIL = False

SCRIPT_DIR  = os.path.dirname(os.path.abspath(__file__))
PROJECT_DIR = os.path.dirname(SCRIPT_DIR)
UPLOADS_DIR = os.path.join(PROJECT_DIR, "public", "uploads", "news")
INPUT_FILE  = os.path.join(SCRIPT_DIR, "news_import.json")
OUTPUT_FILE = os.path.join(SCRIPT_DIR, "news_import_local.json")

os.makedirs(UPLOADS_DIR, exist_ok=True)

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36",
    "Referer": "https://ammanpharma.com/",
}

def slugify(text):
    text = text.lower().strip()
    text = re.sub(r"[^\w\s-]", "", text)
    text = re.sub(r"[\s_-]+", "-", text)
    text = re.sub(r"^-+|-+$", "", text)
    return text[:60]

def file_hash(content):
    return hashlib.md5(content).hexdigest()[:8]

def is_valid_image(content):
    if len(content) < 500:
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
    return len(content) > 2000

def download_image(url, slug):
    """Download image from URL and save locally. Returns local /uploads path."""
    if not url:
        return None
    # Clean URL (remove size suffix like -1024x768)
    clean_url = re.sub(r"-\d+x\d+(\.\w+)$", r"\1", url.split("?")[0])
    # Try original first, then the clean URL
    for try_url in [clean_url, url.split("?")[0]]:
        try:
            resp = requests.get(try_url, headers=HEADERS, timeout=20)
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

            with open(filepath, "wb") as f:
                f.write(content)

            size_kb = len(content) // 1024
            print(f"  [DL] {filename} ({size_kb}KB)")
            return f"/uploads/news/{filename}"

        except Exception as e:
            print(f"  [ERR] {try_url}: {e}")
            continue

    return None

def main():
    print("=" * 60)
    print("News Image Downloader")
    print("=" * 60)

    with open(INPUT_FILE, "r", encoding="utf-8") as f:
        articles = json.load(f)

    print(f"Processing {len(articles)} articles...")

    updated = []
    for i, article in enumerate(articles):
        title = article.get("titleEn", f"article-{i}")
        img_url = article.get("imageUrl")
        print(f"\n[{i+1}/{len(articles)}] {title[:55]}")

        slug = slugify(title)
        local_img = None
        if img_url:
            local_img = download_image(img_url, slug)
        else:
            print("  [SKIP] No image URL")

        article["localImage"] = local_img
        updated.append(article)

    with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
        json.dump(updated, f, ensure_ascii=False, indent=2)

    with_images = sum(1 for a in updated if a.get("localImage"))
    print(f"\n{'='*60}")
    print(f"Done: {with_images}/{len(updated)} articles have local images")
    print(f"Output: {OUTPUT_FILE}")

if __name__ == "__main__":
    main()
