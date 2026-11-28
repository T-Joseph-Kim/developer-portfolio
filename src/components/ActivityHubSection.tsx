import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CloudSun, Download, ExternalLink, Github, Headphones } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';

interface SpotifyTrack {
  title: string;
  artist: string;
  albumArtUrl: string;
  songUrl: string;
  playedAt: string;
}

interface WeatherSnapshot {
  temperatureF: number;
  temperatureC: number;
  weatherLabel: string;
  windMph: number;
}

const GITHUB_USERNAME = 'T-Joseph-Kim';
const SPOTIFY_RECENT_ENDPOINT =
  (import.meta.env.VITE_SPOTIFY_RECENT_ENDPOINT as string | undefined) ?? '/api/spotify/recently-played';
const REACTIONS_ENDPOINT = '/api/likes';
const REACTIONS_CACHE_KEY = 'activity_hub_reactions';
const REACTED_STORAGE_KEY = 'activity_hub_reacted';

const REACTIONS = [
  { id: 'heart', emoji: '❤️', label: 'Love it' },
  { id: 'fire', emoji: '🔥', label: 'Fire' },
  { id: 'clap', emoji: '👏', label: 'Applause' },
  { id: 'rocket', emoji: '🚀', label: 'Ship it' },
] as const;

type ReactionId = (typeof REACTIONS)[number]['id'];
type ReactionCounts = Record<ReactionId, number>;

const EMPTY_COUNTS: ReactionCounts = { heart: 0, fire: 0, clap: 0, rocket: 0 };

const normalizeCounts = (raw: unknown): ReactionCounts => {
  const source = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<string, unknown>>;
  const counts = { ...EMPTY_COUNTS };
  for (const { id } of REACTIONS) {
    const value = Number(source[id]);
    counts[id] = Number.isFinite(value) ? value : 0;
  }
  return counts;
};

const readStoredJson = <T,>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};

const writeStoredJson = (key: string, value: unknown): void => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage errors (private mode etc.); in-memory state still works.
  }
};

let recentTrackRequest: Promise<SpotifyTrack | null> | null = null;
let recentTrackCache: SpotifyTrack | null | undefined;

const getSpotifyTrackId = (songUrl: string): string | null => {
  const match = songUrl.match(/track\/([A-Za-z0-9]+)/);
  return match?.[1] ?? null;
};

const toWeatherLabel = (code: number): string => {
  if (code === 0) return 'Clear sky';
  if ([1, 2].includes(code)) return 'Partly cloudy';
  if (code === 3) return 'Overcast';
  if ([45, 48].includes(code)) return 'Fog';
  if ([51, 53, 55, 56, 57].includes(code)) return 'Drizzle';
  if ([61, 63, 65, 66, 67].includes(code)) return 'Rain';
  if ([71, 73, 75, 77].includes(code)) return 'Snow';
  if ([80, 81, 82].includes(code)) return 'Rain showers';
  if ([85, 86].includes(code)) return 'Snow showers';
  if ([95, 96, 99].includes(code)) return 'Thunderstorm';
  return 'Unknown';
};

const fetchRecentTrackOnce = async (): Promise<SpotifyTrack | null> => {
  if (!SPOTIFY_RECENT_ENDPOINT) return null;
  if (recentTrackCache !== undefined) return recentTrackCache;
  if (recentTrackRequest) return recentTrackRequest;

  recentTrackRequest = (async () => {
    try {
      const response = await fetch(SPOTIFY_RECENT_ENDPOINT, { cache: 'no-store' });
      if (!response.ok) throw new Error('Could not fetch latest track');
      const data = (await response.json()) as SpotifyTrack;
      recentTrackCache = data;
      return data;
    } catch {
      recentTrackCache = null;
      return null;
    } finally {
      recentTrackRequest = null;
    }
  })();

  return recentTrackRequest;
};

