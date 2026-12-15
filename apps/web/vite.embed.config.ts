import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

/** Replaces the single JS chunk by one HTML file that contains it (no network, no CORS on file://). */
function singleHtml(): Plugin {
  return {
    name: 'tatamap-single-html',
    enforce: 'post',
    generateBundle(_, bundle) {
      const chunks = Object.values(bundle).filter((f) => f.type === 'chunk');
      const [chunk] = chunks;
      if (!chunk || chunks.length !== 1) this.error(`expected one chunk, got ${chunks.length}`);
      for (const name of Object.keys(bundle)) delete bundle[name];
      const js = chunk.code.replaceAll('</script', '<\\/script');
      this.emitFile({
        type: 'asset',
        fileName: 'viewer.html',
        source: `<!doctype html>
<html lang="fr"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<style>html,body,#root{margin:0;height:100%;overflow:hidden;background:transparent;touch-action:none}</style>
</head><body><div id="root"></div><script>${js}</script></body></html>`,
      });
    },
  };
}

// Mobile prototype B: `pnpm --filter @tatamap/mobile build:viewer`.
export default defineConfig({
  plugins: [react(), singleHtml()],
  publicDir: false,
  assetsInclude: ['**/*.glb'],
  define: { 'process.env.NODE_ENV': '"production"' },
  build: {
    outDir: '../mobile/assets/generated',
    // One file, overwritten in place: a running Metro must never see it missing.
    emptyOutDir: false,
    chunkSizeWarningLimit: 4000,
    lib: { entry: 'src/features/dev/embed.tsx', formats: ['iife'], name: 'TatamapEmbed' },
  },
});
