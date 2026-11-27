import { businesses } from './businesses.js';
import { sources } from './workflow.js';
import { businessBadge, icon, tradeFor } from './ui.js';
import { aiSettings, customerInbox, traderPage } from './workspace-ui.js';

const masthead = document.querySelector('#masthead');
const main = document.querySelector('#main');
const settings = document.querySelector('#settings');
const notification = document.querySelector('#notification');
const view = {
  workspace: { revision: -1, day: 0, enquiries: [], aiConnected: false },
  businessFilter: 'all',
  statusFilter: 'all',
  search: '',
  panel: 'conversation',
  mobileThread: false,
};
const selections = { trader: null, customer: null };
const replies = new Map();
let route;
let pendingAction = false;
let pendingKey = false;
let notificationTimer;

function currentRole() {
  return location.pathname === '/trader' ? 'trader' : 'customer';
}

function isWorkspacePage() {
  return location.pathname === '/trader' || location.pathname === '/enquiries';
}

function filteredEnquiries() {
  const query = view.search.trim().toLocaleLowerCase();
  return view.workspace.enquiries.filter(enquiry => {
    if (view.businessFilter !== 'all' && enquiry.business.id !== view.businessFilter) return false;
    if (view.statusFilter !== 'all' && enquiry.status !== view.statusFilter) return false;
    return [enquiry.id, enquiry.business.name, enquiry.source, ...Object.values(enquiry.details)]
      .some(value => value.toLocaleLowerCase().includes(query));
  });
}

function selectedEnquiry(enquiries) {
  return enquiries.find(({ id }) => id === selections[currentRole()]) ?? enquiries[0];
}

function replyKey(id) {
  return `${currentRole()}:${id}`;
}

function renderWorkspace() {
  const role = currentRole();
  const enquiries = role === 'trader' ? filteredEnquiries() : view.workspace.enquiries;
  const enquiry = selectedEnquiry(enquiries);
  const previousFeed = main.querySelector('.conversation-feed');
  const preserveFeed = previousFeed?.clientHeight > 0 && previousFeed.dataset.enquiry === enquiry?.id
    && previousFeed.scrollHeight - previousFeed.scrollTop - previousFeed.clientHeight > 8;
  const feedScroll = preserveFeed ? previousFeed.scrollTop : null;
  if (enquiry) selections[role] = enquiry.id;
  main.classList.toggle('mobile-thread-open', Boolean(view.mobileThread && enquiry));
  main.innerHTML = role === 'trader'
    ? traderPage({ ...view, replyDraft: replies.get(replyKey(enquiry?.id)) ?? '' }, enquiries, enquiry)
    : customerInbox({ ...view, replyDraft: replies.get(replyKey(enquiry?.id)) ?? '' }, enquiry);
  updateReplyButton();
  const feed = main.querySelector('.conversation-feed');
  if (feed) feed.scrollTop = feedScroll ?? feed.scrollHeight;
}

function updateWorkspace(next) {
  if (next.id === view.workspace.id && next.revision <= view.workspace.revision) return;
  view.workspace = next;
  if (isWorkspacePage()) {
    const active = document.activeElement;
    const { selectionStart, selectionEnd } = active;
    const buttonData = active.tagName === 'BUTTON' ? Object.entries(active.dataset) : [];
    const queueScroll = main.querySelector('#inbox-items')?.scrollTop;
    const currentScroll = window.scrollY;
    renderWorkspace();
    const target = active.id ? document.getElementById(active.id) : buttonData.length
      ? [...main.querySelectorAll('button')].find(button => buttonData.every(([key, value]) => button.dataset[key] === value))
      : null;
    if (target?.id === 'send-reply' && target.disabled) focusControl('#thread-reply');
    else target?.focus({ preventScroll: true });
    if (selectionStart != null) target?.setSelectionRange?.(selectionStart, selectionEnd);
    const queue = main.querySelector('#inbox-items');
    if (queue && queueScroll) queue.scrollTop = queueScroll;
    window.scrollTo(0, currentScroll);
  }
}

