/**
 * The site's top menu bar: an edge-to-edge frosted-glass strip in the WAJIBU greens and gold.
 * Each public page also loads the older pill-shaped navbar styles from /global.css, and those use !important,
 * so this block is loaded once in the root layout and uses extra-specific selectors (html body :is(#navbar, #nb)) with
 * !important of its own to win over all of them.
 *
 * On hover the bar "pops" where it is: it grows a little taller, the glass thickens, and a deep shadow with a soft
 * gold glow appears beneath it, so it seems to lift off the page toward you.
 */
export const NAV_GLASS = `
/* Phones zoom the whole page when a field with text under 16px is tapped. */
@media (max-width: 768px) { html body input:not([type="checkbox"]):not([type="radio"]), html body select, html body textarea { font-size: 16px !important; } }
html body :is(#navbar, #nb),
html body :is(#navbar, #nb).scrolled {
  top: 0 !important;
  left: 0 !important;
  right: 0 !important;
  transform: none !important;
  width: 100% !important;
  max-width: none !important;
  height: 68px !important;
  border-radius: 0 !important;
  padding: 0 clamp(16px, 3vw, 48px) !important;
  background: linear-gradient(180deg, rgba(14,74,50,.58) 0%, rgba(7,43,30,.42) 100%) !important;
  -webkit-backdrop-filter: blur(22px) saturate(165%) !important;
  backdrop-filter: blur(22px) saturate(165%) !important;
  border: 0 !important;
  border-bottom: 1px solid rgba(229,196,106,.30) !important;
  box-shadow: 0 6px 28px rgba(0,0,0,.22), inset 0 1px 0 rgba(255,255,255,.16), inset 0 -1px 0 rgba(229,196,106,.08) !important;
  transition: height .5s cubic-bezier(.16,1,.3,1), background .5s cubic-bezier(.16,1,.3,1), box-shadow .5s cubic-bezier(.16,1,.3,1), backdrop-filter .5s cubic-bezier(.16,1,.3,1), border-color .5s cubic-bezier(.16,1,.3,1) !important;
}
html body :is(#navbar, #nb).scrolled {
  background: linear-gradient(180deg, rgba(10,61,42,.74) 0%, rgba(7,43,30,.6) 100%) !important;
}
html body :is(#navbar, #nb):hover,
html body :is(#navbar, #nb).scrolled:hover {
  height: 76px !important;
  background: linear-gradient(180deg, rgba(16,84,57,.82) 0%, rgba(8,48,33,.72) 100%) !important;
  -webkit-backdrop-filter: blur(30px) saturate(190%) !important;
  backdrop-filter: blur(30px) saturate(190%) !important;
  border-bottom-color: rgba(240,212,138,.6) !important;
  box-shadow: 0 22px 48px -8px rgba(0,0,0,.5), 0 14px 40px -12px rgba(212,160,23,.38), inset 0 1px 0 rgba(255,255,255,.28), inset 0 -1px 0 rgba(240,212,138,.18) !important;
}
html body :is(#navbar, #nb) :is(.nav-inner, .ni) { max-width: 1480px; margin: 0 auto; }
html body :is(#navbar, #nb) :is(.nav-menu, .nm) a { text-shadow: 0 1px 10px rgba(0,0,0,.45); }
html body :is(#navbar, #nb) :is(.nav-menu, .nm) a:hover { color: #f0d48a; }
/* one shared size for the logo, menu links and button, whichever markup a page uses */
html body :is(#navbar, #nb) :is(.logo-ring-wrap, .nav-logo-wrap, .logo-img, .nav-logo-img) { width: 50px !important; height: 50px !important; }
html body :is(#navbar, #nb) :is(.nav-menu, .nm) a { font-size: 12px !important; letter-spacing: 1.1px !important; padding: 9px 15px !important; font-weight: 500 !important; }
html body :is(#navbar, #nb) :is(.nav-cta, .nc) { font-size: 12px !important; letter-spacing: .8px !important; font-weight: 600 !important; padding: 11px 22px !important; gap: 8px !important; white-space: nowrap; }
@media (max-width: 1024px) {
  html body :is(#navbar, #nb), html body :is(#navbar, #nb).scrolled { height: 62px !important; padding: 0 14px !important; }
  html body :is(#navbar, #nb):hover, html body :is(#navbar, #nb).scrolled:hover { height: 62px !important; }
}
@media (prefers-reduced-motion: reduce) {
  html body :is(#navbar, #nb), html body :is(#navbar, #nb).scrolled { transition: none !important; }
}
`;
