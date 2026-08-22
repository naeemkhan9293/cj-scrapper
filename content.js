/**
 * CJ Dropshipping Product Scraper - Content Script Router (Entry Point)
 * Manifest V3 compatible
 * 
 * Responsibilities:
 * - Injection guard (prevents multiple content script executions)
 * - Page type detection (isDetailPage)
 * - Central message routing:
 *   - PING -> returns status and page type
 *   - CHECK_PAGE_TYPE -> returns isDetailPage status
 *   - START_SCRAPING / SCRAPE_PAGE -> delegates to handleScrapeRequest() in content-list.js
 *   - START_DETAIL_SCRAPING / SCRAPE_DETAIL -> delegates to handleDetailScrapeRequest() in content-detail.js
 */

(() => {
  // Prevent multiple injections
  if (window.__CJ_SCRAPER_INJECTED__) return;
  window.__CJ_SCRAPER_INJECTED__ = true;

  console.log('[CJ Scraper] Content script router loaded on:', window.location.href);

  // ==========================================
  // PAGE TYPE DETECTION HELPER
  // ==========================================

  function isDetailPage() {
    const url = window.location.href.toLowerCase();
    const pathname = window.location.pathname.toLowerCase();
    return (
      pathname.includes('/product/') ||
      pathname.includes('/goods/detail') ||
      url.includes('/product/detail') ||
      url.includes('/product-detail') ||
      url.includes('/goods/detail') ||
      !!document.querySelector('.product-detail, [class*="product-detail"], [class*="productDetail"], [class*="goods-detail"]')
    );
  }

  // ==========================================
  // RUNTIME MESSAGE LISTENER (ROUTER)
  // ==========================================

  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    console.log('[CJ Scraper] Message received in content script:', request.action);

    if (request.action === 'CHECK_PAGE_TYPE') {
      sendResponse({
        isDetail: isDetailPage(),
        url: window.location.href
      });
      return true;
    }

    if (request.action === 'START_SCRAPING' || request.action === 'SCRAPE_PAGE') {
      const listHandler = typeof handleScrapeRequest === 'function'
        ? handleScrapeRequest
        : window.handleScrapeRequest;

      if (!listHandler) {
        console.error('[CJ Scraper] handleScrapeRequest is not available from content-list.js');
        sendResponse({
          success: false,
          error: 'handleScrapeRequest is not available from content-list.js',
          data: [],
          count: 0
        });
        return true;
      }

      listHandler()
        .then((result) => {
          sendResponse(result);
          chrome.runtime.sendMessage({
            action: 'SCRAPE_RESULT',
            data: result.data,
            count: result.count,
            url: result.url
          }).catch(() => {});
        })
        .catch((error) => {
          console.error('[CJ Scraper] List scraping failed:', error);
          sendResponse({
            success: false,
            error: error.message || 'Unknown error during list scraping',
            data: [],
            count: 0
          });
        });
      return true;
    }

    if (request.action === 'START_DETAIL_SCRAPING' || request.action === 'SCRAPE_DETAIL') {
      const detailHandler = typeof handleDetailScrapeRequest === 'function'
        ? handleDetailScrapeRequest
        : window.handleDetailScrapeRequest;

      if (!detailHandler) {
        console.error('[CJ Scraper] handleDetailScrapeRequest is not available from content-detail.js');
        sendResponse({
          success: false,
          error: 'handleDetailScrapeRequest is not available from content-detail.js',
          data: null
        });
        return true;
      }

      detailHandler()
        .then((result) => {
          sendResponse(result);
          chrome.runtime.sendMessage({
            action: 'SCRAPE_DETAIL_RESULT',
            data: result.data,
            url: result.url
          }).catch(() => {});
        })
        .catch((error) => {
          console.error('[CJ Scraper] Detail scraping failed:', error);
          sendResponse({
            success: false,
            error: error.message || 'Unknown error during product detail scraping',
            data: null
          });
        });
      return true;
    }

    if (request.action === 'PING') {
      sendResponse({
        status: 'PONG',
        url: window.location.href,
        isDetail: isDetailPage()
      });
      return true;
    }
  });

})();