async function workspaceRequest(action, data) {
  const response = await fetch(action ? `/api/workspace/${action}` : '/api/workspace', action ? {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data ?? {}),
  } : {});
  if (response.status >= 500) throw new Error('The local demo server is unavailable. Try again.');
  const result = await response.json();
  if (!response.ok) throw new Error(result.error);
  return result;
}

async function refreshWorkspace() {
  try {
    const result = await workspaceRequest();
    updateWorkspace(result.workspace);
  } catch {
    if (view.workspace.revision < 0) announce('The demo could not connect to its local server.');
  }
}

function announce(text, error = false) {
  clearTimeout(notificationTimer);
  notification.textContent = text;
  notification.classList.toggle('notification-error', error);
  notification.hidden = false;
  notificationTimer = setTimeout(() => { notification.hidden = true; }, 4800);
}


const channels = {
  website: { iconName: 'form', description: 'Fill in an enquiry form', title: 'Website enquiry', action: 'Send enquiry' },
  whatsapp: { iconName: 'chat', description: 'Write a chat message', title: 'WhatsApp chat', action: 'Send message' },
  email: { iconName: 'mail', description: 'Compose an email', title: 'Email composer', action: 'Send email' },
};

const fields = {
  name: { label: 'Name', length: 60, required: true, missing: 'Enter your name.' },
  email: { label: 'Email address', type: 'email', length: 100, required: true, missing: 'Enter your email address.' },
  postcode: { label: 'Postcode', length: 12 },
  subject: { label: 'Subject', length: 120, required: true, missing: 'Enter a subject.' },
  message: { label: 'Message', length: 1500, required: true, missing: 'Enter a message.' },
};

const freshContact = () => ({ source: null, drafts: {}, enquiry: null, requestId: null, sending: false });
let contact = freshContact();
let business;

function renderPage({ focus = false } = {}) {
  const role = currentRole();
  route = location.pathname + location.search;
  business = tradeFor(location.pathname.slice(1));
  const page = location.pathname;
  view.mobileThread = false;
  main.classList.remove('mobile-thread-open');
  document.body.classList.toggle('trader-view', role === 'trader');
  document.body.classList.toggle('trade-finder', page === '/');
  document.title = business ? `${business.name} · Taskora`
    : page === '/trader' ? 'Trader inbox · Taskora'
    : page === '/enquiries' ? 'My enquiries · Taskora' : 'Taskora · Trade enquiry demo';
  if (page === '/enquiries') {
    const reference = new URLSearchParams(location.search).get('id');
    if (reference) {
      selections.customer = reference;
      view.mobileThread = true;
    }
  }

  masthead.innerHTML = `
    <a href="/" data-route class="wordmark" aria-label="Taskora home"><span class="taskora-mark" aria-hidden="true"></span>Taskora</a>
    <nav class="role-switch" aria-label="Demo role">
      <a href="/" data-route class="${role === 'customer' ? 'active' : ''}" ${role === 'customer' ? 'aria-current="true"' : ''}>Customer</a>
      <a href="/trader" data-route class="${role === 'trader' ? 'active' : ''}" ${role === 'trader' ? 'aria-current="page"' : ''}>Trader</a>
    </nav>
    <div class="header-actions">
      ${role === 'customer' ? `<a href="/enquiries" data-route ${page === '/enquiries' ? 'aria-current="page"' : ''}>${icon('inbox')} <span>My enquiries</span></a>` : ''}
    </div>`;

  if (isWorkspacePage()) renderWorkspace();
  else main.innerHTML = business ? landingPage(business) : chooserPage();
  if (business) renderContact();
  if (focus) {
    const threadOpen = main.classList.contains('mobile-thread-open') && matchMedia('(max-width: 700px)').matches;
    focusControl(threadOpen ? '#thread-title' : 'h1');
    window.scrollTo(0, 0);
  }
}

