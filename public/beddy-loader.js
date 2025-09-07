(()=>{
  const BEDDY_SRC = 'https://cdn.beddy.io/bol/prod/beddybar.js?release13052020_v0';

  function injectBeddyScript() {
    return new Promise((resolve) => {
      if (window.Beddy) { resolve(true); return; }
      // If a script is already present, don't add another; wait for it
      let existing = document.querySelector('script[src*="beddybar.js"]');
      if (!existing) {
        existing = document.createElement('script');
        existing.src = BEDDY_SRC;
        existing.async = true;
        existing.defer = true;
        document.head.appendChild(existing);
      }
      if (existing.dataset._beddyHandled) { resolve(true); return; }
      existing.dataset._beddyHandled = 'true';
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => resolve(false));
    });
  }

  async function init() {
    const container = document.getElementById('beddy-bar') || document.querySelector('beddy-bar');
    if (!container) return; // no widget holder on this page

    await injectBeddyScript();
    try {
      const w = window;
      if (w.Beddy && typeof w.Beddy.init === 'function') {
        w.Beddy.init();
      } else if (w.Beddy && typeof w.Beddy.loadBars === 'function') {
        w.Beddy.loadBars();
      } else {
        // As last resort, recreate node to trigger MutationObservers if any
        const fresh = container.cloneNode(false);
        container.replaceWith(fresh);
      }
    } catch (_) {
      // swallow
    }
  }

  // Initial run and re-runs for Astro navigations and BFCache restores
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(init, 0), { once: true });
  } else {
    setTimeout(init, 0);
  }
  document.addEventListener('astro:page-load', init);
  document.addEventListener('astro:after-swap', init);
  window.addEventListener('pageshow', init);
})();

