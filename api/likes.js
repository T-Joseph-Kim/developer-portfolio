/* global process */

const UPSTASH_URL = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const UPSTASH_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
// Legacy single counter: kept as the ❤️ count so existing likes carry over.
const KEY = 'activity_hub_likes';
// Hash of the other emoji counts: { fire: n, clap: n, rocket: n }
const REACTIONS_KEY = 'activity_hub_reactions';
const REACTIONS = ['heart', 'fire', 'clap', 'rocket'];

async function readReactions() {
  const [heart, hash] = await Promise.all([upstash(['GET', KEY]), upstash(['HGETALL', REACTIONS_KEY])]);
  const counts = Object.fromEntries(REACTIONS.map((r) => [r, 0]));
  counts.heart = Number(heart ?? 0);
  // HGETALL comes back as a flat [field, value, field, value, ...] array over REST.
  if (Array.isArray(hash)) {
    for (let i = 0; i < hash.length; i += 2) {
      if (REACTIONS.includes(hash[i]) && hash[i] !== 'heart') counts[hash[i]] = Number(hash[i + 1] ?? 0);
    }
  }
  return counts;
}

function assertEnv() {
  if (!UPSTASH_URL || !UPSTASH_TOKEN) {
    throw new Error('Missing REST URL/TOKEN env vars. Expected UPSTASH_REDIS_REST_* or KV_REST_API_*');
  }
}

async function upstash(command) {
  assertEnv();
  const response = await fetch(`${UPSTASH_URL}/${command.join('/')}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${UPSTASH_TOKEN}`,
    },
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Upstash error (${response.status}): ${text}`);
  }

  const data = await response.json();
  if (data.error) {
    throw new Error(`Upstash command error: ${data.error}`);
  }
  return data.result;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');

  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    if (req.method === 'GET') {
      const reactions = await readReactions();
      // `value` kept for backwards compatibility with the old likes-only client.
      return res.status(200).json({ value: reactions.heart, reactions });
    }

    // POST /api/likes?reaction=fire  (no reaction param = heart, like the old endpoint)
    const reaction = typeof req.query?.reaction === 'string' ? req.query.reaction : 'heart';
    if (!REACTIONS.includes(reaction)) {
      return res.status(400).json({ error: `Unknown reaction. Expected one of: ${REACTIONS.join(', ')}` });
    }

    if (reaction === 'heart') {
      await upstash(['INCR', KEY]);
    } else {
      await upstash(['HINCRBY', REACTIONS_KEY, reaction, '1']);
    }
    const reactions = await readReactions();
    return res.status(200).json({ value: reactions.heart, reactions });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return res.status(500).json({ error: message });
  }
}