function chooserPage() {
  return `
    <section class="chooser" aria-labelledby="page-title">
      <div class="chooser-intro">
        <div class="chooser-display">
          <span class="chooser-emblem pipe-emblem" aria-hidden="true">${icon('drop')}</span>
          <h1 id="page-title" tabindex="-1">Find a <span>local trade.</span></h1>
          <span class="chooser-emblem roof-emblem" aria-hidden="true">${icon('roof')}</span>
        </div>
        <div class="chooser-context">
          <p class="location-label">${icon('pin')} Leeds, UK</p>
          <p class="chooser-description">Tell a local business what needs fixing and follow the conversation here.</p>
          <div class="chooser-actions">
            <a class="button primary chooser-action" href="#available-trades">Browse trades ${icon('down')}</a>
            <a class="button secondary" href="/enquiries" data-route>Track an enquiry ${icon('arrow')}</a>
          </div>
        </div>
      </div>
      <div class="trade-grid" id="available-trades" tabindex="-1">
        ${businesses.map(trade => `
          <a class="trade-card ${trade.id}" href="/${trade.id}" data-route aria-labelledby="${trade.id}-name" aria-describedby="${trade.id}-summary">
            <div class="trade-photo">
              <img src="${trade.photo}" alt="" width="1200" height="800">
              <span class="card-trade">${icon(trade.id === 'plumbing' ? 'drop' : 'roof')} ${trade.choice}</span>
            </div>
            <div class="trade-card-body">
              <div>
                <h2 id="${trade.id}-name">${trade.name}</h2>
                <p id="${trade.id}-summary">${trade.tagline}</p>
              </div>
              <span class="trade-link" aria-hidden="true"><span>View business</span>${icon('arrow')}</span>
            </div>
          </a>
        `).join('')}
      </div>
    </section>`;
}

function landingPage(trade) {
  return `
    <div class="landing ${trade.id}">
      <nav class="storefront-nav" aria-label="Business website">
        <a href="/" data-route>${icon('back')} All trades</a>
        <span class="wordmark">${businessBadge(trade)} ${trade.name}</span>
      </nav>
      <section class="hero" aria-labelledby="page-title">
        <div class="hero-copy">
          <h1 id="page-title" tabindex="-1">${trade.headline}</h1>
          <p>${trade.description}</p>
          <button class="button primary" type="button" id="contact-action">Contact us ${icon('down')}</button>
        </div>
        <img src="${trade.photo}" alt="${trade.photoAlt}" width="1200" height="800">
      </section>
      <section class="services" aria-labelledby="services-title">
        <h2 id="services-title">How we can help</h2>
        <ul class="service-list" style="--services: ${trade.services.length}">
          ${trade.services.map(([title, description]) => `
            <li><h3>${title}</h3><p>${description}</p></li>
          `).join('')}
        </ul>
      </section>
      <section class="contact" id="contact" aria-labelledby="contact-title">
        <div class="contact-options">
          <div class="contact-intro">
            <h2 id="contact-title" tabindex="-1">Contact ${trade.name}</h2>
          </div>
          <div class="channel-options" role="group" aria-label="Contact channel">
            ${Object.entries(channels).map(([source, { iconName, description }]) => `
              <button class="channel-option" type="button" data-channel="${source}" aria-pressed="false" aria-controls="composer">
                <span class="channel-icon">${icon(iconName)}</span>
                <span class="channel-copy"><strong>${sources[source].label}</strong><span>${description}</span></span>
                <span class="channel-indicator" aria-hidden="true">${icon('check')}</span>
              </button>
            `).join('')}
          </div>
        </div>
        <div class="contact-shell">
          <div class="contact-placeholder" id="contact-placeholder">
            <span class="channel-icon">${icon('chat')}</span>
            <p>Pick a contact method to start your enquiry.</p>
          </div>
          <div id="composer" hidden></div>
        </div>
      </section>
    </div>`;
}

