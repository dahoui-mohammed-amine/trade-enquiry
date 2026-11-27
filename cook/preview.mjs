import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { createDemoServer } from '../server.mjs';

const output = process.argv[2] ?? 'cook/stills/current';
const baseline = process.argv.includes('--baseline');
await mkdir(output, { recursive: true });
const roofReview = {
  summary: 'Several roof tiles broke after high winds. The customer has not reported water coming in.',
  urgency: 'routine',
  urgencyReason: 'There is no sign of current water ingress or loose material about to fall.',
  serviceFit: 'in_scope',
  serviceFitReason: 'Replacing damaged tiles is part of the business’s roof repair service.',
  action: 'clarify',
  reason: 'A tile count and a photo would help the roofer understand the scope of the repair.',
  draft: 'Hi, thanks for getting in touch. Roughly how many tiles are damaged? If you can take a photo safely from ground level, feel free to send it over.',
};
const plumbingReview = {
  summary: 'The kitchen tap in Headingley has been dripping since Monday, even when fully shut.',
  urgency: 'routine',
  urgencyReason: 'The customer describes a persistent drip and has not reported flooding.',
  serviceFit: 'in_scope',
  serviceFitReason: 'Repairing dripping taps is listed among the business’s plumbing services.',
  action: 'clarify',
  reason: 'A photo and the tap type can help the plumber identify the fittings they may need.',
  draft: 'Hi Alex, thanks for getting in touch. Does your tap have one handle or two? A photo of the tap would be helpful if you can share one.',
};
const server = createDemoServer({
  apiKey: '',
  fetchResponse: async (_, request) => {
    const { text, input } = JSON.parse(request.body);
    const review = text && JSON.parse(input).business.name === 'Northline Plumbing' ? plumbingReview : roofReview;
    return Response.json({
      status: 'completed',
      output: [{ type: 'message', content: [{ type: 'output_text', text: text ? JSON.stringify(review) : 'OK' }] }],
    });
  },
});
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const origin = `http://127.0.0.1:${server.address().port}`;
const profile = await mkdtemp(join(tmpdir(), 'taskora-cook-'));
const chrome = spawn(process.env.TASKORA_CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
  '--headless=new', '--remote-debugging-pipe', '--no-first-run', '--disable-background-networking',
  `--user-data-dir=${profile}`, 'about:blank',
], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });

let callId = 0;
let buffer = '';
const pending = new Map();
const chromeErrors = [];
chrome.on('exit', code => {
  for (const request of pending.values()) request.reject(new Error(`Chrome exited (${code})`));
  pending.clear();
});
chrome.stdio[4].setEncoding('utf8').on('data', chunk => {
  buffer += chunk;
  let end;
  while ((end = buffer.indexOf('\0')) !== -1) {
    const message = JSON.parse(buffer.slice(0, end));
    buffer = buffer.slice(end + 1);
    if (message.method === 'Runtime.exceptionThrown') {
      chromeErrors.push(message.params.exceptionDetails.exception?.description);
    }
    const request = pending.get(message.id);
    if (!request) continue;
    pending.delete(message.id);
    if (message.error) request.reject(new Error(JSON.stringify(message.error)));
    else request.resolve(message.result);
  }
});

function send(method, params = {}, sessionId) {
  const id = ++callId;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    chrome.stdio[3].write(`${JSON.stringify({ id, method, params, sessionId })}\0`);
  });
}

