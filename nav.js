/* Stations, in the navi island: a button that drops down the three stations. Shared by every page; the page
   only carries <button data-stations>. A classic script (no modules), so the prototypes open from disk. */
(() => {
  const btn = document.querySelector('.island [data-stations]');
  if (!btn) return;
  const STATIONS = [
    { s: 'clr', name: 'Christian Life Radio', tag: 'Light and easy music of faith', logo: 'christian-life-radio' },
    { s: 'ccr', name: 'Cape Christian Radio', tag: 'Contemporary Christian and worship', logo: 'cape-christian-radio' },
    { s: 'bc', name: 'Beyond Country', tag: 'Christian country, bluegrass and gospel', logo: 'beyond-country' }
  ];
  const here = /station\.html$/.test(location.pathname) ? (new URLSearchParams(location.search).get('s') || 'clr') : '';

  const css = `
  .st-menu { position: relative; }
  .island .st-btn { display: inline-flex; align-items: center; gap: 4px; padding: 10px 10px 10px 14px; border: 0; border-radius: 999px; background: none; font-family: inherit; color: inherit; font-size: .9375rem; font-weight: 500; letter-spacing: -.005em; cursor: pointer; transition: transform .1s ease-out, background-color .15s ease; }
  .island .st-btn svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; transition: transform .2s cubic-bezier(.2, .8, .2, 1); }
  .island .st-btn:active { transform: scale(.97); }
  .island .st-btn:hover, .island .st-btn[aria-expanded="true"], .island .st-btn.here { background: rgba(36, 34, 34, .07); }
  .island .st-btn[aria-expanded="true"] svg { transform: rotate(180deg); }
  /* the list grows out of the button (origin-aware): in quickly with ease-out, away a little faster */
  .st-list { position: absolute; top: calc(100% + 16px); left: 50%; width: 340px; margin: 0; padding: 8px; list-style: none; border-radius: 24px; background: #f8f7f5; white-space: normal;
    box-shadow: inset 0 0 0 1px rgba(36, 34, 34, .08), 0 2px 4px rgba(36, 34, 34, .05), 0 18px 44px rgba(36, 34, 34, .14);
    transform-origin: 50% 0; translate: -50% 0; opacity: 0; scale: .96; visibility: hidden;
    transition: opacity .12s ease-in, scale .12s ease-in, visibility 0s linear .12s; }
  .st-list.open { opacity: 1; scale: 1; visibility: visible; transition: opacity .18s cubic-bezier(.2, .8, .2, 1), scale .18s cubic-bezier(.2, .8, .2, 1), visibility 0s; }
  .island .st-list a { display: grid; grid-template-columns: 44px minmax(0, 1fr); align-items: center; gap: 14px; padding: 10px; border-radius: 16px; text-decoration: none; transition: background-color .15s ease; }
  .island .st-list a:active { transform: none; }
  .st-list img { width: 44px; height: 44px; border-radius: 12px; background: #fff; box-shadow: inset 0 0 0 1px rgba(36, 34, 34, .1); mix-blend-mode: multiply; }
  .st-list b { display: block; font-size: .9375rem; font-weight: 600; line-height: 1.3; letter-spacing: -.01em; }
  .st-list span { display: block; margin-top: 1px; font-size: .8125rem; font-weight: 400; line-height: 1.35; color: #7c7c7b; }
  .island .st-list a:hover, .island .st-list a:focus-visible { background: #e8e8e6; }
  .island .st-list a:focus-visible { outline: none; }
  .island .st-list a[aria-current] { background: #e8e8e6; }
  @media (max-width: 760px) { .st-menu { display: none; } }
  @media (prefers-reduced-motion: reduce) { .st-list, .st-list.open, .island .st-btn svg { transition: none; } }`;
  const style = document.createElement('style'); style.textContent = css; document.head.append(style);

  const wrap = document.createElement('div'); wrap.className = 'st-menu';
  btn.replaceWith(wrap); wrap.append(btn);
  btn.classList.add('st-btn'); btn.classList.toggle('here', !!here);
  btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'st-list');
  const list = document.createElement('ul'); list.className = 'st-list'; list.id = 'st-list';
  list.innerHTML = STATIONS.map(o => `<li><a href="station.html?s=${o.s}"${o.s === here ? ' aria-current="page"' : ''}><img src="assets/stations/${o.logo}.png" alt=""><div><b>${o.name}</b><span>${o.tag}</span></div></a></li>`).join('');
  wrap.append(list);
  const links = [...list.querySelectorAll('a')];

  const isOpen = () => btn.getAttribute('aria-expanded') === 'true';
  function toggle(open, focusFirst) {
    btn.setAttribute('aria-expanded', open); list.classList.toggle('open', open);
    if (open && focusFirst) links[0].focus();
  }
  btn.addEventListener('click', () => toggle(!isOpen()));
  btn.addEventListener('keydown', e => { if (e.key === 'ArrowDown') { e.preventDefault(); toggle(true, true); } });
  list.addEventListener('keydown', e => {
    const i = links.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); links[(i + (e.key === 'ArrowDown' ? 1 : links.length - 1)) % links.length].focus(); }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && isOpen()) { toggle(false); btn.focus(); } });
  document.addEventListener('pointerdown', e => { if (isOpen() && !wrap.contains(e.target)) toggle(false); });
  wrap.addEventListener('focusout', e => { if (isOpen() && !wrap.contains(e.relatedTarget)) toggle(false); });
})();
