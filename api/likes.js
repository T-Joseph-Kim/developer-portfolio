import { noStore, upstash } from './_upstash.js';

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

export default async function handler(req, res) {
  noStore(res);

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
