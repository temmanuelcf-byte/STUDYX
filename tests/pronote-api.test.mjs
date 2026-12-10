import test from 'node:test';
import assert from 'node:assert/strict';
import {createPronoteAPI, PronoteError} from '../src/pronote/api.mjs';

const json = (value, status = 200, headers = {}) => new Response(JSON.stringify(value), {
  status, headers: {'Content-Type': 'application/json; charset=utf-8', ...headers},
});
function scripted(responses) {
  const calls = [];
  return {
    calls,
    fetcher: async (url, options) => {
      calls.push({url, options});
      const next = responses.shift();
      assert.notEqual(next, undefined, 'Unexpected connector request');
      if (next instanceof Error) throw next;
      return next;
    },
  };
}

test('PRONOTE requests stay on the same origin and cannot reuse HTTP caches or redirects', async () => {
  const stub = scripted([json({connected: false, csrfToken: 'nonce-A'}), json({connected: true}), json({syncedAt: '2026-12-06T08:00:00-10:00'}), json({connected: false})]);
  const api = createPronoteAPI('account-A', stub.fetcher);
  await api.status();
  await api.connectDemo();
  await api.sync();
  await api.disconnect();
  assert.deepEqual(stub.calls.map(c => c.url), ['/api/pronote/status', '/api/pronote/connect/demo', '/api/pronote/sync', '/api/pronote/disconnect']);
  for (const {options} of stub.calls) {
    assert.equal(options.credentials, 'same-origin');
    assert.equal(options.cache, 'no-store');
    assert.equal(options.redirect, 'error');
    assert.equal(options.headers.Accept, 'application/json');
    assert.equal(options.headers['X-STUDYX-Workspace'], 'account-A');
    assert.ok(options.signal instanceof AbortSignal);
  }
  assert.equal(stub.calls[0].options.method, 'GET');
  assert.equal(stub.calls[0].options.body, undefined);
  for (const {options} of stub.calls.slice(1)) {
    assert.equal(options.method, 'POST');
    assert.equal(options.headers['Content-Type'], 'application/json');
    assert.equal(options.headers['X-STUDYX-CSRF'], 'nonce-A');
    assert.deepEqual(JSON.parse(options.body), {});
  }
});

test('CSRF nonce rotation and forget are local to each STUDYX workspace API', async () => {
  const a = scripted([json({csrfToken: 'nonce-A'}), json({csrfToken: 'nonce-A-rotated'}), json({}), json({})]);
  const b = scripted([json({csrfToken: 'nonce-B'}), json({})]);
  const apiA = createPronoteAPI('A', a.fetcher);
  const apiB = createPronoteAPI('B', b.fetcher);
  await apiA.status(); await apiB.status();
  await apiA.sync(); await apiA.sync(); await apiB.sync();
  apiA.forget(); await apiA.sync();
  assert.equal(a.calls[1].options.headers['X-STUDYX-CSRF'], 'nonce-A');
  assert.equal(a.calls[2].options.headers['X-STUDYX-CSRF'], 'nonce-A-rotated');
  assert.equal(a.calls[3].options.headers['X-STUDYX-CSRF'], '');
  assert.equal(b.calls[1].options.headers['X-STUDYX-CSRF'], 'nonce-B');
  assert.equal(b.calls[1].options.headers['X-STUDYX-Workspace'], 'B');
});

test('QR material is only carried in the connection POST body, never in a URL or headers', async () => {
  const stub = scripted([json({connected: true})]);
  const api = createPronoteAPI('A', stub.fetcher);
  const payload = {qrCode: {login: 'private-login', jeton: 'PRIVATE_QR_TOKEN', url: 'https://9840394f.index-education.net/pronote/mobile.eleve.html'}, pin: '9182'};
  await api.connectQR(payload);
  const {url, options} = stub.calls[0];
  assert.equal(url, '/api/pronote/connect/qr');
  assert.deepEqual(JSON.parse(options.body), payload);
  assert.doesNotMatch(url + JSON.stringify(options.headers), /PRIVATE_QR_TOKEN|private-login|9182/);
  assert.equal(options.headers.Authorization, undefined);
});

test('the API does not touch localStorage, sessionStorage or IndexedDB for QR credentials or CSRF', async () => {
  const names = ['localStorage', 'sessionStorage', 'indexedDB'];
  const previous = new Map(names.map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)]));
  const accessed = [];
  try {
    for (const name of names) Object.defineProperty(globalThis, name, {configurable: true, get() { accessed.push(name); throw new Error('Credential storage access is forbidden'); }});
    const stub = scripted([json({csrfToken: 'PRIVATE_CSRF_NONCE'}), json({connected: true}), json({connected: false})]);
    const api = createPronoteAPI('A', stub.fetcher);
    await api.status();
    await api.connectQR({qrCode: {login: 'private', jeton: 'PRIVATE_TOKEN', url: 'https://9840394f.index-education.net/pronote/mobile.eleve.html'}, pin: '1234'});
    await api.disconnect(); api.forget();
    assert.deepEqual(accessed, []);
  } finally {
    for (const name of names) {
      const descriptor = previous.get(name);
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else delete globalThis[name];
    }
  }
});

test('known authentication errors use controlled French messages instead of upstream detail', async () => {
  const api = createPronoteAPI('A', async () => json({detail: {code: 'auth_failed', message: 'PRIVATE_TOKEN at https://secret.invalid/?jeton=PRIVATE_TOKEN', traceback: 'PRIVATE_TOKEN'}}, 401));
  await assert.rejects(api.connectQR({}), e => {
    assert.ok(e instanceof PronoteError);
    assert.equal(e.code, 'AUTH_FAILED');
    assert.match(e.message, /Connexion refusée/);
    assert.doesNotMatch(e.message, /PRIVATE_TOKEN|secret\.invalid|traceback/);
    return true;
  });
});

