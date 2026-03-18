#!/usr/bin/env python3
"""
Amman Pharma Product Scraper
Scrapes catalog (shop-2) and shop (beline + all shop categories)
then merges, downloads images, and outputs final_product_import.json
"""

import requests
import json
import os
import re
import time
import hashlib
from urllib.parse import urljoin, urlparse
from bs4 import BeautifulSoup

BASE_URL = "https://ammanpharma.com"
UPLOADS_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public", "uploads", "products")
OUTPUT_FILE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "final_product_import.json")

HEADERS = {
    "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.5",
}

SESSION = requests.Session()
SESSION.headers.update(HEADERS)

# Category URL slug → Clean name mapping
CATEGORY_SLUG_MAP = {
    "eye-drop": "Eye Care",
    "eye-care": "Eye Care",
    "skin-care": "Skin Care",
    "respiratory-care": "Respiratory Care",
    "nasal-care": "Nasal Care",
    "medical-device": "Medical Device",
    "ear-care": "Ear Care",
    "personal-care": "Personal Care",
    "beline-en": "BeLine",
    "apisal-line-amman-pharma": "Apisal Line",
    "apisal-line": "Apisal Line",
    "all-products": "General",
}

# Shop categories to scrape for for-sale products
SHOP_CATEGORY_URLS = [
    "https://ammanpharma.com/product-category/all-products/beline-en/",
    "https://ammanpharma.com/product-category/all-products/apisal-line-amman-pharma/",
    "https://ammanpharma.com/product-category/all-products/personal-care/",
]

os.makedirs(UPLOADS_DIR, exist_ok=True)


def clean_html(html_text):
    """Strip all HTML tags and clean whitespace."""
    if not html_text:
        return ""
    soup = BeautifulSoup(html_text, "lxml")
    text = soup.get_text(separator=" ")
    text = re.sub(r'\s+', ' ', text).strip()
    return text


def normalize_name(name):
    """Lowercase + strip for deduplication key."""
    return re.sub(r'\s+', ' ', name.strip().lower())


def extract_category_from_classes(classes):
    """Extract the best category from WooCommerce CSS product classes."""
    if not classes:
        return "General"
    class_str = " ".join(classes) if isinstance(classes, list) else classes
    for slug, name in CATEGORY_SLUG_MAP.items():
        if f"product_cat-{slug}" in class_str:
            return name
    return "General"


def extract_price(soup_el):
    """Extract numeric price in fils/cents (JOD * 1000) from a product element."""
    price_el = soup_el.select_one(".price .amount, .woocommerce-Price-amount")
    if not price_el:
        return 0
    price_text = price_el.get_text(strip=True)
    price_text = re.sub(r'[^\d.,]', '', price_text).replace(',', '')
    try:
        price_float = float(price_text)
        return int(round(price_float * 1000))
    except:
        return 0


def download_image(image_url, product_name):
    """Download image and return local path relative to /public."""
    if not image_url:
        return None
    try:
        ext = os.path.splitext(urlparse(image_url).path)[1].lower()
        if ext not in ['.jpg', '.jpeg', '.png', '.webp', '.gif']:
            ext = '.jpg'
        safe_name = re.sub(r'[^a-z0-9-]', '-', normalize_name(product_name))[:60]
        url_hash = hashlib.md5(image_url.encode()).hexdigest()[:8]
        filename = f"{safe_name}-{url_hash}{ext}"
        filepath = os.path.join(UPLOADS_DIR, filename)
        if not os.path.exists(filepath):
            resp = SESSION.get(image_url, timeout=20, stream=True)
            if resp.status_code == 200:
                with open(filepath, 'wb') as f:
                    for chunk in resp.iter_content(8192):
                        f.write(chunk)
                print(f"  📷 Downloaded: {filename}")
            else:
                print(f"  ⚠️  Image failed ({resp.status_code}): {image_url}")
                return None
        return f"/uploads/products/{filename}"
    except Exception as e:
        print(f"  ⚠️  Image error for {product_name}: {e}")
        return None


