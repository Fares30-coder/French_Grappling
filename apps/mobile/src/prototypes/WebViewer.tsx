import { useAssets } from 'expo-asset';
import { useCallback, useEffect, useRef, useState } from 'react';
import { WebView } from 'react-native-webview';
import type { EmbedMessage, EmbedState } from '../../../web/src/features/dev/embed-protocol';
import { PHONE_FRAMING_MARGIN } from '../../../web/src/features/viewer/theme';
import type { PrototypeProps } from './types';

const CENTERED = [0, 0] as const;
/** A page killed more often than this, in a minute, won't hold on this phone: stop trying. */
const MAX_RESTARTS = 3;

/** Prototype B: the web viewer in a WebView, loaded from one offline HTML file (`build:viewer`). Transparent: put the mat's color behind it. */
export function WebViewer({
  maxDpr,
  steps,
  stepIndex,
  playing,
  speed,
  cameraKey,
  onStepChange,
  onFirstFrame,
  onSample,
  onError,
  framingMargin = PHONE_FRAMING_MARGIN,
  offset = CENTERED,
}: PrototypeProps & {
  maxDpr: number;
  framingMargin?: number;
  /** Where the fighters sit, off the centre (TechniqueScene). Keep it constant. */
  offset?: readonly [number, number];
}) {
  const [assets, assetError] = useAssets([require('../../assets/generated/viewer.html')]);
  const webView = useRef<WebView<object>>(null);
  const [ready, setReady] = useState(false);
  const [restarts, setRestarts] = useState(0);
  const killedAt = useRef<number[]>([]);
  const uri = assets?.[0]?.localUri;

  const set = useCallback((patch: Partial<EmbedState>) => {
    webView.current?.injectJavaScript(`window.tatamap.set(${JSON.stringify(patch)}); true;`);
  }, []);

  // The page plays by itself and reports its steps. Those are not sent back: by the time they
  // arrived, the page could already be further.
  const pageStep = useRef<number | null>(null);
  useEffect(() => {
    if (!ready || pageStep.current === stepIndex) return;
    pageStep.current = stepIndex;
    set({ stepIndex });
  }, [ready, stepIndex, set]);
  useEffect(() => {
    if (ready) set({ playing, speed, cameraKey, maxDpr, framingMargin, offset });
  }, [ready, playing, speed, cameraKey, maxDpr, framingMargin, offset, set]);
  // Last: the page starts drawing when it gets the steps, with everything else already set.
  useEffect(() => {
    if (ready) set({ steps });
  }, [ready, steps, set]);
  useEffect(() => {
    if (assetError) onError(assetError.message);
  }, [assetError, onError]);

  if (!uri) return null;
  return (
    <WebView<object>
      key={restarts}
      ref={webView}
      source={{ uri }}
      originWhitelist={['file://*']}
      allowFileAccess
      scrollEnabled={false}
      bounces={false}
      style={{ flex: 1, backgroundColor: 'transparent' }}
      // iOS may kill the page in the background: start it again, it gets its state back on 'ready'.
      onContentProcessDidTerminate={() => {
        setReady(false);
        webView.current?.reload();
      }}
      // Android does it too, but a page that was killed can't be reloaded: make a new one.
      onRenderProcessGone={() => {
        setReady(false);
        const now = Date.now();
        killedAt.current = [...killedAt.current.filter((t) => now - t < 60_000), now];
        if (killedAt.current.length > MAX_RESTARTS) onError('The 3D page keeps being killed');
        else setRestarts((n) => n + 1);
      }}
      onError={(e) => onError(e.nativeEvent.description)}
      onMessage={(e) => {
        const message = JSON.parse(e.nativeEvent.data) as EmbedMessage;
        if (message.type === 'ready') {
          pageStep.current = null;
          setReady(true);
        } else if (message.type === 'step') {
          pageStep.current = message.index;
          onStepChange(message.index);
        } else if (message.type === 'firstFrame') onFirstFrame();
        else if (message.type === 'stats') onSample(message);
        else if (message.type === 'error') onError(message.message);
      }}
    />
  );
}
