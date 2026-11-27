import { businesses } from './businesses.js';
import { sources } from './workflow.js';
import { businessBadge, escapeHtml, icon, statuses, tradeFor } from './ui.js';

const actionLabels = {
  clarify: 'Ask a question',
  reply: 'Send a reply',
  callback: 'Arrange a callback',
  close: 'Resolve the enquiry',
  wait: 'Wait for the customer',
};

const urgencyLabels = { urgent: 'Urgent', routine: 'Routine', unknown: 'Urgency unclear' };
const fitLabels = { in_scope: 'In scope', out_of_scope: 'Outside scope', unknown: 'Scope unclear' };
const panels = { conversation: 'Conversation', assistant: 'AI review', activity: 'Activity' };
const panelIcons = { conversation: 'chat', assistant: 'sparkle', activity: 'activity' };
const channelIcons = { website: 'form', whatsapp: 'chat', email: 'mail' };
const customerStatuses = { new: 'Awaiting business', waiting: 'Your reply needed', resolved: 'Resolved' };

function statusChip(status, role) {
  const label = role === 'customer' ? customerStatuses[status] : statuses[status];
  return `<span class="status-chip status-${status}">${label}</span>`;
}

function panelSymbol(name) {
  return `<span class="panel-symbol">${icon(name)}</span>`;
}

function customerName(enquiry) {
  if (enquiry.details.name) return enquiry.details.name;
  if (enquiry.details.email) return enquiry.details.email;
  return 'WhatsApp customer';
}

function enquiryTitle(enquiry) {
  return enquiry.details.subject || enquiry.details.message;
}

function channelLabel(channel) {
  return `<span class="channel-label">${icon(channelIcons[channel])}${sources[channel].label}</span>`;
}

function listItem(enquiry, selected, role) {
  const trade = tradeFor(enquiry.business.id);
  return `
    <button class="item-row" type="button" data-select="${enquiry.id}" aria-pressed="${selected === enquiry.id}">
      <span class="item-ident">
        ${businessBadge(trade)}
        <span class="item-name">
          <strong>${escapeHtml(role === 'trader' ? customerName(enquiry) : trade.name)}</strong>
          <span class="item-reference">
            ${role === 'trader' ? `<span class="item-business">${trade.name}</span>` : channelLabel(enquiry.source)}
            <span class="reference-id">${enquiry.id}</span>
          </span>
        </span>
        ${icon('chevron')}
      </span>
      <span class="item-preview">${escapeHtml(enquiryTitle(enquiry))}</span>
      <span class="item-bottom">
        <span class="item-flags">${statusChip(enquiry.status, role)}
          ${role === 'trader' && enquiry.ai?.result?.urgency === 'urgent' ? '<span class="status-chip status-urgent">Urgent</span>' : ''}</span>
        <span>Day ${enquiry.createdDay + 1}</span>
      </span>
    </button>`;
}

function conversation(enquiry, role, replyDraft) {
  const entries = [
    { type: 'customer', text: enquiry.details.message, day: 0 },
    ...enquiry.messages,
  ];
  return `
    <ol class="conversation-feed" id="thread-messages" aria-label="Messages" tabindex="0" data-enquiry="${enquiry.id}">
      ${entries.map(message => {
        const fromCustomer = message.type === 'customer';
        const label = fromCustomer ? (role === 'customer' ? 'You' : customerName(enquiry)) : enquiry.business.name;
        const automatic = message.type === 'acknowledgement' || message.type === 'checkIn';
        return `
          <li class="${fromCustomer ? 'from-customer' : 'from-business'}${automatic ? ' automatic-message' : ''}">
            <div class="message-meta">
              <strong>${escapeHtml(label)}</strong>
              <span>${automatic ? 'Automatic · ' : ''}Day ${enquiry.createdDay + message.day + 1}</span>
            </div>
            <p class="message-body">${escapeHtml(message.text)}</p>
          </li>`;
      }).join('')}
    </ol>
    ${enquiry.status === 'resolved'
      ? '<p class="thread-notice">This enquiry has been resolved.</p>'
      : `<form class="reply-form" id="reply-form">
          <label for="thread-reply">${role === 'trader' ? 'Reply to customer' : 'Reply to the business'}</label>
          <textarea id="thread-reply" name="reply" rows="3" maxlength="1000" placeholder="Write a reply…" required>${escapeHtml(replyDraft)}</textarea>
          <div class="reply-actions">
            ${role === 'trader' && enquiry.ai?.result?.draft ? '<button class="button secondary" type="button" data-action="use-draft">Insert AI draft</button>' : ''}
            <button class="button primary" type="submit" id="send-reply">Send reply ${icon('send')}</button>
          </div>
        </form>`}`;
}

