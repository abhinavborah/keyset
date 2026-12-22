// Runs in <head> while the HTML is parsed, so the first paint already has the right theme.
// Stored value: "light" or "dark". Anything else (or no storage) means System.
// The landing page ("/") is always light, whatever the stored mode.
export const THEME_KEY = "theme"
export type ThemeMode = "system" | "light" | "dark"

export const themeScript = `(function(){var d=document.documentElement,m=matchMedia("(prefers-color-scheme: dark)");function a(){var t;try{t=localStorage.getItem("${THEME_KEY}")}catch(e){}var k=t==="light"||t==="dark"?t:"system",x=location.pathname!=="/"&&(k==="dark"||(k==="system"&&m.matches));d.classList.toggle("dark",x);d.style.colorScheme=x?"dark":"light";d.dataset.theme=k}a();m.addEventListener("change",a);addEventListener("storage",a);window.__applyTheme=a})()`
