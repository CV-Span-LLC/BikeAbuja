// before anything is drawn, so the page never flashes the wrong colours
try { const t = localStorage.getItem('portal-theme'); if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t } catch { }
