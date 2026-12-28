/**
 * Rewrites written shorthand the way a narrator would say it, one output per
 * input token so captions and voice stay aligned.
 */
const MONTHS =
  /^(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\.?$/i;
const MONEY_NOUN = /^(?:bills?|notes?|bucks?|tips?|bet|fine|gift|coupon|voucher)\b/i;
const CURRENCY: Record<string, [singular: string, plural: string]> = {
  $: ['dollar', 'dollars'],
  '£': ['pound', 'pounds'],
  '€': ['euro', 'euros'],
  '₹': ['rupee', 'rupees'],
};
const DECADES: Record<string, string> = {
  '20': 'twenties', '30': 'thirties', '40': 'forties', '50': 'fifties',
  '60': 'sixties', '70': 'seventies', '80': 'eighties', '90': 'nineties',
};
const GENDER: Record<string, string> = { m: 'male', f: 'female', nb: 'non-binary' };
const WORDS: Record<string, string> = {
  aita: 'am I the A hole',
  wibta: 'would I be the A hole',
  tifu: 'today I effed up',
  tldr: 'too long, didn’t read',
  'tl;dr': 'too long, didn’t read',
  bf: 'boyfriend', gf: 'girlfriend', mil: 'mother in law', fil: 'father in law',
  '&': 'and', 'w/': 'with', 'w/o': 'without',
};
/** Short forms that are also ordinary words are only expanded in capitals. */
const CAPITALS_ONLY = new Set(['mil', 'fil']);

function year(digits: string): string {
  const century = Number(digits.slice(0, 2));
  const rest = Number(digits.slice(2));
  if (century === 20 && rest < 10) return rest === 0 ? 'two thousand' : `two thousand ${rest}`;
  if (rest === 0) return `${century} hundred`;
  return `${century} ${rest < 10 ? `oh ${rest}` : rest}`;
}

function clock(hours: string, minutes: string): string {
  const m = Number(minutes);
  if (m === 0) return `${hours} o'clock`;
  return `${hours} ${m < 10 ? `oh ${m}` : m}`;
}

function speakCore(core: string, previous: string | undefined, next: string | undefined): string {
  const key = core.toLowerCase();
  const word = WORDS[key];
  if (word !== undefined && (!CAPITALS_ONLY.has(key) || core === core.toUpperCase())) return word;

  let match = /^([$£€₹])(\d[\d,]*)(?:\.(\d{2}))?(k|m)?$/i.exec(core);
  if (match) {
    const [, symbol = '$', whole = '0', cents, scale] = match;
    const [singular, plural] = CURRENCY[symbol] ?? ['', ''];
    const amount = whole.replace(/,/g, '');
    const magnitude = scale ? (scale.toLowerCase() === 'k' ? ' thousand' : ' million') : '';
    const describesNoun = next !== undefined && MONEY_NOUN.test(next);
    const unit = describesNoun || (amount === '1' && !magnitude) ? singular : plural;
    const small = cents && Number(cents) > 0 ? ` ${Number(cents)}` : '';
    return `${amount}${magnitude} ${unit}${small}`;
  }
  match = /^(\d{1,2})[/\s]?(m|f|nb)$/i.exec(core);
  if (match) return `${match[1]} ${GENDER[(match[2] ?? '').toLowerCase()] ?? ''}`;
  match = /^(m|f|nb)(\d{2})$/i.exec(core);
  if (match) return `${GENDER[(match[1] ?? '').toLowerCase()] ?? ''} ${match[2]}`;
  match = /^['’]?([2-9]0)['’]?s$/.exec(core);
  if (match) return DECADES[match[1] ?? ''] ?? core;
  match = /^(\d{1,2}):(\d{2})(am|pm)?$/i.exec(core);
  if (match) return `${clock(match[1] ?? '', match[2] ?? '')}${match[3] ? ` ${match[3].toUpperCase()}` : ''}`;
  match = /^(\d{1,2})(am|pm)$/i.exec(core);
  if (match) return `${match[1]} ${(match[2] ?? '').toUpperCase()}`;
  if (/^(?:1[1-9]|20)\d{2}$/.test(core)) return year(core);
  if (/^\d{1,2}$/.test(core) && previous !== undefined && MONTHS.test(previous) && Number(core) <= 31) {
    return ordinal(Number(core));
  }
  match = /^(\d+)[-–/](\d+)$/.exec(core);
  if (match) return `${match[1]} ${match[2]}`;
  match = /^(\d[\d,]*(?:\.\d+)?)%$/.exec(core);
  if (match) return `${(match[1] ?? '').replace(/,/g, '')} percent`;
  if (/^\d{1,3}(?:,\d{3})+$/.test(core)) return core.replace(/,/g, '');
  match = /^\/?([ru])\/([\w-]+)$/i.exec(core);
  if (match) return `${(match[1] ?? '').toUpperCase()} slash ${(match[2] ?? '').replace(/[_-]/g, ' ')}`;
  return core;
}

function ordinal(n: number): string {
  const teen = n % 100 >= 11 && n % 100 <= 13;
  const suffix = teen ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
  return `${n}${suffix}`;
}

export function toSpokenForms(tokens: readonly string[]): string[] {
  const parts = tokens.map((token) => {
    const match = /^([^\p{L}\p{N}$£€₹'’/&]*)(.*?)([^\p{L}\p{N}%/]*)$/u.exec(token);
    return { before: match?.[1] ?? '', core: match?.[2] ?? token, after: match?.[3] ?? '' };
  });
  return parts.map(({ before, core, after }, i) => {
    const spoken = speakCore(core, parts[i - 1]?.core, parts[i + 1]?.core);
    return `${before}${spoken}${after}`.replace(/[()[\]{}*_~^|<>\\]/g, '');
  });
}