function assistantPanel(enquiry, connected) {
  if (enquiry.status === 'resolved') return '<div class="panel-empty"><h3>Enquiry resolved</h3><p>Reopen it to restart analysis.</p></div>';
  if (!connected) return `
    <div class="panel-empty">
      ${panelSymbol('sparkle')}
      <h3>Connect the live assistant</h3>
      <p>Paste an OpenAI API key to get an assessment and recommended next action for this conversation.</p>
      <button type="button" class="button primary" data-action="ai-settings">${icon('sparkle')} Connect live AI</button>
    </div>`;

  const { state, result, message } = enquiry.ai ?? {};
  if (state === 'error') return `
    <div class="panel-empty">
      <h3>Analysis needs a retry</h3><p>${escapeHtml(message)}</p>
      <button type="button" class="button secondary" data-action="ai-retry">Retry analysis</button>
    </div>`;
  if (!result) return `
    <div class="panel-empty" role="status">
      <h3>${state === 'analysing' ? 'Reviewing the conversation' : 'Waiting for analysis'}</h3>
      <p>The assistant will suggest the next action here.</p>
    </div>`;

  return `
    <div class="assistant-content">
      <div class="recommendation">
        ${panelSymbol('sparkle')}
        <div>
          <p class="recommendation-label">Recommended next step</p>
          <h3>${actionLabels[result.action]}</h3>
          <p>${escapeHtml(result.reason)}</p>
        </div>
      </div>
      <div class="assessment-grid">
        <section class="assessment assessment-summary"><h3>Job summary</h3><p>${escapeHtml(result.summary)}</p></section>
        <section class="assessment"><h3>Urgency</h3><p class="assessment-result">${urgencyLabels[result.urgency]}</p><p>${escapeHtml(result.urgencyReason)}</p></section>
        <section class="assessment"><h3>Service fit</h3><p class="assessment-result">${fitLabels[result.serviceFit]}</p><p>${escapeHtml(result.serviceFitReason)}</p></section>
      </div>
      ${result.draft ? `
        <section class="assessment draft-preview">
          <h3>Suggested reply</h3><p>${escapeHtml(result.draft)}</p>
          <button type="button" class="button primary" data-action="use-draft">Edit draft in conversation</button>
        </section>` : ''}
      <button type="button" class="button secondary" data-action="ai-retry">Run analysis again</button>
    </div>`;
}

