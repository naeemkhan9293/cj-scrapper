/**
 * CJ Dropshipping Product Scraper - Popup Script
 * Manifest V3 compatible
 */

document.addEventListener('DOMContentLoaded', async () => {
  // DOM Elements
  const urlBanner = document.getElementById('urlBanner');
  const urlDot = document.getElementById('urlDot');
  const urlText = document.getElementById('urlText');
  const productCountEl = document.getElementById('productCount');
  const statusPill = document.getElementById('statusPill');
  const btnScrape = document.getElementById('btnScrape');
  const btnScrapeText = document.getElementById('btnScrapeText');
  const btnExport = document.getElementById('btnExport');
  const previewSection = document.getElementById('previewSection');
  const previewList = document.getElementById('previewList');
  const previewCount = document.getElementById('previewCount');

  let currentTab = null;
  let scrapedProducts = [];

  /**
   * Helper: Check if tab URL matches CJ Dropshipping
   * @param {string} url 
   * @returns {boolean}
   */
  function isCJTab(url) {
    return !!(url && url.includes('cjdropshipping.com'));
  }

  /**
   * Helper: Update Status Pill
   * @param {'ready' | 'loading' | 'success' | 'warning'} type 
   * @param {string} text 
   */
  function setStatus(type, text) {
    statusPill.className = `status-pill ${type}`;
    statusPill.textContent = text;
  }

  /**
   * Render preview of scraped product items
   * @param {Array<Object>} items 
   */
  function renderPreview(items) {
    if (!items || items.length === 0) {
      previewSection.style.display = 'none';
      previewList.innerHTML = '';
      return;
    }

    previewCount.textContent = `${items.length} items`;
    previewList.innerHTML = '';

    // Render up to 25 items in the preview list
    const slice = items.slice(0, 25);
    slice.forEach((p) => {
      const itemEl = document.createElement('div');
      itemEl.className = 'preview-item';

      const imgEl = document.createElement('img');
      imgEl.className = 'preview-img';
      imgEl.src = p.imageUrl && p.imageUrl !== 'N/A' ? p.imageUrl : 'icons/icon48.png';
      imgEl.alt = 'Product Thumbnail';
      imgEl.onerror = () => {
        imgEl.src = 'icons/icon48.png';
      };

      const detailsEl = document.createElement('div');
      detailsEl.className = 'preview-details';

      const titleEl = document.createElement('div');
      titleEl.className = 'preview-title';
      titleEl.textContent = p.title || 'Untitled Product';
      titleEl.title = p.title || '';

      const metaEl = document.createElement('div');
      metaEl.className = 'preview-meta';

      const priceSpan = document.createElement('span');
      priceSpan.className = 'preview-price';
      priceSpan.textContent = p.price || 'N/A';

      const listSpan = document.createElement('span');
      listSpan.textContent = `Lists: ${p.listsCount || '0'}`;

      metaEl.appendChild(priceSpan);
      metaEl.appendChild(listSpan);

      detailsEl.appendChild(titleEl);
      detailsEl.appendChild(metaEl);

      itemEl.appendChild(imgEl);
      itemEl.appendChild(detailsEl);

      previewList.appendChild(itemEl);
    });

    previewSection.style.display = 'flex';
  }

  /**
   * Set scraping loading state in UI
   * @param {boolean} isLoading 
   */
  function setLoading(isLoading) {
    if (isLoading) {
      btnScrape.disabled = true;
      btnExport.disabled = true;
      btnScrape.innerHTML = '<div class="spinner"></div><span>Scrolling & Scraping...</span>';
      setStatus('loading', 'Scanning DOM...');
    } else {
      btnScrape.disabled = false;
      btnScrape.innerHTML = `
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="11" cy="11" r="8"></circle>
          <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
        </svg>
        <span id="btnScrapeText">${scrapedProducts.length > 0 ? 'Scrape Again' : 'Scrape This Page'}</span>
      `;
    }
  }

  /**
   * Initialize popup tab detection & restore any cached data
   */
  async function init() {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      currentTab = tab;

      if (!currentTab || !currentTab.url) {
        urlDot.className = 'url-dot warning';
        urlText.textContent = 'Unable to detect active tab.';
        setStatus('warning', 'No Tab');
        btnScrape.disabled = true;
        return;
      }

      if (isCJTab(currentTab.url)) {
        urlDot.className = 'url-dot active';
        try {
          const parsedUrl = new URL(currentTab.url);
          urlText.textContent = `CJ: ${parsedUrl.pathname || '/'}`;
        } catch {
          urlText.textContent = 'CJ Dropshipping Tab Active';
        }
        setStatus('ready', 'Ready');
        btnScrape.disabled = false;
      } else {
        urlDot.className = 'url-dot warning';
        urlText.textContent = 'Not on cjdropshipping.com';
        setStatus('warning', 'Wrong Tab');
        btnScrape.disabled = true;
        btnScrapeText.textContent = 'Open cjdropshipping.com';
      }

      // Check background cache for existing data on this tab
      chrome.runtime.sendMessage({ action: 'GET_CACHED_DATA' }, (response) => {
        if (response && response.success && response.cache && response.cache.data && response.cache.data.length > 0) {
          if (response.cache.tabId === currentTab.id || (currentTab.url && isCJTab(currentTab.url))) {
            scrapedProducts = response.cache.data;
            productCountEl.textContent = scrapedProducts.length;
            btnExport.disabled = false;
            setStatus('success', 'Cached');
            renderPreview(scrapedProducts);
            btnScrapeText.textContent = 'Scrape Again';
          }
        }
      });

    } catch (err) {
      console.error('[CJ Scraper Popup] Init error:', err);
      urlText.textContent = 'Error checking active page';
    }
  }

  // 1. Scrape Button Click Handler
  btnScrape.addEventListener('click', async () => {
    if (!currentTab || !isCJTab(currentTab.url)) {
      chrome.tabs.create({ url: 'https://www.cjdropshipping.com' });
      window.close();
      return;
    }

    setLoading(true);

    try {
      // Send request through background script (or directly to active tab with fallback)
      chrome.runtime.sendMessage({ action: 'START_SCRAPING_REQUEST' }, (response) => {
        setLoading(false);

        if (chrome.runtime.lastError) {
          console.error('[CJ Scraper Popup] Runtime error:', chrome.runtime.lastError.message);
          setStatus('warning', 'Error');
          alert(`Scraping failed: ${chrome.runtime.lastError.message}\nMake sure the page is completely loaded.`);
          return;
        }

        if (response && response.success) {
          scrapedProducts = response.data || [];
          productCountEl.textContent = scrapedProducts.length;
          
          if (scrapedProducts.length > 0) {
            setStatus('success', `${scrapedProducts.length} Found`);
            btnExport.disabled = false;
            renderPreview(scrapedProducts);
          } else {
            setStatus('warning', '0 Found');
            alert('No products could be extracted from this page.\nMake sure you are on a CJ search or category page.');
          }
        } else {
          const errMsg = response ? response.error : 'Unknown error during scraping';
          console.error('[CJ Scraper Popup] Scrape error:', errMsg);
          setStatus('warning', 'Failed');
          alert(`Scraping error: ${errMsg}`);
        }
      });
    } catch (err) {
      setLoading(false);
      console.error('[CJ Scraper Popup] Execution error:', err);
      setStatus('warning', 'Error');
      alert(`Unexpected error: ${err.message}`);
    }
  });

  // 2. Export Button Click Handler (SheetJS Excel Generation)
  btnExport.addEventListener('click', () => {
    if (!scrapedProducts || scrapedProducts.length === 0) {
      alert('No product data available to export. Please scrape first!');
      return;
    }

    if (typeof XLSX === 'undefined') {
      alert('Error: SheetJS (XLSX) library is not loaded.');
      return;
    }

    try {
      setStatus('loading', 'Exporting...');

      // Map rows with exact required columns: Title, Price, Image URL, Lists Count, Product URL, Shipping
      const excelRows = scrapedProducts.map((p) => ({
        'Title': p.title || '',
        'Price': p.price || '',
        'Image URL': p.imageUrl || '',
        'Lists Count': p.listsCount || '0',
        'Product URL': p.productUrl || '',
        'Shipping': p.shippingTag || ''
      }));

      // Create new worksheet from JSON data
      const worksheet = XLSX.utils.json_to_sheet(excelRows);

      // Define aesthetic column widths
      worksheet['!cols'] = [
        { wch: 50 }, // Title
        { wch: 18 }, // Price
        { wch: 45 }, // Image URL
        { wch: 14 }, // Lists Count
        { wch: 50 }, // Product URL
        { wch: 15 }  // Shipping
      ];

      // Create new workbook and append sheet
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'CJ Products');

      // Generate filename with timestamp
      const now = new Date();
      const pad = (n) => String(n).padStart(2, '0');
      const timestamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}`;
      const fileName = `cj_products_${timestamp}.xlsx`;

      // Export workbook to binary array and trigger download via downloads API or XLSX.writeFile
      const wbout = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
      const blob = new Blob([wbout], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const blobUrl = URL.createObjectURL(blob);

      if (chrome.downloads && chrome.downloads.download) {
        chrome.downloads.download({
          url: blobUrl,
          filename: fileName,
          saveAs: true
        }, (downloadId) => {
          if (chrome.runtime.lastError) {
            console.warn('[CJ Scraper] chrome.downloads error, falling back to XLSX.writeFile:', chrome.runtime.lastError.message);
            XLSX.writeFile(workbook, fileName);
          }
          setStatus('success', 'Exported!');
          setTimeout(() => setStatus('ready', 'Ready'), 3000);
        });
      } else {
        // Fallback to SheetJS native file writer
        XLSX.writeFile(workbook, fileName);
        setStatus('success', 'Exported!');
        setTimeout(() => setStatus('ready', 'Ready'), 3000);
      }

    } catch (err) {
      console.error('[CJ Scraper Popup] Export error:', err);
      setStatus('warning', 'Export Failed');
      alert(`Export error: ${err.message}`);
    }
  });

  // Listen for background broadcasts (e.g. if content script finishes in background)
  chrome.runtime.onMessage.addListener((message) => {
    if (message.action === 'SCRAPE_RESULT') {
      scrapedProducts = message.data || [];
      productCountEl.textContent = scrapedProducts.length;
      if (scrapedProducts.length > 0) {
        btnExport.disabled = false;
        setStatus('success', `${scrapedProducts.length} Scraped`);
        renderPreview(scrapedProducts);
      }
    }
  });

  // Run initialization
  await init();
});
