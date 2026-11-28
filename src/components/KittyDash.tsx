import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTheme } from '../contexts/ThemeContext';
import { FRAMES, PALETTES, renderSprite } from './kittyDashSprites';

/**
 * Kitty Dash: a tiny endless runner drawn on a <canvas>.
 * The pixel kitty jumps over pixel pups and grabs fish for bonus points.
 * Game state lives in refs (not React state) so the 60fps loop never re-renders the component;
 * React state is only touched for the HUD text when something meaningful changes.
 */

const RUNNER_ENDPOINT = '/api/runner';
const PERSONAL_BEST_KEY = 'kitty_dash_best';

const HEIGHT = 140; // canvas CSS height
const GROUND_OFFSET = 22; // ground line distance from the bottom
const KITTY_X = 40;
const PIXEL = 2; // sprite pixel scale (big pup uses 3)
const GRAVITY = 2300; // px/s²
const JUMP_VELOCITY = -560; // px/s → peak ≈ v²/2g ≈ 68px, airtime ≈ 0.49s
const START_SPEED = 230; // px/s
const MAX_SPEED = 560;
const ACCELERATION = 9; // px/s per second
const FISH_BONUS = 25;

type Phase = 'idle' | 'running' | 'over';

type SpriteName =
  | 'cat_run1'
  | 'cat_run2'
  | 'cat_jump'
  | 'cat_hurt'
  | 'dog_brown_run1'
  | 'dog_brown_run2'
  | 'dog_brown_big_run1'
  | 'dog_brown_big_run2'
  | 'dog_spotty_run1'
  | 'dog_spotty_run2'
  | 'fish';

type DogVariant = 'dog_brown' | 'dog_brown_big' | 'dog_spotty';

interface Entity {
  x: number; // left edge
  y: number; // bottom edge
  w: number;
  h: number;
  kind: 'dog' | 'fish';
  variant?: DogVariant;
  taken?: boolean;
}

interface Sparkle {
  x: number;
  y: number;
  r: number;
}

const DOGS: { variant: DogVariant; weight: number }[] = [
  { variant: 'dog_brown', weight: 0.45 },
  { variant: 'dog_spotty', weight: 0.35 },
  { variant: 'dog_brown_big', weight: 0.2 },
];

const pickDog = (): DogVariant => {
  let roll = Math.random();
  for (const dog of DOGS) {
    roll -= dog.weight;
    if (roll <= 0) return dog.variant;
  }
  return 'dog_brown';
};

/** Build every sprite once as a crisp offscreen canvas. */
const buildSprites = (): Record<SpriteName, HTMLCanvasElement> => ({
  cat_run1: renderSprite(FRAMES.cat_run1, PALETTES.cat, PIXEL),
  cat_run2: renderSprite(FRAMES.cat_run2, PALETTES.cat, PIXEL),
  cat_jump: renderSprite(FRAMES.cat_jump, PALETTES.cat, PIXEL),
  cat_hurt: renderSprite(FRAMES.cat_jump, PALETTES.cat_hurt, PIXEL),
  dog_brown_run1: renderSprite(FRAMES.dog_run1, PALETTES.dog_brown, PIXEL),
  dog_brown_run2: renderSprite(FRAMES.dog_run2, PALETTES.dog_brown, PIXEL),
  dog_brown_big_run1: renderSprite(FRAMES.dog_run1, PALETTES.dog_brown, PIXEL + 1),
  dog_brown_big_run2: renderSprite(FRAMES.dog_run2, PALETTES.dog_brown, PIXEL + 1),
  dog_spotty_run1: renderSprite(FRAMES.dog_run1, PALETTES.dog_spotty, PIXEL),
  dog_spotty_run2: renderSprite(FRAMES.dog_run2, PALETTES.dog_spotty, PIXEL),
  fish: renderSprite(FRAMES.fish, PALETTES.fish, PIXEL),
});

const readPersonalBest = (): number => {
  try {
    const value = Number(localStorage.getItem(PERSONAL_BEST_KEY));
    return Number.isFinite(value) && value > 0 ? value : 0;
  } catch {
    return 0;
  }
};

