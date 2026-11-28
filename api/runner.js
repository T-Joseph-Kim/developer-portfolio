import { noStore, upstash } from './_upstash.js';

// "Kitty Dash" leaderboard: global high score + total games played.
const BEST_KEY = 'runner_best_score';
const PLAYS_KEY = 'runner_plays';

// Scores are integers; anything outside this range is junk or tampering.
const MAX_SCORE = 100000;

async function readStats() {
  const [best, plays] = await Promise.all([upstash(['GET', BEST_KEY]), upstash(['GET', PLAYS_KEY])]);
  return {
    bestScore: Number(best ?? 0),
    plays: Number(plays ?? 0),
  };
}

export default async function handler(req, res) {
  noStore(res);

  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    if (req.method === 'GET') {
      return res.status(200).json(await readStats());
    }

    // POST /api/runner?score=1234
    const score = Number(req.query?.score);
    if (!Number.isInteger(score) || score < 1 || score > MAX_SCORE) {
      return res.status(400).json({ error: `score must be an integer between 1 and ${MAX_SCORE}` });
    }

    await upstash(['INCR', PLAYS_KEY]);
    const current = Number((await upstash(['GET', BEST_KEY])) ?? 0);
    const isRecord = score > current;
    if (isRecord) {
      await upstash(['SET', BEST_KEY, score]);
    }

    return res.status(200).json({ ...(await readStats()), isRecord });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return res.status(500).json({ error: message });
  }
}
