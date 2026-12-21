# Amman Pharmaceutical Industries (API) - Enterprise Website

## Overview
Professional bilingual (English/Arabic) enterprise website for Amman Pharmaceutical Industries (API), a leading pharmaceutical manufacturer in the MENA region established in 1989.

## Tech Stack
- **Frontend:** React + TypeScript + Vite + Tailwind CSS + shadcn/ui
- **Backend:** Express.js + TypeScript
- **Database:** PostgreSQL with Drizzle ORM
- **Routing:** wouter (frontend), Express (backend)
- **State:** TanStack React Query
- **i18n:** Custom context-based bilingual system (EN/AR with RTL support)
- **Auth:** passport-local + express-session (admin dashboard)

## Architecture
```
client/src/
  App.tsx              - Main app with public/admin route split; all routes language-prefixed (/en/..., /ar/...)
  lib/i18n.tsx         - Bilingual translation system; UrlLangSync component syncs lang from URL
  lib/routes.ts        - ROUTE_SLUGS map, localePath(), switchLangPath(), getLangFromPath() helpers
  components/layout/   - Header, Footer, Layout components
  components/admin/    - AdminLayout.tsx (sidebar + auth guard)
  components/ui/       - shadcn components + PageHero, StatCounter
  pages/               - Public page components (18 pages)
  pages/admin/         - Admin dashboard pages (8 pages)

server/
  index.ts             - Express entry point with seeding
  auth.ts              - passport-local, session, requireAuth/requireRole middleware
  routes.ts            - Public API routes + registers admin routes
  admin-routes.ts      - Admin CRUD API routes with RBAC
  chatbot-routes.ts    - AI chatbot SSE streaming endpoint
  storage.ts           - Database storage layer (IStorage interface)
  db.ts                - Neon PostgreSQL connection
  seed.ts              - Seed data for products, leaders, news

shared/
  schema.ts            - Drizzle schemas for all tables
```

## Database Tables
- **users** - Auth (varchar id, username, password, role: super_admin/editor/shop_manager)
- **products** - 116 real pharmaceutical products scraped from ammanpharma.com. EN/AR names, categories, descriptions, detailsEn/detailsAr (rich HTML), price (cents), status (active/draft/out_of_stock/not_available/archived), stock, discountPercent, SEO fields, `slug` (unique, auto-generated). Full-resolution product images (1600x1600px) at /uploads/products/. isForSale flag distinguishes shop items (34) from catalog-only (82).
- **product_categories** - Many-to-many join table (productId, categoryId) for multi-category assignment
- **news_articles** - 35 company news articles scraped from ammanpharma.com with EN/AR titles, real content excerpts as summaries, and local images at /uploads/news/
- **leaders** - Executive leadership team with EN/AR bios and qualifications
- **contact_messages** - Contact form submissions
- **safety_reports** - Pharmacovigilance adverse event reports
- **job_applications** - Career applications with CV file path
- **orders** - Orders with customer info, address, items (jsonb), subtotal/shipping/tax/discount/total (cents), tracking number, payment method, delivery method (delivery/pickup), delivery speed (standard/fast/express), shipping notes, coupon code, status, soft delete
- **shipping_settings** - Single-row JSONB config for dynamic shipping management (zones, pricing, methods, free threshold, blackout)
- **customers** - Customer directory (name, email, phone, company)
- **coupons** - Discount coupons (code, type, value, expiry, usage tracking, active flag)
- **categories** - Hierarchical product categories with EN/AR names, slug, thumbnails, SEO fields
- **conversations** / **messages** - AI chatbot conversation logs

## Product Categories
Eye Care, Skin Care, Respiratory Care, Nasal Care, Medical Device, Ear Care, Personal Care, BeLine, Apisal Line

