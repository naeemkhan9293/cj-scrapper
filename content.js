/**
 * CJ Dropshipping Product Scraper - Content Script
 * Manifest V3 compatible
 * 
 * Features:
 * - Dynamic element detection with MutationObserver
 * - Automated smooth scrolling to trigger React lazy-loading
 * - Multi-strategy DOM extraction for product cards, titles, prices, images, and lists count
 * - Chrome runtime messaging with popup and background service worker
 */

(() => {
  // Prevent multiple injections
  if (window.__CJ_SCRAPER_INJECTED__) return;
  window.__CJ_SCRAPER_INJECTED__ = true;

  console.log('[CJ Scraper] Content script loaded on:', window.location.href);

  /**
   * Helper: Wait for dynamic React content to appear in the DOM using MutationObserver
   * @param {string[]} candidateSelectors Array of CSS selectors to watch for
   * @param {number} timeoutMs Maximum wait time in milliseconds
   * @returns {Promise<boolean>} Resolves true when elements found or timeout reached
   */
  function waitForDynamicContent(candidateSelectors, timeoutMs = 8000) {
    return new Promise((resolve) => {
      // Check if already present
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
        console.warn('[CJ Scraper] Timeout waiting for dynamic content observer.');
        resolve(false);
      }, timeoutMs);
    });
  }

  /**
   * Auto-scroll down the page to trigger lazy-loading of images and dynamic content,
   * then wait for 1.5 seconds.
   * @returns {Promise<void>}
   */
  async function autoScrollAndLazyLoad() {
    return new Promise((resolve) => {
      console.log('[CJ Scraper] Starting auto-scroll for lazy-loaded assets...');
      const scrollStep = Math.max(300, Math.floor(window.innerHeight * 0.7));
      const scrollIntervalMs = 120;
      let lastScrollHeight = 0;
      let sameHeightCount = 0;

      const scrollTimer = setInterval(() => {
        window.scrollBy({ top: scrollStep, behavior: 'smooth' });
        const currentScrollHeight = document.documentElement.scrollHeight || document.body.scrollHeight;

        if (window.innerHeight + window.scrollY >= currentScrollHeight - 50) {
          sameHeightCount++;
        } else {
          sameHeightCount = 0;
        }

        // Stop scrolling when we've reached the bottom
        if (sameHeightCount >= 3 || window.scrollY + window.innerHeight >= currentScrollHeight) {
          clearInterval(scrollTimer);
          console.log('[CJ Scraper] Reached bottom of page. Waiting 1.5s for dynamic content...');
          
          // Wait 1.5 seconds as required for lazy images and React state to settle
          setTimeout(() => {
            console.log('[CJ Scraper] Wait period complete. Ready to scrape.');
            resolve();
          }, 1500);
        }

        lastScrollHeight = currentScrollHeight;
      }, scrollIntervalMs);
    });
  }

  /**
   * Helper: Normalize URL to absolute HTTPS
   * @param {string} url 
   * @returns {string}
   */
  function normalizeUrl(url) {
    if (!url) return '';
    url = url.trim();
    if (url.startsWith('//')) {
      return 'https:' + url;
    }
    if (url.startsWith('/')) {
      return window.location.origin + url;
    }
    return url;
  }

  /**
   * Helper: Extract clean price string (e.g. "$2.50 - $14.20" or "$9.99")
   * @param {string} text 
   * @returns {string}
   */
  function parsePrice(text) {
    if (!text) return '';
    // Look for patterns like $1.20, $1.20 - $5.00, 1.20-5.00, USD 3.99
    const cleaned = text.replace(/\s+/g, ' ').trim();
    const match = cleaned.match(/(?:USD|\$)?\s*(\d+(?:[.,]\d+)?)\s*(?:[-~–—]\s*(?:USD|\$)?\s*(\d+(?:[.,]\d+)?))?/i);
    if (match) {
      const min = match[1];
      const max = match[2];
      if (max) {
        return `$${min} - $${max}`;
      }
      return `$${min}`;
    }
    return cleaned;
  }

  /**
   * Helper: Extract lists count from text
   * @param {string} text 
   * @returns {string}
   */
  function parseListsCount(text) {
    if (!text) return '0';
    const match = text.match(/(?:lists?|listed|list count)[\s:]*([0-9,kK+.]+)/i);
    if (match && match[1]) {
      return match[1].trim();
    }
    // Check if it's purely digits/K
    const digitMatch = text.match(/([0-9,]+(?:\.[0-9]+)?[kK]?\+?)/);
    if (digitMatch) {
      return digitMatch[1].trim();
    }
    return text.trim() || '0';
  }

  /**
   * Main scraping function to extract all product cards from the page
   * @returns {Array<Object>} Array of product records
   */
  function scrapeCJProducts() {
    console.log('[CJ Scraper] Scraping product cards...');

    // Candidate selectors for CJ Dropshipping product cards across different versions / page types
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
        // Verify these cards contain at least an image or price
        const validCards = found.filter(el => el.querySelector('img') || el.innerText.includes('$') || el.innerText.includes('USD'));
        if (validCards.length > cardElements.length) {
          cardElements = validCards;
        }
      }
    }

    // Fallback: If no dedicated cards found by classes, look for containers having image + price in list containers
    if (cardElements.length === 0) {
      const potentialContainers = document.querySelectorAll('div, li, a');
      const detected = [];
      potentialContainers.forEach(el => {
        // Look for leaf-like item cards
        if (el.querySelector('img') && (/\$\s*\d/.test(el.innerText) || /USD\s*\d/i.test(el.innerText))) {
          // Check if parent is not already collected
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
        // 1. EXTRACT TITLE
        let title = '';
        const titleEl = card.querySelector(
          '[class*="title"], [class*="name"], [class*="desc"], .product-name, .goods-title, h3, h4, a[title], p[title]'
        );
        if (titleEl) {
          title = titleEl.getAttribute('title') || titleEl.innerText || titleEl.textContent || '';
        }
        if (!title) {
          // Check for image alt
          const imgWithAlt = card.querySelector('img[alt]');
          if (imgWithAlt && imgWithAlt.alt.trim().length > 3) {
            title = imgWithAlt.alt.trim();
          }
        }
        title = title.replace(/\s+/g, ' ').trim();

        // 2. EXTRACT PRICE (Min - Max or Single)
        let price = '';
        const priceEl = card.querySelector(
          '[class*="price"], [class*="Price"], [class*="amount"], span[class*="num"], .product-price, .goods-price'
        );
        if (priceEl) {
          price = parsePrice(priceEl.innerText || priceEl.textContent || '');
        }
        if (!price || price === '$') {
          // Scan card text for price pattern
          const cardText = card.innerText || '';
          const match = cardText.match(/(?:USD|\$)\s*[\d,]+(?:\.\d+)?(?:\s*[-~–—]\s*(?:USD|\$)?\s*[\d,]+(?:\.\d+)?)?/i);
          if (match) {
            price = parsePrice(match[0]);
          }
        }
        if (!price) price = 'N/A';

        // 3. EXTRACT IMAGE URL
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
            // Check srcset
            const srcset = imgEl.getAttribute('srcset');
            if (srcset) {
              const parts = srcset.split(',')[0].trim().split(' ');
              imageUrl = parts[0];
            }
          }
        }

        // If still no image, check background-image style
        if (!imageUrl) {
          const bgEl = card.querySelector('[style*="background-image"]');
          if (bgEl) {
            const bgMatch = bgEl.style.backgroundImage.match(/url\(["']?(.*?)["']?\)/);
            if (bgMatch && bgMatch[1]) {
              imageUrl = bgMatch[1];
            }
          }
        }
        imageUrl = normalizeUrl(imageUrl);

        // 4. EXTRACT LISTS COUNT
        let listsCount = '0';
        const listEl = card.querySelector(
          '[class*="list-num"], [class*="listNum"], [class*="listed"], [class*="list_num"], [class*="lists"], [class*="count"]'
        );
        if (listEl) {
          listsCount = parseListsCount(listEl.innerText || listEl.textContent || '');
        } else {
          // Scan for keywords like "Lists: 120" or "Listed: 45" in the card text
          const cardText = card.innerText || '';
          const match = cardText.match(/(?:lists?|listed|list count)[\s:]*([0-9,kK+.]+)/i);
          if (match && match[1]) {
            listsCount = match[1].trim();
          }
        }

        // 5. EXTRACT PRODUCT DETAIL URL
        let productUrl = '';
        const linkEl = card.tagName.toLowerCase() === 'a' ? card : card.querySelector('a[href*="/product/"], a[href*="/goods/"], a[href*="detail"], a');
        if (linkEl && linkEl.getAttribute('href')) {
          productUrl = normalizeUrl(linkEl.getAttribute('href'));
        }

        // 6. EXTRACT SHIPPING TAG
        let shippingTag = '';
        const tagEl = card.querySelector('[class*="tag"], [class*="Tag"]');
        if (tagEl) {
          shippingTag = (tagEl.innerText || tagEl.textContent || '').replace(/\s+/g, ' ').trim();
        }

        // Filter out empty cards or duplicate items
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

    console.log(`[CJ Scraper] Successfully extracted ${products.length} products.`);
    return products;
  }

  /**
   * Main orchestrator: Wait for DOM, auto-scroll, wait 1.5s, scrape, and respond
   */
  async function handleScrapeRequest() {
    console.log('[CJ Scraper] Scrape request received.');

    // 1. Wait for potential dynamic React content
    await waitForDynamicContent([
      '.product-card',
      '.product-item',
      '.goods-card',
      '.goods-item',
      '[class*="product-card"]',
      '[class*="goods-item"]'
    ], 3000);

    // 2. Auto-scroll to trigger lazy loading + 1.5s wait
    await autoScrollAndLazyLoad();

    // 3. Scrape the products
    const products = scrapeCJProducts();

    return {
      success: true,
      count: products.length,
      data: products,
      url: window.location.href,
      timestamp: new Date().toISOString()
    };
  }

  // Listen for messages from popup.js or background.js
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    console.log('[CJ Scraper] Message received in content script:', request);

    if (request.action === 'START_SCRAPING' || request.action === 'SCRAPE_PAGE') {
      handleScrapeRequest()
        .then((result) => {
          // Send response directly to the caller
          sendResponse(result);

          // Also broadcast to runtime/popup/background as per requirements
          chrome.runtime.sendMessage({
            action: 'SCRAPE_RESULT',
            data: result.data,
            count: result.count,
            url: result.url
          }).catch(() => {
            // Ignore error if popup closed in meantime
          });
        })
        .catch((error) => {
          console.error('[CJ Scraper] Scraping failed:', error);
          const errorResponse = {
            success: false,
            error: error.message || 'Unknown error occurred during scraping',
            data: [],
            count: 0
          };
          sendResponse(errorResponse);
          chrome.runtime.sendMessage({
            action: 'SCRAPE_ERROR',
            error: errorResponse.error
          }).catch(() => {});
        });

      return true; // Keep channel open for async response
    }

    if (request.action === 'PING') {
      sendResponse({ status: 'PONG', url: window.location.href });
      return true;
    }
  });

})();
