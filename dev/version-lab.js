/*! version-lab: the "Advanced tweaking" version tool from Hugging Space, as a drop-in widget.
 *  FOR DEV / TEST BUILDS ONLY.
 *
 *  A side sheet (a bottom sheet on phones) with:
 *  - a Version picker with a description per version; each version brings its own default
 *    settings and shows only the sliders it uses,
 *  - live sliders grouped by topic, with hints; double-click a value to reset that one;
 *    "Reset all to defaults" (dimmed when nothing differs). Only changed values are kept
 *    across reloads, so updated defaults still apply to everything else,
 *  - sweet spots: record the current version + values (+ whatever context the app supplies)
 *    with a note, load them back, delete, copy or download all as JSON.
 *  Open / close: the grabber (click or drag), the launcher pill, or the ` key.
 *  [ and ] step to the previous / next version.
 *
 *  const lab = VersionLab.create({
 *    app: 'my-app',                       // storage namespace (required)
 *    title: 'Advanced tweaking',
 *    versions: [{ id, label, desc, defaults: { key: number }, uses: ['key', …], reverted? }],
 *    current: 'v3',                       // the version a fresh visitor gets (default: last)
 *    params: [{ key, group, label, hint, min, max, step }],
 *    onChange({ version, values, key }),  // apply to your app (key: the setting that moved, or null)
 *    spots: { context(), restore(spot) }, // optional; omit or false to hide sweet spots
 *  });
 *  Two extra options (added for this project): stack: 1 raises the pill above another lab's pill,
 *  keys: false leaves the keyboard shortcuts to the other lab.
 *  lab.version · lab.values() · lab.setVersion(id) · lab.set(key, v) · lab.open() · lab.close()
 */
