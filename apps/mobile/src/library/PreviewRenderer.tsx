import type { TechniqueListItem } from '@tatamap/shared';
import { useAssets } from 'expo-asset';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import type { EmbedMessage } from '../../../web/src/features/dev/embed-protocol';
import { useCatalog } from '../data/catalog';
import { savePreview, skipPreview, useNextPreview } from './previews';

/** Drawing one takes well under a second; the first one also loads the page and the bodies. */
const TIMEOUT_MS = 20_000;
const NONE: TechniqueListItem[] = [];

/** Draws the missing previews one at a time, behind the app, then goes away. */
export function PreviewRenderer() {
  const next = useNextPreview(useCatalog().techniques ?? NONE);
  return next ? <Page technique={next} /> : null;
}

function Page({ technique }: { technique: TechniqueListItem }) {
  const [assets] = useAssets([require('../../assets/generated/viewer.html')]);
  const webView = useRef<WebView<object>>(null);
  const [ready, setReady] = useState(false);
  const uri = assets?.[0]?.localUri;

  useEffect(() => {
    if (!ready) return;
    const { slug, preview } = technique;
    webView.current?.injectJavaScript(
      `window.tatamap.snapshot(${JSON.stringify(slug)}, ${JSON.stringify(preview)}); true;`,
    );
  }, [ready, technique]);
  useEffect(() => {
    const timer = setTimeout(() => skipPreview(technique), TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [technique]);

  if (!uri) return null;
  return (
    <View
      style={styles.hidden}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <WebView<object>
        ref={webView}
        source={{ uri }}
        originWhitelist={['file://*']}
        allowFileAccess
        style={{ backgroundColor: 'transparent' }}
        onContentProcessDidTerminate={() => {
          setReady(false);
          webView.current?.reload();
        }}
        onMessage={(e) => {
          const message = JSON.parse(e.nativeEvent.data) as EmbedMessage;
          if (message.type === 'ready') setReady(true);
          else if (message.type === 'snapshot' && message.key === technique.slug)
            savePreview(technique, message.url);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // On screen, if only for a pixel: a page that is not displayed stops drawing.
  hidden: { position: 'absolute', top: 0, left: 0, width: 1, height: 1, pointerEvents: 'none' },
});