function fieldMarkup(name) {
  const { label, length, required, type } = fields[name];
  const attributes = `id="field-${name}" name="${name}" maxlength="${length}" ${required ? 'required' : ''}`;
  const hint = name === 'message' ? '<p class="field-hint" id="message-hint"></p>' : '';
  const descriptions = name === 'message' ? 'message-hint error-message' : `error-${name}`;
  return `
    <div class="field field-${name}">
      <label for="field-${name}">${label}${required ? '' : ' <span>(optional)</span>'}</label>
      ${hint}
      ${name === 'message'
        ? `<textarea ${attributes} rows="4" aria-describedby="${descriptions}"></textarea>`
        : `<input ${attributes} type="${type ?? 'text'}" aria-describedby="${descriptions}" autocomplete="off">`}
      <p class="field-error" id="error-${name}" hidden></p>
    </div>`;
}

function renderContact() {
  const composer = document.querySelector('#composer');
  const { source, enquiry } = contact;
  for (const button of document.querySelectorAll('[data-channel]')) {
    button.setAttribute('aria-pressed', String(button.dataset.channel === source));
    button.disabled = Boolean(enquiry);
  }
  composer.hidden = !source;
  document.querySelector('#contact-placeholder').hidden = Boolean(source);
  if (!source) {
    composer.replaceChildren();
    return;
  }
  composer.className = `composer ${source}`;
  if (enquiry) {
    renderAcknowledgement(composer, enquiry);
    return;
  }

  const { title, action } = channels[source];
  const fieldNames = {
    website: ['name', 'email', 'postcode', 'message'],
    whatsapp: ['message'],
    email: ['email', 'subject', 'message'],
  }[source];

  composer.innerHTML = `
    <div class="composer-header">
      ${source === 'whatsapp' ? businessBadge(business) : ''}
      <div>
        <h3 id="composer-title" tabindex="-1">${title}</h3>
        ${source === 'whatsapp' ? `<p>${business.name} · Simulated chat</p>` : ''}
      </div>
    </div>
    <form id="enquiry-form" aria-labelledby="composer-title" novalidate>
      ${source === 'email' ? `<p class="recipient"><strong>To</strong> ${business.email}</p>` : ''}
      <div class="form-fields">${fieldNames.map(fieldMarkup).join('')}</div>
      <p class="field-error form-status" id="form-status" role="alert"></p>
      <div class="form-actions">
        <button type="button" class="button secondary" id="use-sample">Use sample enquiry</button>
        <button type="submit" class="button primary">${action}</button>
      </div>
    </form>`;

  const form = composer.querySelector('form');
  composer.querySelector('#message-hint').textContent = business.prompt;
  for (const [name, value] of Object.entries(contact.drafts[source] ?? {})) {
    form.elements.namedItem(name).value = value;
  }
  form.addEventListener('input', event => setError(event.target, ''));
  form.addEventListener('submit', sendEnquiry);
}

function formDetails(form) {
  return Object.fromEntries(new FormData(form));
}

function setError(field, message) {
  const error = document.querySelector(`#error-${field.name}`);
  if (!error) return;
  error.textContent = message;
  error.hidden = !message;
  if (message) field.setAttribute('aria-invalid', 'true');
  else field.removeAttribute('aria-invalid');
}