test('unknown upstream error codes are not reflected back as possible secrets', async () => {
  const api = createPronoteAPI('A', async () => json({error: {code: 'PRIVATE_TOKEN_IN_UPSTREAM_CODE', message: 'PRIVATE_DETAIL'}}, 502));
  await assert.rejects(api.sync(), e => {
    assert.equal(e.code, 'UPSTREAM_UNAVAILABLE');
    assert.doesNotMatch(e.message + e.code, /PRIVATE_TOKEN|PRIVATE_DETAIL/);
    return true;
  });
});

test('an unsupported second factor asks for user action through a dedicated controlled error', async () => {
  const api = createPronoteAPI('A', async () => json({error: {code: 'SECOND_FACTOR_REQUIRED', message: 'PRIVATE_SECURITY_CHALLENGE'}}, 401));
  await assert.rejects(api.connectQR({}), e => {
    assert.equal(e.code, 'SECOND_FACTOR_REQUIRED');
    assert.match(e.message, /sécurité|validation|PIN|officiel/i);
    assert.doesNotMatch(e.message, /PRIVATE_SECURITY_CHALLENGE/);
    return true;
  });
});

test('upstream version incompatibility is distinguishable from a temporary outage', async () => {
  const stub = scripted([json({error: {code: 'UPSTREAM_UNAVAILABLE'}}, 502), json({error: {code: 'UPSTREAM_INCOMPATIBLE', message: 'PRIVATE_PROTOCOL_DUMP'}}, 502)]);
  const api = createPronoteAPI('A', stub.fetcher);
  let outageMessage;
  await assert.rejects(api.sync(), e => {outageMessage = e.message; return e.code === 'UPSTREAM_UNAVAILABLE';});
  await assert.rejects(api.sync(), e => {
    assert.equal(e.code, 'UPSTREAM_INCOMPATIBLE');
    assert.match(e.message, /version|compatible/i);
    assert.notEqual(e.message, outageMessage);
    assert.doesNotMatch(e.message, /PRIVATE_PROTOCOL_DUMP/);
    return true;
  });
});

test('HTTP 401 and 429 have controlled fallback codes even without an error envelope', async () => {
  const stub = scripted([json({}, 401), json({}, 429, {'Retry-After': '120'})]);
  const api = createPronoteAPI('A', stub.fetcher);
  await assert.rejects(api.status(), e => e.code === 'SESSION_EXPIRED');
  await assert.rejects(api.sync(), e => e.code === 'RATE_LIMITED' && e.retryAfterSeconds === 120);
});

test('retry timing accepts a positive numeric envelope but rejects negative or nonfinite values', async () => {
  const stub = scripted([
    json({error: {code: 'RATE_LIMITED', retryAfterSeconds: 45}}, 429),
    json({error: {code: 'RATE_LIMITED', retryAfterSeconds: -5}}, 429),
    json({error: {code: 'RATE_LIMITED', retryAfterSeconds: 'Infinity'}}, 429),
    json({detail: {code: 'RATE_LIMITED', retryAfterSeconds: 'not-a-number'}}, 429),
  ]);
  const api = createPronoteAPI('A', stub.fetcher);
  await assert.rejects(api.sync(), e => e.retryAfterSeconds === 45);
  for (let i = 0; i < 3; i++) await assert.rejects(api.sync(), e => e.retryAfterSeconds === 0);
});

test('HTML hosting fallbacks, malformed JSON and failed fetches become backend-unavailable errors', async () => {
  const stub = scripted([
    new Response('<html>STUDYX fallback PRIVATE_TOKEN</html>', {headers: {'Content-Type': 'text/html'}}),
    new Response('PRIVATE_MALFORMED_JSON', {headers: {'Content-Type': 'application/json'}}),
    new Error('Network failure PRIVATE_NETWORK_DETAIL'),
  ]);
  const api = createPronoteAPI('A', stub.fetcher);
  for (let i = 0; i < 3; i++) await assert.rejects(api.status(), e => {
    assert.ok(e instanceof PronoteError);
    assert.equal(e.code, 'CONNECTOR_UNAVAILABLE');
    assert.doesNotMatch(e.message, /PRIVATE|fallback|JSON|Network failure/);
    return true;
  });
});

test('resume uses the latest STUDYX access token and the status CSRF nonce', async () => {
  const stub = scripted([json({csrfToken: 'nonce-A', linkState: 'remembered'}), json({connected: true})]);
  let token = 'test-access-before-refresh';
  const api = createPronoteAPI('A', stub.fetcher, () => token);
  await api.status();
  token = 'test-access-after-refresh';
  await api.resume();
  assert.equal(stub.calls[0].options.headers.Authorization, 'Bearer test-access-before-refresh');
  assert.equal(stub.calls[1].url, '/api/pronote/resume');
  assert.equal(stub.calls[1].options.headers.Authorization, 'Bearer test-access-after-refresh');
  assert.equal(stub.calls[1].options.headers['X-STUDYX-CSRF'], 'nonce-A');
  assert.deepEqual(JSON.parse(stub.calls[1].options.body), {});
});

test('guest requests omit account authorization even when a token accessor is available', async () => {
  const stub = scripted([json({connected: false})]);
  const api = createPronoteAPI('guest', stub.fetcher, () => { throw Error('Unexpected account lookup'); });
  await api.status();
  assert.equal(stub.calls[0].options.headers.Authorization, undefined);
});
