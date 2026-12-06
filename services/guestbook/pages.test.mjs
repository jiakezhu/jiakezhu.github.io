import assert from 'node:assert/strict';
import test from 'node:test';
import gateway from './pages/public/_worker.js';

test('the Pages ingress preserves the API request and replaces a spoofed rate-limit address', async () => {
  const origin = 'https://jiakezhu.github.io';
  const url = 'https://jiake-notes-api.pages.dev/review?state=pending';
  const request = new Request(url, { method: 'PATCH', headers: {
    Origin: origin, 'CF-Connecting-IP': '192.0.2.2', 'X-Notes-Client-IP': '192.0.2.9',
    Authorization: 'Bearer example', 'Content-Type': 'application/json'
  }, body: '{"id":1,"action":"hide"}' });
  const response = await gateway.fetch(request, { NOTES: { async fetch(forwarded) {
    assert.equal(forwarded.url, url);
    assert.equal(forwarded.method, 'PATCH');
    assert.equal(forwarded.headers.get('Origin'), origin);
    assert.equal(forwarded.headers.get('Authorization'), 'Bearer example');
    assert.equal(forwarded.headers.get('X-Notes-Client-IP'), '192.0.2.2');
    assert.deepEqual(await forwarded.json(), { id: 1, action: 'hide' });
    return new Response(null, { status: 204 });
  } } });
  assert.equal(response.status, 204);
});

test('the Pages ingress does not expose another path on the background Worker', async () => {
  assert.equal((await gateway.fetch(new Request('https://jiake-notes-api.pages.dev/private'), {})).status, 404);
});