## Pages (18 public + 8 admin)
### Public
Home, About, Strategy, Leadership, Board of Directors, Corporate Responsibility, Journey, Facilities, Quality, Markets, CMO, Business Development, Partnerships, News, Products, Contact, Careers, Pharmacovigilance (Safety), Cart, Checkout, Thank You

### Admin Dashboard (/admin/*)
Login, Dashboard, Orders (CRUD + trash + CSV export), Customers (CRUD), Coupons (CRUD + active toggle), Invoices (PDF generation), Shipping (zone/method/pricing management), Products (CRUD + bulk import/export), Categories (CRUD with hierarchy + SEO), News (CRUD), Contact Messages, Safety Reports, Job Applications, Reports (analytics), Settings, Status (system health), Users (super_admin only)

## URL Structure (Language-Prefixed Routes)
All public pages use language-prefixed URLs:
- English: `/en/page-name` (e.g., `/en/about`, `/en/news/article-slug`, `/en/products`)
- Arabic: `/ar/اسم-الصفحة` (e.g., `/ar/عن-الشركة`, `/ar/الأخبار/عنوان-المقال`, `/ar/المنتجات`)
- Root `/` redirects to `/en`
- Admin routes remain unprefixed: `/admin/...`
- `client/src/lib/routes.ts` contains the ROUTE_SLUGS map and helper functions:
  - `localePath(enSlug, lang, trailing?)` — generate localized path
  - `switchLangPath(currentPath, newLang)` — convert URL between languages
  - `getLangFromPath(path)` — extract lang from URL prefix
- Language toggle in Header navigates to the equivalent page in the other language

