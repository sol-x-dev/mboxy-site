(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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
    var DATA = {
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
    var scr = { lock: $('#s-lock'), home: $('#s-home'), card: $('#s-card') };
    var toastEl = $('#toast'), toastT;
    function toast(m) {
      toastEl.textContent = m; toastEl.classList.add('on');
      clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('on'); }, 1300);
    }
    function show(name) { Object.keys(scr).forEach(function (k) { scr[k].hidden = k !== name; }); }

    // lock screen
    var pin = '', dots = $('#dots'), msg = $('#pin-msg');
    function drawDots() {
      var h = ''; for (var i = 0; i < 6; i++) h += '<i class="' + (i < pin.length ? 'on' : '') + '"></i>';
      dots.innerHTML = h;
    }
    drawDots();
    $('#pad').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var k = b.dataset.k;
      if (k === 'del') pin = pin.slice(0, -1);
      else if (k === 'ok') {
        if (pin.length >= 4) { pin = ''; drawDots(); msg.textContent = 'Enter any 4 to 6 digits'; show('home'); return; }
        dots.classList.remove('shake'); void dots.offsetWidth; dots.classList.add('shake');
        msg.textContent = 'A PIN needs at least 4 digits';
      } else if (pin.length < 6) { pin += k; msg.textContent = 'Enter any 4 to 6 digits'; }
      drawDots();
    });
    $('#b-lock').addEventListener('click', function () { show('lock'); });

    // reminders inbox
    var dialog = $('#dialog');
    $('#tick').addEventListener('click', function () { dialog.hidden = false; $('#d-yes').focus(); });
    $('#d-no').addEventListener('click', function () { dialog.hidden = true; });
    $('#d-yes').addEventListener('click', function () {
      dialog.hidden = true;
      $('#rem').innerHTML = '<p>All clear</p>';
      toast('Done. Countdown restarts today.');
    });

    // sections and cards
    $('#b-new').addEventListener('click', function () { toast('Add your own sections in the app'); });
    function openCard(key) {
      var d = DATA[key]; if (!d) return;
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
      show('card');
    }
    $$('[data-open]').forEach(function (b) { b.addEventListener('click', function () { openCard(b.dataset.open); }); });
    $('#b-back').addEventListener('click', function () { show('home'); });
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

  /* ---------- reminder widget ---------- */
  var range = $('#range');
  if (range) {
    var fmt = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
    var norem = $('#norem'), when = $('#when'), notif = $('#notif'), dnum = $('#dnum');
    var update = function () {
      var n = +range.value; dnum.textContent = n;
      if (norem.checked) {
        range.disabled = true; notif.classList.add('off');
        when.innerHTML = '<p>No reminder will be sent for this card.</p>'; return;
      }
      range.disabled = false; notif.classList.remove('off');
      var t = new Date();
      var exp = new Date(t.getFullYear(), t.getMonth(), t.getDate() + n);
      var rem = new Date(exp.getFullYear(), exp.getMonth(), exp.getDate() - 1);
      when.innerHTML = '<p>Save this card today and it expires on <strong>' + fmt.format(exp) + '</strong>.</p>' +
        '<p>MboxY reminds you on <strong>' + fmt.format(rem) + '</strong> at 9:00 AM.</p>';
    };
    range.addEventListener('input', update); norem.addEventListener('change', update); update();
  }
})();
