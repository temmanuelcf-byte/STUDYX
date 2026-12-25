import assert from 'node:assert/strict';
import {chromium} from 'playwright';

// Run against Vite with VITE_SUPABASE_URL=https://studyx-auth.test and a fixture publishable key.
const base = process.env.STUDYX_TEST_URL || 'http://127.0.0.1:5183';
const users = {
  'alice@example.invalid': '11111111-1111-4111-8111-111111111111',
  'bob@example.invalid': '22222222-2222-4222-8222-222222222222',
};
const alice = users['alice@example.invalid'];
const linked = new Set([alice]);
const active = new Set();
const resumes = [];
const unauthorized = [];
const latestSync = new Date().toISOString();

function tokenFor(id) {
  const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  return encode({alg: 'HS256', typ: 'JWT'}) + '.' + encode({
    sub: id, exp: Math.floor(Date.now() / 1000) + 3600, aud: 'authenticated', role: 'authenticated',
  }) + '.test-signature';
}
const tokens = new Map(Object.values(users).map(id => ['Bearer ' + tokenFor(id), id]));
const authUser = (id, email) => ({
  id, email, aud: 'authenticated', role: 'authenticated', created_at: latestSync,
  app_metadata: {provider: 'email', providers: ['email']}, user_metadata: {display_name: email.split('@')[0]},
});
const browser = await chromium.launch();
const context = await browser.newContext({reducedMotion: 'reduce'});
try {
  await context.route(/^https:\/\/.*supabase\.co\//, route => route.abort());
  await context.route('https://studyx-auth.test/**', route => {
    const path = new URL(route.request().url()).pathname;
    const request = route.request();
    if (path.endsWith('/token')) {
      const email = request.postDataJSON().email;
      const id = users[email];
      return route.fulfill({json: {
        access_token: [...tokens].find(([, value]) => value === id)[0].slice(7), token_type: 'bearer',
        expires_in: 3600, refresh_token: 'fixture-refresh', user: authUser(id, email),
      }});
    }
    if (path.endsWith('/studyx_backups')) return route.fulfill({json: null});
    return route.fulfill({json: {}});
  });
  await context.route('**/api/pronote/**', route => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    const headers = request.headers();
    const workspace = headers['x-studyx-workspace'];
    const authenticated = tokens.get(headers.authorization);
    if (workspace !== 'guest' && workspace !== authenticated || workspace === 'guest' && headers.authorization) {
      unauthorized.push(workspace);
      return route.fulfill({status: 401, json: {error: {code: 'STUDYX_AUTH_REQUIRED'}}});
    }
    const csrf = 'fixture-csrf-' + workspace;
    if (request.method() === 'POST') assert.equal(headers['x-studyx-csrf'], csrf);
    if (path.endsWith('/resume')) {
      assert(linked.has(workspace), 'Only a remembered link can resume');
      resumes.push(workspace);
      active.add(workspace);
    } else if (path.endsWith('/disconnect')) {
      linked.delete(workspace);
      active.delete(workspace);
      return route.fulfill({json: {disconnected: true}});
    } else assert(path.endsWith('/status'), path);
    const connected = active.has(workspace);
    return route.fulfill({json: {
      connected, csrfToken: csrf, linked: linked.has(workspace),
      linkState: connected ? 'active' : linked.has(workspace) ? 'remembered' : 'temporary',
      mode: connected ? 'school' : null, lastSync: connected ? latestSync : null,
    }});
  });

  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  const statusPanel = page.getByRole('region', {name: 'État du connecteur'});
  async function login(email) {
    await page.goto(base + '/#/connexion');
    await page.getByLabel('Adresse e-mail', {exact: true}).fill(email);
    await page.getByLabel('Mot de passe', {exact: true}).fill('Mot de passe de test seulement');
    await page.getByRole('button', {name: 'Me connecter', exact: true}).click();
    await page.getByRole('heading', {name: /Révisions du jour/, level: 1}).waitFor();
    await page.goto(base + '/#/pronote');
  }
  async function logout() {
    await page.goto(base + '/#/compte');
    await page.getByRole('button', {name: 'Me déconnecter', exact: true}).click();
    await page.getByRole('heading', {name: /Les idées/, level: 1}).waitFor();
  }

  await login('alice@example.invalid');
  await statusPanel.getByRole('heading', {name: 'PRONOTE connecté', exact: true}).waitFor();
  await statusPanel.getByText('La liaison est enregistrée sur ce Mac pour ce compte STUDYX.').waitFor();
  assert.deepEqual(resumes, [alice]);

  active.clear(); // Represent a restarted backend with the same Mac vault.
  await page.reload();
  await statusPanel.getByRole('heading', {name: 'PRONOTE connecté', exact: true}).waitFor();
  assert.deepEqual(resumes, [alice, alice]);

  await logout();
  await login('bob@example.invalid');
  await statusPanel.getByRole('heading', {name: 'Prêt à connecter', exact: true}).waitFor();
  await logout();
  await login('alice@example.invalid');
  await statusPanel.getByRole('heading', {name: 'PRONOTE connecté', exact: true}).waitFor();
  assert.deepEqual(resumes, [alice, alice], 'Switching accounts preserves the original active connection');

  await page.getByRole('button', {name: 'Déconnecter', exact: true}).click();
  await statusPanel.getByRole('heading', {name: 'Prêt à connecter', exact: true}).waitFor();
  await page.reload();
  await statusPanel.getByRole('heading', {name: 'Prêt à connecter', exact: true}).waitFor();
  assert.equal(linked.has(alice), false);
  assert.deepEqual(resumes, [alice, alice], 'An explicit disconnect prevents automatic resume');
  assert.deepEqual(unauthorized, []);
  console.log('PRONOTE navigateur : reprise après redémarrage simulé, isolation des comptes et retrait permanent vérifiés.');
} finally {
  await browser.close();
}
