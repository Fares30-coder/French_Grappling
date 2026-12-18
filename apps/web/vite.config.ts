import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

const apiProxy = {
  '/api': process.env.API_PROXY_TARGET ?? 'http://127.0.0.1:3000',
  // VITE_DATA_SOURCE=static DATA_PROXY_TARGET=https://tatamap.fr: front only, no API or database.
  ...(process.env.DATA_PROXY_TARGET
    ? { '/data': { target: process.env.DATA_PROXY_TARGET, changeOrigin: true } }
    : {}),
};

/**
 * When VITE_ADSENSE_CLIENT is set at build time: emits `ads.txt` (required by AdSense) and its twin
 * `app-ads.txt` (required by AdMob for the mobile app, same publisher account), and adds the
 * `google-adsense-account` meta tag, which lets Google verify the site even though the AdSense
 * script itself only loads with the first ad shown (wide screens, slot configured).
 */
function adsense(): Plugin {
  let client: string | undefined;
  return {
    name: 'tatamap-ads-txt',
    apply: 'build',
    configResolved(config) {
      client = config.env.VITE_ADSENSE_CLIENT;
    },
    transformIndexHtml() {
      if (!client) return;
      return [
        {
          tag: 'meta',
          attrs: { name: 'google-adsense-account', content: client },
          injectTo: 'head',
        },
      ];
    },
    generateBundle() {
      if (!client) return;
      const publisher = client.replace(/^ca-/, '');
      const source = `google.com, ${publisher}, DIRECT, f08c47fec0942fa0\n`;
      for (const fileName of ['ads.txt', 'app-ads.txt']) {
        this.emitFile({ type: 'asset', fileName, source });
      }
    },
  };
}

export default defineConfig(({ command }) => ({
  plugins: [react(), tailwindcss(), adsense()],
  // Build only: every generated <script>/<link> carries this fixed value in its nonce attribute; the
  // Cloudflare Worker (edge/worker.ts) replaces it with a fresh nonce per response (ADR 0006 D5).
  html: command === 'build' ? { cspNonce: '__CSP_NONCE__' } : {},
  build: {
    // Small assets (the woff2 subsets) stay files: a data: font would need `data:` in font-src.
    assetsInlineLimit: 0,
    // The 3D chunk (three.js, ~940 kB) is lazy-loaded by the pages that show 3D; the entry
    // stays ~250 kB. Warn only above that known size.
    chunkSizeWarningLimit: 1000,
  },
  server: {
    // Same-origin calls to the API in dev: no CORS needed in phase 1.
    proxy: apiProxy,
  },
  // `vite preview` serves the production build with the same proxy.
  preview: { proxy: apiProxy },
}));