## Key Features
- Full bilingual support (English LTR / Arabic RTL)
- Deep Maroon/Burgundy (#8B1A3A) primary color from API branding
- Responsive design across all breakpoints
- Animated stat counters on homepage
- Product catalog with category pill filters, search, prices, Add to Cart, product detail modal with rich HTML descriptions (DOMPurify-sanitized), and Gemini AI Product Assistant chat. Product grid and detail dialogs display real 1600x1600px product images from /uploads/products/
- AI-powered smart search: Gemini translates Arabic queries and maps semantic intent to products/categories (POST /api/search/smart); debounced with AbortController; bilingual info banner; falls back to AI only when basic text match finds no results
- Rich Text Editor (react-quill-new) in admin for product details (detailsEn/detailsAr HTML fields); React aliased in vite.config.ts to prevent duplicate React
- Shopping cart with localStorage persistence (React context)
- Full checkout flow: customer info, Jordan address picker (12 governorates + cities), shipping/payment, coupon codes
- Dynamic shipping management: zone-based pricing (Zone 1: Amman, Zone 2: Rest of Jordan), 3 delivery speeds (standard/fast/express), store pickup option, free shipping threshold with cart progress bar, express blackout hours, admin control panel
- Shipping config: shared/shipping.ts (types, calculations, zone mapping); Admin: /admin/shipping
- Payment methods: COD (active), Card + Wallet (placeholders)
- Order summary with tax (16%), shipping, discounts
- Thank You page with tracking number and Print Receipt
- Jordan locations: client/src/lib/jordan-locations.ts
- Cart state: client/src/lib/cart.tsx (CartProvider context)
- Contact form with backend persistence and toast notifications
- Job application form with CV upload (PDF/DOCX, stored in /uploads)
- AI Chatbot (Gemini-powered, RAG with company knowledge base, floating widget)
- Pharmacovigilance page with adverse event reporting form
- Secure admin dashboard with RBAC (super_admin, editor, shop_manager)
- Admin CMS: full e-commerce + content management
- Orders management with trash/restore, CSV export
- Customers directory, coupons with active toggles, invoices PDF
- Categories with hierarchy, thumbnails, SEO
- Reports dashboard, site settings, system status
- Bulk product import (CSV, XLSX, JSON) and export (CSV, XLSX) with downloadable templates
- Bulk product actions: multi-select, update stock/price/discount, change category, set status, delete (with preview modal, progress indicator, transaction safety)
- Multi-category assignment: M:M product-categories join table, admin multi-select with tag chips, migration endpoint
- Timeline-based company journey
- SEO: react-helmet-async for dynamic meta tags, per-page titles/descriptions, OG tags, JSON-LD schemas
- SEO endpoints: /sitemap.xml, /robots.txt, /llms.txt, /.well-known/llms-full.txt
- Professional branded 404 page with search and category links
- Product status system: active, draft, out_of_stock, not_available, archived (replaces old forSale/archived booleans)

## Color Theme
Primary: HSL 348 70% 35% (Deep Maroon/Burgundy matching API logo)

## API Endpoints
### Public
- GET /api/products - All active/out_of_stock products (public storefront)
- GET /api/products/slug/:slug - Get single product by slug (for ProductDetail page SEO URLs)
- GET /sitemap.xml - Dynamic XML sitemap
- GET /robots.txt - Crawler directives
- GET /llms.txt - AI crawler summary
- GET /.well-known/llms-full.txt - Extended AI crawler info
- GET /api/news - All news articles
- GET /api/leaders - All leadership team members
- POST /api/contact - Submit contact form
- POST /api/job-applications - Submit job application with CV upload
- POST /api/safety-reports - Submit adverse event report
- POST /api/checkout - Create order from cart (validates items, address, coupon)
- GET /api/shipping/config - Public shipping configuration (methods, zones, pricing, free threshold)
- POST /api/coupons/validate - Validate coupon code (returns discount type/value)
- GET /api/orders/:id - Get order by ID (for thank-you page)
- POST /api/chat - AI chatbot (SSE streaming, accepts optional productContext for product-specific prompts)
- POST /api/search/smart - AI-powered search (Gemini translates Arabic, maps semantic intent to products/categories)
- GET /api/chat/logs - Chat logs (requires SESSION_SECRET)

### Admin (all require auth)
- POST /api/admin/login - Admin login
- POST /api/admin/logout - Admin logout
- GET /api/admin/me - Current admin user
- GET /api/admin/stats - Dashboard statistics
- GET/POST/PUT/DELETE /api/admin/products - Product CRUD
- POST /api/admin/products/import - Bulk product import (accepts JSON rows parsed from CSV/XLSX/JSON on client)
- GET /api/admin/products/export?format=csv|xlsx - Export products as CSV or Excel
- GET /api/admin/products/template?format=csv|xlsx - Download import template with sample rows
- GET/POST/PUT/DELETE /api/admin/news - News article CRUD
- GET /api/admin/contact-messages - View contact messages
- GET /api/admin/safety-reports - View safety reports
- GET /api/admin/job-applications - View job applications
- GET/POST/DELETE /api/admin/users - User management (super_admin only)
- GET/POST/PUT/DELETE /api/admin/orders - Order CRUD (DELETE = soft delete)
- POST /api/admin/orders/:id/restore - Restore trashed order
- DELETE /api/admin/orders/:id/permanent - Permanently delete order (super_admin)
- GET /api/admin/orders/export - Export orders CSV
- GET/POST/PUT/DELETE /api/admin/customers - Customer CRUD
- GET/POST/PUT/DELETE /api/admin/coupons - Coupon CRUD
- POST /api/admin/products/bulk - Bulk actions (update_stock, update_price, set_discount, change_category, set_status, delete)
- GET /api/admin/products/:id/categories - Get product's assigned categories
- PUT /api/admin/products/:id/categories - Set product's categories (M:M)
- POST /api/admin/products/migrate-categories - One-time migration of category text to join table
- GET/POST/PUT/DELETE /api/admin/categories - Category CRUD
- GET /api/admin/shipping - Get shipping configuration
- PUT /api/admin/shipping - Update shipping configuration

## Admin Dashboard
- Default credentials: username=Ammanpharmaadmin, password=[user-configured], role=super_admin
- RBAC roles: super_admin (full access), editor (content), shop_manager (products)
- Auth: passport-local with express-session, SESSION_SECRET env var
- Admin pages protected by AdminLayout auth guard (redirects to /admin/login)

## AI Chatbot
- Powered by Google Gemini via Replit AI Integrations
- RAG approach: company knowledge base built from database + static corporate info
- Strict mode: only answers about API company/products
- Bilingual: auto-detects EN/AR language
- Chat logs saved to conversations/messages tables
- Floating widget component at bottom-right of all pages

## Pharmacovigilance
- Jordan contact: +962 6 4023072 Ext. 300 / Qppv@ammanpharma.com
- KSA contact: +966 54 074 1150 / Ghadah.Alotaibi@ammanpharma.com

## Liquid Design System (branch `redesign-2027`)
Interactive redesign for an eye-drop / ENT manufacturer, inspired by the drop in the API logo. Light, clean surfaces with maroon (#8B1A3A) for UI; a soft clear-aqua (`--aqua`, `--aqua-soft`) is used only for liquid. All drops are flat line drawings (no 3D, no dark-red fills).
- **Fonts:** Readex Pro (display, AR/EN), Plus Jakarta Sans (EN body), IBM Plex Sans Arabic (AR body). Unused Google Fonts removed.
- **Brand vectors:** `client/src/components/brand/logoPaths.ts` (traced from the official logo; A, P, I, drop, wordmark as separate paths) and `BrandLogo.tsx` (header/footer).
- **Home hero** (`components/home/`):
  - `LogoIntro` — once per session: the logo assembles full-screen, a drop lands in the i, then the logo flies into the header and the drop flies into the chat button (a drop). No logo stays on the page.
  - `HomeHero` — real eye-drop packshots (`client/public/hero/*.webp`, cut out from attached_assets) above `EyeIllustration` (fine-line eye that follows the cursor, blinks, pupil reacts). Hover/tap a product → a drawn drop falls into the eye and the page background icons ripples.
- **Product studio** (`components/studio/`): `ProductStudio` — category tabs (eye, nose, hair, lashes & brows) and a turntable of real products (drag, swipe, arrows, keyboard). The front product is applied (drop / spray / serum) to a drawn illustration (`EyeIllustration` with dry/red/allergy states; `NoseArt`, `HairArt`, `LashArt` in `Illustrations.tsx`) that shows the problem, then the result, with a before → after caption. Used in the home hero (`variant="hero"`) and at the top of the Products page (`variant="page"`). Product cutouts: `client/public/studio/*.webp`. Benefit text: `studioData.ts` (from catalogue descriptions and packaging only; prescription-only products are excluded).
- **Liquid components** (`components/liquid/`): `LiquidDrop` (red dot-grid drop with a white shine), `LiquidStat`, `DropReveal`, `GatheringDrops`, `BackgroundIcons` (faint side-margin page icons), `LiquidDefs` (#goo filter).
- `components/ui/PageHero.tsx` — shared inner-page hero (CMS page image in a teardrop frame).
- All motion respects `prefers-reduced-motion` (intro skipped, static dots, no scroll path).

- **Chat button** (`ChatWidget`): the logo drop, half full of red dots with a chat icon; fills up on hover.
- **Page background** (`BackgroundIcons`, rendered once in `Layout`, fixed behind the content): soft line icons (logo drop, water drop, eye, dropper, nasal spray, molecule, leaf, lashes). Desktop: a loose jittered scatter over the whole page; each icon fades out wherever it would sit behind content (text, buttons, images, cards, panels — measured from the DOM, see `SOLID`). Mobile: a few icons hugging the screen edges. Slow scroll parallax; icons softly fill/darken near the mouse or on a splash (`window.dispatchEvent(new CustomEvent(DROP_RIPPLE, { detail: { x, y } }))`). Static under reduced motion.
