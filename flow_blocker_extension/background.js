const CATEGORIZED_DOMAINS = {
  'Social Media': [
    'instagram.com',
    'facebook.com',
    'x.com',
    'twitter.com',
    'reddit.com',
    'snapchat.com',
    'tiktok.com',
    'threads.net',
    'discord.com',
  ],
  Gaming: [
    'poki.com',
    'crazygames.com',
    'miniclip.com',
    'y8.com',
    'roblox.com',
    'steampowered.com',
    'twitch.tv',
    'chess.com',
    'krunker.io',
  ],
  'Video & Shopping': [
    'youtube.com',
    'netflix.com',
    'primevideo.com',
    'hotstar.com',
    'jiocinema.com',
    'amazon.in',
    'flipkart.com',
  ],
};

const STATE_STALE_MS = 1000 * 60 * 60 * 12;

function getFlowDateKey() {
  return new Date().toLocaleDateString('en-CA');
}

function normalizeHost(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  if (
    rawUrl.startsWith('chrome://') ||
    rawUrl.startsWith('edge://') ||
    rawUrl.startsWith('about:') ||
    rawUrl.startsWith('chrome-extension://') ||
    rawUrl.startsWith('extension://')
  ) {
    return '';
  }
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
    return parsed.hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return '';
  }
}

function matchBlockedDomain(rawUrl, customDomains = []) {
  const host = normalizeHost(rawUrl);
  if (!host) return null;

  for (const [category, domains] of Object.entries(CATEGORIZED_DOMAINS)) {
    for (const domain of domains) {
      if (host === domain || host.endsWith(`.${domain}`)) {
        return { domain, category };
      }
    }
  }

  for (const custom of customDomains) {
    const clean = String(custom || '')
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/^www\./, '')
      .split('/')[0];
    if (!clean) continue;
    if (host === clean || host.endsWith(`.${clean}`)) {
      return { domain: clean, category: 'Custom Blocked' };
    }
  }

  return null;
}

async function getStoredSettings() {
  const stored = await chrome.storage.local.get([
    'flowStrictState',
    'blockMode',
    'blockedToday',
  ]);
  const state = stored.flowStrictState || {
    isStrictActive: false,
    remainingSeconds: 0,
    customBlockedDomains: [],
    updatedAt: 0,
  };

  if (state.isStrictActive && state.updatedAt && Date.now() - state.updatedAt > STATE_STALE_MS) {
    state.isStrictActive = false;
  }

  const today = getFlowDateKey();
  const blockedToday =
    stored.blockedToday && stored.blockedToday.date === today
      ? stored.blockedToday
      : { date: today, count: 0 };

  return {
    state,
    blockMode: stored.blockMode === 'close' ? 'close' : 'redirect',
    blockedToday,
  };
}

async function findFlowTab(preferredOrigin) {
  const tabs = await chrome.tabs.query({});
  if (preferredOrigin) {
    const byOrigin = tabs.find(
      (t) => typeof t.url === 'string' && t.url.startsWith(preferredOrigin),
    );
    if (byOrigin) return byOrigin;
  }
  return tabs.find(
    (t) =>
      typeof t.url === 'string' &&
      (t.url.includes('localhost') ||
        t.url.includes('127.0.0.1') ||
        t.url.includes('focusflow')),
  );
}

async function focusBackToFlow(flowTab) {
  if (!flowTab || flowTab.id == null) return;
  try {
    await chrome.tabs.update(flowTab.id, { active: true });
    if (flowTab.windowId != null) {
      await chrome.windows.update(flowTab.windowId, { focused: true });
    }
  } catch {
    // Ignore tab focus errors
  }
}

async function notifyFlowViolation(flowTab, match, blockedUrl) {
  if (!flowTab || flowTab.id == null) return;
  try {
    await chrome.tabs.sendMessage(flowTab.id, {
      type: 'FLOW_TAB_VIOLATION',
      domain: match.domain,
      category: match.category,
      url: blockedUrl,
      timestamp: Date.now(),
    });
  } catch {
    // Ignore if content script is unavailable
  }
}

async function enforceOnTab(tabId, rawUrl) {
  if (!tabId || !rawUrl) return;
  const { state, blockMode, blockedToday } = await getStoredSettings();
  if (!state.isStrictActive) return;

  const match = matchBlockedDomain(rawUrl, state.customBlockedDomains || []);
  if (!match) return;

  const nextCount = blockedToday.count + 1;
  await chrome.storage.local.set({
    blockedToday: { date: blockedToday.date, count: nextCount },
  });

  const flowTab = await findFlowTab(state.flowOrigin);
  await notifyFlowViolation(flowTab, match, rawUrl);

  if (blockMode === 'close') {
    try {
      await chrome.tabs.remove(tabId);
    } catch {
      // Fallback to redirect if closing fails
      const fallbackUrl = chrome.runtime.getURL(
        `blocked.html?domain=${encodeURIComponent(match.domain)}&category=${encodeURIComponent(match.category)}&remaining=${encodeURIComponent(String(state.remainingSeconds || 0))}`,
      );
      await chrome.tabs.update(tabId, { url: fallbackUrl });
    }
    await focusBackToFlow(flowTab);
    return;
  }

  const blockedPageUrl = chrome.runtime.getURL(
    `blocked.html?domain=${encodeURIComponent(match.domain)}&category=${encodeURIComponent(match.category)}&remaining=${encodeURIComponent(String(state.remainingSeconds || 0))}`,
  );
  try {
    await chrome.tabs.update(tabId, { url: blockedPageUrl });
    await focusBackToFlow(flowTab);
  } catch {
    // Tab may have closed concurrently
  }
}

async function scanOpenTabs() {
  const { state } = await getStoredSettings();
  if (!state.isStrictActive) return;
  const tabs = await chrome.tabs.query({});
  for (const tab of tabs) {
    if (tab.id != null && tab.url) {
      await enforceOnTab(tab.id, tab.url);
    }
  }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || typeof message !== 'object') return false;
  if (message.type === 'FLOW_SYNC_STATE' && message.payload) {
    const nextState = {
      ...message.payload,
      flowOrigin:
        message.payload.flowOrigin ||
        (sender.tab?.url ? new URL(sender.tab.url).origin : undefined),
      updatedAt: Date.now(),
    };
    chrome.storage.local.set({ flowStrictState: nextState }).then(() => {
      if (nextState.isStrictActive) {
        void scanOpenTabs();
      }
      sendResponse({ ok: true });
    });
    return true;
  }
  return false;
});

chrome.tabs.onCreated.addListener((tab) => {
  const targetUrl = tab.pendingUrl || tab.url;
  if (tab.id != null && targetUrl) {
    void enforceOnTab(tab.id, targetUrl);
  }
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  const targetUrl = changeInfo.url || (changeInfo.status === 'loading' ? tab.url : '');
  if (targetUrl) {
    void enforceOnTab(tabId, targetUrl);
  }
});

chrome.tabs.onActivated.addListener(async ({ tabId }) => {
  try {
    const tab = await chrome.tabs.get(tabId);
    if (tab?.url) {
      await enforceOnTab(tabId, tab.url);
    }
  } catch {
    // Ignore transient tab lookup failures
  }
});
