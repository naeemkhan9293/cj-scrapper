# CJ Product Scraper (Chrome Extension Manifest V3)

A Chrome Extension (Manifest V3) designed to scrape both product listings and complete product detail pages directly from **CJ Dropshipping** (`cjdropshipping.com`) and export them cleanly into Microsoft Excel (`.xlsx`) spreadsheets.

---

## 🚀 Two Scraping Modes

### 📋 TAB 1: "List Scraper" (Search & Category Pages)
- Scrapes product cards from listing/search/category pages.
- **Exported Fields**:
  - `Title`
  - `Price` (Min - Max or single)
  - `Image URL`
  - `Lists Count`
  - `Product URL`
  - `Shipping`
- Single-sheet Excel export (`.xlsx`).

---

### 🔍 TAB 2: "Detail Scraper" (Product Detail Pages `/product/`)
- Active when the user is on any CJ product detail page.
- Automatically handles dynamic React state, auto-scrolling, and **programmatic tab switching** (clicks Buyer Reviews, Merchant Comments, Wholesale, and Customize tabs and extracts their contents).
- **Multi-Sheet Excel Export (9 Dedicated Sheets)**:
  1. **`Basic Info`**: Product Title, SKU / Product ID, Lists Count (e.g. `Lists: 91`), QDR Status (`SPU No Disputes | SKU No Disputes`), Weight in grams (e.g. `370g` next to QTY input), Shipping From Country (e.g. `China`), Base Price, Category Hierarchy, Product URL, Scraped Timestamp, and all **MOQ Bulk Pricing Tiers as separate rows** (`MOQ≥1 → $15.63`, `MOQ≥100 → $14.84`, `MOQ≥1001 → $14.06`).
  2. **`Variants`**: All Color Swatches with names (`Beige`, `Black`, etc.), Style Options (`Finished product`, `Materials kit`), SKU combinations, Variant Price, Weight, Stock, and Variant Images.
  3. **`Images`**: All Main Gallery, Variant, and Description images in **full original resolution** (strips downscaling OSS/CDN query parameters).
  4. **`Shipping`**: Actual Shipping Calculator section results: Method Name (`LuWei Ordinary US`, `CJPacket Ordinary`, etc.), Availability Status (`Available`), Estimated Processing Time (`1-3 days for 90% orders`), Estimated Delivery Time (`5-11 days for 62% orders`), Shipping Cost (`$8.53`), Ships From (`China`), Ships To (`US`), Selling Platform (`Shopify`), and Tracking Notes / Warnings.
  5. **`Description & Specs`**: Specifications Table (Weight, Dimensions, Material, Packing List, etc.), Key Feature Bullets, and Clean Full Text Description.
  6. **`Buyer Reviews`**: Reviewer Name (masked e.g. `E***k`), Country Flag/Code, Star Rating (number), Review Date, Review Text (filtered of UI noise), and Source (`From third-party`, `CJ Verified Buyer`).
  7. **`Merchant Comments`**: Commenter Name, Comment Date, Question / Comment Text, Reply Author (`CJ Agent / Supplier`), Reply Text, and Reply Date.
  8. **`Wholesale Pricing`**: Wholesale MOQ Tiers (`MOQ≥10 → $15.16`, `MOQ≥100 → $14.84`, `MOQ≥1001 → $14.06`), Price Updated Date, and Wholesale Discount Policies.
  9. **`Customize - ODM`**: The 4 ODM Process Steps (`Post customization request`, `Product negotiation and payment`, `Sample inspection`, `Completed and SKU`) and Customization Policies (Packaging, Logo, Private Labeling).

---

## 📁 File Structure

```text
my-cj-scraper/
├── manifest.json         # Manifest V3 configuration & permissions
├── content.js            # Content script (List & Detail parsing, tab switcher, lazy-scroll)
├── background.js         # Service worker message broker & dual-mode state cache
├── popup.html            # Dual-tab popup UI & responsive layout
├── popup.js              # Tab switcher, popup controller, SheetJS 9-sheet export
├── xlsx.full.min.js      # SheetJS library (bundled locally for MV3 CSP compliance)
├── icons/                # Extension icons (16x16, 48x48, 128x128)
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── README.md             # Documentation and usage guide
```

---

## 💻 How to Reload & Test in Chrome

1. Open Chrome and go to `chrome://extensions/`.
2. Toggle **Developer mode** to **ON**.
3. Click the **Reload (🔄)** button on **"CJ Product Scraper"** (or click **"Load unpacked"** and select `/home/novaweb/my-cj-scraper`).
4. Navigate to any CJ product detail page (URL containing `/product/`).
5. Open the extension popup, click **"Scrape Complete Product"**, and export the **9-sheet `.xlsx` file**.
