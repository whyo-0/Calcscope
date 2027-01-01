const { afterEach, beforeEach, test } = require('node:test');
const assert = require('node:assert/strict');

let handler;
let originalFetch;
let originalKey;
let originalOrigins;
let originalModel;

beforeEach(async () => {
  ({ default: handler } = await import('./assistant.ts'));
  originalFetch = global.fetch;
  originalKey = process.env.GEMINI_API_KEY;
  originalOrigins = process.env.ALLOWED_ORIGINS;
  originalModel = process.env.GEMINI_MODEL;
  process.env.GEMINI_API_KEY = 'test-secret';
  process.env.ALLOWED_ORIGINS = 'https://example.github.io,https://calc.example.com';
  process.env.GEMINI_MODEL = 'gemini-2.5-flash';
});

afterEach(() => {
  global.fetch = originalFetch;
  if (originalKey === undefined) delete process.env.GEMINI_API_KEY;
  else process.env.GEMINI_API_KEY = originalKey;
  if (originalOrigins === undefined) delete process.env.ALLOWED_ORIGINS;
  else process.env.ALLOWED_ORIGINS = originalOrigins;
  if (originalModel === undefined) delete process.env.GEMINI_MODEL;
  else process.env.GEMINI_MODEL = originalModel;
});

function request(method, body, origin = 'https://example.github.io', headers = {}) {
  return new Request('https://calc.example.com/api/assistant', {
    method,
    headers: { origin, ...headers, ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
}

test('rejects an origin outside the explicit allowlist', async () => {
  const response = await handler.fetch(request('GET', undefined, 'https://attacker.example'));
  assert.equal(response.status, 403);
});

test('health endpoint confirms configured service without returning credentials', async () => {
  const response = await handler.fetch(request('GET'));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true, provider: 'gemini' });
});

test('handles browser preflight with a bodyless 204 response', async () => {
  const response = await handler.fetch(request('OPTIONS'));
  assert.equal(response.status, 204);
  assert.equal(response.headers.get('access-control-allow-methods'), 'GET, POST, OPTIONS');
  assert.equal(await response.text(), '');
});

test('validates request shape and prompt size before contacting Gemini', async () => {
  global.fetch = async () => { throw new Error('upstream must not be called'); };
  assert.equal((await handler.fetch(request('POST', { prompt: ' ' }))).status, 400);
  assert.equal((await handler.fetch(request('POST', { prompt: 'x'.repeat(20_001) }))).status, 400);
});

test('forwards bounded context with server-only API key and returns model text', async () => {
  let sent;
  global.fetch = async (url, options) => {
    sent = { url: String(url), options };
    return new Response(JSON.stringify({
      candidates: [{ content: { parts: [{ text: 'Explained from the supplied data.' }] } }]
    }), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  const response = await handler.fetch(request('POST', { prompt: 'Computed voltage: 2 V' }));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { text: 'Explained from the supplied data.' });
  assert.equal(sent.options.headers['x-goog-api-key'], 'test-secret');
  assert.equal(sent.url.includes('test-secret'), false);
  assert.match(sent.url, /gemini-2\.5-flash:generateContent$/);
  assert.equal(JSON.parse(sent.options.body).contents[0].parts[0].text, 'Computed voltage: 2 V');
  assert.equal(JSON.parse(sent.options.body).generationConfig.maxOutputTokens, 700);
});

test('does not relay provider error bodies or keys to the browser', async () => {
  global.fetch = async () => new Response('provider details and secrets', { status: 500 });
  const response = await handler.fetch(request('POST', { prompt: 'Explain this result.' }));
  assert.equal(response.status, 502);
  assert.deepEqual(await response.json(), { error: 'Gemini request failed.' });
});

test('fails closed when the server key is missing', async () => {
  delete process.env.GEMINI_API_KEY;
  const response = await handler.fetch(request('POST', { prompt: 'Explain this result.' }));
  assert.equal(response.status, 503);
});
