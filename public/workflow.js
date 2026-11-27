export const sources = {
  website: { label: 'Website', receipt: 'Website form', customerChannel: 'Email' },
  email: { label: 'Email', receipt: 'Incoming email', customerChannel: 'Email' },
  whatsapp: { label: 'WhatsApp', receipt: 'WhatsApp message', customerChannel: 'WhatsApp' },
};

export const sample = {
  name: 'Alex Morgan',
  postcode: 'LS6 1AB',
  phone: '07700 900123',
  email: 'alex.morgan@example.com',
  message: 'Hi, four broken roof tiles need replacing after last night’s wind. There’s no water coming in. Could you take a look this week?',
};

function record(enquiry, text) {
  enquiry.activity.push({ day: enquiry.day, text });
}

function addMessage(enquiry, type, text) {
  enquiry.messages.push({ day: enquiry.day, type, text });
}

export function startEnquiry(source, details, business) {
  const enquiry = {
    source,
    details: { ...details },
    day: 0,
    handled: false,
    question: '',
    messages: [],
    activity: [],
    analysis: null,
    analysisError: '',
    request: null,
  };
  if (business) enquiry.business = { id: business.id, name: business.name };

  record(enquiry, `${sources[source].receipt} received`);
  const acknowledgement = business
    ? `Thanks for contacting ${business.name}. We’ve received your enquiry and will get back to you about the next step.`
    : 'Thanks for getting in touch. We’ve received your roofing enquiry and will get back to you about the next step.';
  addMessage(enquiry, 'acknowledgement', acknowledgement);
  record(enquiry, 'Customer acknowledgement simulated');
  record(enquiry, 'Owner alert simulated');
  return enquiry;
}

export function advanceDay(enquiry) {
  enquiry.day += 1;
  if (enquiry.day !== 1) return;

  if (enquiry.handled) {
    record(enquiry, 'Check-in skipped · enquiry marked handled');
  } else if (enquiry.messages.some(({ type }) => type === 'customer' || type === 'owner')) {
    record(enquiry, 'Check-in skipped · a reply was recorded');
  } else {
    const subject = enquiry.business ? `your enquiry with ${enquiry.business.name}` : 'your roofing enquiry';
    addMessage(enquiry, 'checkIn', `Hi, just checking in on ${subject}. Are you still looking for help with the job?`);
    record(enquiry, 'Next-day customer check-in simulated');
  }
}

export function markHandled(enquiry, activity = 'Marked handled · callback made outside the channel') {
  if (enquiry.handled) return;
  enquiry.handled = true;
  record(enquiry, activity);
}

export function addReply(enquiry, type, text) {
  addMessage(enquiry, type, text);
  record(enquiry, type === 'customer' ? 'Customer reply received' : 'Owner reply simulated');
}

export function askQuestion(enquiry, question) {
  if (enquiry.question) return;
  enquiry.question = question;
  addMessage(enquiry, 'question', question);
  record(enquiry, 'Assistant question simulated');
}

export function recordAnalysis(enquiry) {
  record(enquiry, 'Live AI analysis updated');
}

export function customerReplies(enquiry) {
  return enquiry.messages.filter(({ type }) => type === 'customer').map(({ text }) => text);
}

