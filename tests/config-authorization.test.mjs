import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import vm from 'node:vm';

// Isolated route/guard regression using their actual source and explicit test doubles.
// No Next.js runtime, databases, external requests, or real tokens are used.
const source = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
function loadFunction(file, name, bindings) {
  const stripped = source(file).replace(/^import .*;\r?$/gm, '').replace(/^export /gm, '');
  const js = stripTypeScriptTypes(stripped, { mode: 'strip' });
  return vm.runInNewContext(`${js}\n${name};`, bindings);
}

function setup(role, token = 'test-token') {
  let reads = 0, decrypts = 0;
  const ApiResponse = {
    unauthorized: (message = 'Unauthorized') => ({ status: 401, message }),
    success: (data) => ({ status: 200, data }),
    error: (message) => ({ status: 500, message }),
  };
  const requireAuth = loadFunction('src/lib/auth-guard.ts', 'requireAuth', {
    ApiResponse,
    cookies: async () => ({ get: () => token ? { value: token } : undefined }),
    verifySession: async () => role ? { username: 'test-user', role } : null,
  });
  const GET = loadFunction('src/app/api/config/route.ts', 'GET', {
    ApiResponse, requireAuth, console,
    prisma: { systemConfig: { findUnique: async () => {
      reads++;
      return { getKeys: { example: 'ciphertext' }, telegramToken: 'ciphertext', whatsappToken: 'ciphertext' };
    } } },
    decryptData: () => { decrypts++; return 'fake-decoded'; },
  });
  return { GET, counts: () => [reads, decrypts] };
}

for (const [label, role, token] of [
  ['anonymous', null, ''], ['invalid session', null, 'test-token'], ['operator', 'operator', 'test-token'],
]) {
  test(`${label} receives no configuration and triggers no DB/secret read`, async () => {
    const { GET, counts } = setup(role, token);
    const result = await GET();
    assert.equal(result.status, 401);
    assert.equal(result.data, undefined);
    assert.deepEqual(counts(), [0, 0]);
  });
}

test('admin retains access to configuration', async () => {
  const { GET, counts } = setup('admin');
  const result = await GET();
  assert.equal(result.status, 200);
  assert.equal(result.data.apiKeys[0].key, 'fake-decoded');
  assert.deepEqual(counts(), [1, 3]);
});

test('settings does not fetch or display admin controls for unauthorized users (source contract)', () => {
  const ui = source('src/app/console/settings/page.tsx');
  assert.ok(ui.indexOf('if (role !== "admin")') < ui.indexOf('await apiClient.getConfig()'));
  for (const tab of ['api', 'users', 'notifications']) {
    assert.ok(ui.includes(`currentUserRole === "admin" && tab === "${tab}"`));
  }
});
