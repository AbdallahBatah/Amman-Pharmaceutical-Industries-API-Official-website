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

## Architecture
```
client/src/
  App.tsx              - Main app with all routes
  lib/i18n.tsx         - Bilingual translation system
  components/layout/   - Header, Footer, Layout components
  components/ui/       - shadcn components + PageHero, StatCounter
  pages/               - All page components (16 pages)

server/
  index.ts             - Express entry point with seeding
  routes.ts            - API routes (/api/products, /api/news, /api/leaders)
  storage.ts           - Database storage layer
  db.ts                - Neon PostgreSQL connection
  seed.ts              - Seed data for products, leaders, news

shared/
  schema.ts            - Drizzle schemas for users, products, newsArticles, leaders, contactMessages
```

## Database Tables
- **users** - Authentication (varchar id, username, password)
- **products** - 35 pharmaceutical products with EN/AR names, categories, descriptions
- **news_articles** - Company news with EN/AR titles, summaries, content
- **leaders** - Executive leadership team with EN/AR bios and qualifications
- **contact_messages** - Contact form submissions (name, email, subject, message, createdAt)

## Product Categories
Eye Care, Skin Care, Respiratory Care, Nasal Care, Medical Device, Ear Care, Personal Care, BeLine, Apisal Line

## Pages (17 total)
Home, About, Strategy, Leadership, Board of Directors, Corporate Responsibility, Journey, Facilities, Quality, Markets, CMO, Business Development, Partnerships, News, Products, Contact, Careers, Pharmacovigilance (Safety)

## Key Features
- Full bilingual support (English LTR / Arabic RTL)
- Deep Maroon/Burgundy (#8B1A3A) primary color from API branding
- Responsive design across all breakpoints
- Animated stat counters on homepage
- Product catalog with category filters and search
- Contact form with backend persistence and toast notifications
- Job application form with CV upload (PDF/DOCX, stored in /uploads)
- AI Chatbot (Gemini-powered, RAG with company knowledge base, floating widget)
- Pharmacovigilance page with adverse event reporting form (WHO definition, Jordan/KSA emergency contacts, confidentiality notice)
- Timeline-based company journey
- SEO meta tags

## Color Theme
Primary: HSL 348 70% 35% (Deep Maroon/Burgundy matching API logo)

## API Endpoints
- GET /api/products - All products
- GET /api/news - All news articles
- GET /api/leaders - All leadership team members
- POST /api/contact - Submit contact form (validated with Zod)
- POST /api/job-applications - Submit job application with CV upload (multipart/form-data)
- POST /api/safety-reports - Submit adverse event/pharmacovigilance report
- POST /api/chat - AI chatbot (SSE streaming, Gemini + RAG knowledge base)
- GET /api/chat/logs - Admin: view anonymized chat logs (requires SESSION_SECRET)

## AI Chatbot
- Powered by Google Gemini via Replit AI Integrations (no API key needed)
- RAG approach: company knowledge base built from database (products, leaders, news) + static corporate info
- Strict mode: only answers about API company/products, refuses external queries
- Bilingual: auto-detects EN/AR language
- Chat logs saved to conversations/messages tables for admin review
- Floating widget component at bottom-right of all pages