function detailsPanel(enquiry, state, role) {
  if (!enquiry) return `
    <section class="inbox-detail workspace-card">
      <div class="panel-empty detail-empty">${panelSymbol('chat')}<h2>Enquiry details</h2>
      <p>The conversation and activity will appear here.</p></div>
    </section>`;

  const trade = tradeFor(enquiry.business.id);
  return `
    <section class="inbox-detail workspace-card" aria-labelledby="thread-title">
      <div class="thread-header">
        <button class="mobile-back" type="button" data-action="show-queue"${role === 'trader' ? ' aria-label="Back to enquiry inbox"' : ''}>${icon('back')} ${role === 'trader' ? 'Inbox' : 'All enquiries'}</button>
        <div class="item-ident">
          ${businessBadge(trade)}
          <div class="thread-title-text">
            <h2 id="thread-title" tabindex="-1">${escapeHtml(role === 'trader' ? customerName(enquiry) : trade.name)}</h2>
            <p class="thread-meta">
              ${role === 'trader' ? `<span>${trade.name}${enquiry.details.postcode ? ' · ' + escapeHtml(enquiry.details.postcode) : ''}</span>` : ''}
              <span class="thread-reference">${channelLabel(enquiry.source)}<span class="reference-id">${enquiry.id}</span></span>
            </p>
          </div>
        </div>
        <div class="thread-actions">
          ${role === 'trader' ? `<a class="desktop-queue-link" href="#queue-title">${icon('back')} Queue</a>` : ''}
          ${statusChip(enquiry.status, role)}
          ${role === 'trader' ? `<button class="button secondary" type="button" id="toggle-thread-status" data-action="${enquiry.status === 'resolved' ? 'reopen' : 'resolve'}">${enquiry.status === 'resolved' ? 'Reopen' : 'Resolve'}</button>` : ''}
        </div>
      </div>
      ${role === 'trader' ? `
        <div class="panel-tabs" role="group" aria-label="Enquiry details">
          ${Object.entries(panels).map(([id, label]) => `
            <button type="button" data-panel="${id}" aria-pressed="${state.panel === id}">
              ${icon(panelIcons[id])} ${label}${id === 'assistant' && enquiry.ai?.state === 'ready' ? `<span class="analysis-ready" title="Analysis ready">${icon('check')}<span class="sr-only">Analysis ready</span></span>` : ''}
            </button>`).join('')}
        </div>` : ''}
      ${state.panel === 'assistant' && role === 'trader' ? assistantPanel(enquiry, state.workspace.aiConnected)
        : state.panel === 'activity' && role === 'trader' ? `
          <ol class="activity-feed" aria-label="Activity">
            ${enquiry.activity.map(event => `<li><strong>Day ${enquiry.createdDay + event.day + 1}</strong><span>${escapeHtml(event.text)}</span></li>`).join('')}
          </ol>`
        : conversation(enquiry, role, state.replyDraft)}
    </section>`;
}

function queueSection(enquiries, selected, role, search) {
  return `
    <section class="inbox-queue workspace-card" aria-labelledby="queue-title">
      <div class="queue-header">
        <div class="queue-heading"><h2 id="queue-title" tabindex="-1">${role === 'trader' ? 'Queue' : 'Conversations'}</h2><span>${enquiries.length}</span></div>
        ${role === 'trader' ? `
          <label class="sr-only" for="inbox-search">Search enquiries</label>
          <div class="queue-search">${icon('search')}<input id="inbox-search" type="search" placeholder="Search enquiries" value="${escapeHtml(search)}"></div>` : ''}
      </div>
      <div class="inbox-items" id="inbox-items">${queueItems(enquiries, selected, role)}</div>
    </section>`;
}

function queueItems(enquiries, selected, role) {
  if (enquiries.length) return enquiries.map(enquiry => listItem(enquiry, selected, role)).join('');
  return `
    <div class="panel-empty">
      ${panelSymbol('search')}<h3>No matches</h3>
      <p>Try a different filter or search.</p>
    </div>`;
}

function emptyWorkspace(role) {
  const trader = role === 'trader';
  return `
    <section class="workspace-empty panel-empty detail-empty" aria-labelledby="workspace-empty-title">
      ${panelSymbol('inbox')}
      <h2 id="workspace-empty-title">${trader ? 'Your inbox is empty' : 'No enquiries yet'}</h2>
      <p>${trader ? 'Try the trader inbox with fictional customer messages.' : 'Your conversations will appear here after you contact a business.'}</p>
      ${trader ? '<button class="button primary" type="button" data-action="samples">Load sample enquiries</button>'
        : '<a class="button primary" href="/" data-route>Find a business</a>'}
    </section>`;
}

function businessRail(selected) {
  return `
    <aside class="business-rail workspace-controls" aria-labelledby="business-filter-title">
      <h2 id="business-filter-title">Businesses</h2>
      <div class="business-filters" role="group" aria-labelledby="business-filter-title">
        <button class="business-filter" type="button" data-business="all" aria-label="All businesses" aria-pressed="${selected === 'all'}">
          <span class="all-businesses-icon">${icon('inbox')}</span><span>All businesses</span>
        </button>
        ${businesses.map(trade => `
          <button class="business-filter" type="button" data-business="${trade.id}" aria-label="${trade.name}" aria-pressed="${selected === trade.id}">
            ${businessBadge(trade)}
            <span class="business-name">${trade.name}</span><span class="short-business-name" aria-hidden="true">${trade.name.split(' ')[0]}</span>
          </button>
        `).join('')}
      </div>
    </aside>`;
}

