import { businesses } from './businesses.js';

const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => entities[character]);
}

export function tradeFor(id) {
  return businesses.find(trade => trade.id === id);
}

export function businessBadge(trade) {
  return `<span class="business-badge ${trade.id}" aria-hidden="true">${trade.initials}</span>`;
}

const icons = {
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  back: '<path d="M20 12H5m6 6-6-6 6-6"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  down: '<path d="M12 4v15m-6-6 6 6 6-6"/>',
  pin: '<path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  form: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6m-6 4h6m-6 4h3"/>',
  chat: '<path d="M20 11.5a8 8 0 0 1-8 8H4l1.5-3.8a8 8 0 1 1 14.5-4.2Z"/><path d="M9 12h.01m3 0h.01m3 0h.01" stroke-width="2.5"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  drop: '<path d="M12 3c4 5 6.5 8.3 6.5 11.5a6.5 6.5 0 1 1-13 0C5.5 11.3 8 8 12 3Z"/>',
  roof: '<path d="m3 11 9-7 9 7M5 10v9h14v-9m-10 9v-6h6v6"/>',
  inbox: '<path d="M4 5h16l2 9v5H2v-5l2-9Z"/><path d="M2 14h6l1.5 2h5l1.5-2h6"/>',
  search: '<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 4 4"/>',
  calendar: '<rect x="4" y="6" width="16" height="15" rx="2"/><path d="M8 3v6m8-6v6M4 11h16"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>',
  check: '<path d="m5 12 4 4 10-10"/>',
  sparkle: '<path d="M12 3c.7 5.4 3.6 8.3 9 9-5.4.7-8.3 3.6-9 9-.7-5.4-3.6-8.3-9-9 5.4-.7 8.3-3.6 9-9Z"/>',
  activity: '<path d="M3 12h4l3-7 4 14 3-7h4"/>',
  send: '<path d="m21 3-7 18-3.5-7.5L3 10l18-7Zm0 0-10.5 10.5"/>',
};

export function icon(name) {
  return `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
}

export const statuses = { all: 'All enquiries', new: 'Needs reply', waiting: 'Awaiting customer', resolved: 'Resolved' };
