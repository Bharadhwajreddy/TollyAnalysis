/** Session flag: the opening has been shown (or skipped) in this browser session. */
export const INTRO_KEY = "ta-intro-seen";

/** How long the clapperboard plays before the overlay fades (ms). Matches the intro-out delay + duration in globals.css. */
export const INTRO_MS = 2300;

/**
 * Runs before first paint (inlined in the layout) and decides whether the opening plays: only on a fresh landing on
 * the home page itself (no #section or ?duel= link), once per browser session, and never for reduced motion.
 * html[data-intro] is "play" or "skip"; the CSS hides the overlay on "skip", so it never flashes. A click, tap, key
 * or scroll before the page's scripts have woken up skips it too (the CSS alone hides it). Space, Page Down, arrows,
 * Home and End only skip while it plays: they never also scroll the page.
 * The opening is the clapperboard alone: it claps, the faces burst out, and the overlay fades to the page as laid out.
 */
/** Keys that would scroll the page: while the opening plays they only skip it (the page stays at the top). */
export const SCROLL_KEYS = [" ", "Spacebar", "PageDown", "PageUp", "ArrowDown", "ArrowUp", "End", "Home"];
export const INTRO_GUARD = `try{var d=document.documentElement;d.dataset.intro=location.pathname!=="/"||location.hash||location.search||sessionStorage.getItem("${INTRO_KEY}")||matchMedia("(prefers-reduced-motion: reduce)").matches?"skip":"play";if(d.dataset.intro==="play"){var K=${JSON.stringify(SCROLL_KEYS)};var k=function(e){if(d.dataset.intro!=="play")return;if(e.type==="keydown"&&K.indexOf(e.key)>=0&&!e.defaultPrevented)e.preventDefault();d.dataset.intro="skip";try{sessionStorage.setItem("${INTRO_KEY}","1")}catch(x){}};addEventListener("keydown",k,{capture:true});["pointerdown","wheel","touchmove"].forEach(function(t){addEventListener(t,k,{capture:true,passive:true})})}}catch(e){document.documentElement.dataset.intro="skip"}`;
