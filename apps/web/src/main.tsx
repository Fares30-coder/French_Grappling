import { z } from 'zod';
// Static import: the stylesheet is linked from index.html, so the prerendered text is styled from
// the first paint instead of showing as raw HTML until the app's chunk loads.
import './index.css';

// Zod 4 probes `new Function('')` when the first schema is built: under a strict CSP the probe is
// blocked and reported as a violation even though Zod survives it. `jitless` skips the probe, but
// only if it is set before any schema exists, hence the dynamic import of the app.
z.config({ jitless: true });
await import('./bootstrap');
