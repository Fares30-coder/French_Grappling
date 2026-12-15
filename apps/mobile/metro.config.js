// Prototype A: the web viewer (apps/web/src/features/viewer) runs as is on React Three Fiber native.
const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// The body model is bundled with the app (offline).
config.resolver.assetExts.push('glb');

// Same imports as the web viewer, resolved to the native builds.
const NATIVE = {
  '@react-three/fiber': '@react-three/fiber/native',
  '@react-three/drei': '@react-three/drei/native',
};
// One copy of three, the ES module build: R3F native requires the CommonJS build, which calls
// process.emitWarning (missing in React Native) and would duplicate three next to the viewer's.
const THREE_MODULE = require.resolve('three').replace(/three\.cjs$/, 'three.module.js');
// The viewer files live in apps/web, whose dependencies are other pnpm instances (React 19.3.1
// there): resolve the shared runtime from apps/mobile so there is one React and one R3F.
const SINGLETONS = /^(react|react-native|@react-three\/(fiber|drei))(\/|$)/;
const FROM_MOBILE = path.join(__dirname, 'index.ts');
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'three') return { type: 'sourceFile', filePath: THREE_MODULE };
  const name = NATIVE[moduleName] ?? moduleName;
  const from = SINGLETONS.test(name) ? { ...context, originModulePath: FROM_MOBILE } : context;
  return context.resolveRequest(from, name, platform);
};

module.exports = config;