function ActivityHubSection(): React.JSX.Element {
  const { isDarkMode } = useTheme();
  const [track, setTrack] = useState<SpotifyTrack | null>(null);
  const [isLoadingTrack, setIsLoadingTrack] = useState<boolean>(Boolean(SPOTIFY_RECENT_ENDPOINT));
  const [graphSrc, setGraphSrc] = useState<string>(`https://github.com/users/${GITHUB_USERNAME}/contributions`);
  const [reactionCounts, setReactionCounts] = useState<ReactionCounts>(() =>
    normalizeCounts(readStoredJson(REACTIONS_CACHE_KEY, EMPTY_COUNTS))
  );
  const [reacted, setReacted] = useState<ReactionId[]>(() => readStoredJson<ReactionId[]>(REACTED_STORAGE_KEY, []));
  const [pending, setPending] = useState<ReactionId | null>(null);
  const [weather, setWeather] = useState<WeatherSnapshot | null>(null);
  const [isLoadingWeather, setIsLoadingWeather] = useState<boolean>(true);

  useEffect(() => {
    if (!SPOTIFY_RECENT_ENDPOINT) return;

    let isMounted = true;

    const loadTrack = async (): Promise<void> => {
      try {
        const data = await fetchRecentTrackOnce();
        if (!isMounted) return;
        setTrack(data);
      } finally {
        if (isMounted) setIsLoadingTrack(false);
      }
    };

    loadTrack();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadReactions = async (): Promise<void> => {
      try {
        const response = await fetch(`${REACTIONS_ENDPOINT}?t=${Date.now()}`, { cache: 'no-store' });
        if (!response.ok) throw new Error('Could not load reactions');
        const data = (await response.json()) as { reactions?: unknown };
        if (!isMounted) return;
        const counts = normalizeCounts(data.reactions);
        setReactionCounts(counts);
        writeStoredJson(REACTIONS_CACHE_KEY, counts);
      } catch {
        // Keep the cached counts from localStorage.
      }
    };

    loadReactions();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadWeather = async (): Promise<void> => {
      try {
        const response = await fetch(
          'https://api.open-meteo.com/v1/forecast?latitude=29.6516&longitude=-82.3248&current=temperature_2m,weather_code,wind_speed_10m&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=America/New_York'
        );
        if (!response.ok) throw new Error('Could not load weather');
        const data = (await response.json()) as {
          current?: {
            temperature_2m?: number;
            weather_code?: number;
            wind_speed_10m?: number;
          };
        };
        if (!isMounted) return;
        const tempF = data.current?.temperature_2m;
        const weatherCode = data.current?.weather_code;
        const windMph = data.current?.wind_speed_10m;
        if (typeof tempF !== 'number' || typeof weatherCode !== 'number' || typeof windMph !== 'number') {
          throw new Error('Invalid weather payload');
        }

        setWeather({
          temperatureF: tempF,
          temperatureC: (tempF - 32) * (5 / 9),
          weatherLabel: toWeatherLabel(weatherCode),
          windMph,
        });
      } catch {
        if (!isMounted) return;
        setWeather(null);
      } finally {
        if (isMounted) setIsLoadingWeather(false);
      }
    };

    loadWeather();
    const interval = window.setInterval(loadWeather, 10 * 60 * 1000);
    return () => {
      isMounted = false;
      window.clearInterval(interval);
    };
  }, []);

  const addReaction = async (id: ReactionId): Promise<void> => {
    if (pending || reacted.includes(id)) return;
    setPending(id);

    // Optimistic update so the tap feels instant.
    const nextReacted = [...reacted, id];
    setReacted(nextReacted);
    writeStoredJson(REACTED_STORAGE_KEY, nextReacted);
    setReactionCounts((prev) => ({ ...prev, [id]: prev[id] + 1 }));

    try {
      const response = await fetch(`${REACTIONS_ENDPOINT}?reaction=${id}`, { method: 'POST', cache: 'no-store' });
      if (!response.ok) throw new Error('Could not add reaction');
      const data = (await response.json()) as { reactions?: unknown };
      const counts = normalizeCounts(data.reactions);
      setReactionCounts(counts);
      writeStoredJson(REACTIONS_CACHE_KEY, counts);
    } catch {
      // Keep the optimistic count; the next page load re-syncs from the server.
    } finally {
      setPending(null);
    }
  };

  return (
    <div
      className="w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-14"
      style={{
        fontFamily:
          '"Red Hat Display", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
      }}
    >
      <div className="mb-8 flex flex-col items-center gap-4 md:items-start lg:flex-row lg:items-end lg:justify-between">
        <div className="text-center md:text-left">
          <h2 className={`text-3xl sm:text-4xl md:text-5xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
            Activity Hub
          </h2>
        </div>

        <a
          href="/resume.pdf"
          download="Taebok_Joseph_Kim_Resume.pdf"
          className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-transform transition-colors duration-200 hover:scale-105 ${
            isDarkMode
              ? 'border-white/20 bg-white/[0.04] text-white hover:bg-white/[0.10]'
              : 'border-black/20 bg-black/[0.03] text-gray-900 hover:bg-black/[0.08]'
          }`}
        >
          <Download className="h-4 w-4" />
          Download Resume
        </a>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className={`relative overflow-hidden rounded-[28px] border p-4 sm:p-6 ${
          isDarkMode ? 'border-white/10 bg-white/[0.03]' : 'border-black/10 bg-black/[0.02]'
        }`}
      >
        <div
          aria-hidden
          className={`pointer-events-none absolute -right-28 -top-24 h-64 w-64 rounded-full blur-3xl ${
            isDarkMode ? 'bg-sky-400/15' : 'bg-blue-500/15'
          }`}
        />

        <div className="relative grid grid-cols-1 gap-4 lg:grid-cols-12 lg:grid-rows-[auto_auto]">
          <motion.article
            initial={{ opacity: 0, x: -24, y: 16 }}
            whileInView={{ opacity: 1, x: 0, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.5, delay: 0.08, ease: 'easeOut' }}
            className={`rounded-2xl border p-3 sm:p-4 lg:col-span-8 lg:row-start-2 lg:min-h-[170px] transition-transform duration-300 hover:scale-[1.01] ${
              isDarkMode ? 'border-white/10 bg-black/30' : 'border-black/10 bg-white/70'
            }`}
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Github className="h-5 w-5" />
                <h3 className={`text-lg sm:text-xl font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                  My GitHub Contribution Graph
                </h3>
              </div>
              <a
                href={`https://github.com/${GITHUB_USERNAME}`}
                target="_blank"
                rel="noreferrer"
                className={`inline-flex items-center gap-1 text-sm font-semibold ${
                  isDarkMode ? 'text-sky-300 hover:text-sky-200' : 'text-blue-700 hover:text-blue-900'
                }`}
              >
                Visit Profile <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>

            <div className={`overflow-hidden rounded-xl border p-3 ${isDarkMode ? 'border-white/10 bg-black/40' : 'border-black/10 bg-white'}`}>
              <img
                src={graphSrc}
                alt={`${GITHUB_USERNAME} GitHub contribution graph`}
                className="mx-auto h-auto w-auto max-w-full"
                loading="lazy"
                decoding="async"
                onError={() => {
                  setGraphSrc(`https://ghchart.rshah.org/${GITHUB_USERNAME}`);
                }}
              />
            </div>
          </motion.article>

          <motion.article
            initial={{ opacity: 0, x: -24, y: 16 }}
            whileInView={{ opacity: 1, x: 0, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.5, delay: 0.02, ease: 'easeOut' }}
            className={`rounded-2xl border p-3 sm:p-4 lg:col-span-8 lg:row-start-1 lg:min-h-[240px] transition-transform duration-300 hover:scale-[1.01] ${
              isDarkMode ? 'border-white/10 bg-black/30' : 'border-black/10 bg-white/70'
            }`}
          >
            <div className="mb-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Headphones className="h-5 w-5" />
                <h3 className={`text-lg font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Recently Played</h3>
              </div>
              {!isLoadingTrack && track && (
                <span className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>{track.playedAt}</span>
              )}
            </div>

            {isLoadingTrack && (
              <p className={`${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Loading latest Spotify track...</p>
            )}

            {!isLoadingTrack && track && (
              <div
                className={`group block rounded-2xl border p-4 transition-colors ${
                  isDarkMode
                    ? 'border-emerald-300/20 bg-gradient-to-br from-emerald-500/10 via-white/[0.03] to-white/[0.03] hover:bg-white/[0.08]'
                    : 'border-emerald-700/20 bg-gradient-to-br from-emerald-500/10 via-black/[0.01] to-black/[0.03] hover:bg-black/[0.07]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <a
                    href={track.songUrl}
                    target="_blank"
                    rel="noreferrer"
                    className={`ml-auto text-xs font-semibold ${isDarkMode ? 'text-emerald-300 hover:text-emerald-200' : 'text-emerald-700 hover:text-emerald-900'}`}
                  >
                    Open in Spotify
                  </a>
                </div>

                {getSpotifyTrackId(track.songUrl) && (
                  <div className="mt-3 overflow-hidden rounded-xl border border-emerald-400/20">
                    <iframe
                      src={`https://open.spotify.com/embed/track/${getSpotifyTrackId(track.songUrl)}?utm_source=generator&theme=${isDarkMode ? '0' : '1'}`}
                      width="100%"
                      height="152"
                      frameBorder="0"
                      allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                      loading="lazy"
                      title={`${track.title} Spotify embed`}
                    />
                  </div>
                )}
              </div>
            )}

            {!isLoadingTrack && !track && (
              <div className={`rounded-xl border p-3 text-sm ${isDarkMode ? 'border-white/10 bg-white/[0.04] text-gray-300' : 'border-black/10 bg-black/[0.03] text-gray-700'}`}>
                ERROR SPOTIFY ENDPOINT NOT CONFIGURED OR FAILED TO LOAD TRACK
              </div>
            )}
          </motion.article>

          <motion.article
            initial={{ opacity: 0, x: 24, y: 16 }}
            whileInView={{ opacity: 1, x: 0, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.5, delay: 0.14, ease: 'easeOut' }}
            className={`rounded-2xl border p-3 sm:p-4 lg:col-span-4 lg:col-start-9 lg:row-start-1 lg:min-h-[150px] transition-transform duration-300 hover:scale-[1.01] ${
              isDarkMode ? 'border-white/10 bg-black/30' : 'border-black/10 bg-white/70'
            }`}
          >
            <h3 className={`text-lg font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Leave a Reaction</h3>
            <p className={`mt-1 text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
              {reacted.length > 0 ? 'Thanks for stopping by!' : 'Tap an emoji to say hi.'}
            </p>

            <div className="mt-4 grid grid-cols-4 gap-2">
              {REACTIONS.map(({ id, emoji, label }) => {
                const isReacted = reacted.includes(id);
                return (
                  <motion.button
                    key={id}
                    type="button"
                    onClick={() => addReaction(id)}
                    disabled={isReacted || pending !== null}
                    aria-label={`${label}: ${reactionCounts[id]} reactions${isReacted ? ' (you reacted)' : ''}`}
                    aria-pressed={isReacted}
                    title={isReacted ? 'Thanks!' : label}
                    whileHover={isReacted ? undefined : { y: -3 }}
                    whileTap={isReacted ? undefined : { scale: 0.88 }}
                    className={`relative flex flex-col items-center gap-1 rounded-xl border py-2.5 transition-colors duration-200 disabled:cursor-default ${
                      isReacted
                        ? isDarkMode
                          ? 'border-sky-300/50 bg-sky-400/15'
                          : 'border-blue-600/40 bg-blue-500/10'
                        : isDarkMode
                          ? 'border-white/15 bg-white/[0.05] hover:bg-white/[0.12]'
                          : 'border-black/15 bg-black/[0.03] hover:bg-black/[0.08]'
                    }`}
                  >
                    <motion.span
                      key={isReacted ? 'on' : 'off'}
                      initial={isReacted ? { scale: 0.4 } : false}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', stiffness: 500, damping: 12 }}
                      className="text-2xl leading-none"
                      aria-hidden
                    >
                      {emoji}
                    </motion.span>
                    <span className={`text-sm font-semibold tabular-nums ${isDarkMode ? 'text-gray-100' : 'text-gray-800'}`}>
                      {reactionCounts[id]}
                    </span>

                    <AnimatePresence>
                      {pending === id && (
                        <motion.span
                          initial={{ opacity: 1, y: 0 }}
                          animate={{ opacity: 0, y: -28 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.7, ease: 'easeOut' }}
                          className={`pointer-events-none absolute -top-1 text-xs font-bold ${
                            isDarkMode ? 'text-sky-300' : 'text-blue-600'
                          }`}
                          aria-hidden
                        >
                          +1
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </motion.button>
                );
              })}
            </div>
          </motion.article>

          <motion.article
            initial={{ opacity: 0, x: 24, y: 16 }}
            whileInView={{ opacity: 1, x: 0, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.5, delay: 0.2, ease: 'easeOut' }}
            className={`rounded-2xl border p-3 sm:p-4 lg:col-span-4 lg:col-start-9 lg:row-start-2 lg:min-h-[150px] transition-transform duration-300 hover:scale-[1.01] ${
              isDarkMode ? 'border-white/10 bg-black/30' : 'border-black/10 bg-white/70'
            }`}
          >
            <div className="flex items-center gap-2">
              <CloudSun className={`h-5 w-5 ${isDarkMode ? 'text-emerald-300' : 'text-emerald-700'}`} />
              <h3 className={`text-lg font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Gainesville Weather</h3>
            </div>
            {isLoadingWeather && <p className={`mt-3 text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Loading weather...</p>}
            {!isLoadingWeather && weather && (
              <div className="mt-4">
                <p className={`text-4xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                  {Math.round(weather.temperatureF)}°F
                  <span className={`ml-2 text-base font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                    ({Math.round(weather.temperatureC)}°C)
                  </span>
                </p>
                <p className={`mt-1 text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>{weather.weatherLabel}</p>
                <p className={`mt-1 text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Wind: {Math.round(weather.windMph)} mph</p>
              </div>
            )}
            {!isLoadingWeather && !weather && (
              <p className={`mt-3 text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                Weather data unavailable right now.
              </p>
            )}
          </motion.article>

        </div>
      </motion.div>
    </div>
  );
}

export default ActivityHubSection;
