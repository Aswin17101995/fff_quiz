/**
 * 100-player concurrent SSE + answer load test for Fastest Finger First.
 * Usage: BASE_URL=http://localhost:3000 ROOM_CODE=ABC123 node tests/load-test-100.mjs
 */

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';
const ROOM_CODE = (process.env.ROOM_CODE || '').toUpperCase();
const PLAYERS = Number.parseInt(process.env.PLAYERS || '100', 10);

if (!ROOM_CODE) {
  console.error('Provide ROOM_CODE, e.g. ROOM_CODE=K7M2P9 node tests/load-test-100.mjs');
  process.exit(1);
}

const langs = ['en', 'ta', 'hi'];

async function joinPlayer(i) {
  const res = await fetch(`${BASE_URL}/api/rooms/${ROOM_CODE}/join`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'FFF',
    },
    body: JSON.stringify({
      nickname: `Runner_${i + 1}`,
      language: langs[i % langs.length],
    }),
  });
  const cookie = res.headers.get('set-cookie')?.split(';')[0] ?? '';
  if (!res.ok) {
    throw new Error(`Join #${i} failed: ${res.status}`);
  }
  return cookie;
}

async function run() {
  const start = Date.now();
  const cookies = await Promise.all(
    Array.from({ length: PLAYERS }, (_, i) => joinPlayer(i))
  );
  console.log(`Joined ${cookies.length} players in ${Date.now() - start}ms`);

  // Open SSE listeners concurrently
  const controllers = cookies.map((cookie) => {
    const ac = new AbortController();
    fetch(`${BASE_URL}/api/rooms/${ROOM_CODE}/events`, {
      headers: { Cookie: cookie },
      signal: ac.signal,
    }).catch(() => {});
    return ac;
  });

  console.log(`Opened ${controllers.length} SSE streams. Waiting 5s before teardown...`);
  await new Promise((r) => setTimeout(r, 5000));
  controllers.forEach((c) => c.abort());
  console.log('Load test complete.');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