function statusFilters(enquiries, selected) {
  return `
    <div class="stats-row workspace-controls" role="group" aria-label="Enquiry status filters">
      ${Object.entries(statuses).map(([id, label]) => {
        const count = id === 'all' ? enquiries.length : enquiries.filter(enquiry => enquiry.status === id).length;
        return `
          <button type="button" class="stat" data-status="${id}" aria-label="${label}, ${count}" aria-pressed="${selected === id}">
            <span class="stat-label">${label}</span>
            ${id === 'all' ? '<span class="stat-label-short">All</span>' : ''}
            <strong>${count}</strong>
          </button>`;
      }).join('')}
    </div>`;
}

export function traderPage(state, enquiries, selected) {
  const { workspace, businessFilter, statusFilter, search } = state;
  const businessEnquiries = workspace.enquiries.filter(enquiry => businessFilter === 'all' || enquiry.business.id === businessFilter);
  return `
    <section class="trader-workspace" aria-labelledby="page-title">
      <div class="dashboard-heading">
        <h1 id="page-title" tabindex="-1">Enquiry inbox</h1>
        <div class="dashboard-actions">
          <div class="day-control"><span>${icon('calendar')} Day ${workspace.day + 1}</span><button class="button secondary" type="button" data-action="next-day">Advance one day</button></div>
          <button class="button ${workspace.aiConnected || !workspace.enquiries.length ? 'secondary' : 'primary'}" type="button" data-action="ai-settings">
            ${workspace.aiConnected ? '<span class="live-dot" aria-hidden="true"></span> Live AI settings' : `${icon('sparkle')} Connect live AI`}
          </button>
        </div>
      </div>
      <div class="trader-frame">
        ${businessRail(businessFilter)}
        <div class="trader-main">
          ${statusFilters(businessEnquiries, statusFilter)}
          ${workspace.enquiries.length ? `<div class="inbox-grid">
            ${queueSection(enquiries, selected?.id, 'trader', search)}
            ${detailsPanel(selected, state, 'trader')}
          </div>` : emptyWorkspace('trader')}
        </div>
      </div>
    </section>`;
}

export function customerInbox(state, selected) {
  const { enquiries } = state.workspace;
  return `
    <section class="customer-history" aria-labelledby="page-title">
      <div class="dashboard-heading">
        <div><h1 id="page-title" tabindex="-1">My enquiries</h1><p>Read responses and reply to the businesses you’ve contacted.</p></div>
        ${enquiries.length ? '<a class="button secondary" href="/" data-route>Find a business</a>' : ''}
      </div>
      ${enquiries.length ? `<div class="inbox-grid">
        ${queueSection(enquiries, selected?.id, 'customer')}
        ${detailsPanel(selected, state, 'customer')}
      </div>` : emptyWorkspace('customer')}
    </section>`;
}

export function aiSettings(connected) {
  return `
    <form id="key-form">
      <div class="dialog-heading">
        <div><h2 id="key-title">Live AI settings</h2><p>${connected ? 'OpenAI is connected for this demo session.' : 'Connect OpenAI to review live enquiries.'}</p></div>
        <button class="button secondary close-button" type="button" data-action="close-settings" aria-label="Close AI settings">Close</button>
      </div>
      <label for="api-key">${connected ? 'Replace OpenAI API key' : 'OpenAI API key'}</label>
      <input type="password" id="api-key" name="key" placeholder="sk-…" maxlength="500" autocomplete="off" spellcheck="false" required>
      <p class="field-hint" id="key-hint">Taskora keeps the key in local server memory for this session. Connecting sends fictional enquiry text to OpenAI and uses your API balance.</p>
      <p class="field-error" id="key-error" role="alert"></p>
      <div class="reply-actions">
        ${connected ? '<button class="button secondary" type="button" data-action="ai-disconnect">Disconnect</button>' : ''}
        <button class="button primary" type="submit">${connected ? 'Verify and replace' : 'Connect and analyse'}</button>
      </div>
    </form>`;
}
