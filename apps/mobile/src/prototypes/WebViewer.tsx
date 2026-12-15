import { useAssets } from 'expo-asset';
import { useCallback, useEffect, useRef, useState } from 'react';
import { WebView } from 'react-native-webview';
import type { EmbedMessage, EmbedState } from '../../../web/src/features/dev/embed-protocol';
import type { PrototypeProps } from './types';

/** Prototype B: the web viewer in a WebView, loaded from one offline HTML file (`build:viewer`). */
export function WebViewer({
  maxDpr,
  steps,
  stepIndex,
  playing,
  onStepChange,
  onFirstFrame,
  onSample,
  onError,
}: PrototypeProps & { maxDpr: number }) {
  const [assets, assetError] = useAssets([require('../../assets/generated/viewer.html')]);
  const webView = useRef<WebView<object>>(null);
  const [ready, setReady] = useState(false);
  const uri = assets?.[0]?.localUri;

  const set = useCallback((patch: Partial<EmbedState>) => {
    webView.current?.injectJavaScript(`window.tatamap.set(${JSON.stringify(patch)}); true;`);
  }, []);

  // The page plays by itself and reports its steps: only the content and play/pause go in.
  // biome-ignore lint/correctness/useExhaustiveDependencies: stepIndex is only the starting step
  useEffect(() => {
    if (ready) set({ steps, stepIndex, maxDpr });
  }, [ready, steps, maxDpr, set]);
  useEffect(() => {
    if (ready) set({ playing });
  }, [ready, playing, set]);
  useEffect(() => {
    if (assetError) onError(assetError.message);
  }, [assetError, onError]);

  if (!uri) return null;
  return (
    <WebView<object>
      ref={webView}
      source={{ uri }}
      originWhitelist={['file://*']}
      allowFileAccess
      scrollEnabled={false}
      bounces={false}
      style={{ flex: 1, backgroundColor: '#0b0f14' }}
      onError={(e) => onError(e.nativeEvent.description)}
      onMessage={(e) => {
        const message = JSON.parse(e.nativeEvent.data) as EmbedMessage;
        if (message.type === 'ready') setReady(true);
        else if (message.type === 'step') onStepChange(message.index);
        else if (message.type === 'firstFrame') onFirstFrame();
        else if (message.type === 'stats') onSample(message);
        else onError(message.message);
      }}
    />
  );
}