async function sendEnquiry(event) {
  event.preventDefault();
  if (contact.enquiry || contact.sending) return;

  const form = event.currentTarget;
  const details = Object.fromEntries(Object.entries(formDetails(form)).map(([name, value]) => [name, value.trim()]));
  let firstInvalid;
  for (const [name, value] of Object.entries(details)) {
    const field = form.elements.namedItem(name);
    field.value = value;
    const message = field.validity.valueMissing ? fields[name].missing
      : field.validity.typeMismatch ? 'Enter a valid email address.' : '';
    setError(field, message);
    if (message) firstInvalid ??= field;
  }
  if (firstInvalid) {
    form.querySelector('#form-status').textContent = 'Check the highlighted fields and try again.';
    firstInvalid.focus();
    return;
  }

  const pendingContact = contact;
  const businessId = business.id;
  pendingContact.requestId ??= crypto.randomUUID();
  pendingContact.sending = true;
  const submit = form.querySelector('[type=submit]');
  submit.disabled = true;
  try {
    if (view.workspace.revision < 0) await refreshWorkspace();
    const result = await workspaceRequest('enquiry', {
      business: businessId, source: pendingContact.source, details, requestId: pendingContact.requestId,
    });
    updateWorkspace(result.workspace);
    if (contact !== pendingContact) return;
    contact.enquiry = result.workspace.enquiries.find(({ id }) => id === result.enquiryId);
    contact.drafts = {};
    renderContact();
    document.querySelector('#receipt-title').focus();
  } catch (error) {
    if (form.isConnected) form.querySelector('#form-status').textContent = error.message;
  } finally {
    pendingContact.sending = false;
    submit.disabled = false;
  }
}

function renderAcknowledgement(composer, enquiry) {
  const { source, details } = enquiry;
  const trade = businesses.find(({ id }) => id === enquiry.business.id);
  const receiptTitle = 'id="receipt-title" tabindex="-1" aria-describedby="receipt-message"';
  const receipt = {
    website: `<div class="confirmation"><h3 ${receiptTitle}>Enquiry received</h3><p id="receipt-message"></p></div>`,
    whatsapp: `<div class="composer-header">${businessBadge(trade)}<div><h3 ${receiptTitle}>WhatsApp reply</h3><p>${trade.name} · Simulated chat</p></div></div>
      <div class="thread">
        <div class="bubble sent"><p class="message-text" id="sent-message"></p></div>
        <div class="bubble reply"><strong>${trade.name}</strong><p id="receipt-message"></p></div>
      </div>`,
    email: `<div class="composer-header"><h3 ${receiptTitle}>Email reply preview</h3></div>
      <div class="email-reply">
        <dl>
          <div><dt>From</dt><dd>${trade.email}</dd></div>
          <div><dt>To</dt><dd id="reply-to"></dd></div>
          <div><dt>Subject</dt><dd id="reply-subject"></dd></div>
        </dl>
        <p id="receipt-message"></p>
      </div>`,
  }[source];

  composer.innerHTML = `
    ${receipt}
    <div class="receipt-actions">
      <a class="button primary" href="/enquiries?id=${enquiry.id}" data-route>View conversation</a>
      <button class="button secondary" type="button" id="new-enquiry">Start a new enquiry</button>
      <a href="/" data-route>Change trade</a>
    </div>`;
  composer.querySelector('#receipt-message').textContent = enquiry.messages.find(({ type }) => type === 'acknowledgement').text;
  if (source === 'whatsapp') composer.querySelector('#sent-message').textContent = details.message;
  if (source === 'email') {
    composer.querySelector('#reply-to').textContent = details.email;
    composer.querySelector('#reply-subject').textContent = `Re: ${details.subject}`;
  }
}

function changePage() {
  contact = freshContact();
  renderPage({ focus: true });
}

document.addEventListener('click', event => {
  const link = event.target.closest('a[data-route]');
  if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  if (location.href !== link.href) history.pushState(null, '', link.href);
  changePage();
});

