(() => {
  const params = new URLSearchParams(window.location.search);
  const domain = params.get('domain') || 'Distracting website';
  const category = params.get('category') || 'Distraction';
  const remaining = Math.max(0, Number(params.get('remaining') || 0));

  const domainEl = document.getElementById('blocked-domain');
  const metaEl = document.getElementById('blocked-meta');
  const returnBtn = document.getElementById('return-btn');
  const closeBtn = document.getElementById('close-btn');

  if (domainEl) {
    domainEl.textContent = domain;
  }

  function formatRemaining(secs) {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  if (metaEl) {
    metaEl.textContent =
      remaining > 0 ? `${category} • ${formatRemaining(remaining)} left` : category;
  }

  if (returnBtn) {
    returnBtn.addEventListener('click', async () => {
      try {
        const stored = await chrome.storage.local.get(['flowStrictState']);
        const origin = stored.flowStrictState?.flowOrigin;
        const tabs = await chrome.tabs.query({});
        const flowTab =
          (origin && tabs.find((t) => typeof t.url === 'string' && t.url.startsWith(origin))) ||
          tabs.find(
            (t) =>
              typeof t.url === 'string' &&
              (t.url.includes('localhost') ||
                t.url.includes('127.0.0.1') ||
                t.url.includes('focusflow')),
          );
        if (flowTab?.id != null) {
          await chrome.tabs.update(flowTab.id, { active: true });
          if (flowTab.windowId != null) {
            await chrome.windows.update(flowTab.windowId, { focused: true });
          }
          const current = await chrome.tabs.getCurrent();
          if (current?.id != null && current.id !== flowTab.id) {
            await chrome.tabs.remove(current.id);
          }
          return;
        }
      } catch {
        // Fallback if tab query fails
      }
      window.close();
    });
  }

  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      chrome.tabs.getCurrent((tab) => {
        if (tab?.id != null) {
          chrome.tabs.remove(tab.id);
        } else {
          window.close();
        }
      });
    });
  }
})();
