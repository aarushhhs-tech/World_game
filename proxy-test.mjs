// No live model or real secret needed. Exercise the actual HTTP gateway locally.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import http from 'node:http';
const listen = http.Server.prototype.listen;
let server;
http.Server.prototype.listen = function () {
  server = this;
  return listen.call(this, 0, '127.0.0.1');
};
const client = globalThis.fetch;
globalThis.fetch = async (url, { body }) => {
  assert.equal(url, 'https://api.anthropic.com/v1/messages');
  const data = JSON.parse(body);
  assert(data.system.includes('fictional'));
  return Response.json({ content: [{ type: 'text', text: JSON.stringify({ narration: 'Test briefing' }) }] });
};
Object.assign(process.env, {
  ALLOWED_ORIGIN: 'http://localhost:8000',
  DAILY_LIMIT: '2',
  ANTHROPIC_API_KEY: 'mock',
  CLAUDE_MODEL: 'mock',
  TRUST_ONE_PROXY: '0',
});
await import('./proxy.mjs');
await once(server, 'listening');
try {
  const send = (context, origin = process.env.ALLOWED_ORIGIN) =>
    client('http://127.0.0.1:' + server.address().port + '/command', {
      method: 'POST',
      headers: { origin, 'content-type': 'application/json' },
      body: JSON.stringify({ context, text: 'Test', state: {} }),
    });
  assert.equal((await send('', 'https://denied.invalid')).status, 403);
  const a = await send('');
  assert.equal(a.status, 200);
  assert.equal(a.headers.get('x-intel-remaining'), '1');
  assert.equal((await a.json()).narration, 'Test briefing');
  assert.equal((await send('world')).status, 200);
  assert.equal((await send('')).status, 429);
  console.log('Mock gateway tests passed');
} finally {
  server.close();
  http.Server.prototype.listen = listen;
  globalThis.fetch = client;
}
