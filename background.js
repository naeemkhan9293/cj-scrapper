/**
 * CJ Dropshipping Product Scraper - Background Service Worker
 * Manifest V3 compatible
 * 
 * Responsibilities:
 * - Message broker between popup.js and content.js
 * - State management: stores the latest scraped product cache for both List and Detail modes
 * - Ensures content script is dynamically injected when scraping on cjdropshipping.com tabs
 */

// In-memory cache for List and Detail scraped data
const listCache = {
  tabId: null,
  data: [],
  count: 0,
  url: '',
  timestamp: null
};

const detailCache = {
  tabId: null,
  data: null,
  url: '',
  timestamp: null
};

console.log('[CJ Scraper] Background Service Worker initialized.');

/**
 * Ensures content script is injected into the target tab before messaging
 * @param {number} tabId 
 * @returns {Promise<boolean>}
 */
async function ensureContentScriptInjected(tabId) {
  try {
    const response = await chrome.tabs.sendMessage(tabId, { action: 'PING' });
    if (response && response.status === 'PONG') {
      return true;
    }
  } catch (err) {
    console.log('[CJ Scraper] Content script not responding, injecting dynamically...');
  }

  try {
    await chrome.scripting.executeScript({
      target: { tabId: tabId },
      files: ['content-list.js', 'content-detail.js', 'content.js']
    });
    console.log('[CJ Scraper] Content script injected successfully into tab', tabId);
    return true;
  } catch (err) {
    console.error('[CJ Scraper] Failed to inject content script:', err);
    throw err;
  }
}

// Listen for messages from content scripts and popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('[CJ Scraper Background] Received message:', message.action, 'from:', sender.id || (sender.tab ? `Tab ${sender.tab.id}` : 'Popup'));

  // 1. List Scrape Result received from content script
  if (message.action === 'SCRAPE_RESULT') {
    listCache.tabId = sender.tab ? sender.tab.id : null;
    listCache.data = message.data || [];
    listCache.count = message.count || (message.data ? message.data.length : 0);
    listCache.url = message.url || (sender.tab ? sender.tab.url : '');
    listCache.timestamp = new Date().toISOString();

    console.log(`[CJ Scraper Background] Cached ${listCache.count} list products.`);
    sendResponse({ success: true, cachedCount: listCache.count });
    return true;
  }

  // 2. Detail Scrape Result received from content script
  if (message.action === 'SCRAPE_DETAIL_RESULT') {
    detailCache.tabId = sender.tab ? sender.tab.id : null;
    detailCache.data = message.data || null;
    detailCache.url = message.url || (sender.tab ? sender.tab.url : '');
    detailCache.timestamp = new Date().toISOString();

    console.log('[CJ Scraper Background] Cached product detail object.');
    sendResponse({ success: true, cachedDetail: !!detailCache.data });
    return true;
  }

  // 3. Retrieve Cached Data (both list & detail)
  if (message.action === 'GET_CACHED_DATA') {
    sendResponse({
      success: true,
      cache: listCache,
      detailCache: detailCache
    });
    return true;
  }

  // 4. Start Product List Scraping Request
  if (message.action === 'START_SCRAPING_REQUEST') {
    (async () => {
      try {
        const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!activeTab || !activeTab.id) {
          sendResponse({ success: false, error: 'No active tab found.' });
          return;
        }

        if (!activeTab.url || !activeTab.url.includes('cjdropshipping.com')) {
          sendResponse({
            success: false,
            error: 'Current tab is not a CJ Dropshipping page. Please navigate to https://cjdropshipping.com'
          });
          return;
        }

        await ensureContentScriptInjected(activeTab.id);
        const scrapeResult = await chrome.tabs.sendMessage(activeTab.id, { action: 'START_SCRAPING' });

        if (scrapeResult && scrapeResult.success) {
          listCache.tabId = activeTab.id;
          listCache.data = scrapeResult.data || [];
          listCache.count = scrapeResult.count || listCache.data.length;
          listCache.url = activeTab.url;
          listCache.timestamp = new Date().toISOString();
        }

        sendResponse(scrapeResult);
      } catch (err) {
        console.error('[CJ Scraper Background] Error in START_SCRAPING_REQUEST:', err);
        sendResponse({ success: false, error: err.message || 'List scrape execution failed' });
      }
    })();
    return true; // Keep channel open for async response
  }

  // 5. Start Product Detail Scraping Request
  if (message.action === 'START_DETAIL_SCRAPING_REQUEST') {
    (async () => {
      try {
        const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!activeTab || !activeTab.id) {
          sendResponse({ success: false, error: 'No active tab found.' });
          return;
        }

        if (!activeTab.url || !activeTab.url.includes('cjdropshipping.com')) {
          sendResponse({
            success: false,
            error: 'Current tab is not a CJ Dropshipping page. Please navigate to a CJ product page.'
          });
          return;
        }

        await ensureContentScriptInjected(activeTab.id);
        const detailResult = await chrome.tabs.sendMessage(activeTab.id, { action: 'START_DETAIL_SCRAPING' });

        if (detailResult && detailResult.success) {
          detailCache.tabId = activeTab.id;
          detailCache.data = detailResult.data;
          detailCache.url = activeTab.url;
          detailCache.timestamp = new Date().toISOString();
        }

        sendResponse(detailResult);
      } catch (err) {
        console.error('[CJ Scraper Background] Error in START_DETAIL_SCRAPING_REQUEST:', err);
        sendResponse({ success: false, error: err.message || 'Detail scrape execution failed' });
      }
    })();
    return true; // Keep channel open for async response
  }

  // 6. Clear Cache
  if (message.action === 'CLEAR_CACHE') {
    listCache.tabId = null;
    listCache.data = [];
    listCache.count = 0;
    listCache.url = '';
    listCache.timestamp = null;

    detailCache.tabId = null;
    detailCache.data = null;
    detailCache.url = '';
    detailCache.timestamp = null;

    sendResponse({ success: true });
    return true;
  }
});
