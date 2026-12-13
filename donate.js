/* Donate: one pop-up for every Donate link on the page (any link to #give, or anything with data-donate).
   Step one lists the six funds the ministry gives to, as on the current Give page; choosing one slides to the gift form
   for that fund, with a way back. A link can open straight to a fund with data-fund="clr|ccr|bc|preservation|ron|general";
   a radio panel's heart opens to that station. Legal and tax notes sit at the bottom of every step.
   A prototype: nothing is charged. In the live site the Donate button hands off to the payment provider (Stripe or Givebutter).
   Plain script (no modules), so the page still works opened straight from disk. */
(() => {
  const FUNDS = [
    { id: 'clr', mark: 'logo', src: 'assets/stations/christian-life-radio.png', name: 'Christian Life Radio', desc: 'Five decades of light and easy Christian favorites, with inspirational messages along the way.' },
    { id: 'ccr', mark: 'logo', src: 'assets/stations/cape-christian-radio.png', name: 'Cape Christian Radio', desc: 'Hope and encouragement through contemporary Christian music, praise and worship.' },
    { id: 'bc', mark: 'logo', src: 'assets/stations/beyond-country.png', name: 'Beyond Country', desc: 'Inspirational Christian country, bluegrass and Southern gospel from the last fifty years.' },
    { id: 'preservation', mark: 'disc', name: 'Christian Music Preservation', desc: 'Help digitize, protect and share a million Christian songs before they are lost.' },
    { id: 'ron', mark: 'face', src: 'assets/team/ron-maxwell.jpg', name: 'Ron Maxwell, Radio Missionary', desc: 'Support Ron’s mission work across the three stations and the preservation project.' },
    { id: 'general', mark: 'globe', src: 'assets/community-net-vision.png', name: 'Community Net Vision', desc: 'The general fund: your gift goes where the need is greatest, including music licensing.' }
  ];
  const AMOUNTS = [10, 25, 50, 100, 250, 1000];
  const FEE = a => Math.round((a * .029 + .3) * 100) / 100;                       // the card fee the current form estimates (2.9% + 30¢)
  const money = a => '$' + (a % 1 ? a.toFixed(2) : a.toLocaleString('en-US'));
  const nb = t => t.replace(/ (\S+)$/, ' $1');                              // no widows in text made here

  // the record, as in the pile at the foot of the home page
  const DISC = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#242222"/><g fill="none" stroke="#fff" stroke-opacity=".16" stroke-width=".45"><circle cx="12" cy="12" r="10.4"/><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="7.6"/><circle cx="12" cy="12" r="6.2"/></g><path d="M5.2 6.4A9.4 9.4 0 0 1 9.4 3" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width=".9" stroke-linecap="round"/><circle cx="12" cy="12" r="4" fill="#e0283f"/><circle cx="12" cy="12" r=".95" fill="#f8f7f5"/></svg>';
  // a soft six-petal flower (the volunteer page's), for Ron's photo
  const BLOOM = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><clipPath id="dn-bloom" clipPathUnits="objectBoundingBox"><path d="M0.9612 0.5000L0.9620 0.5194L0.9644 0.5390L0.9683 0.5592L0.9709 0.5796L0.9719 0.6003L0.9715 0.6211L0.9696 0.6418L0.9662 0.6624L0.9614 0.6827L0.9550 0.7026L0.9473 0.7220L0.9382 0.7409L0.9277 0.7590L0.9159 0.7763L0.9030 0.7928L0.8889 0.8082L0.8737 0.8226L0.8576 0.8358L0.8406 0.8478L0.8228 0.8585L0.8044 0.8680L0.7854 0.8760L0.7660 0.8827L0.7478 0.8904L0.7306 0.8994L0.7142 0.9098L0.6984 0.9217L0.6829 0.9352L0.6665 0.9476L0.6491 0.9589L0.6309 0.9689L0.6120 0.9776L0.5925 0.9849L0.5725 0.9909L0.5521 0.9954L0.5314 0.9984L0.5105 0.9999L0.4895 0.9999L0.4686 0.9984L0.4479 0.9954L0.4275 0.9909L0.4075 0.9849L0.3880 0.9776L0.3691 0.9689L0.3509 0.9589L0.3335 0.9476L0.3171 0.9352L0.3016 0.9217L0.2858 0.9098L0.2694 0.8994L0.2522 0.8904L0.2340 0.8827L0.2146 0.8760L0.1956 0.8680L0.1772 0.8585L0.1594 0.8478L0.1424 0.8358L0.1263 0.8226L0.1111 0.8082L0.0970 0.7928L0.0841 0.7763L0.0723 0.7590L0.0618 0.7409L0.0527 0.7220L0.0450 0.7026L0.0386 0.6827L0.0338 0.6624L0.0304 0.6418L0.0285 0.6211L0.0281 0.6003L0.0291 0.5796L0.0317 0.5592L0.0356 0.5390L0.0380 0.5194L0.0388 0.5000L0.0380 0.4806L0.0356 0.4610L0.0317 0.4408L0.0291 0.4204L0.0281 0.3997L0.0285 0.3789L0.0304 0.3582L0.0338 0.3376L0.0386 0.3173L0.0450 0.2974L0.0527 0.2780L0.0618 0.2591L0.0723 0.2410L0.0841 0.2237L0.0970 0.2072L0.1111 0.1918L0.1263 0.1774L0.1424 0.1642L0.1594 0.1522L0.1772 0.1415L0.1956 0.1320L0.2146 0.1240L0.2340 0.1173L0.2522 0.1096L0.2694 0.1006L0.2858 0.0902L0.3016 0.0783L0.3171 0.0648L0.3335 0.0524L0.3509 0.0411L0.3691 0.0311L0.3880 0.0224L0.4075 0.0151L0.4275 0.0091L0.4479 0.0046L0.4686 0.0016L0.4895 0.0001L0.5105 0.0001L0.5314 0.0016L0.5521 0.0046L0.5725 0.0091L0.5925 0.0151L0.6120 0.0224L0.6309 0.0311L0.6491 0.0411L0.6665 0.0524L0.6829 0.0648L0.6984 0.0783L0.7142 0.0902L0.7306 0.1006L0.7478 0.1096L0.7660 0.1173L0.7854 0.1240L0.8044 0.1320L0.8228 0.1415L0.8406 0.1522L0.8576 0.1642L0.8737 0.1774L0.8889 0.1918L0.9030 0.2072L0.9159 0.2237L0.9277 0.2410L0.9382 0.2591L0.9473 0.2780L0.9550 0.2974L0.9614 0.3173L0.9662 0.3376L0.9696 0.3582L0.9715 0.3789L0.9719 0.3997L0.9709 0.4204L0.9683 0.4408L0.9644 0.4610L0.9620 0.4806Z"/></clipPath></defs></svg>';
  const badge = f => f.mark === 'disc' ? `<span class="mark mk-disc">${DISC}</span>` : `<span class="mark mk-${f.mark}"><img src="${f.src}" alt="" decoding="async"></span>`;
  const ARROW = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 16h21M18 8l8 8-8 8"/></svg>';
  const BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
  const CLOSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  // bank icon: UIX Icons Sharp by MD Rakib Shekh, see github.com/mdrakibshekh/uix-icons/blob/main/LICENSE
  const BANK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linecap="square" stroke-miterlimit="3.5" stroke-width="1.5" d="m3 8.5l9-5l9 5ZM6 11v7m4-7v7m4-7v7m4-7v7M3.5 20.5h17"/></svg>';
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
  .dn-title .to { color: var(--mute); font-weight: 600; }
  .dn-title .to.set { color: inherit; font-weight: inherit; }
  .dn-round { flex: none; display: grid; place-items: center; width: 40px; height: 40px; padding: 0; border: 0; border-radius: 50%; background: var(--band); cursor: pointer; transition: background-color .2s ease, transform .1s ease-out; }
  .dn-round svg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
  .dn-round:active { transform: scale(.94); }
  .dn-back[hidden] { display: none; }

  /* the body scrolls on its own when the window is short; its height eases between steps */
  .dn-body { flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 2px 28px 24px; }
  .dn-body.sizing { overflow: hidden; transition: height .32s cubic-bezier(.2, .8, .2, 1); }
  .dn-step { animation: dn-next .32s cubic-bezier(.2, .8, .2, 1); }
  .dn-step.back { animation-name: dn-prev; }
  @keyframes dn-next { from { opacity: 0; transform: translateX(28px); } }
  @keyframes dn-prev { from { opacity: 0; transform: translateX(-28px); } }

  /* step one: the funds, full width. The name and a line about it on the left, a big arrow on the right */
  .dn-list { margin: 0; padding: 0; list-style: none; border-top: 1px solid var(--rule); }
  .dn-list li { border-bottom: 1px solid var(--rule); }
  .dn-opt { display: flex; align-items: center; gap: 16px; width: 100%; padding: 16px 2px 16px 0; border: 0; background: none; text-align: left; cursor: pointer; }
  .dn-opt:focus-visible { outline-offset: -2px; border-radius: 12px; }
  .dn-opt:active .txt, .dn-opt:active .mark { transform: scale(.985); }
  .dn-opt .txt, .dn-opt .mark { transition: transform .1s ease-out; }
  /* each fund's mark: the stations' logos on white tiles, the record, Ron in the flower, the ministry's globe */
  .dn-opt .mark { flex: none; display: block; width: 48px; height: 48px; }
  .dn-opt .mark img { display: block; width: 100%; height: 100%; object-fit: cover; }
  .dn-opt .mark svg { width: 100%; height: 100%; }
  .dn-opt .mk-logo, .dn-opt .mk-globe { overflow: hidden; border-radius: 13px; background: #fff; box-shadow: inset 0 0 0 1px rgba(36, 34, 34, .1); }
  .dn-opt .mk-logo img { mix-blend-mode: multiply; }                                  /* the logos' white squares melt into the tile */
  .dn-opt .mk-globe img { width: 76%; height: 76%; margin: 12%; object-fit: cover; object-position: 0 50%; }
  .dn-opt .mk-face img { clip-path: url(#dn-bloom); }
  .dn-opt .txt { flex: 1; min-width: 0; }
  .dn-opt b { display: block; font-size: 1.0625rem; font-weight: 600; line-height: 1.3; letter-spacing: -.015em; }
  .dn-opt small { display: block; margin-top: 3px; font-size: .875rem; line-height: 1.4; color: #5d5b5a; text-wrap: pretty; }
  .dn-opt > svg { flex: none; width: 32px; height: 32px; fill: none; stroke: currentColor; stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round; transition: transform .25s cubic-bezier(.2, .8, .2, 1); }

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
  .dn-amts span { display: grid; place-items: center; height: 56px; border-radius: 16px; box-shadow: inset 0 0 0 1px rgba(36, 34, 34, .18); font-size: 1.125rem; font-weight: 600; letter-spacing: -.02em; font-variant-numeric: tabular-nums; transition: background-color .2s ease, color .2s ease, box-shadow .2s ease; }
  .dn-amts input:checked + span { background: var(--ink); color: #fff; box-shadow: none; }
  .dn-amts input:focus-visible + span { outline: 2px solid var(--ink); outline-offset: 2px; }
  .dn-other { position: relative; grid-column: 1 / -1; display: block; }
  .dn-other input { display: block; width: 100%; height: 56px; margin: 0; padding: 0 18px 0 34px; border: 0; border-radius: 16px; background: rgba(36, 34, 34, .05); font: inherit; font-size: 1.125rem; font-weight: 600; letter-spacing: -.02em; color: var(--ink); outline: none; transition: background-color .2s ease, box-shadow .2s ease; }
  .dn-other input::placeholder { color: var(--mute); font-weight: 500; letter-spacing: -.01em; }
  .dn-other::before { content: "$"; position: absolute; left: 18px; top: 28px; transform: translateY(-50%); font-size: 1.125rem; font-weight: 600; color: var(--mute); pointer-events: none; }
  .dn-other input:focus { background: rgba(36, 34, 34, .035); box-shadow: inset 0 0 0 1.5px var(--ink); }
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

  .dn-go { display: flex; align-items: center; justify-content: center; gap: 8px; width: 100%; height: 56px; margin-top: 2px; border: 0; border-radius: 999px; background: var(--ink); color: #fff !important; font-size: 1rem !important; font-weight: 600; letter-spacing: -.01em; cursor: pointer; transition: transform .1s ease-out, opacity .2s ease; }
  .dn-go:active { transform: scale(.98); }
  .dn-go svg { width: 18px; height: 18px; fill: #e0283f; }
  .dn-go .sum { font-variant-numeric: tabular-nums; }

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
  .dn-legal { flex: none; display: flex; flex-direction: column; align-items: flex-start; gap: 10px; padding: 16px 28px 22px; border-top: 1px solid var(--rule); color: var(--mute); }
  .dn-legal svg { flex: none; width: 24px; height: 24px; }       /* a bank: the ministry as a registered charity */
  .dn-legal p { margin: 0; font-size: .75rem; line-height: 1.5; text-wrap: pretty; }
  .dn-legal b { font-weight: 600; }

  @media (hover: hover) {
    .dn-round:hover { background: #dcdcd9; }
    .dn-opt:hover > svg { transform: translateX(4px); }
    .dn-opt:hover b { text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: .2em; text-decoration-color: rgba(36, 34, 34, .35); }
    .dn-amts label:hover input:not(:checked) + span { background: var(--band); }
    .dn-other input:hover:not(:focus) { background: rgba(36, 34, 34, .07); }
    .dn-go:hover { opacity: .88; }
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
    .dn-opt { gap: 14px; padding: 14px 0; }
    .dn-opt .mark { width: 44px; height: 44px; }
    .dn-opt > svg { width: 28px; height: 28px; }
    .dn-who { grid-template-columns: 1fr; }
    .dn-legal { padding: 14px 20px calc(18px + env(safe-area-inset-bottom)); }
    /* the whole sheet scrolls, the fine print last, with the title held at the top */
    .dn[open] { display: block; overflow-y: auto; overscroll-behavior: contain; }
    .dn-head { position: sticky; top: 0; z-index: 1; background: var(--paper); }
    .dn-body { overflow: visible; }
  }
  @media (prefers-reduced-motion: reduce) {
    .dn[open], .dn::backdrop, .dn.closing, .dn.closing::backdrop, .dn-step { animation: none; }
    .dn-body.sizing, .dn-freq::before, .dn-opt > svg, .dn-opt .txt, .dn-opt .mark, .dn-f > span { transition: none; }
  }`;

  const LEGAL = 'Community Net Vision, Inc. is a <b>501(c)(3)</b> not-for-profit ministry. Gifts are tax-deductible to the extent allowed by U.S. federal and state tax laws, and a receipt is emailed for your records. Payments are processed securely by Stripe; we never see or store your card number. Prefer to give by check? Make it payable to Community Net Vision, Inc. and mail it to P.O. Box 222, Hernando, Florida 34441.';

  let dlg, title, back, body, fund, step = 'list';

  function build() {
    const style = document.createElement('style'); style.textContent = css; document.head.append(style);
    dlg = document.createElement('dialog'); dlg.className = 'dn'; dlg.setAttribute('aria-labelledby', 'dn-title');
    dlg.innerHTML = `${BLOOM}<div class="dn-head">
        <button class="dn-round dn-back" type="button" aria-label="Back to all funds" hidden>${BACK}</button>
        <h2 class="dn-title" id="dn-title" tabindex="-1">Donate to <span class="to">…</span></h2>
        <button class="dn-round dn-close" type="button" aria-label="Close">${CLOSE}</button>
      </div>
      <div class="dn-body"></div>
      <div class="dn-legal">${BANK}<p>${nb(LEGAL)}</p></div>`;
    document.body.append(dlg);
    title = dlg.querySelector('.dn-title .to'); back = dlg.querySelector('.dn-back'); body = dlg.querySelector('.dn-body');
    back.addEventListener('click', () => show('list', true));
    dlg.querySelector('.dn-close').addEventListener('click', close);
    dlg.addEventListener('cancel', e => { e.preventDefault(); close(); });                 // Esc: close with the same easing
    dlg.addEventListener('click', e => { if (e.target === dlg) close(); });                 // a click on the dimmed page around it
  }

  /* moves to a step, easing the body's height from the old step to the new one */
  function show(name, backwards) {
    const from = body.offsetHeight; step = name;
    body.classList.remove('sizing'); body.style.height = '';
    body.innerHTML = '';
    const el = name === 'list' ? listStep() : name === 'give' ? giveStep() : doneStep();
    el.classList.add('dn-step'); if (backwards) el.classList.add('back');
    body.append(el); body.scrollTop = 0;
    back.hidden = name !== 'give';
    title.textContent = name === 'list' ? '…' : fund.name; title.classList.toggle('set', name !== 'list');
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
      li.innerHTML = `<button class="dn-opt" type="button">${badge(f)}<span class="txt"><b></b><small></small></span>${ARROW}</button>`;
      li.querySelector('b').textContent = f.name; li.querySelector('small').textContent = nb(f.desc);
      li.firstChild.addEventListener('click', () => { fund = f; show('give'); });
      ul.append(li);
    });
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
      <button class="dn-go" type="submit">${HEART}<span class="sum"></span></button>`;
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
      sum.textContent = a ? `Donate ${money(total())}${gift.monthly ? ' a month' : ''}` : 'Donate';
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
