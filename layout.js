// Ortak header ve footer'ı kök klasördeki header.html / footer.html dosyalarından yükler.
// Kullanım (her sayfada):
//   <div data-include="header"></div>                      -> header.html ile yer değiştirir
//   <footer class="..." data-include="footer"></footer>    -> footer.html footer'ın içine konur
//   <script src="layout.js"></script>                      -> i18n.js'den önce
// Not: fetch kullandığı için file:// ile açınca çalışmaz, `npm run dev` ile aç.

(function () {
  const script = document.currentScript;
  // Alt klasördeki sayfalar da header/footer'ı sitenin kökünden yüklesin (i18n.js ile aynı mantık)
  const base = script ? new URL('.', script.src).href : new URL('.', location.href).href;
  // i18n.js'deki cacheKey ile aynı mantık: header/footer değişince bu string'i değiştir
  const version = '20261202a';

  const load = (name) => fetch(`${base}${name}.html?v=${version}`, { cache: 'no-cache' })
    .then(res => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.text();
    });

  // Partial içindeki göreli linkleri (index.html, team.html...) sitenin köküne göre çöz
  function fixPaths(root) {
    root.querySelectorAll('[href], [src]').forEach(el => {
      ['href', 'src'].forEach(attr => {
        const val = el.getAttribute(attr);
        if (!val || /^([a-z]+:|\/\/|#|\/)/i.test(val)) return;
        el.setAttribute(attr, new URL(val, base).href);
      });
    });
  }

  // Bulunduğumuz sayfanın linkini aktif yap
  function markActive(root) {
    const here = location.pathname.replace(/\/$/, '/index.html');
    root.querySelectorAll('.nav-link[href]').forEach(a => {
      if (new URL(a.href, location.href).pathname === here) {
        a.classList.add('active');
        a.setAttribute('aria-current', 'page');
      }
    });
  }

  async function include(el) {
    const name = el.getAttribute('data-include');
    try {
      const tpl = document.createElement('template');
      tpl.innerHTML = await load(name);
      fixPaths(tpl.content);
      markActive(tpl.content);
      if (el.tagName === 'FOOTER') {
        el.replaceChildren(tpl.content);
      } else {
        el.replaceWith(tpl.content);
      }
    } catch (err) {
      console.warn(`layout: ${name}.html yüklenemedi`, err);
    }
  }

  function run() {
    const targets = [...document.querySelectorAll('[data-include]')];
    Promise.all(targets.map(include)).then(() => {
      // i18n header/footer.dan önce yüklendiyse yeni gelen metinleri de çevir
      if (window.i18next && i18next.isInitialized) {
        if (typeof updateContent === 'function') updateContent();
        if (typeof setLangToggleLabel === 'function') setLangToggleLabel();
      }
      document.dispatchEvent(new Event('layout:loaded'));
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run);
  } else {
    run();
  }
})();
