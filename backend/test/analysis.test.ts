import assert from 'node:assert/strict';
import { request } from 'node:http';
import { once } from 'node:events';
import { test, type TestContext } from 'node:test';
import { createApp } from '../src/app.js';

const clientRequest = 'Build a contact form. Maybe add a booking calendar.';
const validAnalysis = {
  summary: 'The client needs a contact form and may add booking later.',
  confirmed: [
    { title: 'Contact form', quote: 'Build a contact form' },
    { title: 'Mobile app', quote: 'We need a mobile app' },
  ],
  unclear: [{ title: 'Booking calendar', quote: 'Maybe add a booking calendar', reason: 'Tentative' }],
  missing: [{ title: 'Budget', reason: 'No budget specified' }],
  questions: [{ priority: 'High', relatedStatus: 'Missing', text: 'What is the budget?' }],
  draftBrief: {
    title: 'Contact form',
    objective: 'Build a contact form',
    timelineBudget: 'To be confirmed',
    scopeNotes: 'To be confirmed',
    deliverables: [{ text: 'Contact form' }],
  },
};

const modelNames = ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-3.6-flash'];
const rejected = () => Response.json({ error: { message: 'upstream-private-detail' } }, { status: 429 });
const gemini = (text: string, finishReason = 'STOP') => Response.json({
  candidates: [{ finishReason, content: { role: 'model', parts: [{ text }] } }],
});
const router = (text: string) => Response.json({
  choices: [{ finish_reason: 'stop', message: { content: text } }],
});
const validText = JSON.stringify(validAnalysis);

type Provider = (input: RequestInfo | URL, options?: RequestInit) => Response;
type ResponseData = { status: number | undefined; data: Record<string, unknown> };

function mockProviders(t: TestContext, replies: Record<string, Provider>) {
  const calls: string[] = [];
  t.mock.method(globalThis, 'fetch', async (input: RequestInfo | URL, options?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input.toString());
    const modelMatch = url.pathname.match(/\/models\/([^/:]+):generateContent$/);
    const routerBody = typeof options?.body === 'string' ? JSON.parse(options.body) : {};
    const model: string = modelMatch?.[1] ?? routerBody.model;
    calls.push(model);
    const reply = replies[model];
    if (!reply) throw new Error(`Unexpected provider request for ${model}`);
    return reply(input, options);
  });
  return calls;
}

function send(port: number, body?: string, route = '/api/analyse'): Promise<ResponseData> {
  return new Promise((resolve, reject) => {
    const req = request({ port, method: body === undefined ? 'GET' : 'POST', path: route,
      headers: { 'Content-Type': 'application/json' } }, (res) => {
      res.setEncoding('utf8');
      let content = '';
      res.on('data', (chunk) => { content += chunk; });
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(content) });
        } catch (error) {
          reject(error);
        }
      });
      res.on('error', reject);
    });
    req.on('error', reject);
    req.end(body);
  });
}

async function startApp(t: TestContext, { geminiKey = 'gemini-mock', openRouterKey = 'router-mock', models = '', routerModel = '' } = {}) {
  const values = { GEMINI_API_KEY: geminiKey, GEMINI_MODELS: models, OPENROUTER_API_KEY: openRouterKey, OPENROUTER_MODEL: routerModel };
  const previous = Object.fromEntries(Object.keys(values).map((key) => [key, process.env[key]]));
  Object.assign(process.env, values);

  const server = createApp().listen(0);
  t.after(async () => {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  });
  await once(server, 'listening');
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  return address.port;
}

const analyse = (port: number) => send(port, JSON.stringify({ rawRequest: clientRequest }));

test('a valid primary Gemini response stops fallback and checks the evidence', async (t) => {
  const calls = mockProviders(t, { [modelNames[0]]: () => gemini(validText) });
  const result = await analyse(await startApp(t));
  assert.deepEqual(calls, modelNames.slice(0, 1));
  assert.equal(result.status, 200);
  assert.deepEqual(result.data.confirmed, [
    { id: 'c1', title: 'Contact form', quote: 'Build a contact form' },
  ]);
  assert.match(JSON.stringify(result.data.missing), /"title":"Mobile app"/);
  assert.doesNotMatch(JSON.stringify(result.data.missing), /"quote"/);
});

test('provider rejection and incomplete Gemini output advance to the third model', async (t) => {
  const calls = mockProviders(t, {
    [modelNames[0]]: rejected,
    [modelNames[1]]: () => gemini(validText, 'MAX_TOKENS'),
    [modelNames[2]]: () => gemini(validText),
  });
  const result = await analyse(await startApp(t));
  assert.equal(result.status, 200);
  assert.deepEqual(calls, modelNames);
});

test('OpenRouter is tried after all Gemini models fail validation or transport', async (t) => {
  const calls = mockProviders(t, {
    [modelNames[0]]: () => gemini('{invalidJson'),
    [modelNames[1]]: () => gemini('{"summary":"Incomplete"}'),
    [modelNames[2]]: () => { throw new DOMException('Mock provider timeout', 'TimeoutError'); },
    'openrouter/free': () => router(validText),
  });
  const result = await analyse(await startApp(t));
  assert.equal(result.status, 200);
  assert.equal(result.data.summary, validAnalysis.summary);
  assert.deepEqual(calls, [...modelNames, 'openrouter/free']);
});

test('an exhausted fallback returns a safe AI error without provider details', async (t) => {
  const calls = mockProviders(t, {
    [modelNames[0]]: rejected, [modelNames[1]]: rejected, [modelNames[2]]: rejected, 'openrouter/free': rejected,
  });
  const result = await analyse(await startApp(t));
  assert.deepEqual(calls, [...modelNames, 'openrouter/free']);
  assert.equal(result.status, 503);
  assert.equal(result.data.code, 'AI_UNAVAILABLE');
  assert.doesNotMatch(JSON.stringify(result), /upstream-private-detail|gemini-mock|router-mock/);
});

test('OpenRouter alone works when only its key is configured', async (t) => {
  const calls = mockProviders(t, { 'custom/router': () => router(validText) });
  const result = await analyse(await startApp(t, { geminiKey: '', routerModel: 'custom/router' }));
  assert.equal(result.status, 200);
  assert.deepEqual(calls, ['custom/router']);
});

test('deduplicates the configured Gemini sequence and honours its order', async (t) => {
  const calls = mockProviders(t, { 'custom-first': rejected, 'custom-second': () => gemini(validText) });
  const result = await analyse(await startApp(t, { models: 'custom-first,custom-first,custom-second' }));
  assert.equal(result.status, 200);
  assert.deepEqual(calls, ['custom-first', 'custom-second']);
});

test('HTTP validation rejects malformed and oversized requests before calling the providers', async (t) => {
  const calls = mockProviders(t, {});
  const port = await startApp(t, { geminiKey: '', openRouterKey: '' });
  assert.equal((await send(port, undefined, '/api/health')).status, 200);
  assert.equal((await send(port, '{')).status, 400);
  assert.equal((await send(port, '{"rawRequest":"  "}')).status, 400);
  assert.equal((await send(port, JSON.stringify({ rawRequest: 'a'.repeat(20_001) }))).status, 400);
  assert.equal((await send(port, JSON.stringify({ rawRequest: 'a'.repeat(110_000) }))).status, 413);
  const result = await analyse(port);
  assert.equal(result.status, 503);
  assert.equal(result.data.code, 'AI_NOT_CONFIGURED');
  assert.deepEqual(calls, []);
});