try {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const call = (method, params) => send(method, params, sessionId);
  await call('Runtime.enable');
  const js = async expression => {
    const result = await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
    return result.result.value;
  };
  const selector = value => `document.querySelector(${JSON.stringify(value)})`;
  async function click(value) {
    const { x, y } = await js(`{
      const element = ${selector(value)};
      element.scrollIntoView({ block: "nearest", behavior: "instant" });
      const rect = element.getBoundingClientRect();
      ({ x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 });
    }`);
    await call('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
    await call('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  }
  const visible = value => `Boolean(${selector(value)}?.getClientRects().length)`;
  const fill = (value, text) => js(`{
    const input = ${selector(value)};
    input.value = ${JSON.stringify(text)};
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }`);
  async function until(expression) {
    for (let attempt = 0; attempt < 120; attempt += 1) {
      if (await js(expression)) return;
      await delay(50);
    }
    throw new Error(`Timed out: ${expression}`);
  }
  async function go(path, ready) {
    await call('Page.navigate', { url: origin + path });
    await until(`location.pathname === ${JSON.stringify(path)} && ${visible(ready)}`);
    await js('Promise.all([document.fonts.ready, ...Array.from(document.images, image => image.decode())]).then(() => true)');
  }
  const device = (width, height) => call('Emulation.setDeviceMetricsOverride', {
    width, height, deviceScaleFactor: 1, mobile: width < 650,
  });
  const metrics = {};
  async function checkWidth(label) {
    const dimensions = await js('({ width: innerWidth, height: innerHeight, scrollWidth: document.documentElement.scrollWidth, scrollHeight: document.documentElement.scrollHeight })');
    assert.equal(dimensions.scrollWidth, dimensions.width, label);
    return dimensions;
  }
  async function shot(name) {
    await call('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 1 });
    await delay(160);
    const dimensions = await checkWidth(name);
    const start = performance.now();
    const screenshot = await call('Page.captureScreenshot', { format: 'png' });
    const milliseconds = Math.round(performance.now() - start);
    await writeFile(join(output, `${name}.png`), Buffer.from(screenshot.data, 'base64'));
    metrics[name] = { ...dimensions, screenshotMs: milliseconds };
  }

  const desktopReferenceHeight = process.argv.includes('--reference-viewport') ? 900 : 1000;
  await device(1440, desktopReferenceHeight);
  await go('/', '.trade-card');
  await shot('S01');
  if (await js(visible('.chooser-action'))) {
    await click('.chooser-action');
    assert.equal(await js('location.hash'), '#available-trades');
  }
  await click('a.trade-card[href="/plumbing"]');
  await until(visible('#contact-action'));
  await js('document.querySelector(".hero img").decode()');
  await shot('S02');
  await click('#contact-action');
  await click('[data-channel=website]');
  await device(1440, 660);
  await js('document.querySelector("#contact").scrollIntoView({ behavior: "instant" })');
  await shot('S03');
  await device(1440, desktopReferenceHeight);

  if (!baseline) {
    await go('/enquiries', '.workspace-empty .button');
    assert.match(await js('document.querySelector(".workspace-empty").textContent'), /No enquiries yet/);
  }
  await go('/trader', '[data-action=samples]');
  if (!baseline) await shot('S10');
  await click('[data-action=samples]');
  await until(visible('#thread-title'));
  if (!baseline) {
    assert.ok(await js('document.querySelector("#send-reply").disabled'));
    await fill('#thread-reply', '   ');
    assert.ok(await js('document.querySelector("#send-reply").disabled'));
    await fill('#thread-reply', '');
  }
  await shot('S04');
  if (!baseline) {
    assert.ok(await js(`{
      const queue = document.querySelector('.inbox-queue').getBoundingClientRect();
      const reader = document.querySelector('.inbox-detail').getBoundingClientRect();
      queue.bottom <= reader.top;
    }`), 'Desktop trader queue sits above the reader');
    await click('[data-select]:nth-child(2)');
    assert.match(await js('document.querySelector("#thread-title").textContent'), /Jamie/);
    assert.ok(await js('document.querySelector("#reply-form").getBoundingClientRect().bottom <= innerHeight'), 'Opening a desktop enquiry brings its composer into view');
    await click('.desktop-queue-link');
    assert.equal(await js('location.hash'), '#queue-title');
    await click('[data-select]:first-child');
    assert.match(await js('document.querySelector("#thread-title").textContent'), /Alex/);
    await shot('S14');
  }
  await click('.dashboard-actions [data-action=ai-settings]');
  await fill('#api-key', 'taskora-fixture-key-local-only');
  await click('#key-form [type=submit]');
  await until('!document.querySelector("#settings").open');
  await click('[data-panel=assistant]');
  await until(visible('.draft-preview'));
  await until('document.querySelector("#notification").hidden');
  if (!baseline) await js('document.querySelector(".inbox-detail").scrollIntoView({ block: "start", behavior: "instant" })');
  await shot('S05');
  await click('[data-action=use-draft]');
  assert.match(await js('document.querySelector("#thread-reply").value'), /tap/);
  assert.ok(await js('!document.querySelector("#reply-form [type=submit]").disabled'));
  await click('#reply-form [type=submit]');
  await until('document.querySelector(".conversation-feed").textContent.includes("one handle or two")');
  if (!baseline) assert.ok(await js('document.querySelector("#send-reply").disabled'));
  await click('[data-panel=activity]');
  assert.ok(await js(visible('.activity-feed')));
  await click('[data-action=next-day]');
  await until('document.querySelector(".day-control").textContent.includes("Day 2")');
  await click('[data-business=plumbing]');
  assert.equal(await js('document.querySelectorAll("[data-select]").length'), 2);
  await click('[data-business=all]');
  await click('[data-status=waiting]');
  assert.equal(await js('document.querySelectorAll("[data-select]").length'), 2);
  await click('[data-status=all]');
  await fill('#inbox-search', 'impossible match');
  assert.ok(await js('document.querySelector("#inbox-items").textContent.includes("No matches")'));
  await fill('#inbox-search', '');

  await device(390, 844);
  await go('/', '.trade-card');
  await shot('S06');
  if (!baseline) {
    await go('/plumbing', '#contact-action');
    await shot('S12');
    await click('#contact-action');
    await click('[data-channel=website]');
    await js('document.querySelector("#contact-title").scrollIntoView({ block: "start" })');
    await shot('S11');
  }
  await go('/trader', '[data-select]');
  await shot('S07');
  await click('[data-select]');
  await shot('S08');
  if (!baseline) {
    assert.ok(await js(visible('[data-action=show-queue]')));
    assert.ok(await js('document.querySelector("#send-reply").getBoundingClientRect().bottom <= innerHeight'));
    assert.equal(await js('document.documentElement.scrollHeight'), 844, 'Mobile conversation uses one scroll area');
    assert.ok(await js(`{
      const feed = document.querySelector('#thread-messages');
      const sender = feed.querySelector('.message-meta');
      sender.getBoundingClientRect().top - feed.getBoundingClientRect().top >= 8;
    }`), 'The short thread opens with space above the first message');
    for (let index = 1; index <= 3; index += 1) {
      const reply = `Mobile conversation check ${index}. Please let us know which day would work for you.`;
      await fill('#thread-reply', reply);
      await click('#send-reply');
      await until(`document.querySelector("#thread-messages").textContent.includes(${JSON.stringify(reply)})`);
    }
    assert.ok(await js(`{
      const feed = document.querySelector('#thread-messages');
      feed.scrollTop > 0 && Math.abs(feed.scrollHeight - feed.clientHeight - feed.scrollTop) <= 2;
    }`));
    await click('[data-action=show-queue]');
    assert.ok(await js(visible('[data-select]')));
  }

  await device(1440, 1000);
  await go('/trader', '[data-action=resolve]');
  await click('[data-action=resolve]');
  await until(visible('[data-action=reopen]'));
  await click('[data-action=reopen]');
  await until(visible('[data-action=resolve]'));
  for (const source of ['website', 'whatsapp', 'email']) {
    await go('/roofing', '#contact-action');
    if (!baseline && source === 'website') await shot('S13');
    await click(`[data-channel=${source}]`);
    if (source === 'website') {
      await click('#enquiry-form [type=submit]');
      assert.ok(await js(visible('#error-name')));
    }
    await click('#use-sample');
    await click('#enquiry-form [type=submit]');
    await until(visible('#receipt-title'));
    await click('.receipt-actions a');
    await until(visible('#thread-reply'));
  }
  await shot('S09');
  if (!baseline) assert.ok(await js(`{
    const queue = document.querySelector('#inbox-items');
    const lastStatus = queue.querySelector('.item-row:last-child .item-bottom');
    lastStatus.getBoundingClientRect().bottom <= queue.getBoundingClientRect().bottom + 1;
  }`), 'The last enquiry status is visible in the customer history');
  await fill('#thread-reply', 'Thank you for getting back to me.');
  await click('#reply-form [type=submit]');
  await until('document.querySelector(".conversation-feed").textContent.includes("Thank you for getting back to me.")');
  if (!baseline) {
    await device(390, 844);
    await until(visible('[data-action=show-queue]'));
    assert.match(await js('location.search'), /^\?id=/);
    await click('[data-action=show-queue]');
    assert.equal(await js('location.search'), '');
    await click('[data-select]');
    assert.ok(await js(visible('#thread-title')));
    for (const width of [320, 360, 575, 700, 768, 1024]) {
      await device(width, 844);
      await go('/', '.trade-card');
      await checkWidth(`Trade chooser at ${width}px`);
      await go('/plumbing', '#contact-action');
      await click('[data-channel=email]');
      await checkWidth(`Contact form at ${width}px`);
      await go('/trader', '[data-select]');
      await checkWidth(`Trader queue at ${width}px`);
      await click('[data-select]');
      await checkWidth(`Trader thread at ${width}px`);
    }
    await device(320, 568);
    await go('/trader', '[data-select]');
    await click('[data-select]');
    const compactThread = await js(`({
      height: innerHeight,
      documentHeight: document.documentElement.scrollHeight,
      sendBottom: document.querySelector('#send-reply').getBoundingClientRect().bottom,
      cardHeight: document.querySelector('.inbox-detail').getBoundingClientRect().height,
      cardLimit: getComputedStyle(document.querySelector('.inbox-detail')).maxHeight,
    })`);
    assert.ok(compactThread.sendBottom <= compactThread.height, JSON.stringify(compactThread));
    assert.equal(compactThread.documentHeight, compactThread.height, 'Compact phone conversation uses one scroll area');
  }
  assert.deepEqual(chromeErrors, []);
  await writeFile(join(output, 'metrics.json'), JSON.stringify(metrics, null, 2) + '\n');
  console.log(`Captured ${Object.keys(metrics).length} stills. Browser walkthrough passed for both roles and all three enquiry channels.`);
} finally {
  chrome.kill();
  server.close();
  await delay(400);
  await rm(profile, { recursive: true, force: true, maxRetries: 3 });
}
