/**
 * CJ Dropshipping Product Scraper - Product List Scraper (Tab 1)
 * Manifest V3 compatible
 * 
 * Responsibilities:
 * - Scrape product listing and search pages
 * - Dynamic element detection & auto-scrolling for lazy-loaded assets
 * - Extract product cards (title, price, image, lists count, product URL, shipping tag)
 * - Provide handleScrapeRequest for content.js router
 */

(() => {
  console.log('[CJ Scraper] Product List Scraper module loaded.');

  // ==========================================
  // SHARED UTILITY HELPERS
  // ==========================================

  function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  function normalizeUrl(url) {
    if (!url) return '';
    url = url.trim();
    if (url.startsWith('//')) return 'https:' + url;
    if (url.startsWith('/')) return window.location.origin + url;
    return url;
  }

  function cleanHighResImageUrl(url) {
    if (!url) return '';
    let cleaned = normalizeUrl(url);
    try {
      const u = new URL(cleaned);
      if (u.searchParams.has('x-oss-process')) {
        const proc = u.searchParams.get('x-oss-process') || '';
        if (proc.includes('resize') || proc.includes('crop') || proc.includes('format')) {
          u.searchParams.delete('x-oss-process');
        }
      }
      cleaned = u.toString();
    } catch (e) {
      cleaned = cleaned.replace(/\?x-oss-process=image\/resize[^\s"']*/i, '');
      cleaned = cleaned.replace(/_[0-9]+x[0-9]+(\.[a-zA-Z]+)$/i, '$1');
      cleaned = cleaned.replace(/![0-9]+x[0-9]+(\.[a-zA-Z]+)$/i, '$1');
    }
    return cleaned;
  }

  function parsePrice(text) {
    if (!text) return '';
    const cleaned = text.replace(/\s+/g, ' ').trim();
    const match = cleaned.match(/(?:USD|\$)?\s*(\d+(?:[.,]\d+)?)\s*(?:[-~–—]\s*(?:USD|\$)?\s*(\d+(?:[.,]\d+)?))?/i);
    if (match) {
      const min = match[1];
      const max = match[2];
      if (max) return `$${min} - $${max}`;
      return `$${min}`;
    }
    return cleaned;
  }

  function parseListsCount(text) {
    if (!text) return '0';
    const match = text.match(/(?:lists?|listed|list count)[\s:]*([0-9,kK+.]+)/i);
    if (match && match[1]) return match[1].trim();
    const digitMatch = text.match(/([0-9,]+(?:\.[0-9]+)?[kK]?\+?)/);
    if (digitMatch) return digitMatch[1].trim();
    return text.trim() || '0';
  }

  function waitForDynamicContent(candidateSelectors, timeoutMs = 4000) {
    return new Promise((resolve) => {
      for (const sel of candidateSelectors) {
        if (document.querySelectorAll(sel).length > 0) {
          return resolve(true);
        }
      }

      let timeoutId;
      const observer = new MutationObserver(() => {
        for (const sel of candidateSelectors) {
          if (document.querySelectorAll(sel).length > 0) {
            clearTimeout(timeoutId);
            observer.disconnect();
            return resolve(true);
          }
        }
      });

      observer.observe(document.body, {
        childList: true,
        subtree: true
      });

      timeoutId = setTimeout(() => {
        observer.disconnect();
        resolve(false);
      }, timeoutMs);
    });
  }

  async function autoScrollAndLazyLoad() {
    return new Promise((resolve) => {
      console.log('[CJ Scraper] Starting auto-scroll for lazy-loaded assets...');
      const scrollStep = Math.max(300, Math.floor(window.innerHeight * 0.7));
      const scrollIntervalMs = 120;
      let sameHeightCount = 0;

      const scrollTimer = setInterval(() => {
        window.scrollBy({ top: scrollStep, behavior: 'smooth' });
        const currentScrollHeight = document.documentElement.scrollHeight || document.body.scrollHeight;

        if (window.innerHeight + window.scrollY >= currentScrollHeight - 50) {
          sameHeightCount++;
        } else {
          sameHeightCount = 0;
        }

        if (sameHeightCount >= 3 || window.scrollY + window.innerHeight >= currentScrollHeight) {
          clearInterval(scrollTimer);
          window.scrollTo({ top: 0, behavior: 'smooth' });
          setTimeout(() => {
            resolve();
          }, 1500);
        }
      }, scrollIntervalMs);
    });
  }

  // ==========================================
  // PRODUCT LIST SCRAPER LOGIC
  // ==========================================

  function scrapeCJProducts() {
    console.log('[CJ Scraper] Scraping product cards...');

    const cardSelectors = [
      '.product-card',
      '.product-item',
      '.goods-card',
      '.goods-item',
      '.cj-product-item',
      '.cj-goods-item',
      '.waterfall-item',
      '[class*="product-card"]',
      '[class*="product-item"]',
      '[class*="productCard"]',
      '[class*="productItem"]',
      '[class*="goods-card"]',
      '[class*="goods-item"]',
      '[class*="goodsCard"]',
      '[class*="goodsItem"]',
      '[class*="goods-item-wrap"]',
      '.el-card'
    ];

    let cardElements = [];
    for (const selector of cardSelectors) {
      const found = Array.from(document.querySelectorAll(selector));
      if (found.length > 0) {
        const validCards = found.filter(el => el.querySelector('img') || el.innerText.includes('$') || el.innerText.includes('USD'));
        if (validCards.length > cardElements.length) {
          cardElements = validCards;
        }
      }
    }

    if (cardElements.length === 0) {
      const potentialContainers = document.querySelectorAll('div, li, a');
      const detected = [];
      potentialContainers.forEach(el => {
        if (el.querySelector('img') && (/\$\s*\d/.test(el.innerText) || /USD\s*\d/i.test(el.innerText))) {
          if (!detected.some(d => d.contains(el))) {
            detected.push(el);
          }
        }
      });
      cardElements = detected;
    }

    console.log(`[CJ Scraper] Found ${cardElements.length} potential product cards.`);

    const products = [];
    const seenSignatures = new Set();

    cardElements.forEach((card, index) => {
      try {
        let title = '';
        const titleEl = card.querySelector(
          '[class*="title"], [class*="name"], [class*="desc"], .product-name, .goods-title, h3, h4, a[title], p[title]'
        );
        if (titleEl) {
          title = titleEl.getAttribute('title') || titleEl.innerText || titleEl.textContent || '';
        }
        if (!title) {
          const imgWithAlt = card.querySelector('img[alt]');
          if (imgWithAlt && imgWithAlt.alt.trim().length > 3) {
            title = imgWithAlt.alt.trim();
          }
        }
        title = title.replace(/\s+/g, ' ').trim();

        let price = '';
        const priceEl = card.querySelector(
          '[class*="price"], [class*="Price"], [class*="amount"], span[class*="num"], .product-price, .goods-price'
        );
        if (priceEl) {
          price = parsePrice(priceEl.innerText || priceEl.textContent || '');
        }
        if (!price || price === '$') {
          const cardText = card.innerText || '';
          const match = cardText.match(/(?:USD|\$)\s*[\d,]+(?:\.\d+)?(?:\s*[-~–—]\s*(?:USD|\$)?\s*[\d,]+(?:\.\d+)?)?/i);
          if (match) {
            price = parsePrice(match[0]);
          }
        }
        if (!price) price = 'N/A';

        let imageUrl = '';
        const imgEl = card.querySelector('img');
        if (imgEl) {
          imageUrl = imgEl.getAttribute('data-src') ||
                    imgEl.getAttribute('data-original') ||
                    imgEl.getAttribute('data-lazy-src') ||
                    imgEl.currentSrc ||
                    imgEl.getAttribute('src') ||
                    '';
          
          if (!imageUrl || imageUrl.startsWith('data:image')) {
            const srcset = imgEl.getAttribute('srcset');
            if (srcset) {
              const parts = srcset.split(',')[0].trim().split(' ');
              imageUrl = parts[0];
            }
          }
        }

        if (!imageUrl) {
          const bgEl = card.querySelector('[style*="background-image"]');
          if (bgEl) {
            const bgMatch = bgEl.style.backgroundImage.match(/url\(["']?(.*?)["']?\)/);
            if (bgMatch && bgMatch[1]) {
              imageUrl = bgMatch[1];
            }
          }
        }
        imageUrl = cleanHighResImageUrl(imageUrl);

        let listsCount = '0';
        const listEl = card.querySelector(
          '[class*="list-num"], [class*="listNum"], [class*="listed"], [class*="list_num"], [class*="lists"], [class*="count"]'
        );
        if (listEl) {
          listsCount = parseListsCount(listEl.innerText || listEl.textContent || '');
        } else {
          const cardText = card.innerText || '';
          const match = cardText.match(/(?:lists?|listed|list count)[\s:]*([0-9,kK+.]+)/i);
          if (match && match[1]) {
            listsCount = match[1].trim();
          }
        }

        let productUrl = '';
        const linkEl = card.tagName.toLowerCase() === 'a' ? card : card.querySelector('a[href*="/product/"], a[href*="/goods/"], a[href*="detail"], a');
        if (linkEl && linkEl.getAttribute('href')) {
          productUrl = normalizeUrl(linkEl.getAttribute('href'));
        }

        let shippingTag = '';
        const tagEl = card.querySelector('[class*="tag"], [class*="Tag"]');
        if (tagEl) {
          shippingTag = (tagEl.innerText || tagEl.textContent || '').replace(/\s+/g, ' ').trim();
        }

        if (title || (imageUrl && price !== 'N/A')) {
          const signature = `${title}_${price}_${imageUrl}`;
          if (!seenSignatures.has(signature)) {
            seenSignatures.add(signature);
            products.push({
              title: title || `CJ Product #${index + 1}`,
              price: price,
              imageUrl: imageUrl || 'N/A',
              listsCount: listsCount || '0',
              productUrl: productUrl || window.location.href,
              shippingTag: shippingTag || ''
            });
          }
        }
      } catch (err) {
        console.error(`[CJ Scraper] Error extracting card #${index}:`, err);
      }
    });

    console.log(`[CJ Scraper] Successfully extracted ${products.length} list products.`);
    return products;
  }

  async function handleScrapeRequest() {
    console.log('[CJ Scraper] List scrape request received.');
    await waitForDynamicContent([
      '.product-card',
      '.product-item',
      '.goods-card',
      '.goods-item',
      '[class*="product-card"]',
      '[class*="goods-item"]'
    ], 3000);

    await autoScrollAndLazyLoad();
    const products = scrapeCJProducts();

    return {
      success: true,
      count: products.length,
      data: products,
      url: window.location.href,
      timestamp: new Date().toISOString()
    };
  }

  // Expose to window for the router in content.js
  window.handleScrapeRequest = handleScrapeRequest;
  window.scrapeCJProducts = scrapeCJProducts;
})();
