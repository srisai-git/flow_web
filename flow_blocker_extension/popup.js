(() => {
  const statusPill = document.getElementById('status-pill');
  const remainingEl = document.getElementById('remaining-time');
  const blockedCountEl = document.getElementById('blocked-count');
  const modeRedirectBtn = document.getElementById('mode-redirect');
  const modeCloseBtn = document.getElementById('mode-close');

  function formatClock(totalSeconds) {
    const safe = Math.max(0, Math.floor(totalSeconds));
    const hrs = Math.floor(safe / 3600);
    const mins = Math.floor((safe % 3600) / 60);
    const secs = safe % 60;
    if (hrs > 0) {
      return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function renderMode(mode) {
    if (!modeRedirectBtn || !modeCloseBtn) return;
    modeRedirectBtn.classList.toggle('selected', mode !== 'close');
    modeCloseBtn.classList.toggle('selected', mode === 'close');
  }

  async function refresh() {
    const today = new Date().toLocaleDateString('en-CA');
    const stored = await chrome.storage.local.get([
      'flowStrictState',
      'blockMode',
      'blockedToday',
    ]);
    const state = stored.flowStrictState || { isStrictActive: false, remainingSeconds: 0 };
    const count = stored.blockedToday?.date === today ? Number(stored.blockedToday.count || 0) : 0;

    if (statusPill) {
      statusPill.textContent = state.isStrictActive ? 'Strict Active' : 'Standby';
      statusPill.classList.toggle('active', Boolean(state.isStrictActive));
    }

    if (remainingEl) {
      remainingEl.textContent = state.isStrictActive
        ? formatClock(Number(state.remainingSeconds || 0))
        : '--:--';
    }

    if (blockedCountEl) {
      blockedCountEl.textContent = String(count);
    }

    renderMode(stored.blockMode === 'close' ? 'close' : 'redirect');
  }

  if (modeRedirectBtn) {
    modeRedirectBtn.addEventListener('click', async () => {
      await chrome.storage.local.set({ blockMode: 'redirect' });
      renderMode('redirect');
    });
  }

  if (modeCloseBtn) {
    modeCloseBtn.addEventListener('click', async () => {
      await chrome.storage.local.set({ blockMode: 'close' });
      renderMode('close');
    });
  }

  chrome.storage.onChanged.addListener(() => {
    void refresh();
  });

  void refresh();
})();