(() => {
  if (window.VersionLab) return;

  const readJSON = (key, fallback) => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  };
  const writeJSON = (key, value) => {
    try {
      localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
    } catch {
      /* private mode: not remembered */
    }
  };
  const round = (v, step) => Number(Number(v).toFixed(Math.max(0, -Math.floor(Math.log10(step)))));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  const CSS = `
    :host { all: initial; }
    * { box-sizing: border-box; }
    .root {
      --surface: #fff; --ink: #1d1d1f; --ink-2: #6e6e73; --hairline: rgba(0,0,0,.08);
      --fill: rgba(0,0,0,.05); --fill-strong: rgba(0,0,0,.08); --accent: #ff9d00;
      --shadow-float: 0 0 0 .5px rgba(0,0,0,.06), 0 2px 6px rgba(0,0,0,.04), 0 12px 32px rgba(0,0,0,.08);
      --ease: cubic-bezier(.32,.72,0,1);
      font: 14px/1.45 -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Inter', 'Segoe UI', system-ui, sans-serif;
      color: var(--ink); -webkit-font-smoothing: antialiased;
    }
    button, input, select { font: inherit; color: inherit; }

    .sheet {
      position: fixed; top: 12px; right: 12px; bottom: 12px; z-index: 2147483646; width: 340px;
      display: flex; flex-direction: column; border-radius: 18px; background: var(--surface);
      box-shadow: var(--shadow-float); transition: transform 420ms var(--ease), box-shadow 420ms var(--ease);
    }
    .sheet.collapsed { transform: translateX(calc(100% + 12px)); box-shadow: none; }
    .sheet.dragging { transition: none; }
    .handle {
      appearance: none; position: absolute; top: 50%; left: -22px; width: 22px; height: 88px; margin-top: -44px;
      display: grid; place-items: center; padding: 0; border: 0; background: transparent; cursor: grab; touch-action: none;
    }
    .sheet.dragging .handle { cursor: grabbing; }
    .grabber { width: 5px; height: 40px; border-radius: 999px; background: rgba(0,0,0,.18); transition: background 160ms ease, transform 160ms ease; }
    .handle:hover .grabber { background: rgba(0,0,0,.32); }
    .handle:active .grabber { transform: scaleY(.9); }
    .handle:focus-visible { outline: none; }
    .handle:focus-visible .grabber { background: var(--accent); }
    .head { display: flex; align-items: center; justify-content: space-between; padding: 14px 12px 6px 20px; }
    .head h2 { margin: 0; font-size: 15px; font-weight: 600; letter-spacing: -.01em; }
    .body { flex: 1; overflow-y: auto; padding: 4px 20px 20px; overscroll-behavior: contain; }
    .section { padding: 14px 0; border-top: 1px solid var(--hairline); }
    .section:first-child { border-top: 0; }
    .section h3 { margin: 0 0 8px; font-size: 12px; font-weight: 600; letter-spacing: .01em; color: var(--ink-2); }
    .note { margin: 8px 0 0; font-size: 12.5px; line-height: 1.5; color: var(--ink-2); }
    .note:empty { display: none; }
    .select {
      width: 100%; height: 34px; padding: 0 32px 0 12px; border: 0; border-radius: 10px;
      background: var(--fill) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'%3E%3Cpath d='M6 8l4 4 4-4' fill='none' stroke='%236e6e73' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") no-repeat right 10px center / 16px;
      -webkit-appearance: none; appearance: none; font-size: 13.5px; font-weight: 500; cursor: pointer;
    }
    .select:focus-visible, .text:focus-visible, .btn:focus-visible, input[type=range]:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
    .section h3.group { margin: 18px 0 8px; font-size: 12px; font-weight: 600; color: var(--ink); }
    .rows > h3.group:first-child { margin-top: 4px; }
    .row { display: grid; grid-template-columns: 1fr auto; align-items: center; gap: 2px 8px; margin-bottom: 10px; font-size: 13px; cursor: default; }
    .row[hidden], .group[hidden], [hidden] { display: none !important; }
    .row output { font-size: 12px; font-variant-numeric: tabular-nums; color: var(--ink-2); cursor: pointer; user-select: none; }
    input[type=range] { grid-column: 1 / -1; width: 100%; height: 22px; margin: 0; -webkit-appearance: none; appearance: none; background: transparent; cursor: pointer; }
    input[type=range]::-webkit-slider-runnable-track { height: 4px; border-radius: 999px; background: var(--fill-strong); }
    input[type=range]::-moz-range-track { height: 4px; border-radius: 999px; background: var(--fill-strong); }
    input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; width: 18px; height: 18px; margin-top: -7px; border-radius: 50%; background: #fff; box-shadow: 0 0 0 .5px rgba(0,0,0,.12), 0 1px 3px rgba(0,0,0,.2); }
    input[type=range]::-moz-range-thumb { width: 18px; height: 18px; border: 0; border-radius: 50%; background: #fff; box-shadow: 0 0 0 .5px rgba(0,0,0,.12), 0 1px 3px rgba(0,0,0,.2); }
    .btn {
      appearance: none; display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 30px; padding: 0 12px;
      border: 0; border-radius: 999px; background: var(--fill); font-size: 12.5px; font-weight: 500; white-space: nowrap; cursor: pointer;
      transition: background 160ms ease, transform 120ms ease;
    }
    .btn:hover { background: var(--fill-strong); }
    .btn:active { transform: scale(.97); }
    .btn:disabled { opacity: .4; cursor: default; transform: none; background: var(--fill); }
    .btn.primary { background: var(--ink); color: #fff; }
    .btn.primary:hover { background: #000; }
    .reset { margin-top: 6px; }
    .record { display: flex; flex-direction: column; gap: 8px; margin-top: 18px; }
    .text { height: 34px; padding: 0 12px; border: 0; border-radius: 10px; background: var(--fill); font-size: 13px; }
    .list { display: flex; flex-direction: column; gap: 8px; }
    .empty, .flash { margin: 0; font-size: 12.5px; color: var(--ink-2); }
    .flash { min-height: 18px; margin-top: 8px; }
    .item { padding: 10px 12px; border-radius: 12px; background: var(--fill); font-size: 12.5px; }
    .item-head { display: flex; justify-content: space-between; gap: 8px; }
    .when { color: var(--ink-2); font-variant-numeric: tabular-nums; }
    .item-note { margin-top: 2px; }
    .item-note:empty { display: none; }
    .summary { margin-top: 4px; line-height: 1.4; color: var(--ink-2); }
    .actions, .export { display: flex; gap: 6px; margin-top: 8px; }
    .item .btn { background: #fff; }

    .launcher {
      appearance: none; position: fixed; right: 14px; bottom: calc(14px + var(--stack, 0) * 42px); z-index: 2147483645; display: inline-flex; align-items: center; gap: 7px;
      height: 34px; padding: 0 14px; border: 0; border-radius: 999px; background: var(--ink); color: #fff; font-size: 13px; font-weight: 500;
      box-shadow: 0 6px 18px rgba(0,0,0,.2); cursor: pointer; transition: opacity 200ms ease, transform 200ms var(--ease);
    }
    .launcher svg { width: 15px; height: 15px; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; }
    .launcher .ver { color: rgba(255,255,255,.6); }
    .root.open .launcher { opacity: 0; pointer-events: none; transform: translateY(6px); }

    @media (max-width: 760px) {
      .sheet { top: auto; left: 8px; right: 8px; bottom: 8px; width: auto; height: min(70vh, 560px); }
      .sheet.collapsed { transform: translateY(calc(100% + 16px)); }
      .handle { top: -22px; left: 50%; width: 88px; height: 22px; margin: 0 0 0 -44px; }
      .grabber { width: 40px; height: 5px; }
    }
    @media (prefers-reduced-motion: reduce) { .sheet, .launcher { transition: none; } }
  `;

  function create(opts = {}) {
    const app = String(opts.app || '').trim();
    if (!app) throw new Error('VersionLab.create: give an "app" name (used to keep its settings apart).');
    const versions = opts.versions || [];
    if (!versions.length) throw new Error('VersionLab.create: give at least one version.');
    const params = opts.params || [];
    const spotsHost = opts.spots || null;
    const KEYS = { version: `${app}.version`, tuning: `${app}.tuning`, spots: `${app}.sweetSpots` };
    const byId = (id) => versions.find((v) => v.id === id);
    const fallback = byId(opts.current) || versions[versions.length - 1];

    // A remembered version wins, unless it has since been reverted.
    let saved = byId(readJSON(KEYS.version, null));
    let version = saved && !saved.reverted ? saved : fallback;
    const defaults = () => ({ ...(version.defaults || {}) });
    // Values: the version's defaults, then your own changes on top.
    const vals = {};
    const reset = () => {
      for (const p of params) vals[p.key] = typeof version.defaults?.[p.key] === 'number' ? version.defaults[p.key] : p.min;
    };
    reset();
    Object.assign(vals, readJSON(KEYS.tuning, {}));
    let spots = readJSON(KEYS.spots, []);

    // ---- markup ----
    const host = document.createElement('div');
    host.id = `version-lab-${app}`;
    if (opts.stack) host.style.setProperty('--stack', opts.stack);
    const shadow = host.attachShadow({ mode: 'open' });
    shadow.innerHTML = `<style>${CSS}</style>
      <div class="root">
        <button class="launcher" type="button" title="${esc(opts.title || 'Advanced tweaking')} (\`)" aria-label="Open ${esc(opts.title || 'Advanced tweaking')}">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 6h7M14 6h2M4 14h2M9 14h7"/><circle cx="12.5" cy="6" r="1.6"/><circle cx="7.5" cy="14" r="1.6"/></svg>
          <span>${esc(opts.title || 'Advanced tweaking')}</span><span class="ver"></span>
        </button>
        <aside class="sheet collapsed" aria-label="${esc(opts.title || 'Advanced tweaking')}">
          <button class="handle" type="button" aria-expanded="false" title="Drag or click to expand / collapse"><span class="grabber" aria-hidden="true"></span></button>
          <div class="head"><h2>${esc(opts.title || 'Advanced tweaking')}</h2></div>
          <div class="body">
            <section class="section">
              <h3>Version</h3>
              <select class="select version" aria-label="Version"></select>
              <p class="note desc"></p>
            </section>
            <section class="section tuner">
              <h3>${esc(opts.tuningTitle || 'Tuning')}</h3>
              <div class="rows"></div>
              <button class="btn reset" type="button">Reset all to defaults</button>
              <div class="spots-ui">
                <div class="record">
                  <input class="text note-in" type="text" placeholder="Note (optional), e.g. “this one feels right”" aria-label="Note for this sweet spot" />
                  <button class="btn primary rec" type="button">Record sweet spot</button>
                </div>
                <h3 class="group list-head"></h3>
                <div class="list"></div>
                <div class="export">
                  <button class="btn copy" type="button">Copy JSON</button>
                  <button class="btn download" type="button">Download JSON</button>
                </div>
              </div>
              <p class="flash" role="status" aria-live="polite"></p>
            </section>
          </div>
        </aside>
      </div>`;
    const $ = (s) => shadow.querySelector(s);
    const root = $('.root');
    const sheet = $('.sheet');
    const handle = $('.handle');
    const launcher = $('.launcher');
    const select = $('.version');
    const desc = $('.desc');
    const rowsEl = $('.rows');
    const resetBtn = $('.reset');
    const flash = $('.flash');
    const inner = [$('.head'), $('.body')];

    for (const v of versions) {
      const o = document.createElement('option');
      o.value = v.id;
      o.textContent = v.label || v.id;
      select.append(o);
    }

    const inputs = new Map();
    let lastGroup = null;
    for (const p of params) {
      if ((p.group || '') !== lastGroup) {
        lastGroup = p.group || '';
        if (lastGroup) {
          const h = document.createElement('h3');
          h.className = 'group';
          h.textContent = lastGroup;
          rowsEl.append(h);
        }
      }
      const row = document.createElement('label');
      row.className = 'row';
      if (p.hint) row.title = p.hint;
      row.innerHTML = `<span>${esc(p.label || p.key)}</span><output title="Double-click to reset"></output>`;
      const range = document.createElement('input');
      range.type = 'range';
      range.min = String(p.min);
      range.max = String(p.max);
      range.step = String(p.step);
      const out = row.querySelector('output');
      range.addEventListener('input', () => {
        vals[p.key] = Number(range.value);
        out.value = String(round(vals[p.key], p.step));
        changed(p.key);
      });
      out.addEventListener('dblclick', (e) => {
        e.preventDefault();
        vals[p.key] = version.defaults?.[p.key] ?? vals[p.key];
        sync();
        changed(p.key);
      });
      row.append(range);
      rowsEl.append(row);
      inputs.set(p.key, { row, range, out });
    }

    // ---- state ----
    const values = () => Object.fromEntries(params.map((p) => [p.key, round(vals[p.key], p.step)]));
    function persist() {
      const d = version.defaults || {};
      const diff = Object.fromEntries(params.filter((p) => typeof d[p.key] === 'number' && round(vals[p.key], p.step) !== round(d[p.key], p.step)).map((p) => [p.key, round(vals[p.key], p.step)]));
      writeJSON(KEYS.tuning, diff);
      resetBtn.disabled = Object.keys(diff).length === 0;
    }
    function sync() {
      for (const p of params) {
        const io = inputs.get(p.key);
        io.range.value = String(vals[p.key]);
        io.out.value = String(round(vals[p.key], p.step));
      }
    }
    function showUses() {
      const uses = version.uses ? new Set(version.uses) : null;
      for (const p of params) inputs.get(p.key).row.hidden = !!uses && !uses.has(p.key);
      // Hide group headings with nothing visible under them.
      rowsEl.querySelectorAll('.group').forEach((h) => {
        let el = h.nextElementSibling;
        let any = false;
        while (el && el.classList.contains('row')) {
          if (!el.hidden) any = true;
          el = el.nextElementSibling;
        }
        h.hidden = !any;
      });
      $('.tuner > h3').hidden = !params.length;
      resetBtn.hidden = !params.length;
    }
    function changed(key) {
      persist();
      if (typeof opts.onChange === 'function') opts.onChange({ version: version.id, values: values(), key });
    }
    function setVersion(id, { keepValues = false } = {}) {
      const v = byId(id);
      if (!v) return false;
      version = v;
      writeJSON(KEYS.version, JSON.stringify(v.id));
      select.value = v.id;
      desc.textContent = v.desc || '';
      $('.launcher .ver').textContent = v.label || v.id;
      if (!keepValues) reset(); // each version starts from its own defaults
      sync();
      showUses();
      changed(null);
      return true;
    }
    select.addEventListener('change', () => setVersion(select.value));
    resetBtn.addEventListener('click', () => {
      reset();
      sync();
      changed(null);
    });

    // ---- sweet spots ----
    let flashTimer = 0;
    const say = (msg) => {
      flash.textContent = msg;
      clearTimeout(flashTimer);
      flashTimer = setTimeout(() => (flash.textContent = ''), 2500);
    };
    const summary = (spot) => {
      const d = (byId(spot.version) || version).defaults || {};
      const diffs = params.filter((p) => typeof spot.params[p.key] === 'number' && round(spot.params[p.key], p.step) !== round(d[p.key], p.step)).map((p) => `${p.label || p.key} ${spot.params[p.key]}`);
      return diffs.length ? diffs.join(' · ') : 'defaults';
    };
    function renderSpots() {
      $('.list-head').textContent = `Sweet spots (${spots.length})`;
      const list = $('.list');
      list.innerHTML = '';
      if (!spots.length) {
        list.innerHTML = '<p class="empty">Nothing recorded yet. Tweak the sliders, then press “Record sweet spot”.</p>';
        return;
      }
      for (const spot of spots.slice().reverse()) {
        const item = document.createElement('div');
        item.className = 'item';
        const when = new Date(spot.savedAt).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
        const vLabel = byId(spot.version)?.label || spot.version;
        item.innerHTML = `
          <div class="item-head"><strong>${esc(spot.label ? `${spot.label} · ${vLabel}` : vLabel)}</strong><span class="when">${esc(when)}</span></div>
          <div class="item-note">${esc(spot.note || '')}</div>
          <div class="summary">${esc(summary(spot))}</div>
          <div class="actions"><button class="btn load" type="button">Load</button><button class="btn del" type="button">Delete</button></div>`;
        item.querySelector('.load').addEventListener('click', async () => {
          if (spot.version !== version.id) setVersion(spot.version);
          if (spotsHost && typeof spotsHost.restore === 'function') await spotsHost.restore(spot);
          Object.assign(vals, spot.params);
          sync();
          changed(null);
          say(`Loaded “${spot.label || vLabel}”${spot.note ? `: ${spot.note}` : ''}`);
        });
        item.querySelector('.del').addEventListener('click', () => {
          spots = spots.filter((s) => s.id !== spot.id);
          writeJSON(KEYS.spots, spots);
          renderSpots();
        });
        list.append(item);
      }
    }
    $('.rec').addEventListener('click', () => {
      let ctx = {};
      if (spotsHost && typeof spotsHost.context === 'function') {
        ctx = spotsHost.context();
        if (ctx == null) {
          say(spotsHost.emptyMessage || 'Nothing to record yet.');
          return;
        }
      }
      const noteIn = $('.note-in');
      spots.push({
        id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        savedAt: new Date().toISOString(),
        version: version.id,
        label: ctx.label || '',
        note: noteIn.value.trim(),
        params: values(),
        context: ctx,
      });
      noteIn.value = '';
      writeJSON(KEYS.spots, spots);
      renderSpots();
      say(`Recorded a sweet spot${ctx.label ? ` for “${ctx.label}”` : ''}.`);
    });
    const exportText = () => JSON.stringify({ app, exportedAt: new Date().toISOString(), version: version.id, defaults: version.defaults || {}, sweetSpots: spots }, null, 2);
    $('.copy').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(exportText());
        say(`Copied ${spots.length} sweet spot(s) as JSON.`);
      } catch {
        say('Clipboard blocked: use Download JSON instead.');
      }
    });
    $('.download').addEventListener('click', () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([exportText()], { type: 'application/json' }));
      a.download = `${app}-sweet-spots-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    });
    if (spotsHost === false || opts.spots === false) $('.spots-ui').hidden = true;

    // ---- open / close (grabber: click or drag; flick decides by direction) ----
    const small = window.matchMedia('(max-width: 760px)');
    const isOpen = () => !sheet.classList.contains('collapsed');
    function setOpen(open) {
      sheet.classList.toggle('collapsed', !open);
      root.classList.toggle('open', open);
      handle.setAttribute('aria-expanded', String(open));
      handle.setAttribute('aria-label', open ? 'Collapse' : 'Expand');
      for (const el of inner) el.inert = !open;
      writeJSON(`${app}.labOpen`, JSON.stringify(open));
      document.dispatchEvent(new CustomEvent('versionlab:toggle', { detail: { open } }));
    }
    launcher.addEventListener('click', () => setOpen(true));
    let drag = null;
    const along = (e) => (small.matches ? e.clientY : e.clientX);
    const travel = () => (small.matches ? sheet.offsetHeight + 16 : sheet.offsetWidth + 12);
    const place = (off) => (sheet.style.transform = small.matches ? `translateY(${off}px)` : `translateX(${off}px)`);
    handle.addEventListener('pointerdown', (e) => {
      const full = travel();
      drag = { id: e.pointerId, start: along(e), from: isOpen() ? 0 : full, full, last: along(e), t: e.timeStamp, v: 0, moved: false };
      try {
        handle.setPointerCapture(e.pointerId);
      } catch {
        /* synthetic pointers */
      }
    });
    handle.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const p = along(e);
      const d = p - drag.start;
      if (!drag.moved && Math.abs(d) < 4) return;
      if (!drag.moved) {
        drag.moved = true;
        sheet.classList.add('dragging');
        if (!isOpen()) setOpen(true);
      }
      const dt = Math.max(1, e.timeStamp - drag.t);
      drag.v = 0.7 * drag.v + 0.3 * ((p - drag.last) / dt);
      drag.last = p;
      drag.t = e.timeStamp;
      let off = drag.from + d;
      if (off < 0) off *= 0.25;
      place(Math.min(drag.full, off));
    });
    const release = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const { moved, v, from, start, full } = drag;
      drag = null;
      sheet.classList.remove('dragging');
      sheet.style.transform = '';
      if (!moved) return setOpen(!isOpen());
      const off = from + (along(e) - start);
      setOpen(!(Math.abs(v) > 0.3 ? v > 0 : off > full / 2));
    };
    handle.addEventListener('pointerup', release);
    handle.addEventListener('pointercancel', release);

    // ---- keys (never while typing) ----
    const typing = (t) => t instanceof Element && (t.isContentEditable || /^(input|textarea|select)$/i.test(t.tagName));
    if (opts.keys !== false) window.addEventListener('keydown', (e) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.composedPath()[0];
      if (typing(t)) return;
      if (e.key === '`') setOpen(!isOpen());
      else if (e.key === 'Escape' && isOpen()) setOpen(false);
      else if (e.key === '[' || e.key === ']') {
        const i = versions.indexOf(version);
        setVersion(versions[(i + (e.key === ']' ? 1 : -1) + versions.length) % versions.length].id);
      } else return;
      e.preventDefault();
    });

    // ---- start ----
    const mount = () => {
      document.body.append(host);
      select.value = version.id;
      desc.textContent = version.desc || '';
      $('.launcher .ver').textContent = version.label || version.id;
      sync();
      showUses();
      persist();
      renderSpots();
      setOpen(opts.open ?? readJSON(`${app}.labOpen`, false) === true);
      changed(null);
    };
    if (document.body) mount();
    else document.addEventListener('DOMContentLoaded', mount, { once: true });

    return {
      get version() {
        return version.id;
      },
      values,
      setVersion: (id) => setVersion(id),
      set(key, v) {
        if (!(key in vals)) return false;
        vals[key] = Number(v);
        sync();
        changed(key);
        return true;
      },
      open: () => setOpen(true),
      close: () => setOpen(false),
      get spots() {
        return spots.slice();
      },
    };
  }

  window.VersionLab = { create };
})();
