import { randomUUID } from 'node:crypto';
import { analyseThread, assistantError, verifyKey } from './assistant.mjs';
import { businesses } from './public/businesses.js';
import { addReply, advanceDay, markHandled, sources, startEnquiry } from './public/workflow.js';

const cookie = 'taskora_demo';
const sessionLifetime = 12 * 60 * 60 * 1000;
const routes = new Set(['enquiry', 'reply', 'status', 'next-day', 'samples', 'ai-connect', 'ai-disconnect', 'ai-retry']);
const limits = { name: 60, postcode: 12, email: 100, subject: 120, message: 1500 };

class WorkspaceError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

function clean(value, limit) {
  return typeof value === 'string' ? value.trim().slice(0, limit) : '';
}

function readDetails(source, input) {
  const required = {
    website: ['name', 'email', 'message'],
    whatsapp: ['message'],
    email: ['email', 'subject', 'message'],
  }[source];
  const allowed = source === 'website' ? [...required, 'postcode'] : required;
  const details = Object.fromEntries(allowed.map(name => [name, clean(input?.[name], limits[name])]));
  if (required.some(name => !details[name])) throw new WorkspaceError('Complete all required fields.');
  if (details.email && !/^[^\s@]+@[^\s@]+$/.test(details.email)) {
    throw new WorkspaceError('Enter a valid email address.');
  }
  return details;
}

class Workspace {
  id = randomUUID();
  enquiries = [];
  revision = 0;
  day = 0;
  lastAccess = Date.now();
  submissions = new Map();
  key = '';
  pendingKey = null;
  queue = new Set();
  active = null;

  constructor(fetchResponse) {
    this.fetchResponse = fetchResponse;
  }

  snapshot() {
    return {
      id: this.id,
      revision: this.revision,
      day: this.day,
      aiConnected: Boolean(this.key),
      enquiries: this.enquiries.map(enquiry => ({
        id: enquiry.id,
        business: enquiry.business,
        source: enquiry.source,
        details: enquiry.details,
        status: enquiry.status,
        messages: enquiry.messages,
        activity: enquiry.activity,
        day: enquiry.day,
        createdDay: enquiry.createdDay,
        ai: enquiry.ai,
      })),
    };
  }

  create(trade, source, details) {
    if (this.enquiries.length >= 100) throw new WorkspaceError('This demo has reached its 100-enquiry limit.');
    const enquiry = startEnquiry(source, details, trade);
    enquiry.id = `TQ-${101 + this.enquiries.length}`;
    enquiry.createdDay = this.day;
    enquiry.status = 'new';
    enquiry.ai = null;
    this.enquiries.unshift(enquiry);
    this.revision += 1;
    return enquiry;
  }

  schedule(enquiry) {
    if (this.active?.enquiry === enquiry) this.active.controller.abort();
    if (!this.key || enquiry.status === 'resolved') {
      this.queue.delete(enquiry);
      enquiry.ai = null;
      return;
    }
    enquiry.ai = { state: 'queued' };
    this.queue.add(enquiry);
    this.pump();
  }

  pump() {
    if (this.active || !this.key || !this.queue.size) return;
    const enquiry = this.queue.values().next().value;
    this.queue.delete(enquiry);
    const controller = new AbortController();
    const trade = businesses.find(({ id }) => id === enquiry.business.id);
    this.active = { enquiry, controller };
    enquiry.ai = { state: 'analysing' };
    this.revision += 1;

    analyseThread(enquiry, trade, this.key, controller.signal, this.fetchResponse)
      .then(result => {
        if (!controller.signal.aborted) enquiry.ai = { state: 'ready', result };
      })
      .catch(error => {
        if (!controller.signal.aborted) enquiry.ai = { state: 'error', message: assistantError(error) };
      })
      .finally(() => {
        this.active = null;
        this.revision += 1;
        this.pump();
      });
  }

  async connect(key) {
    if (!/^[!-~]{20,500}$/.test(key)) throw new WorkspaceError('Paste a valid OpenAI API key.');
    this.pendingKey?.abort();
    const controller = new AbortController();
    this.pendingKey = controller;
    try {
      await verifyKey(key, controller.signal, this.fetchResponse);
    } catch (error) {
      if (controller.signal.aborted) throw new WorkspaceError('The connection request was cancelled.', 409);
      throw new WorkspaceError(assistantError(error), 422);
    } finally {
      if (this.pendingKey === controller) this.pendingKey = null;
    }
    if (controller.signal.aborted) throw new WorkspaceError('The connection request was cancelled.', 409);
    this.disconnect();
    this.key = key;
    this.enquiries.forEach(enquiry => this.schedule(enquiry));
  }

  disconnect() {
    this.pendingKey?.abort();
    this.pendingKey = null;
    this.active?.controller.abort();
    this.queue.clear();
    this.key = '';
    this.enquiries.forEach(enquiry => { enquiry.ai = null; });
    this.revision += 1;
  }