const quantities = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
const number = String.raw`(?:\d+(?:[.,]\d+)?|${quantities.join('|')})`;
const count = String.raw`(?<count>${number})(?:\s*(?:to|or|–|—|-)\s*(?<range>${number}))?`;
const damage = '(?:broken|cracked|damaged|missing)';
const tiles = '(?:roof(?:ing)? )?tiles?';
const damageAfterTiles = `(?:(?:is |are |were |has |have )?${damage}|broke)`;
const tileDamage = new RegExp(String.raw`\b(?:${damage} ${tiles}|${tiles} ${damageAfterTiles})\b`, 'i');
const countedTiles = [
  new RegExp(String.raw`\b${count}\s+${damage} ${tiles}\b`, 'gi'),
  new RegExp(String.raw`\b${count}\s+${tiles} ${damageAfterTiles}\b`, 'gi'),
];
const countQuestion = /\bhow many\b[^?]*\btiles?\b/i;
const shortAnswer = new RegExp(String.raw`^(?:(?:it(?:'s|’s| is)|there (?:are|were))\s+)?${count}(?:\s+(?:of them|(?:${damage}\s+)?${tiles}))?(?:\s+in total)?[.!]?$`, 'i');
const uncertainPrefix = /\b(?:about|around|roughly|maybe|approximately|at least|up to|between|over|under|more than|less than|probably)\s*$|[\d./+-]$/i;
const uncertainSuffix = new RegExp(String.raw`^\s*,?\s*(?:or|maybe|possibly)\s+${number}\b`, 'i');
const reviewScope = /\b(?:full (?:roof|replacement)|re-?roof|new roof|flat roof|roof (?:inspection only|clean(?:ing)?)|ceilings?|gutter(?:s|ing)?|skylight|chimney|plumbing|bathrooms?|floor tiles?|wall tiles?|solar panels?|water (?:is )?(?:coming|pouring|dripping) in)\b/i;
const negatedTiles = new RegExp(String.raw`\b(?:no|not|without|aren't|are not)\s+(?:${number}\s+)?${damage} ${tiles}\b|\b(?:isn't|aren't|is not|are not)\s+${damage}\b`, 'i');
const completedRepair = /\b(?:already (?:replaced|fixed|repaired)|tiles? (?:was|were|have been) (?:replaced|fixed|repaired))\b/i;

function tileQuantity(enquiry) {
  const replies = customerReplies(enquiry);
  const entries = [enquiry.details.message, ...replies];
  const scope = entries.join('\n').replace(/\bno water (?:is )?coming in\b|\bno (?:active )?leaks?\b/gi, '');
  if (!tileDamage.test(scope) || reviewScope.test(scope) || negatedTiles.test(scope) || completedRepair.test(scope)) {
    return { review: 'This sample needs manual review. The rate card covers broken roof tile replacement only.' };
  }

  const matches = entries.flatMap(text => countedTiles.flatMap(pattern =>
    [...text.matchAll(pattern)].map(match => ({
      ...match.groups,
      uncertain: uncertainPrefix.test(text.slice(0, match.index)) || uncertainSuffix.test(text.slice(match.index + match[0].length)),
    })),
  ));
  const questionIndex = enquiry.messages.findIndex(({ type }) => type === 'question');
  if (questionIndex !== -1 && countQuestion.test(enquiry.question)) {
    for (const message of enquiry.messages.slice(questionIndex + 1)) {
      if (message.type !== 'customer') continue;
      const answer = shortAnswer.exec(message.text);
      if (answer) matches.push(answer.groups);
    }
  }

  const values = matches.map(match => {
    if (match.range || match.uncertain) return NaN;
    const word = quantities.indexOf(match.count.toLowerCase());
    return word === -1 ? Number(match.count) : word;
  });
  const quantity = values[0];
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 1000 || values.some(value => value !== quantity)) {
    return { review: 'Confirm an exact count of broken roof tiles before showing an estimate.' };
  }
  return { quantity };
}

export function pounds(value) {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency', currency: 'GBP', minimumFractionDigits: value % 100 ? 2 : 0,
  }).format(value / 100);
}

export function estimate(enquiry, rates) {
  const { quantity, review } = tileQuantity(enquiry);
  if (review) return { review };
  const [base, low, high] = rates.map(value => Math.round(Number(value) * 100));
  if (rates.some(value => !/^\d+(?:\.\d{1,2})?$/.test(value)) ||
      [base, low, high].some(value => value > 10_000_000) || high < low) {
    return { review: 'Enter a valid rate card. The high per-tile rate must be at least the low rate.' };
  }
  return { quantity, low: pounds(base + quantity * low), high: pounds(base + quantity * high) };
}
