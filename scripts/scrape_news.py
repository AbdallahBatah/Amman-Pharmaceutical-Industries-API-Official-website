#!/usr/bin/env python3
"""
Amman Pharma NEWS Scraper
Scrapes all news articles from ammanpharma.com/category/api-news/
- Downloads featured images and article images to /public/uploads/news/
- Outputs news_import.json for DB import
"""

import requests
import json
import os
import re
import time
import hashlib
import sys
from urllib.parse import urljoin, urlparse
from bs4 import BeautifulSoup
from datetime import datetime

try:
    from PIL import Image
    import io
    HAS_PIL = True
except ImportError:
    HAS_PIL = False
    print("[WARN] Pillow not available — skipping image validation")

BASE_URL = "https://ammanpharma.com"
NEWS_URL  = "https://ammanpharma.com/category/api-news/"

SCRIPT_DIR  = os.path.dirname(os.path.abspath(__file__))
PROJECT_DIR = os.path.dirname(SCRIPT_DIR)
UPLOADS_DIR = os.path.join(PROJECT_DIR, "public", "uploads", "news")
OUTPUT_FILE = os.path.join(SCRIPT_DIR, "news_import.json")

os.makedirs(UPLOADS_DIR, exist_ok=True)

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9",
    "Referer": "https://ammanpharma.com/",
}

SESSION = requests.Session()
SESSION.headers.update(HEADERS)


def slugify(text):
    """Convert text to a URL-safe slug."""
    text = text.lower().strip()
    text = re.sub(r"[^\w\s-]", "", text)
    text = re.sub(r"[\s_-]+", "-", text)
    text = re.sub(r"^-+|-+$", "", text)
    return text[:80]


def file_hash(content: bytes) -> str:
    return hashlib.md5(content).hexdigest()[:8]


def is_valid_image(content: bytes, url: str = "") -> bool:
    """Return True if content is a real image."""
    if len(content) < 1000:
        return False
    # Check magic bytes
    if content[:3] == b"\xff\xd8\xff":
        return True  # JPEG
    if content[:8] == b"\x89PNG\r\n\x1a\n":
        return True  # PNG
    if content[:4] in (b"RIFF", b"WEBP") or b"WEBP" in content[:12]:
        return True  # WebP
    if content[:6] in (b"GIF87a", b"GIF89a"):
        return True  # GIF
    if HAS_PIL:
        try:
            img = Image.open(io.BytesIO(content))
            img.verify()
            return True
        except Exception:
            return False
    return len(content) > 5000


def download_image(url: str, slug_prefix: str) -> str | None:
    """Download an image and return the local path relative to /public."""
    if not url or url.startswith("data:"):
        return None
    url = url.split("?")[0]  # strip query params
    try:
        resp = SESSION.get(url, timeout=20, stream=True)
        if resp.status_code != 200:
            print(f"  [SKIP] {resp.status_code} for {url}")
            return None
        content = resp.content
        if not is_valid_image(content, url):
            print(f"  [SKIP] Not a valid image: {url}")
            return None

        parsed = urlparse(url)
        ext = os.path.splitext(parsed.path)[1].lower()
        if ext not in (".jpg", ".jpeg", ".png", ".webp", ".gif"):
            ext = ".jpg"

        h = file_hash(content)
        filename = f"{slug_prefix}-{h}{ext}"
        filepath = os.path.join(UPLOADS_DIR, filename)

        if not os.path.exists(filepath):
            with open(filepath, "wb") as f:
                f.write(content)
            print(f"  [DL] {filename} ({len(content)//1024} KB)")
        else:
            print(f"  [EXISTS] {filename}")

        return f"/uploads/news/{filename}"
    except Exception as e:
        print(f"  [ERR] download {url}: {e}")
        return None


def get_best_img_src(tag) -> str | None:
    """Extract the best resolution src from an <img> tag."""
    for attr in ("data-full-url", "data-orig-file", "data-large-file", "data-medium-large-file", "data-src", "src"):
        val = tag.get(attr, "")
        if val and not val.startswith("data:") and "http" in val:
            return val
    # Try srcset
    srcset = tag.get("srcset", "") or tag.get("data-srcset", "")
    if srcset:
        parts = [p.strip() for p in srcset.split(",") if p.strip()]
        best = None
        best_w = 0
        for p in parts:
            pieces = p.rsplit(" ", 1)
            if len(pieces) == 2:
                try:
                    w = int(pieces[1].rstrip("w"))
                    if w > best_w:
                        best_w = w
                        best = pieces[0]
                except ValueError:
                    pass
        if best:
            return best
    return None


def get_all_news_links() -> list[dict]:
    """Crawl paginated news category pages and return all article links."""
    articles = []
    page = 1
    while True:
        url = NEWS_URL if page == 1 else f"{NEWS_URL}page/{page}/"
        print(f"\n[PAGE {page}] {url}")
        try:
            resp = SESSION.get(url, timeout=20)
            if resp.status_code == 404:
                print(f"  No more pages at page {page}")
                break
            resp.raise_for_status()
        except Exception as e:
            print(f"  Error fetching page {page}: {e}")
            break

        soup = BeautifulSoup(resp.text, "lxml")

        # Find article links — WordPress uses <article> or <h2> or <h3> with post links
        found = []
        for article in soup.find_all("article"):
            # Try to get the permalink
            link = article.find("a", href=True)
            title_tag = article.find(["h1", "h2", "h3"])
            if link and title_tag:
                href = link["href"]
                if href.startswith("/"):
                    href = BASE_URL + href
                if href not in [a["url"] for a in articles]:
                    found.append({
                        "url": href,
                        "title_preview": title_tag.get_text(strip=True),
                    })

        # Also try .entry-title links
        for entry in soup.select(".entry-title a, h2.entry-title a, h3.entry-title a, .post-title a"):
            href = entry.get("href", "")
            if not href:
                continue
            if href.startswith("/"):
                href = BASE_URL + href
            if href not in [a["url"] for a in articles] and href not in [a["url"] for a in found]:
                found.append({
                    "url": href,
                    "title_preview": entry.get_text(strip=True),
                })

        if not found:
            print(f"  No articles found on page {page}. Done.")
            break

        print(f"  Found {len(found)} articles on page {page}")
        articles.extend(found)
        page += 1
        time.sleep(0.5)

    return articles


