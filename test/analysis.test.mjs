import assert from 'node:assert/strict';
import test from 'node:test';
import { analyseEnquiry } from '../server.mjs';

const initial = {
  source: 'Email', firstName: 'Alex', postcode: 'LS6 1AB', message: 'Some roof tiles broke overnight.',
  followUpQuestion: '', customerReplies: [],
};
const question = 'How many roof tiles are broken?';
const signal = new AbortController().signal;

function responseWith(output, status = 'completed') {
  return new Response(JSON.stringify({ status, output: [{ type: 'reasoning' }, { type: 'message', content: [output] }] }));
}

test('the Responses API receives the new sample and then the simulated question and answer', async () => {
  const inputs = [];
  const fetchResponse = async (url, options) => {
    assert.equal(url, 'https://api.openai.com/v1/responses');
    assert.equal(options.headers.Authorization, 'Bearer fake-key');
    const body = JSON.parse(options.body);
    assert.equal(body.model, 'gpt-5.4-mini');
    assert.equal(body.store, false);
    assert.equal(body.text.format.type, 'json_schema');
    assert.equal(body.text.format.strict, true);
    const input = JSON.parse(body.input);
    inputs.push(input);
    const answered = input.customerReplies.length > 0;
    const analysis = {
      summary: answered ? 'Four roof tiles broke overnight.' : 'Roof tiles broke overnight.',
      urgency: 'unknown', urgencyReason: 'The enquiry gives no current leak information.',
      serviceFit: 'in_scope', serviceFitReason: 'Roofing repair in LS6.',
      suggestedReply: answered ? 'Hi Alex, thanks for confirming the four tiles.' : 'Hi Alex, thanks for the details about your roof.',
      followUpQuestion: answered ? '' : question,
    };
    return responseWith({ type: 'output_text', text: JSON.stringify(analysis) });
  };

  const first = await analyseEnquiry(initial, 'fake-key', signal, fetchResponse);
  assert.equal(first.followUpQuestion, question);
  const updated = { ...initial, followUpQuestion: first.followUpQuestion, customerReplies: ['Four in total.'] };
  const second = await analyseEnquiry(updated, 'fake-key', signal, fetchResponse);
  assert.deepEqual(inputs, [initial, updated]);
  assert.match(second.summary, /Four/);
  assert.match(second.suggestedReply, /four/);
  assert.equal(second.followUpQuestion, '');
});

test('refused and incomplete Responses API results fail cleanly', async () => {
  const refusal = async () => responseWith({ type: 'refusal', refusal: 'Unable to process' });
  const incomplete = async () => responseWith({ type: 'output_text', text: '{' }, 'incomplete');
  await assert.rejects(analyseEnquiry(initial, 'fake-key', signal, refusal), /did not analyse/);
  await assert.rejects(analyseEnquiry(initial, 'fake-key', signal, incomplete), /incomplete/);
});