def get_soup(url, retries=3):
    """Fetch a URL and return BeautifulSoup."""
    for attempt in range(retries):
        try:
            time.sleep(0.6)
            resp = SESSION.get(url, timeout=20)
            if resp.status_code == 200:
                return BeautifulSoup(resp.text, "lxml")
            print(f"  ⚠️  HTTP {resp.status_code} for {url}")
        except Exception as e:
            print(f"  ⚠️  Error fetching {url}: {e}")
            if attempt < retries - 1:
                time.sleep(2)
    return None


def scrape_product_detail(detail_url):
    """Visit a product detail page and extract full description."""
    soup = get_soup(detail_url)
    if not soup:
        return {"descriptionEn": "", "descriptionAr": "", "nameAr": ""}

    desc_html = ""
    desc_el = soup.select_one(".woocommerce-product-details__short-description, .product-short-description")
    if desc_el:
        desc_html = str(desc_el)

    long_desc_html = ""
    long_el = soup.select_one("#tab-description .woocommerce-Tabs-panel, .woocommerce-Tabs-panel--description")
    if long_el:
        long_desc_html = str(long_el)

    full_desc = clean_html(long_desc_html) or clean_html(desc_html)

    name_ar = ""
    name_el = soup.select_one(".product_title")
    if name_el:
        ar_span = name_el.find(lambda tag: tag.name and tag.get("lang") == "ar")
        if ar_span:
            name_ar = ar_span.get_text(strip=True)

    return {
        "descriptionEn": full_desc,
        "descriptionAr": "",
        "nameAr": name_ar,
    }


def scrape_listing_page(url):
    """Scrape a single product listing page, return list of product dicts."""
    soup = get_soup(url)
    if not soup:
        return [], None

    products = []
    items = soup.select("li.product.type-product")
    print(f"  Found {len(items)} products on {url}")

    for item in items:
        title_el = item.select_one(".woocommerce-loop-product__title")
        if not title_el:
            continue
        name_en = title_el.get_text(strip=True)

        link_el = item.select_one("a.woocommerce-LoopProduct-link, a[href*='/product/']")
        product_url = link_el["href"] if link_el else None

        img_el = item.select_one("img.attachment-woocommerce_thumbnail, img.wp-post-image, img")
        image_url = None
        if img_el:
            image_url = img_el.get("data-src") or img_el.get("src") or img_el.get("data-lazy-src")
            if image_url and "data:image" in image_url:
                image_url = img_el.get("data-src") or img_el.get("data-lazy-src")

        category = extract_category_from_classes(item.get("class", []))
        price = extract_price(item)

        short_desc_el = item.select_one(".product-short-description, .woocommerce-product-details__short-description")
        short_desc = clean_html(str(short_desc_el)) if short_desc_el else ""

        products.append({
            "nameEn": name_en,
            "nameAr": "",
            "category": category,
            "image_url": image_url,
            "product_url": product_url,
            "price": price,
            "descriptionEn": short_desc,
            "descriptionAr": "",
        })

    next_link = soup.select_one("a.next.page-numbers")
    next_url = next_link["href"] if next_link else None
    return products, next_url


def scrape_all_pages(start_url, label):
    """Scrape all paginated pages starting from start_url."""
    all_products = []
    url = start_url
    page = 1
    while url:
        print(f"  [{label}] Scraping page {page}: {url}")
        products, next_url = scrape_listing_page(url)
        all_products.extend(products)
        url = next_url
        page += 1
    print(f"  [{label}] Total scraped: {len(all_products)} products")
    return all_products


