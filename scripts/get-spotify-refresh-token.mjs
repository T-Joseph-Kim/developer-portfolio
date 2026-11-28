/* global process, Buffer, console */
// One-off helper: get a new SPOTIFY_REFRESH_TOKEN for the Activity Hub "Recently Played" card.
//
// 1. In the Spotify Developer Dashboard (https://developer.spotify.com/dashboard) open your app → Settings
//    and make sure this Redirect URI is listed:  http://127.0.0.1:8888/callback
// 2. Run (from the repo root):
//      node scripts/get-spotify-refresh-token.mjs <CLIENT_ID> <CLIENT_SECRET>
// 3. Open the printed URL, approve, and copy the refresh token it prints into Vercel
//    (Project → Settings → Environment Variables → SPOTIFY_REFRESH_TOKEN), then redeploy.

import http from 'node:http';
import crypto from 'node:crypto';

const [clientId, clientSecret] = process.argv.slice(2);
if (!clientId || !clientSecret) {
  console.error('Usage: node scripts/get-spotify-refresh-token.mjs <CLIENT_ID> <CLIENT_SECRET>');
  process.exit(1);
}

const PORT = 8888;
const REDIRECT_URI = `http://127.0.0.1:${PORT}/callback`;
const SCOPE = 'user-read-recently-played';
const state = crypto.randomBytes(16).toString('hex');

const authUrl =
  'https://accounts.spotify.com/authorize?' +
  new URLSearchParams({ response_type: 'code', client_id: clientId, scope: SCOPE, redirect_uri: REDIRECT_URI, state });

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', REDIRECT_URI);
  if (url.pathname !== '/callback') {
    res.writeHead(404).end();
    return;
  }

  const finish = (status, message) => {
    res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' }).end(message);
    server.close();
  };

  if (url.searchParams.get('state') !== state) return finish(400, 'State mismatch, run the script again.');
  const error = url.searchParams.get('error');
  if (error) return finish(400, `Spotify returned an error: ${error}`);

  const tokenRes = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`,
    },
    body: new URLSearchParams({ grant_type: 'authorization_code', code: url.searchParams.get('code') ?? '', redirect_uri: REDIRECT_URI }),
  });
  const data = await tokenRes.json();

  if (!tokenRes.ok || !data.refresh_token) {
    console.error('\nToken exchange failed:', data);
    return finish(500, 'Token exchange failed, check the terminal.');
  }

  console.log('\nSPOTIFY_REFRESH_TOKEN=' + data.refresh_token + '\n');
  console.log('Paste that into Vercel → Settings → Environment Variables, then redeploy.');
  finish(200, 'Done! Copy the refresh token from your terminal. You can close this tab.');
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Open this URL in your browser and approve access:\n\n${authUrl}\n`);
});
