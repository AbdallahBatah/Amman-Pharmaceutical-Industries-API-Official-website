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
  App.tsx              - Main app with public/admin route split
  lib/i18n.tsx         - Bilingual translation system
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
- **products** - 35 pharmaceutical products with EN/AR names, categories, descriptions
- **news_articles** - Company news with EN/AR titles, summaries, content
- **leaders** - Executive leadership team with EN/AR bios and qualifications
- **contact_messages** - Contact form submissions
- **safety_reports** - Pharmacovigilance adverse event reports
- **job_applications** - Career applications with CV file path
- **conversations** / **messages** - AI chatbot conversation logs

## Product Categories
Eye Care, Skin Care, Respiratory Care, Nasal Care, Medical Device, Ear Care, Personal Care, BeLine, Apisal Line

## Pages (18 public + 8 admin)
### Public
Home, About, Strategy, Leadership, Board of Directors, Corporate Responsibility, Journey, Facilities, Quality, Markets, CMO, Business Development, Partnerships, News, Products, Contact, Careers, Pharmacovigilance (Safety)

### Admin Dashboard (/admin/*)
Login, Dashboard, Products (CRUD + bulk import/export), News (CRUD), Contact Messages, Safety Reports, Job Applications, Users (super_admin only)

## Key Features
- Full bilingual support (English LTR / Arabic RTL)
- Deep Maroon/Burgundy (#8B1A3A) primary color from API branding
- Responsive design across all breakpoints
- Animated stat counters on homepage
- Product catalog with category filters and search
- Contact form with backend persistence and toast notifications
- Job application form with CV upload (PDF/DOCX, stored in /uploads)
- AI Chatbot (Gemini-powered, RAG with company knowledge base, floating widget)
- Pharmacovigilance page with adverse event reporting form
- Secure admin dashboard with RBAC (super_admin, editor, shop_manager)
- Admin CMS: product/news CRUD, submission viewers, user management
- Bulk product import (JSON) and export
- Timeline-based company journey
- SEO meta tags

## Color Theme
Primary: HSL 348 70% 35% (Deep Maroon/Burgundy matching API logo)

## API Endpoints
### Public
- GET /api/products - All products
- GET /api/news - All news articles
- GET /api/leaders - All leadership team members
- POST /api/contact - Submit contact form
- POST /api/job-applications - Submit job application with CV upload
- POST /api/safety-reports - Submit adverse event report
- POST /api/chat - AI chatbot (SSE streaming)
- GET /api/chat/logs - Chat logs (requires SESSION_SECRET)

### Admin (all require auth)
- POST /api/admin/login - Admin login
- POST /api/admin/logout - Admin logout
- GET /api/admin/me - Current admin user
- GET /api/admin/stats - Dashboard statistics
- GET/POST/PUT/DELETE /api/admin/products - Product CRUD
- POST /api/admin/products/import - Bulk product import (JSON)
- GET /api/admin/products/export - Bulk product export (JSON)
- GET/POST/PUT/DELETE /api/admin/news - News article CRUD
- GET /api/admin/contact-messages - View contact messages
- GET /api/admin/safety-reports - View safety reports
- GET /api/admin/job-applications - View job applications
- GET/POST/DELETE /api/admin/users - User management (super_admin only)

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