def main():
    print("\n" + "="*60)
    print("  Amman Pharma Product Scraper")
    print("="*60 + "\n")

    # ─── Source A: Catalog (shop-2, NOT for sale) ───────────────
    print("📦 Source A: Scraping Catalog (shop-2)...")
    catalog_raw = scrape_all_pages("https://ammanpharma.com/shop-2/", "Catalog")

    # ─── Source B: Shop (for sale) ───────────────────────────────
    print("\n🛒 Source B: Scraping Shop categories (for sale)...")
    shop_raw = []
    for cat_url in SHOP_CATEGORY_URLS:
        shop_raw.extend(scrape_all_pages(cat_url, cat_url.split("/")[-2]))

    # Deduplicate shop by name
    seen_shop = {}
    for p in shop_raw:
        key = normalize_name(p["nameEn"])
        if key not in seen_shop or (p["price"] > 0 and seen_shop[key]["price"] == 0):
            seen_shop[key] = p
    shop_deduped = list(seen_shop.values())
    print(f"\n  Shop (deduplicated): {len(shop_deduped)} products")

    # ─── Merge: catalog + shop ───────────────────────────────────
    print("\n🔀 Merging and deduplicating...")
    merged = {}

    # First, add catalog products (is_for_sale=false)
    for p in catalog_raw:
        key = normalize_name(p["nameEn"])
        merged[key] = {**p, "isForSale": False}

    # Then overlay shop products (is_for_sale=true), keeping catalog description if richer
    shop_names = set()
    for p in shop_deduped:
        key = normalize_name(p["nameEn"])
        shop_names.add(key)
        existing = merged.get(key, {})
        merged[key] = {
            **p,
            "isForSale": True,
            "descriptionEn": existing.get("descriptionEn") or p.get("descriptionEn", ""),
        }

    all_products = list(merged.values())
    print(f"  Merged total: {len(all_products)} unique products")

    # ─── Fetch detail pages for full descriptions ─────────────────
    print("\n📖 Fetching product detail pages for full descriptions...")
    for i, p in enumerate(all_products):
        if not p.get("product_url"):
            continue
        print(f"  [{i+1}/{len(all_products)}] {p['nameEn']}")
        detail = scrape_product_detail(p["product_url"])
        if detail["descriptionEn"] and (not p.get("descriptionEn") or len(detail["descriptionEn"]) > len(p.get("descriptionEn", ""))):
            p["descriptionEn"] = detail["descriptionEn"]
        if detail.get("nameAr"):
            p["nameAr"] = detail["nameAr"]

    # ─── Download images ──────────────────────────────────────────
    print("\n🖼  Downloading images...")
    for i, p in enumerate(all_products):
        if p.get("image_url"):
            local_path = download_image(p["image_url"], p["nameEn"])
            p["image"] = local_path
        else:
            p["image"] = None

    # ─── Build final output ───────────────────────────────────────
    print("\n✅ Building final output...")
    categories = set()
    final = []
    for p in all_products:
        cat = p.get("category", "General")
        categories.add(cat)
        final.append({
            "nameEn": p["nameEn"],
            "nameAr": p.get("nameAr") or "",
            "category": cat,
            "descriptionEn": p.get("descriptionEn") or "",
            "descriptionAr": "",
            "image": p.get("image"),
            "isForSale": p.get("isForSale", False),
            "price": p.get("price", 0) if p.get("isForSale") else 0,
            "stock": 100 if p.get("isForSale") else 0,
            "discountPercent": 0,
            "buttonTextOverride": None,
            "status": "active",
            "sortOrder": 0,
            "seoTitle": None,
            "seoDescription": None,
            "focusKeyword": None,
            "imageAlt": p["nameEn"],
        })

    # Sort: for-sale first, then catalog
    final.sort(key=lambda x: (not x["isForSale"], x["nameEn"]))

    with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
        json.dump(final, f, ensure_ascii=False, indent=2)

    # ─── Summary ──────────────────────────────────────────────────
    catalog_count = len(catalog_raw)
    shop_count = len(shop_deduped)
    for_sale = sum(1 for p in final if p["isForSale"])
    not_for_sale = sum(1 for p in final if not p["isForSale"])
    with_images = sum(1 for p in final if p.get("image"))

    print("\n" + "="*60)
    print("  SCRAPING SUMMARY")
    print("="*60)
    print(f"  Total Products Scraped from Catalog (shop-2):  {catalog_count}")
    print(f"  Total Products Scraped from Shop (for sale):   {shop_count}")
    print(f"  Number of Unique Categories Identified:        {len(categories)}")
    print(f"  Categories: {', '.join(sorted(categories))}")
    print(f"")
    print(f"  Final merged products:  {len(final)}")
    print(f"    → For Sale (shop):    {for_sale}")
    print(f"    → Catalog only:       {not_for_sale}")
    print(f"    → With images:        {with_images}")
    print(f"")
    print(f"  ✅ Output saved to: {OUTPUT_FILE}")
    print(f"  📁 Images saved to: {UPLOADS_DIR}")
    print("="*60 + "\n")


if __name__ == "__main__":
    main()