def scrape_article(url: str, title_preview: str) -> dict | None:
    """Scrape a single news article and return structured data."""
    print(f"\n[ARTICLE] {url}")
    try:
        resp = SESSION.get(url, timeout=20)
        resp.raise_for_status()
    except Exception as e:
        print(f"  Error: {e}")
        return None

    soup = BeautifulSoup(resp.text, "lxml")

    # Title
    title_tag = soup.find(["h1", "h2"], class_=lambda c: c and ("entry-title" in c or "post-title" in c))
    if not title_tag:
        title_tag = soup.find("h1")
    title_en = title_tag.get_text(strip=True) if title_tag else title_preview
    print(f"  Title: {title_en}")

    # Date
    date_tag = soup.find("time")
    published_at = None
    if date_tag:
        dt_str = date_tag.get("datetime") or date_tag.get_text(strip=True)
        try:
            # Try ISO format first
            published_at = datetime.fromisoformat(dt_str.replace("Z", "+00:00")).strftime("%Y-%m-%d")
        except Exception:
            try:
                published_at = datetime.strptime(dt_str[:10], "%Y-%m-%d").strftime("%Y-%m-%d")
            except Exception:
                # Try common formats
                for fmt in ("%B %d, %Y", "%d %B %Y", "%Y/%m/%d"):
                    try:
                        published_at = datetime.strptime(dt_str, fmt).strftime("%Y-%m-%d")
                        break
                    except Exception:
                        pass
    print(f"  Date: {published_at}")

    # Featured image (WordPress featured image in meta or first large img)
    featured_img_url = None

    # 1. og:image
    og = soup.find("meta", property="og:image")
    if og and og.get("content"):
        featured_img_url = og["content"]

    # 2. WordPress featured image block
    if not featured_img_url:
        for sel in [".post-thumbnail img", ".wp-post-image", ".entry-thumbnail img", "figure.featured-image img", ".featured-img img"]:
            img = soup.select_one(sel)
            if img:
                featured_img_url = get_best_img_src(img)
                if featured_img_url:
                    break

    # 3. First large image in article content
    if not featured_img_url:
        content_area = soup.find(class_=lambda c: c and any(x in c for x in ["entry-content", "post-content", "article-content"]))
        if content_area:
            for img in content_area.find_all("img"):
                src = get_best_img_src(img)
                if src and not "logo" in src.lower() and not "icon" in src.lower():
                    featured_img_url = src
                    break

    print(f"  Featured img: {featured_img_url}")

    # Download featured image
    slug = slugify(title_en)
    local_img = None
    if featured_img_url:
        local_img = download_image(featured_img_url, slug)

    # Article content (extract clean text)
    content_en = ""
    content_area = (
        soup.find(class_=lambda c: c and "entry-content" in c) or
        soup.find(class_=lambda c: c and "post-content" in c) or
        soup.find("article")
    )
    if content_area:
        # Remove script/style/nav/header/footer
        for tag in content_area.find_all(["script", "style", "nav", "header", "footer", "aside"]):
            tag.decompose()
        content_en = content_area.get_text(separator="\n", strip=True)
        # Clean up excessive whitespace
        content_en = re.sub(r"\n{3,}", "\n\n", content_en)
        content_en = content_en[:8000]  # cap

    # Summary = first 250 chars of content
    summary_en = content_en[:250].strip() if content_en else ""
    if summary_en and len(summary_en) == 250:
        summary_en = summary_en[:240] + "…"

    return {
        "titleEn": title_en,
        "titleAr": title_en,  # Fallback — no AR version on the site
        "summaryEn": summary_en,
        "summaryAr": summary_en,
        "contentEn": content_en,
        "contentAr": "",
        "image": local_img,
        "publishedAt": published_at,
        "url": url,
    }


def main():
    print("=" * 60)
    print("Amman Pharma NEWS Scraper")
    print("=" * 60)

    # 1. Collect all article links
    article_links = get_all_news_links()
    print(f"\nTotal articles found: {len(article_links)}")

    if not article_links:
        print("No articles found. Exiting.")
        sys.exit(1)

    # 2. Scrape each article
    results = []
    for i, item in enumerate(article_links):
        print(f"\n[{i+1}/{len(article_links)}]")
        data = scrape_article(item["url"], item["title_preview"])
        if data:
            results.append(data)
        time.sleep(0.8)

    # 3. Save results
    with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
        json.dump(results, f, ensure_ascii=False, indent=2)

    print(f"\n{'='*60}")
    print(f"Scraped {len(results)} articles")
    print(f"Output: {OUTPUT_FILE}")

    # 4. List downloaded images
    imgs = os.listdir(UPLOADS_DIR)
    print(f"\n/public/uploads/news/ contains {len(imgs)} files:")
    for img in sorted(imgs)[:15]:
        path = os.path.join(UPLOADS_DIR, img)
        size = os.path.getsize(path)
        print(f"  {img} ({size//1024} KB)")


if __name__ == "__main__":
    main()
