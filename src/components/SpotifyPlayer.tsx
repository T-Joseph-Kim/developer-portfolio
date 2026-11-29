import React, { useEffect, useRef, useState } from 'react';

/**
 * Spotify embed via Spotify's official iFrame API, so we can tell when the visitor presses play/pause.
 * Docs: https://developer.spotify.com/documentation/embeds/references/iframe-api
 * Falls back to a plain embed iframe if the API script can't load (ad blockers, offline, etc.).
 */

interface PlaybackUpdate {
  data: { isPaused: boolean; isBuffering: boolean; position: number; duration: number };
}

interface EmbedController {
  addListener: (event: 'playback_update', cb: (e: PlaybackUpdate) => void) => void;
  destroy: () => void;
}

interface IFrameAPI {
  createController: (
    element: HTMLElement,
    options: { uri: string; width?: string | number; height?: string | number },
    callback: (controller: EmbedController) => void
  ) => void;
}

declare global {
  interface Window {
    onSpotifyIframeApiReady?: (api: IFrameAPI) => void;
  }
}

const API_SRC = 'https://open.spotify.com/embed/iframe-api/v1';
let apiPromise: Promise<IFrameAPI> | null = null;

// The API calls a single global callback once, so load it once and share the promise.
const loadIFrameApi = (): Promise<IFrameAPI> => {
  if (apiPromise) return apiPromise;
  apiPromise = new Promise<IFrameAPI>((resolve, reject) => {
    window.onSpotifyIframeApiReady = resolve;
    const script = document.createElement('script');
    script.src = API_SRC;
    script.async = true;
    script.onerror = () => {
      apiPromise = null;
      reject(new Error('Spotify iFrame API failed to load'));
    };
    document.body.appendChild(script);
  });
  return apiPromise;
};

interface SpotifyPlayerProps {
  trackId: string;
  title: string;
  isDarkMode: boolean;
  onPlayingChange: (isPlaying: boolean) => void;
}

function SpotifyPlayer({ trackId, title, isDarkMode, onPlayingChange }: SpotifyPlayerProps): React.JSX.Element {
  const hostRef = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const onChangeRef = useRef(onPlayingChange);
  onChangeRef.current = onPlayingChange;

  useEffect(() => {
    const host = hostRef.current;
    if (!host || failed) return;

    let controller: EmbedController | null = null;
    let cancelled = false;
    // The API replaces the element it's given with an iframe, so hand it a child React doesn't manage.
    const target = document.createElement('div');
    host.appendChild(target);

    loadIFrameApi()
      .then((api) => {
        if (cancelled) return;
        api.createController(target, { uri: `spotify:track:${trackId}`, width: '100%', height: 80 }, (ctrl) => {
          if (cancelled) {
            ctrl.destroy();
            return;
          }
          controller = ctrl;
          ctrl.addListener('playback_update', (event) => {
            onChangeRef.current(!event.data.isPaused);
          });
        });
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
      onChangeRef.current(false);
      controller?.destroy();
      host.replaceChildren();
    };
  }, [trackId, failed]);

  if (failed) {
    return (
      <iframe
        src={`https://open.spotify.com/embed/track/${trackId}?utm_source=generator&theme=${isDarkMode ? '0' : '1'}`}
        width="100%"
        height="80"
        frameBorder="0"
        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
        loading="lazy"
        title={`${title} Spotify player`}
      />
    );
  }

  return <div ref={hostRef} className="min-h-[80px]" />;
}

export default SpotifyPlayer;