function KittyDash(): React.JSX.Element {
  const { isDarkMode } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const spritesRef = useRef<Record<SpriteName, HTMLCanvasElement> | null>(null);

  const [phase, setPhase] = useState<Phase>('idle');
  const [score, setScore] = useState(0);
  const [personalBest, setPersonalBest] = useState<number>(readPersonalBest);
  const [globalBest, setGlobalBest] = useState<number>(0);
  const [plays, setPlays] = useState<number>(0);
  const [banner, setBanner] = useState<string>('');

  // Mutable game world (refs so the animation loop doesn't trigger renders).
  const world = useRef({
    width: 320,
    kittyY: 0, // offset above ground (negative = up)
    velocity: 0,
    speed: START_SPEED,
    distance: 0,
    bonus: 0,
    spawnIn: 1.2, // seconds until next spawn
    entities: [] as Entity[],
    sparkles: [] as Sparkle[],
    lastTime: 0,
    frame: 0,
    phase: 'idle' as Phase,
    dark: isDarkMode,
  });

  useEffect(() => {
    world.current.dark = isDarkMode;
  }, [isDarkMode]);

  // Global leaderboard.
  useEffect(() => {
    let isMounted = true;
    fetch(`${RUNNER_ENDPOINT}?t=${Date.now()}`, { cache: 'no-store' })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error('stats unavailable'))))
      .then((data: { bestScore?: number; plays?: number }) => {
        if (!isMounted) return;
        setGlobalBest(Number(data.bestScore ?? 0));
        setPlays(Number(data.plays ?? 0));
      })
      .catch(() => {
        // Leaderboard is a bonus; the game works without it.
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const currentScore = (): number => Math.floor(world.current.distance / 10) + world.current.bonus;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const w = world.current;
    const groundY = HEIGHT - GROUND_OFFSET;

    ctx.clearRect(0, 0, w.width, HEIGHT);

    // Twinkly background sparkles (parallax).
    ctx.fillStyle = w.dark ? 'rgba(255,255,255,0.35)' : 'rgba(99,102,241,0.25)';
    for (const s of w.sparkles) {
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ground: a dashed pastel track that scrolls with distance.
    ctx.strokeStyle = w.dark ? 'rgba(244,114,182,0.55)' : 'rgba(219,39,119,0.45)';
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 8]);
    ctx.lineDashOffset = w.distance % 18;
    ctx.beginPath();
    ctx.moveTo(0, groundY + 1);
    ctx.lineTo(w.width, groundY + 1);
    ctx.stroke();
    ctx.setLineDash([]);

    const sprites = (spritesRef.current ??= buildSprites());
    ctx.imageSmoothingEnabled = false;
    const legFrame = Math.floor(w.frame / 6) % 2 === 0 ? 'run1' : 'run2';

    // Pups + fish.
    for (const e of w.entities) {
      if (e.taken) continue;
      const sprite = e.kind === 'fish' ? sprites.fish : sprites[`${e.variant ?? 'dog_brown'}_${legFrame}` as SpriteName];
      const bobFish = e.kind === 'fish' ? Math.round(Math.sin((w.frame + e.x) / 8) * 2) : 0;
      ctx.drawImage(sprite, Math.round(e.x), Math.round(e.y - e.h + bobFish));
    }

    // Kitty: run cycle on the ground, tucked legs in the air, shocked face on game over.
    const kitty =
      w.phase === 'over'
        ? sprites.cat_hurt
        : w.kittyY < 0
          ? sprites.cat_jump
          : w.phase === 'running'
            ? sprites[`cat_${legFrame}` as SpriteName]
            : sprites.cat_run1;
    ctx.drawImage(kitty, KITTY_X, Math.round(groundY + w.kittyY - kitty.height));
  }, []);

  // Keep the canvas crisp and sized to its container.
  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;

    const resize = (): void => {
      const width = Math.max(200, Math.floor(wrap.clientWidth));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = HEIGHT * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${HEIGHT}px`;
      canvas.getContext('2d')?.setTransform(dpr, 0, 0, dpr, 0, 0);
      const w = world.current;
      w.width = width;
      if (w.sparkles.length === 0) {
        w.sparkles = Array.from({ length: 14 }, () => ({
          x: Math.random() * width,
          y: 8 + Math.random() * (HEIGHT - GROUND_OFFSET - 40),
          r: 0.6 + Math.random() * 1.2,
        }));
      }
      draw();
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(wrap);
    return () => observer.disconnect();
  }, [draw]);

  useEffect(() => {
    draw();
  }, [isDarkMode, draw]);

  const endGame = useCallback(async () => {
    const w = world.current;
    w.phase = 'over';
    setPhase('over');
    const final = currentScore();
    setScore(final);
    draw();

    let message = 'Ouch! Tap to try again';
    if (final > personalBest) {
      setPersonalBest(final);
      message = '✨ New personal best!';
      try {
        localStorage.setItem(PERSONAL_BEST_KEY, String(final));
      } catch {
        // ignore storage errors
      }
    }
    setBanner(message);

    if (final < 1) return;
    try {
      const response = await fetch(`${RUNNER_ENDPOINT}?score=${final}`, { method: 'POST', cache: 'no-store' });
      if (!response.ok) return;
      const data = (await response.json()) as { bestScore?: number; plays?: number; isRecord?: boolean };
      setGlobalBest(Number(data.bestScore ?? 0));
      setPlays(Number(data.plays ?? 0));
      if (data.isRecord) setBanner('🏆 New world record!');
    } catch {
      // offline / API down: keep the local result
    }
  }, [draw, personalBest]);

  const tick = useCallback(
    (time: number) => {
      const w = world.current;
      if (w.phase !== 'running') return;

      // Cap dt so a background tab or hiccup doesn't teleport everything.
      const dt = Math.min((time - (w.lastTime || time)) / 1000, 0.05);
      w.lastTime = time;
      w.frame += 1;

      w.speed = Math.min(MAX_SPEED, w.speed + ACCELERATION * dt);
      w.distance += w.speed * dt;

      // Kitty physics.
      w.velocity += GRAVITY * dt;
      w.kittyY = Math.min(0, w.kittyY + w.velocity * dt);
      if (w.kittyY === 0) w.velocity = 0;

      // Spawning: gaps shrink a little as speed rises, but always leave room to land.
      w.spawnIn -= dt;
      if (w.spawnIn <= 0) {
        const groundY = HEIGHT - GROUND_OFFSET;
        const variant = pickDog();
        const scale = variant === 'dog_brown_big' ? PIXEL + 1 : PIXEL;
        const dogW = FRAMES.dog_run1[0].length * scale;
        const dogH = FRAMES.dog_run1.length * scale;
        w.entities.push({ x: w.width + 20, y: groundY, w: dogW, h: dogH, kind: 'dog', variant });
        if (Math.random() < 0.45) {
          // Fish floats at jump height, roughly above the gap after the pup.
          const fishW = FRAMES.fish[0].length * PIXEL;
          const fishH = FRAMES.fish.length * PIXEL;
          w.entities.push({
            x: w.width + 110 + Math.random() * 60,
            y: groundY - 52 - Math.random() * 12,
            w: fishW,
            h: fishH,
            kind: 'fish',
          });
        }
        const speedFactor = START_SPEED / w.speed;
        w.spawnIn = (0.85 + Math.random() * 0.9) * Math.max(0.6, speedFactor) + 0.35;
      }

      // Move world + sparkles.
      for (const e of w.entities) e.x -= w.speed * dt;
      w.entities = w.entities.filter((e) => e.x + e.w > -10);
      for (const s of w.sparkles) {
        s.x -= w.speed * dt * 0.15;
        if (s.x < -2) s.x = w.width + 2;
      }

      // Collisions.
      const catW = FRAMES.cat_run1[0].length * PIXEL;
      const catH = FRAMES.cat_run1.length * PIXEL;
      const kittyBottom = HEIGHT - GROUND_OFFSET + w.kittyY - 2;
      const kittyTop = kittyBottom - catH + 6; // skip ear tips
      const kittyLeft = KITTY_X + 6; // skip the tail
      const kittyRight = KITTY_X + catW - 3;
      for (const e of w.entities) {
        if (e.taken) continue;
        // Forgiving hitboxes: trim the dog's tail/ears and the fish's fins.
        const insetX = e.kind === 'fish' ? 0 : e.w * 0.14;
        const left = e.x + insetX;
        const right = e.x + e.w - insetX;
        const top = e.y - e.h + (e.kind === 'fish' ? 0 : e.h * 0.2);
        const bottom = e.y - 2;
        const overlaps = kittyRight > left && kittyLeft < right && kittyBottom > top && kittyTop < bottom;
        if (!overlaps) continue;
        if (e.kind === 'fish') {
          e.taken = true;
          w.bonus += FISH_BONUS;
        } else {
          void endGame();
          return;
        }
      }

      // HUD: only update React state when the displayed score changes.
      const next = currentScore();
      setScore((prev) => (prev === next ? prev : next));

      draw();
      requestAnimationFrame(tick);
    },
    [draw, endGame]
  );

  const start = useCallback(() => {
    const w = world.current;
    w.kittyY = 0;
    w.velocity = JUMP_VELOCITY; // start with a hop
    w.speed = START_SPEED;
    w.distance = 0;
    w.bonus = 0;
    w.spawnIn = 1.1;
    w.entities = [];
    w.lastTime = 0;
    w.phase = 'running';
    setPhase('running');
    setScore(0);
    setBanner('');
    requestAnimationFrame(tick);
  }, [tick]);

  const jump = useCallback(() => {
    const w = world.current;
    if (w.phase !== 'running') {
      start();
      return;
    }
    if (w.kittyY === 0) w.velocity = JUMP_VELOCITY;
  }, [start]);

  // Stop the loop if the component unmounts mid-run.
  useEffect(
    () => () => {
      world.current.phase = 'over';
    },
    []
  );

  const onKeyDown = (event: React.KeyboardEvent): void => {
    if (event.code === 'Space' || event.code === 'ArrowUp' || event.code === 'KeyW') {
      event.preventDefault(); // don't scroll the page while playing
      jump();
    }
  };

  const muted = isDarkMode ? 'text-gray-300' : 'text-gray-600';

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className={`text-lg font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Kitty Dash</h3>
          <p className={`mt-0.5 text-sm ${muted}`}>
            {phase === 'running'
              ? 'Jump the pups, grab the fish!'
              : phase === 'over'
                ? banner
                : 'Tap or press Space to run!'}
          </p>
        </div>
        <span
          className={`shrink-0 rounded-lg px-2 py-1 text-sm font-semibold tabular-nums ${
            isDarkMode ? 'bg-pink-400/15 text-pink-200' : 'bg-pink-500/10 text-pink-700'
          }`}
          aria-live="off"
        >
          {String(score).padStart(5, '0')}
        </span>
      </div>

      <div
        ref={wrapRef}
        role="button"
        tabIndex={0}
        aria-label={
          phase === 'running' ? 'Kitty Dash game: press Space or tap to jump over the dogs' : 'Start Kitty Dash: press Space or tap'
        }
        onPointerDown={(event) => {
          event.preventDefault();
          (event.currentTarget as HTMLDivElement).focus();
          jump();
        }}
        onKeyDown={onKeyDown}
        className={`relative mt-3 overflow-hidden rounded-xl border outline-none select-none touch-manipulation focus-visible:ring-2 focus-visible:ring-pink-400 ${
          isDarkMode
            ? 'border-pink-300/15 bg-gradient-to-b from-indigo-500/10 via-purple-500/5 to-pink-500/10'
            : 'border-pink-600/15 bg-gradient-to-b from-sky-100 via-purple-50 to-pink-100'
        }`}
      >
        <canvas ref={canvasRef} className="block" />
        {phase !== 'running' && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold backdrop-blur-sm ${
                isDarkMode ? 'bg-black/40 text-white' : 'bg-white/70 text-gray-800'
              }`}
            >
              {phase === 'over' ? `Score ${score} · tap to retry` : '▶ Tap to start'}
            </span>
          </div>
        )}
      </div>

      <div className={`mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs ${muted}`}>
        <span>
          You: <span className="font-semibold tabular-nums">{personalBest}</span>
        </span>
        <span>
          🌍 Best: <span className="font-semibold tabular-nums">{globalBest}</span>
          {plays > 0 && <span className="opacity-75"> · {plays} runs</span>}
        </span>
      </div>
    </div>
  );
}

export default KittyDash;
