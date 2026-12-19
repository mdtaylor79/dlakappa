(function () {
  const NAV_HTML = `
<nav class="site-nav">
  <div class="nav-inner">
    <a class="nav-logo" href="/">
      <img src="/img/kappa-crest.webp" alt="Kappa Alpha Psi crest" class="nav-logo-crest">
      <span class="nav-logo-text">
        <span class="nav-logo-chapter">Denton-Lewisville (TX) Alumni Chapter</span>
        <span class="nav-logo-frat">Kappa Alpha Psi Fraternity, Inc.</span>
      </span>
    </a>
    <button class="nav-toggle" id="hamburger" type="button" aria-label="Open menu" aria-controls="main-menu" aria-expanded="false"><span></span><span></span><span></span></button>
    <ul id="main-menu">
      <li><a href="/" data-page="home">Home</a></li>
      <li class="has-drop">
        <a href="/about/overview.html" data-page="about">About</a>
        <div class="drop">
          <a href="/about/overview.html">Overview</a>
          <a href="/about/chapter_history.html">History</a>
          <a href="/about/chapter_leadership.html">Leadership</a>
          <a href="/about/chapter_committees.html">Committees</a>
          <a href="/area-chapters.html">Area Chapters</a>
        </div>
      </li>
      <li><a href="/membership.html" data-page="membership">Membership</a></li>
      <li class="has-drop">
        <a href="/programs.html" data-page="programs">Programs</a>
        <div class="drop">
          <a href="/programs.html">All Programs</a>
          <a href="/volunteering.html">Volunteering &amp; Service</a>
          <a href="/dla_guide_right.html">Guide Right</a>
          <a href="https://dlaguideright.org/kappa-league" target="_blank" rel="noopener">Kappa League &#8599;</a>
          <a href="https://dlaguideright.org/#scholarships" target="_blank" rel="noopener">Scholarships &#8599;</a>
          <a href="/resources.html">Resources</a>
        </div>
      </li>
      <li class="has-drop">
        <a href="/events.html" data-page="events">Events</a>
        <div class="drop">
          <a href="/events.html">Events &amp; Calendar</a>
          <a href="/events/our_community.html">Our Community</a>
          <a href="/blog/">DLA News</a>
          <a href="/videos.html">Video Library</a>
          <a href="/social.html">Social Media</a>
          <a href="/newsletter.html">The DLA Chronicle (Newsletter)</a>
        </div>
      </li>
      <li><a href="/contact.html" data-page="contact">Contact</a></li>
      <li class="nav-members">
        <a href="/portal/login.html">Member Login</a>
      </li>
      <li class="nav-search-btn-wrap">
        <button id="nav-search-btn" aria-label="Search" title="Search">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
        </button>
      </li>
    </ul>
  </div>
</nav>

<!-- Search overlay (injected below nav) -->
<div id="nav-search-overlay" role="search" aria-hidden="true">
  <div id="nav-search-inner">
    <div id="nav-search-field-wrap">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#c69a3f" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;">
        <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
      </svg>
      <input type="search" id="nav-search-input" placeholder="Search news, articles, programs…" autocomplete="off" spellcheck="false">
      <button id="nav-search-close" aria-label="Close search">&times;</button>
    </div>
    <div id="nav-search-results"></div>
  </div>
</div>`;

  const SEARCH_STYLES = `
<style id="nav-search-styles">
/* Search button */
.nav-search-btn-wrap { display:flex; align-items:center; padding-left:.25rem; }
#nav-search-btn {
  background:none; border:none; cursor:pointer;
  color:#f2ebd7; padding:.38rem .55rem;
  display:flex; align-items:center;
  transition:color .2s;
}
#nav-search-btn:hover { color:#c69a3f; }

/* Search overlay */
#nav-search-overlay {
  position:fixed; top:58px; left:0; right:0; z-index:9998;
  background:#1a0402;
  border-bottom:2px solid rgba(198,154,63,.3);
  box-shadow:0 8px 32px rgba(0,0,0,.5);
  transform:translateY(-8px); opacity:0;
  pointer-events:none;
  transition:opacity .2s ease, transform .2s ease;
}
#nav-search-overlay.open {
  opacity:1; transform:translateY(0); pointer-events:all;
}
#nav-search-inner {
  max-width:680px; margin:0 auto; padding:1.25rem 1.5rem 1rem;
}
#nav-search-field-wrap {
  display:flex; align-items:center; gap:.75rem;
  border:1.5px solid rgba(198,154,63,.4); border-radius:4px;
  padding:.65rem 1rem; background:rgba(255,255,255,.04);
  transition:border-color .2s;
}
#nav-search-field-wrap:focus-within { border-color:#c69a3f; }
#nav-search-input {
  flex:1; background:none; border:none; outline:none;
  font-family:'Archivo',sans-serif; font-size:.95rem;
  color:#f2ebd7; caret-color:#c69a3f;
}
#nav-search-input::placeholder { color:rgba(242,235,215,.4); }
#nav-search-close {
  background:none; border:none; color:rgba(242,235,215,.5);
  font-size:1.4rem; cursor:pointer; line-height:1;
  padding:0 .2rem; transition:color .2s;
}
#nav-search-close:hover { color:#f2ebd7; }

/* Results */
#nav-search-results { margin-top:.75rem; }
.nsr-item {
  display:flex; align-items:flex-start; gap:.85rem;
  padding:.75rem 0; border-bottom:1px solid rgba(242,235,215,.08);
  text-decoration:none; color:inherit;
  transition:background .15s;
  border-radius:3px;
}
.nsr-item:last-child { border-bottom:none; }
.nsr-item:hover .nsr-title { color:#c69a3f; }
.nsr-cat {
  font-family:'Cinzel',serif; font-size:.55rem; font-weight:700;
  letter-spacing:.14em; text-transform:uppercase;
  color:#c69a3f; margin-bottom:.2rem;
}
.nsr-title {
  font-family:'Cinzel',serif; font-size:.85rem; font-weight:600;
  color:#f2ebd7; line-height:1.3; transition:color .2s;
}
.nsr-excerpt {
  font-family:'Archivo',sans-serif; font-size:.75rem;
  color:rgba(242,235,215,.55); margin-top:.25rem;
  line-height:1.5;
  display:-webkit-box; -webkit-line-clamp:2;
  -webkit-box-orient:vertical; overflow:hidden;
}
.nsr-date {
  font-size:.68rem; color:rgba(198,154,63,.7);
  margin-top:.3rem;
}
.nsr-status {
  font-family:'Archivo',sans-serif; font-size:.82rem;
  color:rgba(242,235,215,.5); text-align:center;
  padding:.75rem 0 .25rem;
}
.nsr-viewall {
  display:block; text-align:center;
  font-family:'Cinzel',serif; font-size:.62rem; font-weight:700;
  letter-spacing:.14em; text-transform:uppercase;
  color:#c69a3f; padding:.75rem 0 .25rem;
  text-decoration:none; border-top:1px solid rgba(198,154,63,.2);
  margin-top:.5rem; transition:color .2s;
}
.nsr-viewall:hover { color:#f2ebd7; }

@media(max-width:900px){
  .nav-search-btn-wrap { display:flex !important; }
}
</style>`;

  const FOOTER_HTML = `
<footer>
  <div class="wrap">
    <div class="cols">
      <div class="links-col">
        <h4>Links</h4>
        <ul>
          <li><a href="https://www.kappaalphapsi1911.com/" target="_blank" rel="noopener">Kappa Alpha Psi International Headquarters</a></li>
          <li><a href="https://southwesternprovince1911.org/" target="_blank" rel="noopener">Southwestern Province</a></li>
        </ul>
        <ul>
          <li><a href="/area-chapters.html">Area Alumni &amp; Undergraduate Chapters &rarr;</a></li>
          <li><a href="/resources.html">Resources &amp; Helpful Links &rarr;</a></li>
          <li><a href="/newsletter.html">Get The DLA Chronicle newsletter &rarr;</a></li>
          <li><a href="/social.html">Follow us on social media &rarr;</a></li>
        </ul>
      </div>
      <div class="brand-col">
        <img class="crest" src="/img/kappa-crest.webp" alt="Denton-Lewisville (TX) Alumni Chapter crest">
        <div class="name">Denton-Lewisville Alumni Chapter</div>
        <div class="frat">Kappa Alpha Psi Fraternity, Inc.</div>
        <div class="social">
          <a href="https://www.facebook.com/dlanupes/" target="_blank" rel="noopener" aria-label="Facebook"><img src="/img/facebook_icon.png" alt="Facebook" style="width:28px;height:28px;object-fit:contain;display:block;"></a>
          <a href="https://www.instagram.com/dlanupes/" target="_blank" rel="noopener" aria-label="Instagram"><img src="/img/Instagram_icon.png" alt="Instagram" style="width:28px;height:28px;object-fit:contain;display:block;"></a>
          <a href="https://www.youtube.com/@DLAKappas" target="_blank" rel="noopener" aria-label="YouTube"><img src="/img/youtube_icon.png" alt="YouTube" style="width:28px;height:28px;object-fit:contain;display:block;"></a>
          <a href="https://www.tiktok.com/@dlakappas" target="_blank" rel="noopener" aria-label="TikTok"><img src="/img/tiktok_icon.svg" alt="TikTok" style="width:28px;height:28px;object-fit:contain;display:block;"></a>
          <a href="https://x.com/DNupes" target="_blank" rel="noopener" aria-label="X (Twitter)"><img src="/img/x_icon.svg" alt="X" style="width:28px;height:28px;object-fit:contain;display:block;"></a>
        </div>
      </div>
      <div class="contact">
        <h4>Contact Us</h4>
        <div class="line"><b>Mailing Address</b>1501 S. Loop 288, Suite 104, PMB 190<br>Denton, TX 76205</div>
        <div class="line"><b>Email</b><a href="mailto:info@dlakappa.org">info@dlakappa.org</a></div>
        <div class="line"><b>Membership Access</b>This area is for Chapter members only.</div>
        <a class="portal-btn" href="/portal/login.html">Membership Access</a>
      </div>
    </div>
  </div>
  <div class="legal">
    <span>&copy; 2026 Denton-Lewisville (TX) Alumni Chapter of Kappa Alpha Psi Fraternity, Inc.</span>
    <span>All rights reserved. &middot; <a href="/privacy.html">Privacy Policy</a> &middot; <a href="/terms.html">Terms of Use</a> &middot; <a href="#anti-hazing">Anti-Hazing Policy</a></span>
  </div>
</footer>`;

  // ── Inject styles ────────────────────────────────────────────────────────────
  document.head.insertAdjacentHTML('beforeend', SEARCH_STYLES);

  // ── Inject nav ───────────────────────────────────────────────────────────────
  const navHolder = document.getElementById('site-nav-placeholder');
  if (navHolder) navHolder.outerHTML = NAV_HTML;

  // ── Anti-hazing banner + policy pop-up (every public page) ──────────────────
  (function () {
    if (document.getElementById('ah-banner')) return;
    const PDF = '/docs/kapsi-membership-intake-policy.pdf';
    const css = `
#ah-banner{background:#fff;color:#70110C;font-family:'Archivo',Arial,sans-serif;font-size:.86rem;line-height:1.4;border-bottom:3px solid #D4AA35;position:relative;z-index:10000}
#ah-banner .ah-in{max-width:1200px;margin:0 auto;padding:.55rem 3rem .55rem 1.25rem;display:flex;align-items:center;justify-content:center;gap:.4rem 1rem;flex-wrap:wrap;text-align:center}
#ah-banner strong{color:#70110C;letter-spacing:.02em}
#ah-banner a.ah-tel{color:#70110C;font-weight:700;text-decoration:underline;text-underline-offset:2px;white-space:nowrap}
#ah-banner .ah-open{background:#D4AA35;color:#2a0604;border:0;border-radius:3px;padding:.38rem .85rem;font:700 .8rem/1 'Archivo',Arial,sans-serif;letter-spacing:.04em;text-transform:uppercase;cursor:pointer;white-space:nowrap}
#ah-banner .ah-open:hover{background:#f0d060}
#ah-banner .ah-x{position:absolute;right:.6rem;top:50%;transform:translateY(-50%);background:none;border:0;color:#70110C;opacity:.85;font-size:1.25rem;line-height:1;cursor:pointer;padding:.35rem .5rem}
#ah-banner .ah-x:hover{opacity:1}
#ah-modal{position:fixed;inset:0;z-index:100000;display:none;align-items:center;justify-content:center;padding:1rem;background:rgba(20,8,6,.72)}
#ah-modal.open{display:flex}
#ah-modal .ah-box{background:#fff;color:#1E1613;max-width:760px;width:100%;max-height:92vh;overflow:auto;border-radius:6px;box-shadow:0 20px 60px rgba(0,0,0,.45);font-family:'Archivo',Arial,sans-serif;font-size:.95rem;line-height:1.6}
#ah-modal .ah-head{background:#70110C;color:#fff;padding:1.25rem 3.25rem 1.1rem 1.5rem;position:sticky;top:0;border-bottom:3px solid #D4AA35}
#ah-modal .ah-head p{margin:0;font-size:.72rem;letter-spacing:.16em;text-transform:uppercase;color:#F2D27A;font-weight:700}
#ah-modal h2{margin:.25rem 0 0;font-family:'Cinzel',Georgia,serif;font-size:1.45rem;line-height:1.25;color:#fff}
#ah-modal .ah-close{position:absolute;right:.8rem;top:.8rem;background:none;border:0;color:#fff;font-size:1.6rem;line-height:1;cursor:pointer;padding:.25rem .5rem}
#ah-modal .ah-body{padding:1.25rem 1.5rem 1.5rem}
#ah-modal .ah-body p{margin:0 0 .75rem}
#ah-modal h3{font-family:'Cinzel',Georgia,serif;color:#70110C;font-size:1.02rem;margin:1.2rem 0 .4rem}
#ah-modal ul{margin:.3rem 0 .6rem;padding-left:1.2rem}
#ah-modal li{margin:.2rem 0}
#ah-modal .ah-hot{display:flex;gap:1rem;align-items:center;flex-wrap:wrap;background:#FBF1DC;border:1px solid #E9D3A0;border-left:5px solid #D4AA35;border-radius:4px;padding:.9rem 1rem;margin:1rem 0}
#ah-modal .ah-hot a.ah-num{font:800 1.45rem/1.1 'Archivo',Arial,sans-serif;color:#70110C;text-decoration:none;letter-spacing:.02em}
#ah-modal .ah-hot span{font-size:.85rem;color:#5D4F49}
#ah-modal .ah-btns{display:flex;gap:.6rem;flex-wrap:wrap;margin-top:1.1rem}
#ah-modal .ah-btn{display:inline-block;padding:.6rem 1rem;border-radius:3px;font-weight:700;font-size:.86rem;text-decoration:none;border:1px solid #70110C}
#ah-modal .ah-btn.pri{background:#70110C;color:#fff}
#ah-modal .ah-btn.sec{background:#fff;color:#70110C}
#ah-modal .ah-flyer{margin-top:1rem;display:none}
#ah-modal .ah-flyer.show{display:block}
#ah-modal .ah-flyer img{width:100%;height:auto;border:1px solid #DFD5C6;border-radius:4px}
#ah-modal .ah-src{margin-top:1.2rem;font-size:.78rem;color:#5D4F49;border-top:1px solid #EDE6DA;padding-top:.7rem}
@media (max-width:600px){#ah-banner .ah-in{padding-right:2.6rem;font-size:.8rem}#ah-modal .ah-body{padding:1rem}#ah-modal h2{font-size:1.2rem}}
@media print{#ah-banner,#ah-modal{display:none!important}}`;
    document.head.insertAdjacentHTML('beforeend', '<style id="ah-style">' + css + '</style>');

    const banner = document.createElement('div');
    banner.id = 'ah-banner';
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-label', 'Anti-hazing notice');
    banner.innerHTML =
      '<div class="ah-in">' +
        '<span><strong>Kappa Alpha Psi forbids hazing in any form.</strong> See something? Report it: ' +
        '<a class="ah-tel" href="tel:18886684293">1-888-NOT-HAZE</a></span>' +
        '<button type="button" class="ah-open" aria-haspopup="dialog" aria-controls="ah-modal">Read our anti-hazing policy</button>' +
      '</div>' +
      '';

    const modal = document.createElement('div');
    modal.id = 'ah-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'ah-title');
    modal.innerHTML =
      '<div class="ah-box" tabindex="-1">' +
        '<div class="ah-head"><p>Membership Intake Policy</p>' +
          '<h2 id="ah-title">Kappa Alpha Psi Fraternity, Inc. Forbids Hazing</h2>' +
          '<button type="button" class="ah-close" aria-label="Close">&times;</button></div>' +
        '<div class="ah-body">' +
          '<p>Kappa Alpha Psi has opposed hazing since its founding at Indiana University on January 5, 1911, and in 1949 declared that hazing in any form is illegal. The Fraternity has outlawed pledging. Its <strong>Membership Orientation and Intake Program (MOIP)</strong> is the only way to become a member.</p>' +
          '<p>Hazing, horseplay, physical stunts and any unlawful act are never a condition of membership. Anyone who knowingly submits to pledging, or joins an \u201cinterest group,\u201d is barred from membership.</p>' +
          '<h3>Prohibited acts include</h3>' +
          '<ul>' +
            '<li>Meeting with candidates without the chapter advisor or his designee</li>' +
            '<li>Requiring candidates to drink alcohol or any other liquid, or to eat food</li>' +
            '<li>Physical or emotional abuse, calisthenics, personal humiliation, or servant duties</li>' +
            '<li>Shaved heads, painted faces, odd dress, carrying objects, or enforced silence</li>' +
            '<li>Cutting candidates off from phones, family and friends, or leaving them stranded</li>' +
            '<li>Interfering with a student\u2019s studies, or any departure from the MOIP</li>' +
          '</ul>' +
          '<p>No one who invites or demands that you do any of these things is acting for the Fraternity. Saying yes doesn\u2019t make it allowed: consenting to a prohibited act is itself a violation.</p>' +
          '<h3>Report it</h3>' +
          '<div class="ah-hot"><a class="ah-num" href="tel:18886684293">1-888-NOT-HAZE</a>' +
            '<span>National Anti-Hazing Hotline (888-668-4293). You may stay anonymous. Email reports: <a href="https://www.fraternallaw.com" target="_blank" rel="noopener">fraternallaw.com</a> \u2197</span></div>' +
          '<ul>' +
            '<li>Kappa Alpha Psi International Headquarters: <a href="https://www.kappaalphapsi1911.com" target="_blank" rel="noopener">kappaalphapsi1911.com</a> \u2197</li>' +
            '<li>The Southwestern Province Polemarch: <a href="https://southwesternprovince1911.org" target="_blank" rel="noopener">southwesternprovince1911.org</a> \u2197</li>' +
            '<li>The college or university\u2019s student affairs office, and local law enforcement</li>' +
            '<li>If someone is in danger, call <a href="tel:911">911</a> now.</li>' +
          '</ul>' +
          '<div class="ah-btns">' +
            '<a class="ah-btn pri" href="' + PDF + '" target="_blank" rel="noopener">Read the full policy (PDF)</a>' +
            '<button type="button" class="ah-btn sec ah-show-flyer" aria-expanded="false">View the hotline flyer</button>' +
          '</div>' +
          '<div class="ah-flyer"><img src="/img/anti-hazing-hotline.webp" alt="Kappa Alpha Psi flyer: See something? Do something, by reporting it. Call the National Anti-Hazing Hotline at 1-888-NOT-HAZE, operated by Fraternal Law Partners, a division of Manley Burke, LPA. Callers may remain anonymous." loading="lazy" width="1000" height="1200"></div>' +
          '<p class="ah-src">Source: Kappa Alpha Psi Fraternity, Inc., <em>Membership Intake Policy Statement</em>, and the National Anti-Hazing Hotline flyer. Summarized by the Denton-Lewisville (TX) Alumni Chapter; the full policy governs.</p>' +
        '</div>' +
      '</div>';

    const nav = document.querySelector('.site-nav');
    if (nav) nav.parentNode.insertBefore(banner, nav);
    else document.body.insertBefore(banner, document.body.firstChild);
    document.body.appendChild(modal);

    let lastFocus = null;
    function open() {
      lastFocus = document.activeElement;
      modal.classList.add('open');
      document.documentElement.style.overflow = 'hidden'; document.body.style.overflow = 'hidden';
      modal.querySelector('.ah-close').focus();
    }
    function close() {
      modal.classList.remove('open');
      document.documentElement.style.overflow = ''; document.body.style.overflow = '';
      if (location.hash === '#anti-hazing') history.replaceState(null, '', location.pathname + location.search);
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    banner.querySelector('.ah-open').addEventListener('click', open);
    modal.querySelector('.ah-close').addEventListener('click', close);
    modal.addEventListener('click', e => { if (e.target === modal) close(); });
    const fb = modal.querySelector('.ah-show-flyer');
    fb.addEventListener('click', () => {
      const f = modal.querySelector('.ah-flyer');
      const show = !f.classList.contains('show');
      f.classList.toggle('show', show);
      fb.setAttribute('aria-expanded', show ? 'true' : 'false');
      fb.textContent = show ? 'Hide the hotline flyer' : 'View the hotline flyer';
      if (show) f.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
    document.addEventListener('keydown', e => {
      if (!modal.classList.contains('open')) return;
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key === 'Tab') {
        const f = [...modal.querySelectorAll('a[href],button')].filter(x => x.offsetParent !== null);
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    });
    // Any link to #anti-hazing (footer, Membership page) opens the pop-up
    function checkHash() { if (location.hash === '#anti-hazing') open(); }
    window.addEventListener('hashchange', checkHash);
    document.addEventListener('click', e => {
      const a = e.target.closest && e.target.closest('a[href$="#anti-hazing"]');
      if (a && (a.pathname === location.pathname || a.getAttribute('href') === '#anti-hazing')) { e.preventDefault(); open(); }
    });
    checkHash();
  })();

  // ── Return to top (appears after scrolling down a screen) ───────────────────
  (function () {
    if (document.getElementById('to-top')) return;
    document.head.insertAdjacentHTML('beforeend', '<style id="to-top-style">' +
      '#to-top{position:fixed;right:18px;bottom:18px;z-index:9990;display:flex;align-items:center;gap:.4rem;padding:.6rem .9rem;border:1px solid #D4AA35;border-radius:999px;' +
      'background:#70110C;color:#fff;font:700 .78rem/1 "Archivo",Arial,sans-serif;letter-spacing:.06em;text-transform:uppercase;cursor:pointer;' +
      'box-shadow:0 6px 18px rgba(42,6,4,.3);opacity:0;visibility:hidden;transform:translateY(8px);transition:opacity .2s,transform .2s,visibility .2s}' +
      '#to-top.show{opacity:1;visibility:visible;transform:none}#to-top:hover{background:#8E1912}' +
      '@media (max-width:600px){#to-top{right:12px;bottom:12px;padding:.65rem}#to-top .tt-label{display:none}}' +
      '@media print{#to-top{display:none}}</style>');
    const b = document.createElement('button');
    b.id = 'to-top'; b.type = 'button'; b.setAttribute('aria-label', 'Return to top of page');
    b.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="18 15 12 9 6 15"/></svg><span class="tt-label">Top</span>';
    document.body.appendChild(b);
    // Some pages scroll the <body> instead of the window, so watch both
    const pos = () => Math.max(window.scrollY || 0, document.body.scrollTop || 0, document.documentElement.scrollTop || 0);
    const onScroll = () => b.classList.toggle('show', pos() > window.innerHeight * 0.8);
    document.addEventListener('scroll', onScroll, { passive: true, capture: true }); onScroll();
    b.addEventListener('click', () => {
      const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const opt = { top: 0, behavior: reduce ? 'auto' : 'smooth' };
      window.scrollTo(opt); document.body.scrollTo(opt); document.documentElement.scrollTo(opt);
      const skip = document.querySelector('.skip-link'); const nav = document.querySelector('.site-nav a');
      setTimeout(() => (nav || skip) && (nav || skip).focus({ preventScroll: true }), reduce ? 0 : 400);
    });
  })();

  // ── Skip link: lets keyboard and screen-reader users jump past the menu ──
  (function () {
    const nav = document.querySelector('.site-nav');
    if (!nav || document.querySelector('.skip-link')) return;
    let target = document.querySelector('main') || document.getElementById('main-content');
    if (!target) {
      let el = nav.nextElementSibling;
      while (el && (el.id === 'nav-search-overlay' || el.tagName === 'SCRIPT')) el = el.nextElementSibling;
      target = el;
    }
    if (!target) return;
    if (!target.id) target.id = 'main-content';
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    const skip = document.createElement('a');
    skip.className = 'skip-link'; skip.href = '#' + target.id; skip.textContent = 'Skip to main content';
    document.body.insertBefore(skip, document.body.firstChild);
  })();

  // ── Inject footer ────────────────────────────────────────────────────────────
  const footerHolder = document.getElementById('site-footer-placeholder');
  if (footerHolder) footerHolder.outerHTML = FOOTER_HTML;

  // ── Supabase constants ───────────────────────────────────────────────────────
  const SB_URL  = 'https://eithccduveikejdhvnmq.supabase.co';
  const SB_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVpdGhjY2R1dmVpa2VqZGh2bm1xIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQyODU4MDYsImV4cCI6MjA5OTg2MTgwNn0.fuqE-f5TjxvN1xuxfJqstnlvVF22VdKkwRLdsGMQcoQ';

  const CAT_LABELS = {
    'news': 'News', 'chapter-news': 'Chapter News',
    'event-recap': 'Event Recap', 'member-spotlight': 'Member Spotlight',
    'guide-right': 'Guide Right', 'chapter-series': 'Chapter Series',
    'organizational-development': 'Org. Development'
  };

  function fmtDate(s) {
    if (!s) return '';
    return new Date(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  async function searchPosts(q) {
    const encoded = encodeURIComponent(`%${q}%`);
    const url = `${SB_URL}/rest/v1/posts?select=title,slug,excerpt,category,published_at` +
      `&published=eq.true&is_members_only=eq.false` +
      `&or=(title.ilike.${encoded},excerpt.ilike.${encoded})` +
      `&order=published_at.desc&limit=6`;
    const res = await fetch(url, {
      headers: { 'apikey': SB_ANON, 'Authorization': `Bearer ${SB_ANON}` }
    });
    if (!res.ok) return [];
    return res.json();
  }

  // ── Wire up search ───────────────────────────────────────────────────────────
  document.addEventListener('DOMContentLoaded', function () {
    const path = window.location.pathname;

    // Active nav links
    document.querySelectorAll('.site-nav a[href]').forEach(a => {
      const href = a.getAttribute('href');
      if (href && href !== '/' && path.includes(href.replace(/^\//, ''))) {
        a.classList.add('nav-active');
      } else if (href === '/' && path === '/') {
        a.classList.add('nav-active');
      }
    });

    // Hamburger
    const burger = document.getElementById('hamburger');
    const menu   = document.getElementById('main-menu');
    if (burger && menu) {
      burger.addEventListener('click', () => {
        const open = menu.classList.toggle('open');
        burger.setAttribute('aria-expanded', open ? 'true' : 'false');
        burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      });
      // Close on outside tap
      document.addEventListener('click', e => {
        if (menu.classList.contains('open') && !menu.contains(e.target) && e.target !== burger && !burger.contains(e.target)) {
          menu.classList.remove('open');
        }
      });
      // Close when a non-dropdown leaf link is tapped on mobile
      menu.querySelectorAll('li:not(.has-drop) > a').forEach(a => {
        a.addEventListener('click', () => { if (window.innerWidth <= 900) menu.classList.remove('open'); });
      });
    }

    // Mobile dropdowns
    document.querySelectorAll('.site-nav .has-drop > a').forEach(a => {
      a.addEventListener('click', function (e) {
        if (window.innerWidth <= 900) {
          e.preventDefault();
          this.parentElement.classList.toggle('mob-open');
        }
      });
    });

    // ── Search logic ─────────────────────────────────────────────────────────
    const overlay   = document.getElementById('nav-search-overlay');
    const input     = document.getElementById('nav-search-input');
    const results   = document.getElementById('nav-search-results');
    const openBtn   = document.getElementById('nav-search-btn');
    const closeBtn  = document.getElementById('nav-search-close');

    function openSearch() {
      overlay.classList.add('open');
      overlay.setAttribute('aria-hidden', 'false');
      setTimeout(() => input.focus(), 60);
    }

    function closeSearch() {
      overlay.classList.remove('open');
      overlay.setAttribute('aria-hidden', 'true');
      input.value = '';
      results.innerHTML = '';
    }

    openBtn  && openBtn.addEventListener('click',  openSearch);
    closeBtn && closeBtn.addEventListener('click',  closeSearch);

    // Close on Escape
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') closeSearch();
    });

    // Close on click outside overlay
    document.addEventListener('click', e => {
      if (overlay.classList.contains('open') &&
          !overlay.contains(e.target) &&
          e.target !== openBtn && !openBtn.contains(e.target)) {
        closeSearch();
      }
    });

    // Debounced search
    let debounceTimer;
    input && input.addEventListener('input', function () {
      clearTimeout(debounceTimer);
      const q = this.value.trim();

      if (q.length < 2) { results.innerHTML = ''; return; }

      results.innerHTML = '<div class="nsr-status">Searching…</div>';

      debounceTimer = setTimeout(async () => {
        try {
          const posts = await searchPosts(q);
          if (!posts.length) {
            results.innerHTML = '<div class="nsr-status">No results found.</div>';
            return;
          }
          results.innerHTML = posts.map(p => `
            <a class="nsr-item" href="/blog/post.html?slug=${p.slug}">
              <div style="flex:1;min-width:0;">
                <div class="nsr-cat">${CAT_LABELS[p.category] || p.category || 'News'}</div>
                <div class="nsr-title">${p.title}</div>
                ${p.excerpt ? `<div class="nsr-excerpt">${p.excerpt}</div>` : ''}
                <div class="nsr-date">${fmtDate(p.published_at)}</div>
              </div>
            </a>`).join('') +
            `<a class="nsr-viewall" href="/blog/?q=${encodeURIComponent(q)}">View all results for "${q}" &rarr;</a>`;
        } catch {
          results.innerHTML = '<div class="nsr-status">Search unavailable.</div>';
        }
      }, 320);
    });

    // Submit on Enter → blog page with query
    input && input.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        const q = input.value.trim();
        if (q) window.location.href = `/blog/?q=${encodeURIComponent(q)}`;
      }
    });
  });

  // ── Tidio (disabled) ─────────────────────────────────────────────────────────
  // const tidio = document.createElement('script');
  // tidio.src = '//code.tidio.co/roka7o1avkjubn9zot6ve3xaq4mdbldr.js';
  // tidio.async = true;
  // document.body.appendChild(tidio);
})();

// ── Fold: turn long pages into tabs without removing any content ─────────────
// Markup: <div data-fold [data-fold-title="..."] [data-fold-style="inline"]>
//   children with data-fold-label="Tab name" start a tab; following unlabeled
//   siblings join that tab; a child with data-fold-end (and what follows) stays
//   visible. Without JavaScript everything simply shows in order.
(function () {
  function initFolds() {
    document.querySelectorAll('[data-fold]').forEach(function (box, bi) {
      if (box.__fold) return; box.__fold = true;
      var groups = [], cur = null, ended = false;
      [].slice.call(box.children).forEach(function (k) {
        if (ended) return;
        if (k.hasAttribute('data-fold-end')) { ended = true; return; }
        if (k.hasAttribute('data-fold-label')) { cur = { label: k.getAttribute('data-fold-label'), els: [k] }; groups.push(cur); return; }
        if (cur) cur.els.push(k);
      });
      if (groups.length < 2) return;
      var base = box.id || ('fold' + bi);
      var list = document.createElement('div');
      list.className = 'fold-tabs';
      var title = box.getAttribute('data-fold-title');
      var tl = document.createElement('div');
      tl.setAttribute('role', 'tablist');
      tl.setAttribute('aria-label', title || 'Sections');
      tl.className = 'fold-tablist';
      if (title) { var h = document.createElement('div'); h.className = 'fold-title'; h.textContent = title; list.appendChild(h); }
      list.appendChild(tl);
      var tabs = [], panels = [];
      groups.forEach(function (g, i) {
        var p = document.createElement('div');
        p.className = 'fold-panel'; p.id = base + '-panel-' + i; p.setAttribute('role', 'tabpanel');
        box.insertBefore(p, g.els[0]);
        g.els.forEach(function (e) { p.appendChild(e); });
        var t = document.createElement('button');
        t.type = 'button'; t.className = 'fold-tab'; t.id = base + '-tab-' + i;
        t.setAttribute('role', 'tab'); t.setAttribute('aria-controls', p.id);
        t.textContent = g.label;
        p.setAttribute('aria-labelledby', t.id);
        tl.appendChild(t); tabs.push(t); panels.push(p);
      });
      box.insertBefore(list, panels[0]);
      if (box.getAttribute('data-fold-style') === 'inline') box.classList.add('fold-inline');
      box.classList.add('fold-on');
      function show(i, focus) {
        tabs.forEach(function (t, j) {
          var on = j === i;
          t.setAttribute('aria-selected', on ? 'true' : 'false');
          t.tabIndex = on ? 0 : -1;
          if (on) panels[j].removeAttribute('hidden'); else panels[j].setAttribute('hidden', 'until-found');
        });
        if (focus) tabs[i].focus();
      }
      tabs.forEach(function (t, i) {
        t.addEventListener('click', function () { show(i); });
        t.addEventListener('keydown', function (e) {
          var n = tabs.length, j = null;
          if (e.key === 'ArrowRight') j = (i + 1) % n;
          else if (e.key === 'ArrowLeft') j = (i - 1 + n) % n;
          else if (e.key === 'Home') j = 0;
          else if (e.key === 'End') j = n - 1;
          if (j !== null) { e.preventDefault(); show(j, true); }
        });
      });
      panels.forEach(function (p, i) { p.addEventListener('beforematch', function () { show(i); }); });
      function fromHash() {
        if (!location.hash) return -1;
        var el = null; try { el = document.querySelector(decodeURIComponent(location.hash)); } catch (e) {}
        if (!el) return -1;
        for (var i = 0; i < panels.length; i++) if (panels[i].contains(el)) return i;
        return -1;
      }
      var s = fromHash(); show(s < 0 ? 0 : s);
      window.addEventListener('hashchange', function () {
        var k = fromHash();
        if (k >= 0) { show(k); var el = document.querySelector(decodeURIComponent(location.hash)); if (el) el.scrollIntoView(); }
      });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initFolds); else initFolds();
})();

/* Site analytics (see /js/track.js) */
(function(){if(window.__dlaTrackLoaded)return;window.__dlaTrackLoaded=1;var s=document.createElement('script');s.src='/js/track.js';s.async=true;(document.head||document.documentElement).appendChild(s);})();
