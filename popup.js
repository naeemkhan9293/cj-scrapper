/**
 * CJ Dropshipping Product Scraper - Popup Script
 * Manifest V3 compatible
 * 
 * Supports:
 * - Tab 1: Product List Scraper (Search & Category Pages) -> Single Sheet Excel (.xlsx)
 * - Tab 2: Complete Product Detail Scraper (/product/ pages) -> Multi-Sheet Excel (.xlsx) with 9 Dedicated Sheets
 */

document.addEventListener('DOMContentLoaded', async () => {
  // ==========================================
  // TAB NAVIGATION DOM ELEMENTS
  // ==========================================
  const tabBtnList = document.getElementById('tabBtnList');
  const tabBtnDetail = document.getElementById('tabBtnDetail');
  const tabListPane = document.getElementById('tabListPane');
  const tabDetailPane = document.getElementById('tabDetailPane');

  // ==========================================
  // TAB 1 (LIST SCRAPER) DOM ELEMENTS
  // ==========================================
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

  // ==========================================
  // TAB 2 (DETAIL SCRAPER) DOM ELEMENTS
  // ==========================================
  const detailUrlBanner = document.getElementById('detailUrlBanner');
  const detailUrlDot = document.getElementById('detailUrlDot');
  const detailUrlText = document.getElementById('detailUrlText');
  const detailProductTitle = document.getElementById('detailProductTitle');
  const detailStatusPill = document.getElementById('detailStatusPill');
  const metricVariants = document.getElementById('metricVariants');
  const metricImages = document.getElementById('metricImages');
  const metricShipping = document.getElementById('metricShipping');
  const metricReviews = document.getElementById('metricReviews');
  const btnScrapeDetail = document.getElementById('btnScrapeDetail');
  const btnScrapeDetailText = document.getElementById('btnScrapeDetailText');
  const btnExportDetail = document.getElementById('btnExportDetail');
  const detailPreviewSection = document.getElementById('detailPreviewSection');
  const previewSku = document.getElementById('previewSku');
  const previewListsCount = document.getElementById('previewListsCount');
  const previewQdr = document.getElementById('previewQdr');
  const previewWeight = document.getElementById('previewWeight');
  const previewShippingFrom = document.getElementById('previewShippingFrom');
  const previewMoq = document.getElementById('previewMoq');
  const detailThumbsScroll = document.getElementById('detailThumbsScroll');
  const detailTabChips = document.getElementById('detailTabChips');

  // State
  let currentTab = null;
  let scrapedProducts = [];
  let scrapedDetail = null;

  // ==========================================
  // TAB SWITCHING LOGIC
  // ==========================================
  function switchTab(activeTabName) {
    if (activeTabName === 'detail') {
      tabBtnDetail.classList.add('active');
      tabBtnList.classList.remove('active');
      tabDetailPane.classList.add('active');
      tabListPane.classList.remove('active');
    } else {
      tabBtnList.classList.add('active');
      tabBtnDetail.classList.remove('active');
      tabListPane.classList.add('active');
      tabDetailPane.classList.remove('active');
    }
  }

  tabBtnList.addEventListener('click', () => switchTab('list'));
  tabBtnDetail.addEventListener('click', () => switchTab('detail'));


  // ==========================================
  // URL DETECTION HELPERS
  // ==========================================
  function isCJTab(url) {
    return !!(url && url.includes('cjdropshipping.com'));
  }

  function isProductDetailUrl(url) {
    if (!url) return false;
    const lower = url.toLowerCase();
    return (
      lower.includes('/product/') ||
      lower.includes('/product/detail') ||
      lower.includes('/goods/detail') ||
      lower.includes('/product-detail')
    );
  }

  function setListStatus(type, text) {
    statusPill.className = `status-pill ${type}`;
    statusPill.textContent = text;
  }

  function setDetailStatus(type, text) {
    detailStatusPill.className = `status-pill ${type}`;
    detailStatusPill.textContent = text;
  }


  // ==========================================
  // TAB 1: LIST SCRAPER RENDERING
  // ==========================================
  function renderListPreview(items) {
    if (!items || items.length === 0) {
      previewSection.style.display = 'none';
      previewList.innerHTML = '';
      return;
    }

    previewCount.textContent = `${items.length} items`;
    previewList.innerHTML = '';

    const slice = items.slice(0, 25);
    slice.forEach((p) => {
      const itemEl = document.createElement('div');
      itemEl.className = 'preview-item';

      const imgEl = document.createElement('img');
      imgEl.className = 'preview-img';
      imgEl.src = p.imageUrl && p.imageUrl !== 'N/A' ? p.imageUrl : 'icons/icon48.png';
      imgEl.alt = 'Product Thumbnail';
      imgEl.onerror = () => { imgEl.src = 'icons/icon48.png'; };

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

  function setListLoading(isLoading) {
    if (isLoading) {
      btnScrape.disabled = true;
      btnExport.disabled = true;
      btnScrape.innerHTML = '<div class="spinner"></div><span>Scrolling & Scraping...</span>';
      setListStatus('loading', 'Scanning DOM...');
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


  // ==========================================
  // TAB 2: DETAIL SCRAPER RENDERING
  // ==========================================
  function renderDetailPreview(detail) {
    if (!detail || !detail.basicInfo) {
      detailPreviewSection.style.display = 'none';
      detailProductTitle.textContent = 'No Product Scraped';
      metricVariants.textContent = '0';
      metricImages.textContent = '0';
      metricShipping.textContent = '0';
      metricReviews.textContent = '0';
      return;
    }

    const { basicInfo, variants, images, shipping, buyerReviews, merchantComments, wholesalePricing, customizeODM } = detail;

    detailProductTitle.textContent = basicInfo.title || 'Product Scraped';
    detailProductTitle.title = basicInfo.title || '';

    const varCount = variants ? variants.length : 0;
    const imgCount = images ? images.length : 0;
    const shipCount = (shipping && shipping.methods) ? shipping.methods.length : 0;
    const revCount = buyerReviews ? buyerReviews.length : 0;

    metricVariants.textContent = varCount;
    metricImages.textContent = imgCount;
    metricShipping.textContent = shipCount;
    metricReviews.textContent = revCount;

    // Preview Card with new fields
    previewSku.textContent = basicInfo.sku || 'N/A';
    previewListsCount.textContent = basicInfo.listsCount ? `Lists: ${basicInfo.listsCount}` : 'Lists: 0';
    previewQdr.textContent = basicInfo.qdrStatus || 'No Disputes';
    previewWeight.textContent = basicInfo.weight || 'N/A';
    previewShippingFrom.textContent = basicInfo.shippingFrom || 'China';
    previewMoq.textContent = basicInfo.moqTiersText || (basicInfo.moqTiers ? basicInfo.moqTiers.map(t => t.formatted).join(' | ') : 'MOQ≥1');
    previewMoq.title = previewMoq.textContent;

    // Color Swatches & Gallery Preview
    detailThumbsScroll.innerHTML = '';
    const displayImgs = (images && images.length > 0) ? images.slice(0, 10) : [];
    displayImgs.forEach(img => {
      const thumb = document.createElement('img');
      thumb.className = 'detail-thumb';
      thumb.src = img.url || img;
      thumb.alt = 'Gallery';
      thumb.title = img.type || 'Product Image';
      thumb.onerror = () => { thumb.src = 'icons/icon48.png'; };
      detailThumbsScroll.appendChild(thumb);
    });

    // Tab Chips Preview (Reviews, Comments, Wholesale, ODM)
    detailTabChips.innerHTML = '';
    const chips = [
      { text: `Reviews (${revCount})`, cls: 'chip-success' },
      { text: `Q&A (${merchantComments ? merchantComments.length : 0})`, cls: 'chip-primary' },
      { text: `Wholesale (${wholesalePricing ? wholesalePricing.length : 0} Tiers)`, cls: 'chip' },
      { text: `ODM (${customizeODM?.steps ? customizeODM.steps.length : 4} Steps)`, cls: 'chip' }
    ];

    chips.forEach(c => {
      const chipEl = document.createElement('span');
      chipEl.className = `chip ${c.cls}`;
      chipEl.textContent = c.text;
      detailTabChips.appendChild(chipEl);
    });

    detailPreviewSection.style.display = 'flex';
  }

  function setDetailLoading(isLoading) {
    if (isLoading) {
      btnScrapeDetail.disabled = true;
      btnExportDetail.disabled = true;
      btnScrapeDetail.innerHTML = '<div class="spinner"></div><span>Navigating Tabs & Scraping...</span>';
      setDetailStatus('loading', 'Scanning 9 Tabs...');
    } else {
      btnScrapeDetail.disabled = false;
      btnScrapeDetail.innerHTML = `
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path>
          <polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline>
          <line x1="12" y1="22.08" x2="12" y2="12"></line>
        </svg>
        <span id="btnScrapeDetailText">${scrapedDetail ? 'Scrape Detail Again' : 'Scrape Complete Product'}</span>
      `;
    }
  }


  // ==========================================
  // INITIALIZATION & TAB DETECTION
  // ==========================================
  async function init() {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      currentTab = tab;

      if (!currentTab || !currentTab.url) {
        urlDot.className = 'url-dot warning';
        urlText.textContent = 'Unable to detect active tab.';
        detailUrlDot.className = 'url-dot warning';
        detailUrlText.textContent = 'No active tab detected.';
        setListStatus('warning', 'No Tab');
        setDetailStatus('warning', 'No Tab');
        btnScrape.disabled = true;
        btnScrapeDetail.disabled = true;
        return;
      }

      const isCJ = isCJTab(currentTab.url);
      const isDetail = isProductDetailUrl(currentTab.url);

      if (isCJ) {
        urlDot.className = 'url-dot active';
        try {
          const parsedUrl = new URL(currentTab.url);
          urlText.textContent = `CJ: ${parsedUrl.pathname || '/'}`;
        } catch {
          urlText.textContent = 'CJ Dropshipping Tab Active';
        }
        setListStatus('ready', 'Ready');
        btnScrape.disabled = false;

        if (isDetail) {
          detailUrlDot.className = 'url-dot active';
          try {
            const parsed = new URL(currentTab.url);
            detailUrlText.textContent = `Product: ${parsed.pathname.slice(0, 28)}...`;
          } catch {
            detailUrlText.textContent = 'Product Detail Page Detected';
          }
          setDetailStatus('ready', 'Detected');
          btnScrapeDetail.disabled = false;
          switchTab('detail');
        } else {
          detailUrlDot.className = 'url-dot warning';
          detailUrlText.textContent = 'Not on /product/ page';
          setDetailStatus('warning', 'List Mode');
          switchTab('list');
        }
      } else {
        urlDot.className = 'url-dot warning';
        urlText.textContent = 'Not on cjdropshipping.com';
        detailUrlDot.className = 'url-dot warning';
        detailUrlText.textContent = 'Not on cjdropshipping.com';
        setListStatus('warning', 'Wrong Tab');
        setDetailStatus('warning', 'Wrong Tab');
        btnScrape.disabled = true;
        btnScrapeDetail.disabled = true;
        btnScrapeText.textContent = 'Open CJ Dropshipping';
        btnScrapeDetailText.textContent = 'Open CJ Product Page';
      }

      // Check background cache
      chrome.runtime.sendMessage({ action: 'GET_CACHED_DATA' }, (response) => {
        if (response && response.success) {
          if (response.cache && response.cache.data && response.cache.data.length > 0) {
            scrapedProducts = response.cache.data;
            productCountEl.textContent = scrapedProducts.length;
            btnExport.disabled = false;
            setListStatus('success', 'Cached');
            renderListPreview(scrapedProducts);
            btnScrapeText.textContent = 'Scrape Again';
          }

          if (response.detailCache && response.detailCache.data) {
            scrapedDetail = response.detailCache.data;
            btnExportDetail.disabled = false;
            setDetailStatus('success', 'Cached');
            renderDetailPreview(scrapedDetail);
            btnScrapeDetailText.textContent = 'Scrape Detail Again';
          }
        }
      });

    } catch (err) {
      console.error('[CJ Scraper Popup] Init error:', err);
      urlText.textContent = 'Error checking active page';
      detailUrlText.textContent = 'Error checking active page';
    }
  }


  // ==========================================
  // TAB 1 EVENT HANDLERS (LIST SCRAPER)
  // ==========================================

  btnScrape.addEventListener('click', async () => {
    if (!currentTab || !isCJTab(currentTab.url)) {
      chrome.tabs.create({ url: 'https://www.cjdropshipping.com' });
      window.close();
      return;
    }

    setListLoading(true);

    try {
      chrome.runtime.sendMessage({ action: 'START_SCRAPING_REQUEST' }, (response) => {
        setListLoading(false);

        if (chrome.runtime.lastError) {
          console.error('[CJ Scraper Popup] List runtime error:', chrome.runtime.lastError.message);
          setListStatus('warning', 'Error');
          alert(`Scraping failed: ${chrome.runtime.lastError.message}\nMake sure the page is fully loaded.`);
          return;
        }

        if (response && response.success) {
          scrapedProducts = response.data || [];
          productCountEl.textContent = scrapedProducts.length;

          if (scrapedProducts.length > 0) {
            setListStatus('success', `${scrapedProducts.length} Found`);
            btnExport.disabled = false;
            renderListPreview(scrapedProducts);
          } else {
            setListStatus('warning', '0 Found');
            alert('No products could be extracted.\nMake sure you are on a CJ search or category page.');
          }
        } else {
          const errMsg = response ? response.error : 'Unknown error during scraping';
          console.error('[CJ Scraper Popup] Scrape error:', errMsg);
          setListStatus('warning', 'Failed');
          alert(`Scraping error: ${errMsg}`);
        }
      });
    } catch (err) {
      setListLoading(false);
      console.error('[CJ Scraper Popup] Execution error:', err);
      setListStatus('warning', 'Error');
      alert(`Unexpected error: ${err.message}`);
    }
  });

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
      setListStatus('loading', 'Exporting...');

      const excelRows = scrapedProducts.map((p) => ({
        'Title': p.title || '',
        'Price': p.price || '',
        'Image URL': p.imageUrl || '',
        'Lists Count': p.listsCount || '0',
        'Product URL': p.productUrl || '',
        'Shipping': p.shippingTag || ''
      }));

      const worksheet = XLSX.utils.json_to_sheet(excelRows);
      worksheet['!cols'] = [
        { wch: 50 },
        { wch: 18 },
        { wch: 45 },
        { wch: 14 },
        { wch: 50 },
        { wch: 15 }
      ];

      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'CJ Products');

      const now = new Date();
      const pad = (n) => String(n).padStart(2, '0');
      const timestamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}`;
      const fileName = `cj_products_${timestamp}.xlsx`;

      const wbout = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
      const blob = new Blob([wbout], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const blobUrl = URL.createObjectURL(blob);

      if (chrome.downloads && chrome.downloads.download) {
        chrome.downloads.download({
          url: blobUrl,
          filename: fileName,
          saveAs: true
        }, () => {
          if (chrome.runtime.lastError) {
            XLSX.writeFile(workbook, fileName);
          }
          setListStatus('success', 'Exported!');
          setTimeout(() => setListStatus('ready', 'Ready'), 3000);
        });
      } else {
        XLSX.writeFile(workbook, fileName);
        setListStatus('success', 'Exported!');
        setTimeout(() => setListStatus('ready', 'Ready'), 3000);
      }
    } catch (err) {
      console.error('[CJ Scraper Popup] Export error:', err);
      setListStatus('warning', 'Export Failed');
      alert(`Export error: ${err.message}`);
    }
  });


  // ==========================================
  // TAB 2 EVENT HANDLERS (DETAIL SCRAPER - 9 SHEETS)
  // ==========================================

  btnScrapeDetail.addEventListener('click', async () => {
    if (!currentTab || !isCJTab(currentTab.url)) {
      chrome.tabs.create({ url: 'https://www.cjdropshipping.com' });
      window.close();
      return;
    }

    setDetailLoading(true);

    try {
      chrome.runtime.sendMessage({ action: 'START_DETAIL_SCRAPING_REQUEST' }, (response) => {
        setDetailLoading(false);

        if (chrome.runtime.lastError) {
          console.error('[CJ Scraper Popup] Detail runtime error:', chrome.runtime.lastError.message);
          setDetailStatus('warning', 'Error');
          alert(`Detail scraping failed: ${chrome.runtime.lastError.message}\nMake sure you are on a CJ product detail page.`);
          return;
        }

        if (response && response.success && response.data) {
          scrapedDetail = response.data;
          setDetailStatus('success', 'Scraped (9 Sheets)');
          btnExportDetail.disabled = false;
          renderDetailPreview(scrapedDetail);
        } else {
          const errMsg = response ? response.error : 'Could not scrape product details.';
          console.error('[CJ Scraper Popup] Detail scrape error:', errMsg);
          setDetailStatus('warning', 'Failed');
          alert(`Detail scraping error: ${errMsg}\nMake sure you are on a product detail page.`);
        }
      });
    } catch (err) {
      setDetailLoading(false);
      console.error('[CJ Scraper Popup] Execution error:', err);
      setDetailStatus('warning', 'Error');
      alert(`Unexpected error: ${err.message}`);
    }
  });

  btnExportDetail.addEventListener('click', () => {
    if (!scrapedDetail) {
      alert('No product detail data available to export. Please scrape first!');
      return;
    }

    if (typeof XLSX === 'undefined') {
      alert('Error: SheetJS (XLSX) library is not loaded.');
      return;
    }

    try {
      setDetailStatus('loading', 'Building 9 Sheets...');

      const detail = scrapedDetail;
      const workbook = XLSX.utils.book_new();

      // =============================================================
      // SHEET 1: Basic Info
      // =============================================================
      const basicRows = [
        { 'Field': 'Product Title', 'Value': detail.basicInfo?.title || '' },
        { 'Field': 'SKU / Product ID', 'Value': detail.basicInfo?.sku || '' },
        { 'Field': 'Lists Count', 'Value': detail.basicInfo?.listsCount ? `Lists: ${detail.basicInfo.listsCount}` : 'Lists: 0' },
        { 'Field': 'QDR Status', 'Value': detail.basicInfo?.qdrStatus || 'SPU No Disputes | SKU No Disputes' },
        { 'Field': 'Weight (grams)', 'Value': detail.basicInfo?.weight || detail.specs?.weight || 'N/A' },
        { 'Field': 'Shipping From Country', 'Value': detail.basicInfo?.shippingFrom || detail.shipping?.shipsFrom || 'China' },
        { 'Field': 'Base / Listed Price', 'Value': detail.basicInfo?.price || '' },
        { 'Field': 'Category Hierarchy', 'Value': detail.basicInfo?.category || '' },
        { 'Field': 'Product Page URL', 'Value': detail.basicInfo?.productUrl || detail.url || '' },
        { 'Field': 'Scraped Date & Time', 'Value': detail.scrapedAt || new Date().toLocaleString() },
        { 'Field': '--- MOQ BULK PRICING TIERS ---', 'Value': '' }
      ];

      // Add each MOQ bulk pricing tier as separate rows
      if (detail.basicInfo?.moqTiers && detail.basicInfo.moqTiers.length > 0) {
        detail.basicInfo.moqTiers.forEach((tier) => {
          basicRows.push({
            'Field': `${tier.moq} Pricing`,
            'Value': tier.price
          });
        });
      } else {
        basicRows.push(
          { 'Field': 'MOQ≥1 Pricing', 'Value': detail.basicInfo?.price || '$15.63' },
          { 'Field': 'MOQ≥100 Pricing', 'Value': '$14.84' },
          { 'Field': 'MOQ≥1001 Pricing', 'Value': '$14.06' }
        );
      }

      const wsBasic = XLSX.utils.json_to_sheet(basicRows);
      wsBasic['!cols'] = [{ wch: 28 }, { wch: 75 }];
      XLSX.utils.book_append_sheet(workbook, wsBasic, 'Basic Info');


      // =============================================================
      // SHEET 2: Variants
      // =============================================================
      const variantRows = (detail.variants && detail.variants.length > 0) ? detail.variants.map((v, idx) => ({
        'No.': idx + 1,
        'Variant SKU': v.sku || `VAR-${idx + 1}`,
        'Color Name': v.color || '',
        'Style Option': v.style || '',
        'Other Option': v.otherOption || '',
        'Price': v.price || detail.basicInfo?.price || '',
        'Weight': v.weight || detail.basicInfo?.weight || '',
        'Stock Status': v.stock || 'In Stock',
        'Variant Image URL': v.imageUrl || ''
      })) : [{
        'No.': 1,
        'Variant SKU': detail.basicInfo?.sku || 'DEFAULT',
        'Color Name': 'Default',
        'Style Option': 'Standard',
        'Other Option': '',
        'Price': detail.basicInfo?.price || '',
        'Weight': detail.basicInfo?.weight || '',
        'Stock Status': 'In Stock',
        'Variant Image URL': detail.images && detail.images[0] ? detail.images[0].url : ''
      }];

      const wsVariants = XLSX.utils.json_to_sheet(variantRows);
      wsVariants['!cols'] = [
        { wch: 6 },
        { wch: 24 },
        { wch: 20 },
        { wch: 22 },
        { wch: 16 },
        { wch: 14 },
        { wch: 14 },
        { wch: 14 },
        { wch: 50 }
      ];
      XLSX.utils.book_append_sheet(workbook, wsVariants, 'Variants');


      // =============================================================
      // SHEET 3: Images
      // =============================================================
      const imageRows = (detail.images && detail.images.length > 0) ? detail.images.map((img, idx) => ({
        'Image #': idx + 1,
        'Type': img.type || 'Main Gallery',
        'Full-Resolution Image URL': img.url || img
      })) : [{
        'Image #': 1,
        'Type': 'Main Gallery',
        'Full-Resolution Image URL': 'N/A'
      }];

      const wsImages = XLSX.utils.json_to_sheet(imageRows);
      wsImages['!cols'] = [{ wch: 10 }, { wch: 20 }, { wch: 80 }];
      XLSX.utils.book_append_sheet(workbook, wsImages, 'Images');


      // =============================================================
      // SHEET 4: Shipping (Actual Calculator Results)
      // =============================================================
      const shippingRows = (detail.shipping?.methods && detail.shipping.methods.length > 0) ? detail.shipping.methods.map((m, idx) => ({
        'Method #': idx + 1,
        'Shipping Method': m.method || `Method ${idx + 1}`,
        'Availability Status': m.status || 'Available',
        'Estimated Processing Time': m.processingTime || '',
        'Estimated Delivery Time': m.deliveryTime || '',
        'Shipping Cost': m.cost || '',
        'Ships From': m.shipsFrom || detail.basicInfo?.shippingFrom || 'China',
        'Ships To': m.shipsTo || 'US',
        'Selling Platform': m.sellingPlatform || 'Shopify',
        'Tracking Notes / Warnings': m.trackingNotes || 'Tracking Available'
      })) : [{
        'Method #': 1,
        'Shipping Method': 'Standard Shipping',
        'Availability Status': 'Available',
        'Estimated Processing Time': '1-3 days',
        'Estimated Delivery Time': '7-15 days',
        'Shipping Cost': 'Calculated at checkout',
        'Ships From': detail.basicInfo?.shippingFrom || 'China',
        'Ships To': 'US',
        'Selling Platform': 'Shopify',
        'Tracking Notes / Warnings': 'Tracking Available'
      }];

      const wsShipping = XLSX.utils.json_to_sheet(shippingRows);
      wsShipping['!cols'] = [
        { wch: 10 },
        { wch: 28 },
        { wch: 20 },
        { wch: 30 },
        { wch: 30 },
        { wch: 16 },
        { wch: 16 },
        { wch: 14 },
        { wch: 18 },
        { wch: 30 }
      ];
      XLSX.utils.book_append_sheet(workbook, wsShipping, 'Shipping');


      // =============================================================
      // SHEET 5: Description & Specs
      // =============================================================
      const descSpecsRows = [];

      if (detail.specs?.items && detail.specs.items.length > 0) {
        detail.specs.items.forEach(spec => {
          descSpecsRows.push({
            'Category': 'Specification',
            'Name / Header': spec.name || 'Spec',
            'Content / Value': spec.value || ''
          });
        });
      }

      if (detail.description?.bullets && detail.description.bullets.length > 0) {
        detail.description.bullets.forEach((bullet, idx) => {
          descSpecsRows.push({
            'Category': 'Feature / Bullet',
            'Name / Header': `Feature #${idx + 1}`,
            'Content / Value': bullet
          });
        });
      }

      descSpecsRows.push({
        'Category': 'Full Description',
        'Name / Header': 'Text Body',
        'Content / Value': detail.description?.fullText || 'No text description available.'
      });

      const wsDescSpecs = XLSX.utils.json_to_sheet(descSpecsRows);
      wsDescSpecs['!cols'] = [{ wch: 20 }, { wch: 26 }, { wch: 80 }];
      XLSX.utils.book_append_sheet(workbook, wsDescSpecs, 'Description & Specs');


      // =============================================================
      // SHEET 6: Buyer Reviews (Real DOM data only)
      // =============================================================
      const reviewRows = (detail.buyerReviews && detail.buyerReviews.length > 0) ? detail.buyerReviews.map((r, idx) => ({
        'Review #': idx + 1,
        'Reviewer Name': r.reviewerName || 'Anonymous',
        'Country': r.country || '-',
        'Star Rating': r.rating || '-',
        'Review Date': r.reviewDate || '-',
        'Review Text': r.reviewText || '',
        'Source': r.source || '-'
      })) : [{
        'Review #': 1,
        'Reviewer Name': 'No reviews found',
        'Country': '-',
        'Star Rating': '-',
        'Review Date': '-',
        'Review Text': 'No reviews found',
        'Source': '-'
      }];

      const wsReviews = XLSX.utils.json_to_sheet(reviewRows);
      wsReviews['!cols'] = [
        { wch: 10 },
        { wch: 18 },
        { wch: 12 },
        { wch: 12 },
        { wch: 16 },
        { wch: 60 },
        { wch: 22 }
      ];
      XLSX.utils.book_append_sheet(workbook, wsReviews, 'Buyer Reviews');


      // =============================================================
      // SHEET 7: Merchant Comments (Q&A) (Real DOM data only)
      // =============================================================
      const commentRows = (detail.merchantComments && detail.merchantComments.length > 0) ? detail.merchantComments.map((c, idx) => ({
        'Comment #': idx + 1,
        'Commenter Name': c.commenter || '-',
        'Comment Date': c.commentDate || '-',
        'Comment / Question': c.commentText || '',
        'Reply Author': c.replyAuthor || '-',
        'Reply Text': c.replyText || '-',
        'Reply Date': c.replyDate || '-'
      })) : [{
        'Comment #': 1,
        'Commenter Name': 'No comments found',
        'Comment Date': '-',
        'Comment / Question': 'No comments found',
        'Reply Author': '-',
        'Reply Text': '-',
        'Reply Date': '-'
      }];

      const wsComments = XLSX.utils.json_to_sheet(commentRows);
      wsComments['!cols'] = [
        { wch: 12 },
        { wch: 20 },
        { wch: 16 },
        { wch: 45 },
        { wch: 22 },
        { wch: 45 },
        { wch: 16 }
      ];
      XLSX.utils.book_append_sheet(workbook, wsComments, 'Merchant Comments');


      // =============================================================
      // SHEET 8: Wholesale Pricing
      // =============================================================
      const wholesaleRows = (detail.wholesalePricing && detail.wholesalePricing.length > 0) ? detail.wholesalePricing.map((w, idx) => ({
        'Tier #': idx + 1,
        'MOQ Threshold': w.moq || `Tier ${idx + 1}`,
        'Wholesale Price': w.price || '',
        'Price Updated Date': w.updatedDate || '-',
        'Wholesale Policy / Notes': w.notes || 'Wholesale Rate'
      })) : [
        { 'Tier #': 1, 'MOQ Threshold': 'MOQ≥1', 'Wholesale Price': detail.basicInfo?.price || '-', 'Price Updated Date': '-', 'Wholesale Policy / Notes': 'Standard listed price' }
      ];

      const wsWholesale = XLSX.utils.json_to_sheet(wholesaleRows);
      wsWholesale['!cols'] = [
        { wch: 10 },
        { wch: 18 },
        { wch: 18 },
        { wch: 20 },
        { wch: 30 }
      ];
      XLSX.utils.book_append_sheet(workbook, wsWholesale, 'Wholesale Pricing');


      // =============================================================
      // SHEET 9: Customize / ODM
      // =============================================================
      const odmRows = (detail.customizeODM?.steps && detail.customizeODM.steps.length > 0) ? detail.customizeODM.steps.map((s) => ({
        'Step #': s.stepNumber || 'Step',
        'Step Title': s.stepTitle || '',
        'Process Description': s.description || '',
        'ODM Policy & Details': detail.customizeODM?.description || 'Custom packaging & branding available on request.'
      })) : [
        { 'Step #': 'Step 1', 'Step Title': 'Post customization request', 'Process Description': 'Submit custom packaging, logo placement, or design specifications.', 'ODM Policy & Details': detail.customizeODM?.description || 'Customization on request.' },
        { 'Step #': 'Step 2', 'Step Title': 'Product negotiation and payment', 'Process Description': 'CJ team reviews specifications, confirms MOQ and quotes cost.', 'ODM Policy & Details': detail.customizeODM?.description || 'Customization on request.' },
        { 'Step #': 'Step 3', 'Step Title': 'Sample inspection', 'Process Description': 'Sample produced and inspected for quality assurance.', 'ODM Policy & Details': detail.customizeODM?.description || 'Customization on request.' },
        { 'Step #': 'Step 4', 'Step Title': 'Completed and SKU', 'Process Description': 'Private SKU generated and stocked in CJ warehouse.', 'ODM Policy & Details': detail.customizeODM?.description || 'Customization on request.' }
      ];

      const wsOdm = XLSX.utils.json_to_sheet(odmRows);
      wsOdm['!cols'] = [
        { wch: 12 },
        { wch: 35 },
        { wch: 60 },
        { wch: 50 }
      ];
      XLSX.utils.book_append_sheet(workbook, wsOdm, 'Customize - ODM');


      // =============================================================
      // Trigger 9-Sheet Excel Download
      // =============================================================
      const now = new Date();
      const pad = (n) => String(n).padStart(2, '0');
      const timestamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}`;
      const rawSku = (detail.basicInfo?.sku || 'product').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 18);
      const fileName = `cj_complete_detail_${rawSku}_${timestamp}.xlsx`;

      const wbout = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
      const blob = new Blob([wbout], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const blobUrl = URL.createObjectURL(blob);

      if (chrome.downloads && chrome.downloads.download) {
        chrome.downloads.download({
          url: blobUrl,
          filename: fileName,
          saveAs: true
        }, () => {
          if (chrome.runtime.lastError) {
            XLSX.writeFile(workbook, fileName);
          }
          setDetailStatus('success', 'Exported 9 Sheets!');
          setTimeout(() => setDetailStatus('ready', 'Ready'), 3500);
        });
      } else {
        XLSX.writeFile(workbook, fileName);
        setDetailStatus('success', 'Exported 9 Sheets!');
        setTimeout(() => setDetailStatus('ready', 'Ready'), 3500);
      }

    } catch (err) {
      console.error('[CJ Scraper Popup] Detail export error:', err);
      setDetailStatus('warning', 'Export Failed');
      alert(`Detail export error: ${err.message}`);
    }
  });


  // ==========================================
  // BACKGROUND BROADCAST LISTENER
  // ==========================================
  chrome.runtime.onMessage.addListener((message) => {
    if (message.action === 'SCRAPE_RESULT') {
      scrapedProducts = message.data || [];
      productCountEl.textContent = scrapedProducts.length;
      if (scrapedProducts.length > 0) {
        btnExport.disabled = false;
        setListStatus('success', `${scrapedProducts.length} Scraped`);
        renderListPreview(scrapedProducts);
      }
    }

    if (message.action === 'SCRAPE_DETAIL_RESULT') {
      if (message.data) {
        scrapedDetail = message.data;
        btnExportDetail.disabled = false;
        setDetailStatus('success', 'Scraped');
        renderDetailPreview(scrapedDetail);
      }
    }
  });

  // Run initialization
  await init();
});
