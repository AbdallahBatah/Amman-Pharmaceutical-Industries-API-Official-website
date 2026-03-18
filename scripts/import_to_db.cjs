#!/usr/bin/env node
/**
 * Import final_product_import.json into the API database
 * via the admin import endpoint (in batches to avoid payload limits)
 */
const fs = require("fs");
const path = require("path");
const http = require("http");

const JSON_FILE = path.join(__dirname, "..", "final_product_import.json");
const BATCH_SIZE = 20;
const BASE = "http://localhost:5000";

async function request(method, urlPath, body, cookie) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const opts = {
      hostname: "localhost",
      port: 5000,
      path: urlPath,
      method,
      headers: {
        "Content-Type": "application/json",
        ...(payload ? { "Content-Length": Buffer.byteLength(payload) } : {}),
        ...(cookie ? { Cookie: cookie } : {}),
      },
    };
    const req = http.request(opts, (res) => {
      let data = "";
      res.on("data", (c) => (data += c));
      res.on("end", () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(data), headers: res.headers }); }
        catch { resolve({ status: res.statusCode, body: data, headers: res.headers }); }
      });
    });
    req.on("error", reject);
    if (payload) req.write(payload);
    req.end();
  });
}

async function main() {
  console.log("\n" + "=".repeat(60));
  console.log("  Database Import Script");
  console.log("=".repeat(60));

  // 1. Login
  console.log("\n🔐 Logging in as admin...");
  const loginRes = await request("POST", "/api/admin/login", {
    username: "Ammanpharmaadmin",
    password: "Amman1990**Api",
  });
  if (loginRes.status !== 200) {
    console.error("❌ Login failed:", loginRes.body);
    process.exit(1);
  }
  const cookieHeader = loginRes.headers["set-cookie"]?.[0]?.split(";")[0];
  console.log("✅ Logged in successfully");

  // 2. Load JSON
  const products = JSON.parse(fs.readFileSync(JSON_FILE, "utf8"));
  console.log(`\n📦 Loaded ${products.length} products from final_product_import.json`);

  // 3. Import in batches
  let totalImported = 0;
  let totalErrors = 0;
  const batches = Math.ceil(products.length / BATCH_SIZE);

  for (let i = 0; i < batches; i++) {
    const batch = products.slice(i * BATCH_SIZE, (i + 1) * BATCH_SIZE);
    process.stdout.write(`  Batch ${i + 1}/${batches} (${batch.length} products)... `);
    const res = await request("POST", "/api/admin/products/import", { products: batch }, cookieHeader);
    if (res.status === 200 && res.body.success) {
      totalImported += res.body.imported;
      if (res.body.errors?.length) {
        totalErrors += res.body.errors.length;
        console.log(`⚠️  ${res.body.imported}/${batch.length} imported, ${res.body.errors.length} errors`);
        res.body.errors.forEach(e => console.log(`     ${e}`));
      } else {
        console.log(`✅ ${res.body.imported}/${batch.length} imported`);
      }
    } else {
      console.log(`❌ Failed: ${JSON.stringify(res.body)}`);
      totalErrors += batch.length;
    }
  }

  // 4. Summary
  console.log("\n" + "=".repeat(60));
  console.log("  IMPORT SUMMARY");
  console.log("=".repeat(60));
  console.log(`  Total products in file:   ${products.length}`);
  console.log(`  Successfully imported:    ${totalImported}`);
  console.log(`  Rows with errors:         ${totalErrors}`);
  const forSale = products.filter(p => p.isForSale).length;
  const catalog = products.filter(p => !p.isForSale).length;
  console.log(`  For Sale (shop):          ${forSale}`);
  console.log(`  Catalog only:             ${catalog}`);
  const cats = [...new Set(products.map(p => p.category))].sort();
  console.log(`  Categories (${cats.length}):          ${cats.join(", ")}`);
  console.log("=".repeat(60) + "\n");
}

main().catch(e => { console.error("Fatal:", e); process.exit(1); });
