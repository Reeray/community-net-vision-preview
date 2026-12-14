/* Donate: one pop-up for every Donate link on the page (any link to #give, or anything with data-donate).
   Step one lists the six funds the ministry gives to, as on the current Give page; choosing one slides to the gift form
   for that fund, with a way back. A link can open straight to a fund with data-fund="clr|ccr|bc|preservation|ron|general";
   a radio panel's heart opens to that station. Legal and tax notes sit at the bottom of every step.
   A prototype: nothing is charged. In the live site the Donate button hands off to the payment provider (Stripe or Givebutter).
   Plain script (no modules), so the page still works opened straight from disk. */
(() => {
  const FUNDS = [
    { id: 'clr', name: 'Christian Life Radio', desc: 'Five decades of light and easy Christian favorites, with inspirational messages along the way.' },
    { id: 'ccr', name: 'Cape Christian Radio', desc: 'Hope and encouragement through contemporary Christian music, praise and worship.' },
    { id: 'bc', name: 'Beyond Country', desc: 'Inspirational Christian country, bluegrass and Southern gospel from the last fifty years.' },
    { id: 'preservation', name: 'Christian Music Preservation', desc: 'Help digitize, protect and share a million Christian songs before they are lost.' },
    { id: 'ron', name: 'Ron Maxwell, Radio Missionary', desc: 'Support Ron’s mission work across the three stations and the preservation project.' },
    { id: 'general', name: 'Community Net Vision', desc: 'The general fund: your gift goes where the need is greatest, including music licensing.' }
  ];
  const AMOUNTS = [10, 25, 50, 100, 250, 1000];
  const FEE = a => Math.round((a * .029 + .3) * 100) / 100;                       // the card fee the current form estimates (2.9% + 30¢)
  const money = a => '$' + (a % 1 ? a.toFixed(2) : a.toLocaleString('en-US'));
  const nb = t => t.replace(/ (\S+)$/, ' $1');                              // no widows in text made here

  const ARROW = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 16h21M18 8l8 8-8 8"/></svg>';
  const BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
  const CLOSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  // the giving hand from the Donate button (Material Symbols Light by Google, Apache 2.0), its heart in the red
  const GIVE = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6.385 19.583v-6.737h2.08q.137 0 .283.028t.283.078l6.021 2.21q.446.163.736.536q.289.373.289.839q0 .275-.18.446t-.443.17h-1.202q-.51 0-.995-.06t-.951-.226l-1.792-.644l-.287.744l1.964.675q.472.16.976.22q.504.061 1.021.061h5.158q.685 0 1.17.45T21 19.5l-6.994 2.308zm-4 1.417v-8.154h3V21z"/><path fill="#e0283f" d="M15.692 12.385l-3.765-3.608q-.66-.635-1.101-1.422q-.442-.788-.442-1.709q0-1.106.77-1.876T13.032 3q.819 0 1.49.443t1.171 1.076q.5-.633 1.172-1.076q.67-.443 1.49-.443q1.106 0 1.876.77T21 5.646q0 .921-.438 1.709t-1.099 1.422z"/></svg>';
  const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-8-5-8-11.2A4.8 4.8 0 0 1 12 6.6a4.8 4.8 0 0 1 8 3.2C20 16 12 21 12 21z"/></svg>';

  const css = `
  html.dn-open { overflow: hidden; }
  .dn { --ink: #242222; --paper: #f8f7f5; --mute: #7c7c7b; --band: #e8e8e6; --rule: rgba(36, 34, 34, .14);
    width: min(580px, calc(100vw - 32px)); max-width: none; max-height: calc(100svh - 48px); margin: auto; padding: 0; border: 0; border-radius: 28px; overflow: hidden;
    background: var(--paper); color: var(--ink); font: 400 1rem/1.5 "Inter", "Helvetica Neue", Helvetica, Arial, sans-serif; font-optical-sizing: auto; -webkit-font-smoothing: antialiased;
    box-shadow: 0 0 0 1px rgba(36, 34, 34, .06), 0 2px 6px rgba(36, 34, 34, .06), 0 32px 80px rgba(36, 34, 34, .22); }
  .dn[open] { display: flex; flex-direction: column; animation: dn-in .32s cubic-bezier(.2, .8, .2, 1); }
  .dn::backdrop { background: rgba(36, 34, 34, .34); -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px); animation: dn-fade .32s ease; }
  .dn.closing { animation: dn-out .2s ease-in forwards; }
  .dn.closing::backdrop { animation: dn-fade .2s ease-in reverse forwards; }
  @keyframes dn-in { from { opacity: 0; transform: translateY(12px) scale(.97); } }
  @keyframes dn-out { to { opacity: 0; transform: translateY(8px) scale(.98); } }
  @keyframes dn-fade { from { opacity: 0; } }
  .dn :focus-visible { outline: 2px solid var(--ink); outline-offset: 3px; }
  .dn button { font: inherit; color: inherit; }
  .dn svg { display: block; }

  /* the head: the title in the top left, Back before it on later steps, Close in the top right */
  .dn-head { display: flex; align-items: flex-start; gap: 12px; padding: 26px 22px 18px 28px; }
  .dn-title { flex: 1; min-width: 0; margin: 0; padding-top: 3px; font-size: 1.75rem; font-weight: 700; line-height: 1.12; letter-spacing: -.03em; text-wrap: balance; }
  .dn-title:focus { outline: none; }
  /* one slot before the title holds the giving icon on the first step and Back after it. Both sink below the slot's
     floor to leave and rise from it to arrive: the icon drops away, then Back comes up in its place (and the reverse
     going back). Exits ease in and go first; arrivals ease out, a beat later. The title never moves sideways. */
  .dn-slot { position: relative; flex: none; width: 40px; height: 40px; clip-path: inset(-6px -6px 0 -6px); }
  .dn-slot > * { position: absolute; inset: 0; }
  .dn-mark { display: grid; place-items: center; }
  .dn-mark svg { width: 31px; height: 31px; }
  .dn-slot .dn-mark, .dn-slot .dn-back { transition: transform .34s cubic-bezier(.2, .8, .2, 1) .14s, visibility 0s linear 0s, background-color .2s ease; }   /* arriving */
  .dn[data-step="give"] .dn-slot .dn-mark, .dn:not([data-step="give"]) .dn-slot .dn-back {
    transform: translateY(110%); visibility: hidden; transition: transform .18s cubic-bezier(.55, 0, .75, .2), visibility 0s linear .18s, background-color .2s ease; }   /* leaving */
  .dn-slot .dn-back:active { transform: none; }                                     /* pressed, Back only fills: no scale to fight the slide */
  /* the fund's name: it sinks below an invisible floor under its line, and the next one rises from there */
  .dn-title .to { display: inline-block; vertical-align: top; clip-path: inset(-.3em -.5em -.12em -.1em); }
  .dn-title .to-in { display: inline-block; color: var(--mute); font-weight: 600; }
  .dn-title .to-in.set { color: inherit; font-weight: inherit; }
  .dn-round { flex: none; display: grid; place-items: center; width: 40px; height: 40px; padding: 0; border: 0; border-radius: 50%; background: var(--band); cursor: pointer; transition: background-color .2s ease, transform .1s ease-out; }
  .dn-round svg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
  .dn-round:active { transform: scale(.94); }
  .dn-round.dn-back { background: none; }                                           /* Back is bare; it fills on hover and press */
  .dn-round.dn-back:active { background: var(--band); }

  /* the body scrolls on its own when the window is short; its height eases between steps */
  .dn-body { flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 2px 28px 24px; }
  .dn-body.sizing { overflow: hidden; transition: height .32s cubic-bezier(.2, .8, .2, 1); }
  .dn-step { animation: dn-next .32s cubic-bezier(.2, .8, .2, 1); }
  .dn-step.back { animation-name: dn-prev; }
  @keyframes dn-next { from { opacity: 0; transform: translateX(28px); } }
  @keyframes dn-prev { from { opacity: 0; transform: translateX(-28px); } }

  /* step one: the funds, full width. The name and a line about it on the left, a big arrow on the right */
  .dn-list { display: grid; gap: 8px; margin: 0; padding: 0; list-style: none; }
  .dn-opt { display: flex; align-items: center; gap: 20px; width: 100%; padding: 16px 18px 16px 20px; border: 0; border-radius: 20px; background: var(--band); text-align: left; cursor: pointer; transition: background-color .2s ease, transform .1s ease-out; }
  .dn-opt:active { transform: scale(.985); }
  .dn-opt .txt { flex: 1; min-width: 0; }
  .dn-opt b { display: block; font-size: 1.0625rem; font-weight: 600; line-height: 1.3; letter-spacing: -.015em; }
  .dn-opt small { display: block; margin-top: 3px; font-size: .875rem; line-height: 1.4; color: #5d5b5a; text-wrap: pretty; }
  .dn-opt svg { flex: none; width: 32px; height: 32px; fill: none; stroke: currentColor; stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round; transition: transform .25s cubic-bezier(.2, .8, .2, 1); }
  .dn-vol { margin-top: 8px; background: var(--ink); color: #fff !important; text-decoration: none; }   /* time, not money: set apart in the dark */
  .dn-vol small { color: rgba(255, 255, 255, .62); }

  /* step two: the gift */
  .dn-form { display: grid; gap: 22px; }
  .dn-freq { position: relative; display: grid; grid-template-columns: 1fr 1fr; padding: 4px; border: 0; margin: 0; border-radius: 999px; background: var(--band); }
  .dn-freq legend { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  .dn-freq::before { content: ""; position: absolute; top: 4px; bottom: 4px; left: 4px; width: calc(50% - 4px); border-radius: 999px; background: var(--paper); box-shadow: 0 1px 2px rgba(36, 34, 34, .1), 0 4px 12px rgba(36, 34, 34, .06); transition: transform .3s cubic-bezier(.2, .8, .2, 1); }
  .dn-freq:has(input[value="monthly"]:checked)::before { transform: translateX(100%); }
  .dn-freq label { position: relative; display: block; }
  .dn-freq input, .dn-amts label:not(.dn-other) input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; }
  .dn-freq span { display: grid; place-items: center; height: 42px; font-size: .9375rem; font-weight: 600; letter-spacing: -.01em; color: #5d5b5a; transition: color .2s ease; }
  .dn-freq input:checked + span { color: var(--ink); }
  .dn-freq input:focus-visible + span { outline: 2px solid var(--ink); outline-offset: -2px; border-radius: 999px; }
  .dn-amts { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; padding: 0; border: 0; margin: 0; }
  .dn-amts legend, .dn-lab { margin-bottom: 10px; padding: 0; font-size: .875rem; font-weight: 500; color: var(--mute); }
  .dn-amts label { position: relative; display: block; }
  .dn-amts span { display: grid; place-items: center; height: 56px; border-radius: 16px; box-shadow: inset 0 0 0 1px rgba(36, 34, 34, .18); font-size: 1.125rem; font-weight: 600; letter-spacing: -.02em; font-variant-numeric: tabular-nums; transition: background-color .12s ease-out, color .12s ease-out, box-shadow .12s ease-out, transform .16s cubic-bezier(.2, .8, .2, 1); }
  /* picking an amount: the new choice fills at once (it answers the tap), the old one lets go quickly, and with a
     mouse the pressed button gives a little. No grey tap flash from the hidden radio on phones. */
  .dn-amts input:checked + span { background: var(--ink); color: #fff; box-shadow: none; transition-duration: 0s, 0s, 0s, .16s; }
  .dn, .dn * { -webkit-tap-highlight-color: transparent; }
  .dn-amts input:focus-visible + span { outline: 2px solid var(--ink); outline-offset: 2px; }
  .dn-other { position: relative; grid-column: 1 / -1; display: block; }
  .dn-other input { display: block; width: 100%; height: 56px; margin: 0; padding: 0 18px 0 34px; border: 0; border-radius: 16px; background: rgba(36, 34, 34, .05); font: inherit; font-size: 1.125rem; font-weight: 600; letter-spacing: -.02em; color: var(--ink); outline: none; transition: background-color .2s ease, box-shadow .2s ease; }
  .dn-other input::placeholder { color: var(--mute); font-weight: 500; letter-spacing: -.01em; }
  .dn-other::before { content: "$"; position: absolute; left: 18px; top: 28px; transform: translateY(-50%); font-size: 1.125rem; font-weight: 600; color: var(--mute); pointer-events: none; }
  .dn-other input:focus { background: rgba(36, 34, 34, .08); }
  .dn-other:focus-within::before { color: var(--ink); }                          /* and the $ darkens */
  .dn :is(.dn-other, .dn-f) input:focus-visible { outline: none; }               /* typed fields show focus by their own fill or line, not a ring */
  .dn-other input[aria-invalid="true"] { box-shadow: inset 0 0 0 1.5px #b3261e; }

  .dn-opt-row { display: flex; align-items: flex-start; gap: 10px; font-size: .9375rem; line-height: 22px; color: #5d5b5a; cursor: pointer; }
  .dn-opt-row input { flex: none; width: 18px; height: 18px; margin: 2px 0 0; border-radius: 5px; appearance: none; -webkit-appearance: none; box-shadow: inset 0 0 0 1.5px rgba(36, 34, 34, .32); background: center / 12px no-repeat; cursor: pointer; transition: background-color .15s ease, box-shadow .15s ease; }
  .dn-opt-row input:checked { background-color: var(--ink); box-shadow: none; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'%3E%3Cpath d='M2.5 6.2 5 8.6l4.5-5' fill='none' stroke='%23fff' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E"); }
  .dn-opt-row b { font-weight: 600; color: var(--ink); }

  .dn-who { display: grid; grid-template-columns: 1fr 1fr; gap: 18px 16px; }
  .dn-who .wide { grid-column: 1 / -1; }
  .dn-f { position: relative; display: block; padding-top: 20px; }
  .dn-f input { display: block; width: 100%; margin: 0; padding: 6px 0 10px; border: 0; border-bottom: 1px solid rgba(36, 34, 34, .26); border-radius: 0; background: none; font: inherit; font-size: 1rem; line-height: 1.5; color: var(--ink); outline: none; transition: border-color .2s ease, box-shadow .2s ease; }
  .dn-f > span { position: absolute; left: 0; top: 26px; font-size: 1rem; line-height: 1.5; color: var(--mute); pointer-events: none; transform-origin: 0 0; transition: transform .2s cubic-bezier(.2, .8, .2, 1); }
  .dn-f input:is(:focus, :not(:placeholder-shown)) + span { transform: translateY(-25px) scale(.82); }
  .dn-f input:focus { border-bottom-color: var(--ink); box-shadow: 0 1px 0 var(--ink); }
  .dn-f input[aria-invalid="true"] { border-bottom-color: #b3261e; }
  .dn .err { display: block; margin-top: 6px; font-size: .8125rem; line-height: 1.35; color: #b3261e; }

  .dn-go { display: flex; align-items: center; justify-content: center; gap: 8px; width: 100%; height: 56px; margin-top: 2px; border: 0; border-radius: 999px; background: var(--ink); color: #fff !important; font-size: 1rem !important; font-weight: 600; letter-spacing: -.01em; cursor: pointer;
    box-shadow: 0 0 0 rgba(36, 34, 34, 0); transition: translate .22s cubic-bezier(.2, .8, .2, 1), box-shadow .22s cubic-bezier(.2, .8, .2, 1), background-color .2s ease; }
  .dn-go:active, .dn-go:hover:active { translate: 0 2px; box-shadow: 0 2px 0 rgba(36, 34, 34, .2); transition-duration: .08s; }   /* as every Donate button: see the home page */
  .dn-go .sum { font-weight: 500; font-variant-numeric: tabular-nums; }
  .dn-go .sum b { font-weight: 750; }                                              /* the amount carries the line */

  /* step three: thanks */
  .dn-done { padding: 8px 0 4px; }
  .dn-done .mark { display: grid; place-items: center; width: 64px; height: 64px; margin-bottom: 22px; border-radius: 50%; background: var(--band); }
  .dn-done .mark svg { width: 30px; height: 30px; fill: #e0283f; }
  .dn-done p { margin: 0; font-size: 1.0625rem; line-height: 1.5; color: #5d5b5a; text-wrap: pretty; }
  .dn-done p b { font-weight: 600; color: var(--ink); }
  .dn-done .row { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 26px; }
  .dn-done .row button { height: 46px; padding: 0 22px; border: 0; border-radius: 999px; background: var(--band); font-size: .9375rem; font-weight: 600; cursor: pointer; }
  .dn-done .row button.main { background: var(--ink); color: #fff; }

  /* the small print, under every step */
  .dn-legal { flex: none; margin: 0; padding: 16px 28px 22px; border-top: 1px solid var(--rule); font-size: .75rem; line-height: 1.5; color: var(--mute); text-wrap: pretty; }
  .dn-legal b { font-weight: 600; }

  @media (hover: hover) {
    .dn-round:hover { background: #dcdcd9; }
    .dn-round.dn-back:hover { background: var(--band); }
    .dn-opt:hover { background: #dfdfdc; }
    .dn-opt:hover svg { transform: translateX(4px); }
    .dn-vol:hover { background: #3a3737; }
    .dn-vol:hover svg { transform: translate(3px, -3px); }
    .dn-amts label:hover input:not(:checked) + span { background: var(--band); }
    .dn-amts label:active span { transform: scale(.96); transition-duration: .12s, .12s, .12s, .08s; }   /* mouse only: on touch, browsers   */
    .dn-amts label:active input:checked + span { transition-duration: 0s, 0s, 0s, .08s; }                 /* show :active late, after the lift */
    .dn-other input:hover:not(:focus) { background: rgba(36, 34, 34, .07); }
    .dn-go:hover { box-shadow: 0 4px 0 rgba(36, 34, 34, .2); background: #3a3737; }
    .dn-done .row button:hover { opacity: .86; }
  }
  /* phones: a sheet rising from the bottom edge */
  @media (max-width: 560px) {
    .dn { width: 100%; max-height: calc(100svh - 24px); margin: auto 0 0; border-radius: 28px 28px 0 0; }
    .dn[open] { animation-name: dn-up; }
    .dn.closing { animation-name: dn-down; }
    @keyframes dn-up { from { transform: translateY(100%); } }
    @keyframes dn-down { to { transform: translateY(100%); } }
    .dn-head { padding: 22px 16px 16px 20px; }
    .dn-title { font-size: 1.5rem; }
    .dn-body { padding: 2px 20px 20px; }
    .dn-opt { gap: 14px; padding: 14px 14px 14px 16px; }
    .dn-opt svg { width: 28px; height: 28px; }
    .dn-who { grid-template-columns: 1fr; }
    .dn-legal { padding: 14px 20px calc(18px + env(safe-area-inset-bottom)); }
    /* the whole sheet scrolls, the fine print last, with the title held at the top */
    .dn[open] { display: block; overflow-y: auto; overscroll-behavior: contain; }
    .dn-head { position: sticky; top: 0; z-index: 1; background: var(--paper); }
    .dn-body { overflow: visible; }
  }
  @media (prefers-reduced-motion: reduce) {
    .dn[open], .dn::backdrop, .dn.closing, .dn.closing::backdrop, .dn-step { animation: none; }
    .dn-slot .dn-mark, .dn-slot .dn-back, .dn[data-step="give"] .dn-slot .dn-mark, .dn:not([data-step="give"]) .dn-slot .dn-back { transition: none; }
    .dn-go { transition: box-shadow .22s ease, background-color .2s ease; }
    .dn-go:hover, .dn-go:active { translate: none; }
    .dn-body.sizing, .dn-freq::before, .dn-opt svg, .dn-f > span { transition: none; }
    .dn-amts label:active span { transform: none; }
  }`;

  const LEGAL = 'Community Net Vision, Inc. is a <b>501(c)(3)</b> not-for-profit ministry. Gifts are tax-deductible to the extent allowed by U.S. federal and state tax laws, and a receipt is emailed for your records. Payments are processed securely by Stripe; we never see or store your card number. Prefer to give by check? Make it payable to Community Net Vision, Inc. and mail it to P.O. Box 222, Hernando, Florida 34441.';

  let dlg, title, back, body, fund, step = 'list';

  function build() {
    const style = document.createElement('style'); style.textContent = css; document.head.append(style);
    dlg = document.createElement('dialog'); dlg.className = 'dn'; dlg.setAttribute('aria-labelledby', 'dn-title');
    dlg.innerHTML = `<div class="dn-head">
        <span class="dn-slot"><span class="dn-mark" aria-hidden="true">${GIVE}</span><button class="dn-round dn-back" type="button" aria-label="Back to all funds">${BACK}</button></span>
        <h2 class="dn-title" id="dn-title" tabindex="-1">Donate to <span class="to"><span class="to-in">…</span></span></h2>
        <button class="dn-round dn-close" type="button" aria-label="Close">${CLOSE}</button>
      </div>
      <div class="dn-body"></div>
      <p class="dn-legal">${nb(LEGAL)}</p>`;
    document.body.append(dlg);
    title = dlg.querySelector('.dn-title .to-in'); back = dlg.querySelector('.dn-back'); body = dlg.querySelector('.dn-body');
    back.addEventListener('click', () => show('list', true));
    dlg.querySelector('.dn-close').addEventListener('click', close);
    dlg.addEventListener('cancel', e => { e.preventDefault(); close(); });                 // Esc: close with the same easing
  }

  /* the fund's name in the title: the old one sinks below its floor (ease-in), the new one rises from it (ease-out) */
  let naming = 0;
  function name_(text, instant) {
    const token = ++naming, set = () => { title.textContent = text; title.classList.toggle('set', text !== '…'); };
    title.getAnimations().forEach(a => a.cancel());
    if (title.textContent === text) return;
    if (instant || matchMedia('(prefers-reduced-motion: reduce)').matches) return set();
    const down = 'translateY(115%)';
    title.animate([{ transform: 'none' }, { transform: down }], { duration: 170, easing: 'cubic-bezier(.55, 0, .75, .2)', fill: 'forwards' })
      .finished.then(() => {
        if (token !== naming) return;
        set(); title.getAnimations().forEach(a => a.cancel());
        title.animate([{ transform: down }, { transform: 'none' }], { duration: 380, delay: 40, easing: 'cubic-bezier(.2, .8, .2, 1)', fill: 'backwards' });
      }, () => {});
  }

  /* moves to a step, easing the body's height from the old step to the new one */
  function show(name, backwards) {
    const from = body.offsetHeight; step = name;
    body.classList.remove('sizing'); body.style.height = '';
    body.innerHTML = '';
    const el = name === 'list' ? listStep() : name === 'give' ? giveStep() : doneStep();
    el.classList.add('dn-step'); if (backwards) el.classList.add('back');
    body.append(el); body.scrollTop = 0;
    dlg.dataset.step = name;                                                             // swaps the icon and Back (CSS)
    name_(name === 'list' ? '…' : fund.name, !dlg.open);
    if (dlg.open && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const to = body.offsetHeight;
      if (Math.abs(to - from) > 2) {
        body.style.height = from + 'px'; body.offsetHeight;
        body.classList.add('sizing'); body.style.height = to + 'px';
        const done = e => { if (e.target !== body) return; body.classList.remove('sizing'); body.style.height = ''; body.removeEventListener('transitionend', done); };
        body.addEventListener('transitionend', done);
      }
    }
    if (dlg.open) dlg.querySelector('.dn-title').focus({ preventScroll: true });
  }

  function listStep() {
    const ul = document.createElement('ul'); ul.className = 'dn-list';
    FUNDS.forEach(f => {
      const li = document.createElement('li');
      li.innerHTML = `<button class="dn-opt" type="button"><span class="txt"><b></b><small></small></span>${ARROW}</button>`;
      li.querySelector('b').textContent = f.name; li.querySelector('small').textContent = nb(f.desc);
      li.firstChild.addEventListener('click', () => { fund = f; show('give'); });
      ul.append(li);
    });
    // the other way to give: time instead of money. Dark, so it reads as a different kind of choice, and it leaves
    // for the volunteer page, so its arrow points up and out
    const vol = document.createElement('li');
    vol.innerHTML = `<a class="dn-opt dn-vol" href="volunteer.html"><span class="txt"><b>Volunteer your time</b><small>${nb('Give your skills instead, from remote work to hands-on help.')}</small></span><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M9 23 23 9M12 9h11v11"/></svg></a>`;
    ul.append(vol);
    return ul;
  }

  let gift = { amount: 50, monthly: false, fee: true };
  function giveStep() {
    const f = document.createElement('form'); f.className = 'dn-form'; f.noValidate = true;
    f.innerHTML = `<fieldset class="dn-freq"><legend>How often</legend>
        <label><input type="radio" name="freq" value="once"><span>Give once</span></label>
        <label><input type="radio" name="freq" value="monthly"><span>Monthly</span></label>
      </fieldset>
      <fieldset class="dn-amts"><legend>Amount</legend>
        ${AMOUNTS.map(a => `<label><input type="radio" name="amt" value="${a}"><span>${money(a)}</span></label>`).join('')}
        <label class="dn-other"><input name="other" inputmode="decimal" autocomplete="off" placeholder="Other amount" aria-label="Other amount in dollars"></label>
      </fieldset>
      <label class="dn-opt-row"><input type="checkbox" name="fee"><span class="fee"></span></label>
      <div class="dn-who">
        <label class="dn-f"><input name="first" autocomplete="given-name" required placeholder=" "><span>First name</span></label>
        <label class="dn-f"><input name="last" autocomplete="family-name" placeholder=" "><span>Last name</span></label>
        <label class="dn-f wide"><input name="email" type="email" autocomplete="email" required placeholder=" "><span>Email for your receipt</span></label>
      </div>
      <button class="dn-go" type="submit"><span class="sum"></span></button>`;
    const other = f.other, fee = f.fee, sum = f.querySelector('.sum'), feeText = f.querySelector('.fee');
    f.querySelector(`[name=freq][value=${gift.monthly ? 'monthly' : 'once'}]`).checked = true;
    const preset = f.querySelector(`[name=amt][value="${gift.amount}"]`);
    if (preset) preset.checked = true; else other.value = gift.amount || '';
    fee.checked = gift.fee;
    const total = () => gift.amount + (gift.fee && gift.amount ? FEE(gift.amount) : 0);
    function paint() {
      const a = gift.amount;
      feeText.innerHTML = a ? `Add <b>${money(FEE(a))}</b> to cover the card fee, so the whole ${money(a)} reaches ${fund.id === 'general' ? 'the ministry' : fund.id === 'ron' ? 'Ron' : 'the ' + (fund.id === 'preservation' ? 'project' : 'station')}` : 'Cover the card fee, so your whole gift reaches the ministry';
      feeText.innerHTML = nb(feeText.innerHTML);
      sum.innerHTML = a ? `Donate <b>${money(total())}</b>${gift.monthly ? ' a month' : ''}` : 'Donate';
    }
    f.addEventListener('change', e => {
      if (e.target.name === 'freq') gift.monthly = e.target.value === 'monthly';
      if (e.target.name === 'amt') { gift.amount = +e.target.value; other.value = ''; mark(other, ''); }
      if (e.target.name === 'fee') gift.fee = fee.checked;
      paint();
    });
    other.addEventListener('input', () => {
      other.value = other.value.replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1').replace(/(\.\d\d)\d+$/, '$1');
      f.querySelectorAll('[name=amt]').forEach(r => r.checked = false);
      gift.amount = +other.value || 0;
      if (other.getAttribute('aria-invalid') === 'true' && gift.amount >= 1) mark(other, '');
      paint();
    });
    const NOTES = { first: 'Add your first name for the receipt.', email: 'Add an email address for your receipt.' };
    function check(i) {
      const bad = !i.value.trim() ? NOTES[i.name] : i.type === 'email' && !i.validity.valid ? 'That email address looks incomplete.' : '';
      mark(i, bad); return !bad;
    }
    [f.first, f.email].forEach(i => {
      i.addEventListener('blur', () => { if (i.value || i.getAttribute('aria-invalid')) check(i); });
      i.addEventListener('input', () => { if (i.getAttribute('aria-invalid') === 'true') check(i); });
    });
    f.addEventListener('submit', e => {
      e.preventDefault();
      const bad = [];
      if (!(gift.amount >= 1)) { mark(other, 'Choose an amount, or enter one of $1 or more.'); bad.push(other); }
      [f.first, f.email].forEach(i => { if (!check(i)) bad.push(i); });
      if (bad.length) { bad[0].focus(); return; }
      gift.first = f.first.value.trim(); gift.email = f.email.value.trim(); gift.total = total();
      show('done');
    });
    paint();
    return f;
  }
  function mark(i, bad) {
    const id = 'dn-' + i.name + '-note', box = i.closest('label'); let el = document.getElementById(id);
    i.setAttribute('aria-invalid', bad ? 'true' : 'false');
    if (!bad) { el && el.remove(); i.removeAttribute('aria-describedby'); return; }
    if (!el) { el = document.createElement('small'); el.className = 'err'; el.id = id; box.append(el); i.setAttribute('aria-describedby', id); }
    el.textContent = nb(bad);
  }

  function doneStep() {
    const d = document.createElement('div'); d.className = 'dn-done'; d.setAttribute('role', 'status');
    d.innerHTML = `<div class="mark">${HEART}</div><p></p><div class="row"><button class="main" type="button">Done</button><button type="button">Give to another fund</button></div>`;
    d.querySelector('p').innerHTML = nb(`Thank you, <b></b>. Your gift of <b>${money(gift.total)}${gift.monthly ? ' a month' : ''}</b> to ${fund.name} is on its way, and your receipt will go to <b></b>.`);
    const bs = d.querySelectorAll('p b'); bs[0].textContent = gift.first; bs[2].textContent = gift.email;
    const [ok, again] = d.querySelectorAll('button');
    ok.addEventListener('click', close);
    again.addEventListener('click', () => show('list', true));
    return d;
  }

  function open(id) {
    if (!dlg) build();
    const f = FUNDS.find(x => x.id === id);
    if (f) fund = f;
    show(f ? 'give' : 'list');
    dlg.classList.remove('closing');
    document.documentElement.classList.add('dn-open');
    dlg.showModal();
    dlg.querySelector('.dn-title').focus({ preventScroll: true });
  }
  function close() {
    if (!dlg.open || dlg.classList.contains('closing')) return;
    const end = () => { dlg.classList.remove('closing'); dlg.close(); document.documentElement.classList.remove('dn-open'); };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return end();
    dlg.classList.add('closing');
    setTimeout(end, 200);
  }

  document.addEventListener('click', e => {
    const a = e.target.closest('a[href="#give"], a[href$="#give"], [data-donate]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    let id = a.dataset.fund;
    const panel = !id && a.closest('.panel');                                            // a radio panel's heart: that station
    if (panel) { const n = panel.querySelector('[data-name]'); const f = n && FUNDS.find(x => x.name === n.textContent.trim()); id = f && f.id; }
    open(id);
  });
  window.cnvDonate = open;
  if (location.hash === '#give') addEventListener('load', () => open());               // a shared link to #give opens it
})();
