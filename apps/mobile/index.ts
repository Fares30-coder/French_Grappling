import { registerRootComponent } from 'expo';
import { Asset } from 'expo-asset';
import { type ComponentType, createElement, useEffect, useState } from 'react';
import { FileLoader } from 'three';

// The web viewer loads '/models/fighter.v3.glb' (site path): point it at the bundled asset, as a
// local file. R3F native replaces FileLoader.load (reads local files, ignores the loading manager's
// URL modifier), so the redirect wraps its version. The viewer module preloads the model when it
// is evaluated, so App is required only once the file is ready.
const bodyModel = Asset.fromModule(require('../web/public/models/fighter.v3.glb'));

function Root() {
  const [App, setApp] = useState<ComponentType | null>(null);
  useEffect(() => {
    bodyModel.downloadAsync().then((asset) => {
      const uri = asset.localUri ?? asset.uri;
      require('@react-three/fiber/native'); // installs R3F's FileLoader polyfill first
      const load = FileLoader.prototype.load;
      FileLoader.prototype.load = function (url, ...rest) {
        return load.call(this, url === '/models/fighter.v3.glb' ? uri : url, ...rest);
      };
      setApp(() => require('./App').default);
    });
  }, []);
  return App ? createElement(App) : null;
}

registerRootComponent(Root);
