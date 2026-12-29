import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import test from 'node:test';
import { createWorkspaceApi } from '../workspace.mjs';

function testClient(fetchResponse) {
  const handler = createWorkspaceApi({
    fetchResponse,
    readJSON: request => request.data,
    json: (response, status, value) => Object.assign(response, { status, ...value }),
  });
  let cookie;
  return async function request(action, data = {}) {
    const response = { setHeader: (_name, value) => { cookie = value.split(';')[0]; } };
    await handler({ method: action ? 'POST' : 'GET', headers: { cookie }, data }, response,
      action ? '/api/workspace/' + action : '/api/workspace');
    delete response.setHeader;
    return response;
  };
}

const website = {
  requestId: 'new-plumbing-enquiry',
  business: 'plumbing',
  source: 'website',
  details: { name: 'Alex Morgan', postcode: 'LS6 1AB', email: 'alex@example.com', message: 'The kitchen tap drips.' },
};

test('customer and trader use one enquiry through repeat submission, replies and resolution', async () => {
  const request = testClient();
  await request();
  const initial = await request('enquiry', website);
  const duplicate = await request('enquiry', website);
  assert.equal(duplicate.enquiryId, initial.enquiryId);
  assert.equal(duplicate.workspace.enquiries.length, 1);
  const id = initial.enquiryId;
  assert.deepEqual(duplicate.workspace.enquiries[0].activity.map(({ text }) => text), [
    'Website form received', 'Customer acknowledgement simulated', 'Owner alert simulated',
  ]);

  await request('reply', { id, role: 'owner', message: 'When did the dripping begin?' });
  let current = (await request()).workspace.enquiries[0];
  assert.equal(current.status, 'waiting');
  assert.equal(current.messages.at(-1).text, 'When did the dripping begin?');
  await request('reply', { id, role: 'customer', message: 'Yesterday.' });
  current = (await request()).workspace.enquiries[0];
  assert.equal(current.status, 'new');
  assert.equal(current.messages.at(-1).text, 'Yesterday.');
  await request('next-day');
  assert.equal((await request()).workspace.enquiries[0].messages.filter(({ type }) => type === 'checkIn').length, 0);

  await request('status', { id, status: 'resolved' });
  assert.equal((await request('reply', { id, role: 'customer', message: 'Thanks!' })).status, 409);
  await request('status', { id, status: 'new' });
  assert.equal((await request()).workspace.enquiries[0].status, 'new');

  const roof = await request('enquiry', {
    requestId: 'new-roofing-enquiry', business: 'roofing', source: 'whatsapp', details: { message: 'The roof is leaking.' },
  });
  await request('next-day');
  await request('next-day');
  const quiet = (await request()).workspace.enquiries.find(enquiry => enquiry.id === roof.enquiryId);
  assert.equal(quiet.messages.filter(({ type }) => type === 'checkIn').length, 1);
  assert.match(quiet.messages.at(-1).text, /Ridgeline Roofing/);
});

function modelResponse(text) {
  return new Response(JSON.stringify({
    status: 'completed', output: [{ type: 'message', content: [{ type: 'output_text', text }] }],
  }));
}

test('pasting a key starts live review, updates on customer reply and keeps the key out of snapshots', async () => {
  const key = 'sk-test-key-for-taskora';
  const inputs = [];
  const request = testClient(async (url, options) => {
    assert.equal(url, 'https://api.openai.com/v1/responses');
    if (options.headers.Authorization !== 'Bearer ' + key) return new Response(null, { status: 401 });
    const body = JSON.parse(options.body);
    assert.equal(body.store, false);
    if (!body.text) return modelResponse('OK');
    const input = JSON.parse(body.input);
    inputs.push(input);
    const answered = input.enquiry.messages.some(message => message.text === 'Yesterday.');
    return modelResponse(JSON.stringify({
      summary: 'A dripping tap.', urgency: 'routine', urgencyReason: 'No active flooding.',
      serviceFit: 'in_scope', serviceFitReason: 'Tap repair in Leeds.',
      action: answered ? 'reply' : 'clarify',
      reason: answered ? 'The customer confirmed when it started.' : 'The timing would help understand the job.',
      draft: answered ? 'Thanks for confirming the timing.' : 'When did the dripping start?',
    }));
  });

  async function currentAnalysis() {
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const enquiry = (await request()).workspace.enquiries[0];
      if (enquiry.ai?.state === 'ready') return enquiry.ai.result;
      await delay(5);
    }
    assert.fail('Analysis did not become ready');
  }

  await request();
  const initial = await request('enquiry', website);
  assert.equal((await request('ai-connect', { key: 'sk-test-invalid-for-taskora' })).status, 422);
  const connected = await request('ai-connect', { key });
  assert.equal(connected.workspace.aiConnected, true);
  assert.equal(JSON.stringify(connected).includes(key), false);
  assert.equal((await currentAnalysis()).action, 'clarify');
  assert.equal(JSON.stringify(inputs[0]).includes('alex@example.com'), false);
  assert.equal(inputs[0].business.name, 'Northline Plumbing');

  await request('reply', { id: initial.enquiryId, role: 'customer', message: 'Yesterday.' });
  assert.equal((await currentAnalysis()).action, 'reply');
  const disconnected = await request('ai-disconnect');
  assert.equal(disconnected.workspace.aiConnected, false);
  assert.equal(disconnected.workspace.enquiries[0].ai, null);
});
