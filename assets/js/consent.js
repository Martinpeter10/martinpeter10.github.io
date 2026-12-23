// DailyJamm - analytics consent, and the "Cookies & your data" panel.
//
// THE RULE: no analytics script is fetched, and no analytics cookie is set,
// until the player presses Accept. Until Dec 2026 gtag.js was a static <script>
// in every page's head and loaded for everyone (only its config was gated);
// now neither Google Analytics nor Microsoft Clarity is in the markup at all.
// This file injects them, and only after consent. Same hostname gate as
// before: analytics run on dailyjamm.com only, never on dev, tst or local.
//
// dj_consent = 'yes' | 'no'. Anything else (absent, or the old dj_cookie_ok
// key) means "not asked under the current notice", so the banner shows. The
// old key is deliberately NOT carried over: the old banner said only "we use
// cookies for analytics" and offered no Decline, so everyone is asked once
// more under the fuller notice.
//
// Global Privacy Control (navigator.globalPrivacyControl) counts as Decline
// when the player has not chosen: no banner, no analytics. An explicit Accept
// in the panel still wins - that is the player choosing.
//
// The banner is on EVERY page (it used to be on 7 of 17), injected here so the
// wording lives in one place. Load this first among the shared scripts.
//
// Public API (window.DJConsent): open(), accept(), decline(), state().
window.DJConsent = (function () {
  'use strict';

  var KEY = 'dj_consent';
  var LEGACY = 'dj_cookie_ok';
  var GA_ID = 'G-XLRXG28EZV';
  var CLARITY_ID = 'xxc7006o2j';
  var LIVE = location.hostname === 'dailyjamm.com';

  function read() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function write(v) { try { localStorage.setItem(KEY, v); localStorage.removeItem(LEGACY); } catch (e) {} }
  function gpc() { return navigator.globalPrivacyControl === true; }

  /** 'yes' | 'no' | 'gpc' (declined by the browser's signal) | 'ask' */
  function state() {
    var v = read();
    if (v === 'yes' || v === 'no') return v;
    return gpc() ? 'gpc' : 'ask';
  }

  // ── Analytics: injected only after consent ───────────────────────────────

  var started = false;
  function startAnalytics() {
    if (started || !LIVE) return;
    started = true;

    // Google Analytics 4. Google signals and ad personalisation are switched
    // off here as well as in the GA admin, so neither depends on a setting
    // someone could flip back on in a dashboard.
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA_ID, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false
    });
    var g = document.createElement('script');
    g.async = true;
    g.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(g);

    // Microsoft Clarity, with its Consent API told: analytics yes, ads no.
    window.clarity = window.clarity || function () {
      (window.clarity.q = window.clarity.q || []).push(arguments);
    };
    window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' });
    var c = document.createElement('script');
    c.async = true;
    c.src = 'https://www.clarity.ms/tag/' + CLARITY_ID;
    document.head.appendChild(c);
  }

  // Declining after accepting: drop the first-party analytics cookies we can
  // reach, tell Clarity, and reload so the scripts are gone from the page.
  function dropAnalyticsCookies() {
    var host = location.hostname;
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (!/^(_ga|_gid|_gat|_clck|_clsk|CLID)/.test(name)) return;
      [host, '.' + host, '.' + host.replace(/^www\./, '')].forEach(function (d) {
        document.cookie = name + '=; Max-Age=0; path=/; domain=' + d;
      });
      document.cookie = name + '=; Max-Age=0; path=/';
    });
  }

  function accept() {
    write('yes');
    hideBanner();
    startAnalytics();
    paintPanel();
  }

  function decline() {
    var was = started;
    write('no');
    hideBanner();
    dropAnalyticsCookies();
    if (was) {
      try { window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'denied' }); } catch (e) {}
      location.reload();
      return;
    }
    paintPanel();
  }

  // ── Banner ───────────────────────────────────────────────────────────────

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function link(text, href, onclick) {
    var a = el('a', null, text);
    a.href = href;
    if (onclick) a.addEventListener('click', function (e) { e.preventDefault(); onclick(); });
    return a;
  }

  var banner = null;
  function showBanner() {
    if (banner || !document.body) return;
    banner = el('div', 'dj-consent');
    banner.id = 'dj-consent';
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-label', 'Cookie choice');

    var text = el('div', 'dj-consent-text');
    text.appendChild(el('p', 'dj-consent-title', 'Help us make DailyJamm better?'));
    var p = el('p', 'dj-consent-body');
    p.appendChild(document.createTextNode(
      'With your OK we use Google Analytics and Microsoft Clarity to learn how the site is used - ' +
      'pages visited, device type, rough location, and clicks and scrolling. Clarity can also record a visit as a ' +
      'replay - we only ever use replays to find and fix bugs and problems, and anything you type is hidden. Both set cookies. Nothing runs unless you accept, and every game ' +
      'works the same either way. Signing in is separate: it saves your email, username and progress to your account. '));
    p.appendChild(link('Privacy Policy', '/privacy/'));
    p.appendChild(document.createTextNode(' · '));
    p.appendChild(link('Cookies & your data', '#', open));
    text.appendChild(p);
    banner.appendChild(text);

    var btns = el('div', 'dj-consent-btns');
    var no = el('button', 'dj-consent-btn', 'Decline');
    no.type = 'button';
    no.addEventListener('click', decline);
    var yes = el('button', 'dj-consent-btn is-yes', 'Accept');
    yes.type = 'button';
    yes.addEventListener('click', accept);
    btns.appendChild(no);
    btns.appendChild(yes);
    banner.appendChild(btns);

    document.body.appendChild(banner);
  }

  function hideBanner() {
    if (banner) { banner.remove(); banner = null; }
  }

  // ── "Cookies & your data" panel ──────────────────────────────────────────

  var panel = null, backdrop = null, lastFocus = null, confirmClear = false;

  function signedIn() {
    return !!(window.DJAccount && DJAccount.signedIn && DJAccount.signedIn());
  }

  function section(title) {
    var s = el('section', 'dj-cpanel-sec');
    s.appendChild(el('h3', null, title));
    return s;
  }

  function button(text, cls, fn) {
    var b = el('button', 'dj-consent-btn' + (cls ? ' ' + cls : ''), text);
    b.type = 'button';
    b.addEventListener('click', fn);
    return b;
  }

  function paintPanel() {
    if (!panel) return;
    var body = panel.querySelector('.dj-cpanel-body');
    body.textContent = '';
    var st = state();

    var a = section('Analytics cookies');
    a.appendChild(el('p', null,
      'Google Analytics and Microsoft Clarity help us see which games people play and where the site is ' +
      'confusing, so we can improve it. Clarity\'s session replays are used only to find and fix bugs and problems. ' +
      'Both are only used on dailyjamm.com.'));
    a.appendChild(el('p', 'dj-cpanel-status',
      st === 'yes' ? 'Status: on - thank you!' :
      st === 'no'  ? 'Status: off.' :
      st === 'gpc' ? 'Status: off - your browser sent a Global Privacy Control signal, so we treat it as a no.' :
                     'Status: off until you choose.'));
    var row = el('div', 'dj-consent-btns');
    row.appendChild(button('Decline', '', decline));
    row.appendChild(button('Accept', 'is-yes', accept));
    a.appendChild(row);
    body.appendChild(a);

    var d = section('Data on this device');
    d.appendChild(el('p', null,
      'Your games, streaks, playlist and settings are saved in this browser. Clearing them resets every game ' +
      'here and signs you out on this device. Anything saved to your account stays there.'));
    if (!confirmClear) {
      d.appendChild(button('Clear DailyJamm data on this device', 'is-danger', function () {
        confirmClear = true; paintPanel();
        var b = panel.querySelector('.is-confirm'); if (b) b.focus();
      }));
    } else {
      d.appendChild(el('p', 'dj-cpanel-status', signedIn()
        ? 'This only clears this browser and signs you out here. It does NOT delete your account - use "Delete my account" below for that.'
        : 'This resets every game in this browser. It cannot be undone.'));
      var r2 = el('div', 'dj-consent-btns');
      r2.appendChild(button('Cancel', '', function () { confirmClear = false; paintPanel(); }));
      r2.appendChild(button('Yes, clear it', 'is-danger is-confirm', clearDevice));
      d.appendChild(r2);
    }
    body.appendChild(d);

    var acc = section('Your account');
    if (signedIn()) {
      acc.appendChild(el('p', null,
        'Deleting your account permanently removes your username, email, scores, stats, playlist and ' +
        'everything else we store about you from our database.'));
      acc.appendChild(button('Delete my account...', 'is-danger', function () {
        close();
        if (window.DJAccount && DJAccount.openDelete) DJAccount.openDelete();
      }));
    } else {
      acc.appendChild(el('p', null,
        'You are not signed in, so nothing about you is stored on our servers. If you have an account, ' +
        'sign in to delete it here.'));
    }
    body.appendChild(acc);

    var more = el('p', 'dj-cpanel-fine');
    more.appendChild(document.createTextNode('Full details are in our '));
    more.appendChild(link('Privacy Policy', '/privacy/'));
    more.appendChild(document.createTextNode('.'));
    body.appendChild(more);
  }

  function clearDevice() {
    try { localStorage.clear(); } catch (e) {}
    try { sessionStorage.clear(); } catch (e) {}
    dropAnalyticsCookies();
    location.reload();
  }

  function build() {
    backdrop = el('div', 'dj-cpanel-backdrop');
    backdrop.addEventListener('click', close);
    panel = el('div', 'dj-cpanel');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-labelledby', 'dj-cpanel-title');
    var head = el('div', 'dj-cpanel-head');
    var h = el('h2', null, 'Cookies & your data');
    h.id = 'dj-cpanel-title';
    head.appendChild(h);
    var x = el('button', 'dj-cpanel-close', '×');
    x.type = 'button';
    x.setAttribute('aria-label', 'Close');
    x.addEventListener('click', close);
    head.appendChild(x);
    panel.appendChild(head);
    panel.appendChild(el('div', 'dj-cpanel-body'));
    document.body.appendChild(backdrop);
    document.body.appendChild(panel);
    panel.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.stopPropagation(); close(); return; }
      if (e.key !== 'Tab') return;
      var f = panel.querySelectorAll('button, a[href]');
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  }

  function open() {
    if (!panel) build();
    if (typeof window.closeMenu === 'function') { try { window.closeMenu(); } catch (e) {} }
    lastFocus = document.activeElement;
    confirmClear = false;
    paintPanel();
    backdrop.classList.add('is-open');
    panel.classList.add('is-open');
    var c = panel.querySelector('.dj-cpanel-close');
    if (c) c.focus();
  }

  function close() {
    if (!panel) return;
    backdrop.classList.remove('is-open');
    panel.classList.remove('is-open');
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} }
  }

  // ── Boot ─────────────────────────────────────────────────────────────────

  var st = state();
  if (st === 'yes') startAnalytics();
  try { localStorage.removeItem(LEGACY); } catch (e) {}

  function boot() {
    if (state() === 'ask') showBanner();
    // Any element with data-consent-open opens the panel (drawer, privacy page).
    document.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('[data-consent-open]');
      if (t) { e.preventDefault(); open(); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  return { open: open, close: close, accept: accept, decline: decline, state: state };
})();
