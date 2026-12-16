// Offline support for the installed app (public/sw.js). Production builds
// only, so the dev server never serves stale files from a cache.
export function registerServiceWorker() {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  // Wait for load so the worker's precache doesn't compete with first paint.
  window.addEventListener("load", () => {
    // The app works without it (e.g. private mode), so a failure is not an error.
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {});
  });
}