main.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;

  if (button.id === 'contact-action') {
    focusControl('#contact-title');
    document.querySelector('#contact').scrollIntoView();
  }
  if (button.dataset.channel && !contact.sending && !contact.enquiry && contact.source !== button.dataset.channel) {
    const previousForm = document.querySelector('#enquiry-form');
    if (previousForm) contact.drafts[contact.source] = formDetails(previousForm);
    contact.source = button.dataset.channel;
    renderContact();
    if (matchMedia('(max-width: 800px)').matches) {
      const composerTitle = main.querySelector('#composer-title');
      if (composerTitle.getBoundingClientRect().bottom > window.innerHeight) composerTitle.focus();
    }
  }

  if (button.id === 'use-sample') {
    const form = button.form;
    const details = { ...business.sample, subject: business.subject };
    for (const name of Object.keys(formDetails(form))) {
      const field = form.elements.namedItem(name);
      field.value = details[name];
      setError(field, '');
    }
    form.querySelector('#form-status').textContent = '';
  }

  if (button.id === 'new-enquiry') {
    contact = freshContact();
    renderContact();
    document.querySelector('#contact-title').focus();
  }
});

history.scrollRestoration = 'manual';
window.addEventListener('popstate', () => {
  if (location.pathname + location.search !== route) changePage();
});
renderPage();
refreshWorkspace();
setInterval(() => {
  if (isWorkspacePage() && !document.hidden) refreshWorkspace();
}, 1700);

function focusControl(selector) {
  main.querySelector(selector)?.focus({ preventScroll: true });
}

function selectThread(id) {
  const queueScroll = main.querySelector('#inbox-items')?.scrollTop;
  selections[currentRole()] = id;
  view.panel = 'conversation';
  view.mobileThread = true;
  renderWorkspace();
  const queue = main.querySelector('#inbox-items');
  if (queue && queueScroll) queue.scrollTop = queueScroll;
  if (matchMedia('(max-width: 700px)').matches) {
    window.scrollTo(0, 0);
  } else if (currentRole() === 'trader' && matchMedia('(min-width: 991px)').matches) {
    main.querySelector('.inbox-detail')?.scrollIntoView({ block: 'start' });
  }
  focusControl('#thread-title');
}

function useDraft() {
  const enquiry = selectedEnquiry(filteredEnquiries());
  const text = enquiry?.ai?.result?.draft;
  if (!text) return;
  const key = replyKey(enquiry.id);
  if (replies.get(key)?.trim()) {
    announce('Your reply draft is already open. Clear it to insert the AI draft.');
  } else {
    replies.set(key, text);
    announce('Draft inserted. You can edit it before sending.');
  }
  view.panel = 'conversation';
  renderWorkspace();
  document.querySelector('#thread-reply')?.focus();
}

function openSettings() {
  settings.innerHTML = aiSettings(view.workspace.aiConnected);
  settings.showModal();
  document.querySelector('#api-key').focus();
}

async function changeKey(action, payload, button) {
  if (pendingKey) return;
  pendingKey = true;
  const buttons = [...settings.querySelectorAll('button')];
  buttons.forEach(control => { control.disabled = true; });
  const error = settings.querySelector('#key-error');
  error.textContent = '';
  const previousLabel = button.textContent;
  button.textContent = action === 'ai-connect' ? 'Verifying…' : 'Disconnecting…';
  try {
    const result = await workspaceRequest(action, payload);
    updateWorkspace(result.workspace);
    settings.close();
    const connected = action === 'ai-connect';
    announce(connected ? 'Live AI connected. Reviewing open enquiries.' : 'Live AI disconnected.');
    focusControl('.dashboard-actions [data-action=ai-settings]');
  } catch (failure) {
    error.textContent = failure.message;
  } finally {
    pendingKey = false;
    buttons.forEach(control => { control.disabled = false; });
    button.textContent = previousLabel;
  }
}

async function runAction(action, data, button, onSuccess) {
  if (pendingAction) return;
  pendingAction = true;
  if (button) button.disabled = true;
  try {
    if (view.workspace.revision < 0) await refreshWorkspace();
    const result = await workspaceRequest(action, data);
    onSuccess?.(result);
    updateWorkspace(result.workspace);
  } catch (error) {
    announce(error.message, true);
  } finally {
    pendingAction = false;
    if (button) button.disabled = false;
    updateReplyButton();
  }
}

