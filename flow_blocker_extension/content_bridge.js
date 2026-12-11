(() => {
  const STORAGE_KEY = 'flow_strict_focus_state';
  const CUSTOM_SITES_KEY = 'focusflow_custom_blocked_sites';

  function announceConnected() {
    try {
      document.documentElement.dataset.flowExtensionConnected = '1';
      window.postMessage(
        {
          type: 'FLOW_EXTENSION_CONNECTED',
          connected: true,
          version: '1.0.0',
        },
        '*',
      );
    } catch {
      // Ignore DOM readiness errors
    }
  }

  function readCustomBlockedSites() {
    try {
      const raw = window.localStorage.getItem(CUSTOM_SITES_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function syncStrictState(payload) {
    if (!payload || typeof payload !== 'object') return;
    const nextState = {
      isStrictActive: Boolean(payload.isStrictActive),
      remainingSeconds: Math.max(0, Number(payload.remainingSeconds || 0)),
      customBlockedDomains: Array.isArray(payload.customBlockedDomains)
        ? payload.customBlockedDomains
        : readCustomBlockedSites(),
      flowOrigin: window.location.origin,
      updatedAt: Date.now(),
    };

    try {
      chrome.storage.local.set({ flowStrictState: nextState });
      chrome.runtime.sendMessage({
        type: 'FLOW_SYNC_STATE',
        payload: nextState,
      });
    } catch {
      // Extension context may have been reloaded
    }
  }

  function syncFromLocalStorage() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      syncStrictState(parsed);
    } catch {
      // Ignore malformed state
    }
  }

  window.addEventListener('message', (event) => {
    if (event.source !== window || !event.data || typeof event.data !== 'object') return;
    const { type } = event.data;

    if (type === 'FLOW_EXTENSION_PING') {
      announceConnected();
      syncFromLocalStorage();
      return;
    }

    if (type === 'FLOW_STRICT_FOCUS_UPDATE') {
      syncStrictState(event.data);
    }
  });

  window.addEventListener('storage', (event) => {
    if (event.key === STORAGE_KEY || event.key === CUSTOM_SITES_KEY) {
      syncFromLocalStorage();
    }
  });

  chrome.runtime.onMessage.addListener((message) => {
    if (!message || typeof message !== 'object') return;
    if (message.type === 'FLOW_TAB_VIOLATION') {
      window.postMessage(
        {
          type: 'FLOW_TAB_VIOLATION',
          domain: message.domain || '',
          category: message.category || 'Distraction',
          url: message.url || '',
          timestamp: message.timestamp || Date.now(),
        },
        '*',
      );
    }
  });

  announceConnected();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', announceConnected, { once: true });
  }
  syncFromLocalStorage();
})();