  async apply(action, input) {
    if (action === 'ai-connect') {
      await this.connect(typeof input.key === 'string' ? input.key.trim() : '');
      return {};
    }
    if (action === 'ai-disconnect') {
      this.disconnect();
      return {};
    }
    if (action === 'next-day') {
      this.day += 1;
      this.enquiries.forEach(enquiry => {
        const previousCount = enquiry.messages.length;
        advanceDay(enquiry);
        if (enquiry.messages.length !== previousCount) this.schedule(enquiry);
      });
      this.revision += 1;
      return {};
    }
    if (action === 'samples') {
      if (this.enquiries.length) throw new WorkspaceError('Sample enquiries can be loaded into an empty inbox only.', 409);
      const [plumber, roofer] = businesses;
      const sampleRoof = this.create(roofer, 'email', { ...roofer.sample, name: 'Sam Taylor', subject: roofer.subject });
      addReply(sampleRoof, 'owner', 'Hi Sam, thanks for the details. Could you let us know if any water is coming through the ceiling?');
      sampleRoof.status = 'waiting';
      this.create(plumber, 'whatsapp', {
        name: 'Jamie Clarke', postcode: 'LS2 3AB', message: 'Water is dripping from the pipe under the kitchen sink whenever I run the tap. Could someone help?',
      });
      const first = this.create(plumber, 'website', readDetails('website', plumber.sample));
      this.enquiries.forEach(enquiry => this.schedule(enquiry));
      return { enquiryId: first.id };
    }
    if (action === 'enquiry') {
      const requestId = clean(input.requestId, 80);
      if (!requestId) throw new WorkspaceError('This request is missing an enquiry reference.');
      if (this.submissions.has(requestId)) return { enquiryId: this.submissions.get(requestId) };
      const trade = businesses.find(({ id }) => id === input.business);
      if (!trade || !Object.hasOwn(sources, input.source)) throw new WorkspaceError('Choose a business and a contact channel.');
      const enquiry = this.create(trade, input.source, readDetails(input.source, input.details));
      this.submissions.set(requestId, enquiry.id);
      this.schedule(enquiry);
      return { enquiryId: enquiry.id };
    }

    const enquiry = this.enquiries.find(({ id }) => id === input.id);
    if (!enquiry) throw new WorkspaceError('This enquiry is unavailable.', 404);
    if (action === 'reply') {
      if (enquiry.status === 'resolved') throw new WorkspaceError('This enquiry has been resolved.', 409);
      const message = clean(input.message, 1000);
      if (!message || !['customer', 'owner'].includes(input.role)) throw new WorkspaceError('Enter a reply.');
      addReply(enquiry, input.role, message);
      enquiry.status = input.role === 'owner' ? 'waiting' : 'new';
    } else if (action === 'status') {
      if (input.status === 'resolved') markHandled(enquiry, 'Marked resolved by the trader');
      else if (input.status === 'new' && enquiry.status === 'resolved') {
        enquiry.handled = false;
        enquiry.activity.push({ day: enquiry.day, text: 'Reopened by the trader' });
      } else {
        throw new WorkspaceError('This status change is unavailable.', 409);
      }
      enquiry.status = input.status;
    } else if (action === 'ai-retry') {
      if (!this.key || enquiry.status === 'resolved' || this.active?.enquiry === enquiry || this.queue.has(enquiry)) {
        throw new WorkspaceError('Analysis is unavailable right now.', 409);
      }
    }
    this.revision += 1;
    this.schedule(enquiry);
    return { enquiryId: enquiry.id };
  }
}

export function createWorkspaceApi({ fetchResponse, readJSON, json }) {
  const sessions = new Map();

  return async (request, response, path) => {
    const action = path.slice('/api/workspace/'.length);
    const reading = path === '/api/workspace' && request.method === 'GET';
    if (!reading && (request.method !== 'POST' || !path.startsWith('/api/workspace/') || !routes.has(action))) {
      json(response, 404, { error: 'Route unavailable.' });
      return;
    }

    for (const [id, workspace] of sessions) {
      if (Date.now() - workspace.lastAccess < sessionLifetime) continue;
      workspace.disconnect();
      sessions.delete(id);
    }
    const sessionId = request.headers.cookie?.split('; ').find(value => value.startsWith(`${cookie}=`))?.slice(cookie.length + 1);
    let workspace = sessions.get(sessionId);
    if (!workspace) {
      if (!reading) {
        json(response, 409, { error: 'This demo session has expired. Reload the page to start again.' });
        return;
      }
      const id = randomUUID();
      workspace = new Workspace(fetchResponse);
      sessions.set(id, workspace);
      response.setHeader('Set-Cookie', `${cookie}=${id}; HttpOnly; SameSite=Strict; Path=/api/workspace`);
    }
    workspace.lastAccess = Date.now();
    if (reading) {
      json(response, 200, { workspace: workspace.snapshot() });
      return;
    }

    let input;
    try {
      input = await readJSON(request);
    } catch {
      json(response, 400, { error: 'The request could not be read.' });
      return;
    }
    try {
      const result = await workspace.apply(action, input);
      json(response, 200, { ...result, workspace: workspace.snapshot() });
    } catch (error) {
      const expected = error instanceof WorkspaceError;
      json(response, expected ? error.status : 500, {
        error: expected ? error.message : 'The request could not be completed. Try again.',
      });
    }
  };
}
