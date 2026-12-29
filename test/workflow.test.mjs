import assert from 'node:assert/strict';
import test from 'node:test';
import { businesses } from '../public/businesses.js';
import { addReply, advanceDay, askQuestion, estimate, markHandled, sample, sources, startEnquiry } from '../public/workflow.js';

const rates = ['100', '25', '45'];
const fromMessage = message => startEnquiry('website', { ...sample, message });
const messageTypes = enquiry => enquiry.messages.map(({ type }) => type);

test('each source immediately records one acknowledgement and one owner alert with missing details', () => {
  for (const source of Object.keys(sources)) {
    const enquiry = startEnquiry(source, {});
    assert.deepEqual(messageTypes(enquiry), ['acknowledgement']);
    assert.deepEqual(enquiry.activity.map(({ text }) => text), [
      `${sources[source].receipt} received`, 'Customer acknowledgement simulated', 'Owner alert simulated',
    ]);
  }
});

test('each business receives one enquiry per submission, with a matching acknowledgement and owner alert', () => {
  for (const business of businesses) {
    for (const source of Object.keys(sources)) {
      const enquiry = startEnquiry(source, business.sample, business);

      assert.deepEqual(enquiry.business, { id: business.id, name: business.name });
      assert.deepEqual(enquiry.details, business.sample);
      assert.deepEqual(messageTypes(enquiry), ['acknowledgement']);
      assert.ok(enquiry.messages[0].text.includes(business.name));
      assert.deepEqual(enquiry.activity.map(({ text }) => text), [
        `${sources[source].receipt} received`, 'Customer acknowledgement simulated', 'Owner alert simulated',
      ]);
    }
  }
});

test('an unanswered enquiry gets one check-in on day one', () => {
  const enquiry = fromMessage(sample.message);
  advanceDay(enquiry);
  advanceDay(enquiry);
  assert.deepEqual(messageTypes(enquiry), ['acknowledgement', 'checkIn']);
  assert.equal(enquiry.messages[1].day, 1);
});

test('a customer reply, owner reply or handled callback suppresses the check-in', () => {
  for (const respond of [
    enquiry => addReply(enquiry, 'customer', 'Thanks, can you call tomorrow?'),
    enquiry => addReply(enquiry, 'owner', 'Thanks, we can arrange a visit.'),
    markHandled,
  ]) {
    const enquiry = fromMessage(sample.message);
    respond(enquiry);
    advanceDay(enquiry);
    advanceDay(enquiry);
    assert.ok(!messageTypes(enquiry).includes('checkIn'));
    assert.equal(enquiry.activity.filter(event => event.text.startsWith('Check-in skipped')).length, 1);
  }
});

test('a single simulated question can collect the missing tile count', () => {
  const enquiry = fromMessage('I have some broken roof tiles.');
  assert.match(estimate(enquiry, rates).review, /exact count/);
  askQuestion(enquiry, 'How many roof tiles are broken?');
  askQuestion(enquiry, 'When did it happen?');
  addReply(enquiry, 'customer', 'Four in total.');
  assert.deepEqual(messageTypes(enquiry), ['acknowledgement', 'question', 'customer']);
  assert.deepEqual(estimate(enquiry, rates), { quantity: 4, low: '£200', high: '£280' });
});

test('the rate card gives the default range and applies edits in pence', () => {
  const enquiry = fromMessage(sample.message);
  assert.deepEqual(estimate(enquiry, rates), { quantity: 4, low: '£200', high: '£280' });
  assert.deepEqual(estimate(fromMessage('Hi. Four roof tiles broke last night.'), rates), { quantity: 4, low: '£200', high: '£280' });
  assert.deepEqual(estimate(enquiry, ['110', '20.25', '35.50']), { quantity: 4, low: '£191', high: '£252' });
  assert.match(estimate(enquiry, ['100', '45', '25']).review, /valid rate card/);
});

test('unclear quantities and jobs outside the supported scope have no price', () => {
  for (const message of [
    'Can you repair my gutter?', 'I have broken roof tiles.', 'About four broken roof tiles.',
    'Four or five broken roof tiles.', 'Four broken roof tiles and a gutter repair.',
    'There are no broken roof tiles.', '4.5 broken roof tiles.', 'Three broken roof tiles, maybe five broken roof tiles.',
    'Four broken tiles, maybe five.', 'I already replaced four broken roof tiles.', 'There are four broken tiles in my bathroom.',
  ]) {
    assert.ok(estimate(fromMessage(message), rates).review, message);
  }
});
