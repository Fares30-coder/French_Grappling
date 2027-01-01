// The mobile app on the stores, shared by the site and its static prerender.

/** Also in apps/web/index.html (Safari's Smart App Banner), checked by app-store.test.ts. */
export const APP_STORE_ID = '6849978541';
/** No country in the URL: Apple opens the visitor's own store. */
export const APP_STORE_URL = `https://apps.apple.com/app/id${APP_STORE_ID}`;
export const APP_STORE_LABEL = "Télécharger sur l'App Store";
