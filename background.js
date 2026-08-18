/**
 * CJ Dropshipping Product Scraper - Background Service Worker
 * Manifest V3 compatible
 * 
 * Responsibilities:
 * - Message broker between popup.js and content.js
 * - State management: stores the latest scraped product cache
 * - Ensures content script is injected when scraping on cjdropshipping.com tabs
 */

// In-memory cache for the latest scraped data per tab
const scrapeCache = {
  tabId: null,
  data: [],
  count: 0,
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
    // Ping content script
    const response = await chrome.tabs.sendMessage(tabId, { action: 'PING' });
    if (response && response.status === 'PONG') {
      return true;
    }
  } catch (err) {
    console.log('[CJ Scraper] Content script not detected, injecting dynamically...');
  }

  try {
    await chrome.scripting.executeScript({
      target: { tabId: tabId },
      files: ['content.js']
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
  console.log('[CJ Scraper Background] Received message:', message.action, 'from:', sender);

  // 1. Message from content.js: Scrape result received
  if (message.action === 'SCRAPE_RESULT') {
    scrapeCache.tabId = sender.tab ? sender.tab.id : null;
    scrapeCache.data = message.data || [];
    scrapeCache.count = message.count || (message.data ? message.data.length : 0);
    scrapeCache.url = message.url || (sender.tab ? sender.tab.url : '');
    scrapeCache.timestamp = new Date().toISOString();

    console.log(`[CJ Scraper Background] Cached ${scrapeCache.count} products from tab ${scrapeCache.tabId}`);
    sendResponse({ success: true, cachedCount: scrapeCache.count });
    return true;
  }

  // 2. Message from popup.js: Retrieve latest cached scraped data
  if (message.action === 'GET_CACHED_DATA') {
    sendResponse({
      success: true,
      cache: scrapeCache
    });
    return true;
  }

  // 3. Message from popup.js: Trigger scrape on active tab
  if (message.action === 'START_SCRAPING_REQUEST') {
    (async () => {
      try {
        const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!activeTab || !activeTab.id) {
          sendResponse({ success: false, error: 'No active tab found' });
          return;
        }

        if (!activeTab.url || !activeTab.url.includes('cjdropshipping.com')) {
          sendResponse({
            success: false,
            error: 'Current tab is not a CJ Dropshipping page. Please navigate to https://cjdropshipping.com'
          });
          return;
        }

        // Ensure content script is active
        await ensureContentScriptInjected(activeTab.id);

        // Forward scrape command to content script
        const scrapeResult = await chrome.tabs.sendMessage(activeTab.id, { action: 'START_SCRAPING' });

        if (scrapeResult && scrapeResult.success) {
          scrapeCache.tabId = activeTab.id;
          scrapeCache.data = scrapeResult.data || [];
          scrapeCache.count = scrapeResult.count || scrapeCache.data.length;
          scrapeCache.url = activeTab.url;
          scrapeCache.timestamp = new Date().toISOString();
        }

        sendResponse(scrapeResult);
      } catch (err) {
        console.error('[CJ Scraper Background] Error forwarding scrape request:', err);
        sendResponse({ success: false, error: err.message || 'Scrape execution failed' });
      }
    })();
    return true; // Asynchronous response
  }

  // 4. Message from popup.js: Clear cache
  if (message.action === 'CLEAR_CACHE') {
    scrapeCache.tabId = null;
    scrapeCache.data = [];
    scrapeCache.count = 0;
    scrapeCache.url = '';
    scrapeCache.timestamp = null;
    sendResponse({ success: true });
    return true;
  }
});
