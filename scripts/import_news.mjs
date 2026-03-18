#!/usr/bin/env node
/**
 * Import scraped news articles into the database
 * Reads scripts/news_import_local.json and upserts into news_articles table
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pg from 'pg';
const { Pool } = pg;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const INPUT = path.join(__dirname, 'news_import_local.json');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

function cleanContent(text) {
    if (!text) return '';
    text = text
        .replace(/^Skip to content[\s\S]*?\n\n/, '')
        .replace(/^[\s\S]*?(Home\s*[»›]\s*|API News\s*[»›]\s*)/m, '')
        .replace(/\*\*Share this:\*\*[\s\S]*/m, '')
        .replace(/\*\*Related\*\*[\s\S]*/m, '')
        .replace(/Leave a Reply[\s\S]*/m, '')
        .replace(/Copyright[\s\S]*/m, '')
        .replace(/^- (Home|About|Products|Contact|News|Shop|Search)\s*$/gm, '')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
    return text.substring(0, 6000);
}

function cleanSummary(content) {
    if (!content) return '';
    const cleaned = cleanContent(content);
    const paras = cleaned.split('\n\n').filter(p => p.trim().length > 30);
    const first = paras[0] || cleaned.substring(0, 300);
    return first.substring(0, 280).trim() + (first.length > 280 ? '…' : '');
}

async function main() {
    const articles = JSON.parse(fs.readFileSync(INPUT, 'utf8'));
    console.log(`Importing ${articles.length} articles...`);

    // Clear existing articles
    const existing = await pool.query('SELECT COUNT(*) FROM news_articles');
    console.log(`Existing articles: ${existing.rows[0].count}`);

    if (parseInt(existing.rows[0].count) > 0) {
        await pool.query('DELETE FROM news_articles');
        console.log('Cleared existing articles');
    }

    let inserted = 0;
    let errors = 0;

    for (const art of articles) {
        const content = cleanContent(art.contentEn);
        const summary = cleanSummary(art.contentEn);
        const title = art.titleEn?.trim() || 'Untitled';

        // Fix capitalization of title
        const titleCap = title.charAt(0).toUpperCase() + title.slice(1);

        let publishedAt = null;
        if (art.publishedAt) {
            try {
                publishedAt = new Date(art.publishedAt).toISOString();
            } catch(e) {
                publishedAt = new Date().toISOString();
            }
        }

        try {
            await pool.query(
                `INSERT INTO news_articles 
                    (title_en, title_ar, summary_en, summary_ar, content_en, content_ar, image, published_at)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
                [
                    titleCap,
                    titleCap,       // titleAr — same for now
                    summary,
                    summary,        // summaryAr — same for now
                    content,
                    '',             // contentAr
                    art.localImage || null,
                    publishedAt || new Date().toISOString(),
                ]
            );
            inserted++;
            console.log(`  [OK] ${titleCap.substring(0, 60)}`);
        } catch(e) {
            errors++;
            console.error(`  [ERR] ${titleCap.substring(0, 60)}: ${e.message}`);
        }
    }

    console.log(`\nImport complete: ${inserted} inserted, ${errors} errors`);

    // Show final count
    const final = await pool.query('SELECT COUNT(*) FROM news_articles');
    console.log(`Total news articles in DB: ${final.rows[0].count}`);

    await pool.end();
}

main().catch(console.error);
