# CJ Product Scraper (Chrome Extension Manifest V3)

A Chrome Extension (Manifest V3) designed to scrape product listings (Title, Min-Max Price, Image URL, Lists Count, Product URL, Shipping Tag) directly from **CJ Dropshipping** (`cjdropshipping.com`) and export them cleanly into Microsoft Excel (`.xlsx`) spreadsheets.

---

## 📁 File Structure

```text
my-cj-scraper/
├── manifest.json         # Manifest V3 configuration & permissions
├── content.js            # Content script (DOM parsing, MutationObserver, lazy-scroll)
├── background.js         # Service worker message broker & state cache
├── popup.html            # Extension popup UI & layout
├── popup.js              # Popup controller, UI events, SheetJS Excel export
├── xlsx.full.min.js      # SheetJS library (bundled locally for MV3 CSP compliance)
├── icons/                # Extension icons (16x16, 48x48, 128x128)
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── README.md             # Documentation and usage guide
```

---

## 🚀 How to Load as Unpacked Extension in Chrome

1. Open Google Chrome (or any Chromium browser like Brave / Edge / Opera).
2. Navigate to `chrome://extensions/` in your address bar.
3. Toggle **"Developer mode"** in the top-right corner to **ON**.
4. Click the **"Load unpacked"** button in the top-left corner.
5. Select the folder: `/home/novaweb/my-cj-scraper` (or your project directory).
6. The extension **"CJ Product Scraper"** will appear in your Chrome toolbar.

---

## 🛠️ Features & Workflow

1. **Manifest V3 Compliant**: Uses modern background service workers and adheres to MV3 Content Security Policy (bundled `xlsx.full.min.js` ensures offline reliability and prevents remote code execution blocks).
2. **Dynamic React & Lazy Load Handling**:
   - Uses `MutationObserver` to ensure dynamic DOM nodes are loaded.
   - Automatically performs stepped scrolling to trigger image lazy-loaders and infinite pagination.
   - Waits 1.5 seconds at the bottom for image network requests and React state reconciliation to complete.
3. **Data Fields Extracted**:
   - **Title**: Clean product title and descriptions.
   - **Price**: Min-Max price range (e.g. `$2.50 - $14.20`) or single price.
   - **Image URL**: Normalized absolute high-resolution image URL.
   - **Lists Count**: Product listed/lists count (e.g. `1,250`).
   - **Product URL**: Direct link to the product details page.
   - **Shipping**: Shipping tag text (e.g. `Free` or empty if not present).
4. **Excel Export**:
   - Generates formatted `.xlsx` workbooks with custom column widths using SheetJS.
   - Columns: `Title`, `Price`, `Image URL`, `Lists Count`, `Product URL`, `Shipping`.
   - Prompts download directly via Chrome Downloads API / native file saver.
