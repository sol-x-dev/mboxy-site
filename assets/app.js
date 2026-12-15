(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- date helpers (local calendar dates, as in the app) ---------- */
  var midnight = function (d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
  var TODAY = midnight(new Date());
  var addDays = function (d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); };
  var addMonths = function (d, n) {
    var y = d.getFullYear(), m = d.getMonth() + n, last = new Date(y, m + 1, 0).getDate();
    return new Date(y, m, Math.min(d.getDate(), last));
  };
  var daysBetween = function (a, b) { return Math.round((b - a) / 86400000); };
  var fmt = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

  /* ---------- subtle click ring (visual only, never blocks a click) ---------- */
  if (!calm) {
    var last = 0;
    document.addEventListener('pointerdown', function (e) {
      var now = Date.now();
      if (now - last < 90 || $$('.pulse').length > 5) return;
      last = now;
      var d = document.createElement('div');
      d.className = 'pulse';
      d.style.left = e.clientX + 'px';
      d.style.top = e.clientY + 'px';
      d.addEventListener('animationend', function () { d.remove(); });
      document.body.appendChild(d);
    }, { passive: true });
  }

  /* ---------- phone demo ---------- */
  var screen = $('#screen');
  if (screen) {
    var VAULT = {
      work: { section: 'Work', title: 'Office laptop', rows: [
        { l: 'Login', cells: [{ v: 'asha.sample' }, { v: 'Blue-Tractor-72', secret: true }] },
        { l: 'Wi-Fi', cells: [{ v: 'OfficeNet-5G' }] }
      ] },
      finance: { section: 'Finance', title: 'ICICI debit card', rows: [
        { l: 'Card number', cells: [{ v: '1234 5678 9012 3456' }] },
        { l: 'Expiry', cells: [{ v: '08/29' }] },
        { l: 'Card PIN', cells: [{ v: '4821', secret: true }] }
      ] },
      apps: { section: 'Apps and sites', title: 'Streaming app', rows: [
        { l: 'Email', cells: [{ v: 'asha@example.com' }] },
        { l: 'Password', cells: [{ v: 'Maple-Lantern-19', secret: true }] }
      ] }
    };
    // sample receipts, dated relative to today so the demo always looks fresh
    var ITEMS = [
      { name: 'Samsung 55" TV', seller: 'Croma', buy: -4, ret: { days: 10 }, war: { v: 1, u: 'years', renew: true } },
      { name: 'Wireless headphones', seller: 'Amazon', buy: -29, ret: { days: 30 }, war: { v: 6, u: 'months' } },
      { name: 'Work laptop', seller: 'Reliance Digital', buy: -200, ret: { days: 10 }, war: { v: 3, u: 'years', renew: true } },
      { name: 'Mixer grinder', seller: 'Flipkart', buy: -400, ret: { days: 7 }, war: { v: 2, u: 'years' }, guar: { v: 5, u: 'years' } }
    ];
    var endOf = function (buy, c) {
      if (c.days != null) return addDays(buy, c.days);
      if (c.u === 'days') return addDays(buy, c.v);
      if (c.u === 'months') return addMonths(buy, c.v);
      return addMonths(buy, c.v * 12);
    };
    var left = function (dl) {
      if (dl < 0) return 'Expired';
      if (dl === 0) return 'Ends today';
      if (dl === 1) return '1 day left';
      if (dl <= 60) return dl + ' days left';
      return Math.round(dl / 30.4) + ' months left';
    };
    var covs = function (it) {
      var buy = addDays(TODAY, it.buy), out = [];
      [['Return', it.ret, false], ['Warranty', it.war, true], ['Guarantee', it.guar, true]].forEach(function (k) {
        if (!k[1]) return;
        var end = endOf(buy, k[1]);
        out.push({ kind: k[0], dl: daysBetween(TODAY, end), renew: !!(k[1].renew && k[2]) });
      });
      return out;
    };
    ITEMS.forEach(function (it) { it.c = covs(it); });
    var active = function (c) { return c.dl >= 0; };
    var has = {
      war: function (it) { return it.c.some(function (c) { return c.kind !== 'Return' && active(c); }); },
      ret: function (it) { return it.c.some(function (c) { return c.kind === 'Return' && active(c); }); },
      ren: function (it) { return it.c.some(function (c) { return c.renew && active(c); }); }
    };
    var nextEnd = function (it) {
      var ds = it.c.filter(active).map(function (c) { return c.dl; });
      return ds.length ? Math.min.apply(null, ds) : 99999;
    };

    var scr = { lock: $('#s-lock'), home: $('#s-home'), vault: $('#s-vault'), card: $('#s-card'), receipts: $('#s-receipts'), settings: $('#s-settings') };
    var island = $('#island'), pill = $('#pill'), dialog = $('#dialog');
    var tabIndex = { home: 0, vault: 1, receipts: 2, settings: 3 };
    var toastEl = $('#toast'), toastT;
    var toast = function (m) {
      toastEl.textContent = m; toastEl.classList.add('on');
      clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('on'); }, 1400);
    };
    var show = function (name, tab) {
      Object.keys(scr).forEach(function (k) { scr[k].hidden = k !== name; });
      island.hidden = name === 'lock';
      if (tab) {
        pill.style.setProperty('--i', tabIndex[tab]);
        $$('[data-tab]').forEach(function (b) { if (b.dataset.tab === tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
      }
    };
    $$('[data-tab]').forEach(function (b) {
      b.addEventListener('click', function () {
        var t = b.dataset.tab;
        if (t === 'receipts') renderReceipts();
        if (t === 'home') renderLook();
        show(t, t);
      });
    });

    // lock screen: 4 digits, no OK button, box-opening reveal
    var pin = '', busy = false, dots = $('#dots'), msg = $('#pin-msg'), box = $('#box');
    var drawDots = function () {
      var h = ''; for (var i = 0; i < 4; i++) h += '<i class="' + (i < pin.length ? 'on' : '') + '"></i>';
      dots.innerHTML = h;
    };
    drawDots();
    var openBox = function () {
      busy = true;
      var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      renderLook(); show('home', null); island.hidden = true;
      pill.style.setProperty('--i', 0);
      $$('[data-tab]').forEach(function (b) { if (b.dataset.tab === 'home') b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
      var home = scr.home;
      var done = function () { box.hidden = true; box.innerHTML = ''; island.hidden = false; busy = false; pin = ''; drawDots(); msg.textContent = 'Enter your 4-digit PIN'; };
      if (reduce || !home.animate) { done(); return; }
      box.innerHTML = ''; box.hidden = false;
      var dirs = { 't': 'translateY(-60%)', 'r': 'translateX(60%)', 'b': 'translateY(60%)', 'l': 'translateX(-60%)' };
      var anims = [];
      Object.keys(dirs).forEach(function (k) {
        var f = document.createElement('div'); f.className = 'flap f-' + k;
        var c = scr.lock.cloneNode(true); c.removeAttribute('id'); c.hidden = false;
        $$('[id]', c).forEach(function (n) { n.removeAttribute('id'); });
        f.appendChild(c); box.appendChild(f);
        anims.push(f.animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(0,0) scale(1)', opacity: 1, offset: .1 }, { transform: dirs[k], opacity: .25 }], { duration: 760, easing: 'cubic-bezier(.4,0,.35,1)', fill: 'forwards' }));
      });
      var g = document.createElement('div'); g.className = 'glow'; box.appendChild(g);
      g.animate([{ opacity: 0 }, { opacity: 1, offset: .3 }, { opacity: 0 }], { duration: 760, easing: 'ease-out', fill: 'forwards' });
      var ha = home.animate([{ transform: 'scale(.55)', opacity: .4 }, { transform: 'scale(1)', opacity: 1 }], { duration: 760, easing: 'cubic-bezier(.2,.7,.2,1)' });
      ha.onfinish = done;
      setTimeout(function () { if (busy) done(); }, 2000);
    };
    $('#pad').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || busy) return;
      var k = b.dataset.k;
      if (k === 'forgot') { toast('Forgot PIN asks for your recovery key'); return; }
      if (k === 'del') pin = pin.slice(0, -1);
      else if (pin.length < 4) pin += k;
      drawDots();
      if (pin.length === 4) { busy = true; setTimeout(function () { busy = false; openBox(); }, 140); }
    });
    $('#b-lock').addEventListener('click', function () { show('lock'); });

    // confirm dialog shared by both inbox widgets
    var onYes = null;
    var ask = function (cb) { onYes = cb; dialog.hidden = false; island.style.visibility = 'hidden'; $('#d-yes').focus(); };
    var closeAsk = function () { dialog.hidden = true; island.style.visibility = ''; onYes = null; };
    $('#d-no').addEventListener('click', closeAsk);
    $('#d-yes').addEventListener('click', function () { var f = onYes; closeAsk(); if (f) f(); });

    // password reminder
    $('#tick').addEventListener('click', function () {
      ask(function () { $('#rem').outerHTML = '<div class="rem clear" id="rem"><p>All clear</p></div>'; toast('Done. Countdown restarts today.'); });
    });

    // "Give it a look" (receipt deadlines whose reminder has arrived)
    var doneLook = {};
    function lookRows() {
      var rows = [];
      ITEMS.forEach(function (it, i) {
        it.c.forEach(function (c) {
          if (c.dl < 0 || c.dl > 1 || doneLook[i + c.kind]) return;
          var when = c.dl === 1 ? 'tomorrow' : 'today';
          var txt = c.kind === 'Return'
            ? it.name + ' return window ends ' + when + ' ! Decide before it does !!'
            : it.name + ' ' + c.kind.toLowerCase() + ' expires ' + when + ' ! Renew or claim before it does !!';
          rows.push({ key: i + c.kind, txt: txt });
        });
      });
      return rows;
    }
    function renderLook() {
      var rows = lookRows();
      $('#look').innerHTML = rows.length ? rows.map(function (r) {
        return '<div class="rem"><p>' + esc(r.txt) + '</p><button type="button" class="tick" data-look="' + esc(r.key) + '" aria-label="Mark as done">&#10003;</button></div>';
      }).join('') : '<div class="rem clear"><p>All clear</p></div>';
    }
    $('#look').addEventListener('click', function (e) {
      var b = e.target.closest('[data-look]'); if (!b) return;
      ask(function () { doneLook[b.dataset.look] = true; renderLook(); toast('Done. Item kept in Receipts.'); });
    });
    renderLook();

    // vault and cards
    $('#b-new').addEventListener('click', function () { toast('Add your own sections in the app'); });
    var openCard = function (key) {
      var d = VAULT[key]; if (!d) return;
      $('#card-section').textContent = d.section;
      var h = '<div class="kcard"><b>' + esc(d.title) + '</b>';
      d.rows.forEach(function (r) {
        var hasSecret = r.cells.some(function (c) { return c.secret; });
        h += '<div class="krow' + (hasSecret ? ' secret' : '') + '"><div class="l">' + esc(r.l) + '</div><div class="r">';
        r.cells.forEach(function (c) {
          h += '<div class="cell' + (c.secret ? ' secret' : '') + '"><span class="v">' + esc(c.v) + '</span>' +
               '<button type="button" class="mbtn" data-copy="' + esc(c.v) + '">Copy</button></div>';
        });
        if (hasSecret) h += '<button type="button" class="mbtn" data-eye style="align-self:flex-end">Show</button>';
        h += '</div></div>';
      });
      $('#card-body').innerHTML = h + '</div>';
      show('card', 'vault');
    };
    $$('[data-open]').forEach(function (b) { b.addEventListener('click', function () { openCard(b.dataset.open); }); });
    $('#b-back').addEventListener('click', function () { show('vault', 'vault'); });
    $('#card-body').addEventListener('click', function (e) {
      var c = e.target.closest('[data-copy]'), eye = e.target.closest('[data-eye]');
      if (c) {
        try { navigator.clipboard.writeText(c.dataset.copy).catch(function () {}); } catch (_) {}
        toast('Copied');
      } else if (eye) {
        var row = eye.closest('.krow'); row.classList.toggle('shown');
        eye.textContent = row.classList.contains('shown') ? 'Hide' : 'Show';
      }
    });

    // receipts
    var filter = '', rq = $('#rq');
    function renderReceipts() {
      ['war', 'ret', 'ren'].forEach(function (k) {
        $('#n-' + k).textContent = ITEMS.filter(has[k]).length;
        $('[data-f="' + k + '"]').setAttribute('aria-pressed', String(filter === k));
      });
      var term = rq.value.trim().toLowerCase();
      var list = ITEMS.filter(function (it) {
        return (!filter || has[filter](it)) && (!term || (it.name + ' ' + it.seller).toLowerCase().indexOf(term) > -1);
      }).sort(function (a, b) { return nextEnd(a) - nextEnd(b); });
      $('#rlist').innerHTML = list.length ? list.map(function (it) {
        var chips = it.c.map(function (c) {
          var cls = c.dl < 0 ? 'exp' : c.dl <= 7 ? 'soon' : 'ok';
          return '<span class="chip2 ' + cls + '">' + c.kind + ': ' + left(c.dl) + '</span>';
        }).join('') + (has.ren(it) ? '<span class="chip2 tag">Can be renewed</span>' : '');
        return '<button type="button" class="rcard" data-rc><b>' + esc(it.name) + '</b>' + esc(it.seller) + '<br>' + chips + '</button>';
      }).join('') : '<p class="none">No receipts match.</p>';
    }
    $$('[data-f]').forEach(function (b) {
      b.addEventListener('click', function () { filter = filter === b.dataset.f ? '' : b.dataset.f; renderReceipts(); });
    });
    rq.addEventListener('input', renderReceipts);
    $('#rlist').addEventListener('click', function (e) { if (e.target.closest('[data-rc]')) toast('In the app this opens photos, PDFs and links'); });
    renderReceipts();

    // settings
    $$('[data-soon]').forEach(function (b) { b.addEventListener('click', function () { toast('Open the app to try this'); }); });
  }

  /* ---------- search widget ---------- */
  var q = $('#q');
  if (q) {
    var ENTRIES = [
      { t: 'ICICI debit card', p: 'Finance / Cards', f: 'card number, card PIN, expiry' },
      { t: 'ICICI net banking', p: 'Finance / Net banking', f: 'user ID, login password' },
      { t: 'ICICI mPIN and tPIN', p: 'Finance / App PINs', f: 'mPIN, tPIN' },
      { t: 'HDFC credit card', p: 'Finance / Cards', f: 'card number, billing PIN' },
      { t: 'Office laptop', p: 'Work / Laptop', f: 'username, password' },
      { t: 'Salary portal', p: 'Work / Salary site', f: 'employee ID, password' },
      { t: 'Health insurance app', p: 'Work / Health app', f: 'policy number, login' },
      { t: 'Streaming app', p: 'Apps / Entertainment', f: 'email, password' }
    ];
    var list = $('#results'), stat = $('#qstatus');
    var render = function () {
      var term = q.value.trim().toLowerCase();
      var hits = ENTRIES.filter(function (e) { return !term || (e.t + ' ' + e.p + ' ' + e.f).toLowerCase().indexOf(term) > -1; });
      list.innerHTML = hits.map(function (e) {
        var title = esc(e.t);
        if (term) {
          var i = e.t.toLowerCase().indexOf(term);
          if (i > -1) title = esc(e.t.slice(0, i)) + '<mark>' + esc(e.t.slice(i, i + term.length)) + '</mark>' + esc(e.t.slice(i + term.length));
        }
        return '<li><div><b>' + title + '</b><br><small>' + esc(e.f) + '</small></div><small>' + esc(e.p) + '</small></li>';
      }).join('');
      stat.textContent = !term ? 'Showing all ' + ENTRIES.length + ' sample cards' :
        hits.length ? hits.length + ' of ' + ENTRIES.length + ' cards match' : 'Nothing matches "' + q.value.trim() + '" in this part';
    };
    q.addEventListener('input', render);
    $$('.chip').forEach(function (c) { c.addEventListener('click', function () { q.value = c.dataset.q; render(); }); });
    render();
  }

  /* ---------- password reminder widget ---------- */
  var range = $('#range');
  if (range) {
    var norem = $('#norem'), when = $('#when'), notif = $('#notif'), dnum = $('#dnum');
    var update = function () {
      var n = +range.value; dnum.textContent = n;
      if (norem.checked) {
        range.disabled = true; notif.classList.add('off');
        when.innerHTML = '<p>No reminder will be sent for this card.</p>'; return;
      }
      range.disabled = false; notif.classList.remove('off');
      var exp = addDays(TODAY, n), rem = addDays(exp, -1);
      when.innerHTML = '<p>Save this card today and it expires on <strong>' + fmt.format(exp) + '</strong>.</p>' +
        '<p>MboxY reminds you on <strong>' + fmt.format(rem) + '</strong> at 9:00 AM.</p>';
    };
    range.addEventListener('input', update); norem.addEventListener('change', update); update();
  }

  /* ---------- return window calculator ---------- */
  var buy = $('#buy');
  if (buy) {
    var rdays = $('#rdays'), rwhen = $('#rwhen'), rmsg = $('#rmsg');
    var pad2 = function (n) { return (n < 10 ? '0' : '') + n; };
    buy.value = TODAY.getFullYear() + '-' + pad2(TODAY.getMonth() + 1) + '-' + pad2(TODAY.getDate());
    var calc = function () {
      var n = Math.max(1, Math.min(365, parseInt(rdays.value, 10) || 0));
      var p = buy.value.split('-');
      if (p.length !== 3 || !n) { rwhen.innerHTML = '<p>Pick a date and a number of days.</p>'; return; }
      var start = new Date(+p[0], +p[1] - 1, +p[2]);
      var end = addDays(start, n), remind = addDays(end, -1), dl = daysBetween(TODAY, end);
      var status = dl < 0 ? 'That window has already ended.' : dl === 0 ? 'It ends today.' : dl === 1 ? 'It ends tomorrow.' : dl + ' days to go.';
      var line2 = daysBetween(TODAY, remind) < 0
        ? 'The reminder date has passed, so it would appear in "Give it a look" straight away.'
        : 'MboxY reminds you on <strong>' + fmt.format(remind) + '</strong> at 9:00 AM.';
      rwhen.innerHTML = '<p>Last day to return: <strong>' + fmt.format(end) + '</strong>. ' + status + '</p><p>' + line2 + '</p>';
      rmsg.textContent = 'Your item return window ends ' + (dl === 0 ? 'today' : 'tomorrow') + ' ! Decide before it does !!';
    };
    buy.addEventListener('input', calc); rdays.addEventListener('input', calc); calc();
  }
})();
