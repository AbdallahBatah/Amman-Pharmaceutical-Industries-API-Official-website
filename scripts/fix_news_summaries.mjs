#!/usr/bin/env node
/**
 * Fix news article summaries - extract proper excerpts from content
 */
import pg from 'pg';
const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

function extractSummary(content, title) {
    if (!content) return '';
    
    // Split into lines and clean up
    const lines = content.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    
    const titleLower = title.toLowerCase().trim();
    const meaningful = [];
    
    for (const line of lines) {
        // Skip date lines
        if (line.match(/^-?\s*(January|February|March|April|May|June|July|August|September|October|November|December)\s+\d+,\s*\d{4}\s*$/i)) continue;
        if (line.match(/^\d{4}-\d{2}-\d{2}$/)) continue;
        // Skip hashtags
        if (line.match(/^#[\w,\s#]+$/)) continue;
        // Skip navigation
        if (line.match(/^(Share|Share this:|Home|News|About|Contact|Products)\s*:?\s*$/i)) continue;
        // Skip lines that are exactly the title
        if (line.toLowerCase().trim() === titleLower) continue;
        // Skip very short lines
        if (line.length < 20) continue;
        
        meaningful.push(line);
    }
    
    if (meaningful.length === 0) return title;
    
    // Take first 2 paragraphs or 280 chars
    const excerpt = meaningful.slice(0, 3).join(' ').trim();
    return excerpt.substring(0, 280).trim() + (excerpt.length > 280 ? '…' : '');
}

async function main() {
    const res = await pool.query('SELECT id, title_en, content_en FROM news_articles');
    console.log(`Updating ${res.rows.length} articles...`);
    
    let updated = 0;
    for (const row of res.rows) {
        const summary = extractSummary(row.content_en, row.title_en);
        await pool.query(
            'UPDATE news_articles SET summary_en = $1, summary_ar = $1 WHERE id = $2',
            [summary, row.id]
        );
        console.log(`  [OK] ${row.title_en.substring(0, 50)}: "${summary.substring(0, 80)}..."`);
        updated++;
    }
    
    console.log(`\nUpdated ${updated} summaries`);
    await pool.end();
}

main().catch(console.error);