function updateReplyButton() {
  const button = main.querySelector('#send-reply');
  if (button) button.disabled = pendingAction || !button.form.elements.namedItem('reply').value.trim();
}

main.addEventListener('input', event => {
  const field = event.target;
  if (field.id === 'thread-reply') {
    replies.set(replyKey(selections[currentRole()]), field.value);
    updateReplyButton();
  } else if (field.id === 'inbox-search') {
    view.search = field.value;
    const end = field.selectionEnd;
    renderWorkspace();
    const updated = document.querySelector('#inbox-search');
    updated.focus({ preventScroll: true });
    if (end != null) updated.setSelectionRange(end, end);
  }
});

main.addEventListener('submit', event => {
  if (event.target.id !== 'reply-form') return;
  event.preventDefault();
  const field = event.target.elements.namedItem('reply');
  const message = field.value.trim();
  const role = currentRole();
  const id = selections[role];
  if (!message) {
    field.focus();
    announce('Enter a reply before sending.', true);
    return;
  }
  runAction('reply', { id, role: role === 'trader' ? 'owner' : 'customer', message }, event.submitter, () => {
    const key = `${role}:${id}`;
    if (replies.get(key)?.trim() === message) {
      replies.delete(key);
      if (currentRole() === role && selections[role] === id) {
        const currentField = main.querySelector('#thread-reply');
        if (currentField) currentField.value = '';
      }
    }
    announce('Reply sent in the demo.');
  });
});

main.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button || !isWorkspacePage()) return;
  const { action, business, status, select, panel } = button.dataset;
  if (select) {
    selectThread(select);
    return;
  }
  if (business || status || panel) {
    if (business) view.businessFilter = business;
    if (status) view.statusFilter = status;
    if (panel) view.panel = panel;
    renderWorkspace();
    if (business) focusControl(`[data-business="${business}"]`);
    if (status) focusControl(`[data-status="${status}"]`);
    if (panel) focusControl(`[data-panel="${panel}"]`);
    return;
  }
  const id = selections.trader;
  switch (action) {
    case 'show-queue':
      view.mobileThread = false;
      if (currentRole() === 'customer' && location.search) {
        history.replaceState(null, '', '/enquiries');
        route = location.pathname;
      }
      renderWorkspace();
      window.scrollTo(0, 0);
      focusControl(`[data-select="${selections[currentRole()]}"]`);
      break;
    case 'ai-settings': openSettings(); break;
    case 'use-draft': useDraft(); break;
    case 'next-day': runAction('next-day', {}, button, () => announce('Advanced the demo by one day.')); break;
    case 'samples':
      runAction('samples', {}, button, result => {
        selections.trader = result.enquiryId;
        view.businessFilter = 'all';
        view.statusFilter = 'all';
        view.search = '';
        view.panel = 'conversation';
      }).then(() => {
        if (currentRole() === 'trader') focusControl('.item-row[aria-pressed="true"]');
      });
      break;
    case 'resolve':
    case 'reopen':
      runAction('status', { id, status: action === 'resolve' ? 'resolved' : 'new' }, button, () => {
        announce(action === 'resolve' ? 'Enquiry resolved.' : 'Enquiry reopened.');
      });
      break;
    case 'ai-retry': runAction('ai-retry', { id }, button, () => announce('Analysis queued.')); break;
  }
});

settings.addEventListener('submit', event => {
  event.preventDefault();
  const key = event.target.elements.namedItem('key').value.trim();
  if (key) changeKey('ai-connect', { key }, event.submitter);
});

settings.addEventListener('click', event => {
  const button = event.target.closest('button[data-action]');
  if (button?.dataset.action === 'close-settings' && !pendingKey) settings.close();
  if (button?.dataset.action === 'ai-disconnect') changeKey('ai-disconnect', {}, button);
});

settings.addEventListener('cancel', event => {
  if (pendingKey) event.preventDefault();
});

settings.addEventListener('close', () => {
  settings.replaceChildren();
});
