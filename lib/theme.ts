/** Where a chosen theme is remembered on this device ("light" or "dark"; no entry means "follow the system"). */
export const THEME_KEY = "ta-theme";

/**
 * Runs before first paint (inlined in the layout) so a saved theme never flashes. It lives here, not in the
 * theme toggle's "use client" module: a string exported from a client module reaches the server as a client
 * reference, not as the string, and the inline script would be broken.
 */
export const THEME_GUARD = `try{var t=localStorage.getItem("${THEME_KEY}");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;
