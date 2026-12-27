(() => {
  const themes = ['old-money', 'editorial-bold', 'swiss-minimal', 'warm-luxury'];
  const colors = {'old-money':'#0B1A16','editorial-bold':'#121011','swiss-minimal':'#EAE8E4','warm-luxury':'#140E0B'};
  const key = 'vz-site-theme';
  let selected = 'old-money';
  try { const saved = window.localStorage.getItem(key); if (themes.includes(saved)) selected = saved; } catch (_) {}
  document.documentElement.dataset.theme = selected;
  const syncMeta = (theme) => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', colors[theme]);
    document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', theme === 'swiss-minimal' ? 'light' : 'dark');
  };
  syncMeta(selected);
  const bind = () => {
    const select = document.getElementById('site-theme-select');
    if (!select) return;
    select.value = selected;
    select.addEventListener('change', () => {
      const next = select.value;
      if (!themes.includes(next)) return;
      selected = next;
      document.documentElement.dataset.theme = next;
      try { window.localStorage.setItem(key, next); } catch (_) {}
      syncMeta(next);
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind, { once: true });
  else bind();
})();
