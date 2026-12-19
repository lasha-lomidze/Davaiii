import { EXACT as CONTENT, PATTERNS as CONTENT_PATTERNS } from '@/i18n/ka-content';
import { EXACT as INTERFACE, PATTERNS as INTERFACE_PATTERNS } from '@/i18n/ka-interface';

/*
 * English → Georgian. The English copy in the components is the key, so screens stay readable and
 * anything without a translation simply shows in English.
 *
 * Patterns: `{0}` matches any text (and is itself translated), `{0:n}` only a number or a time, and
 * `(s)` an optional plural "s".
 * In the Georgian side `{0:in}` / `{0:of}` add the locative (-ში) / genitive (-ის) ending.
 */

const MONTHS: Record<string, string> = {
  jan: 'იან', feb: 'თებ', mar: 'მარ', apr: 'აპრ', may: 'მაი', jun: 'ივნ',
  jul: 'ივლ', aug: 'აგვ', sep: 'სექ', oct: 'ოქტ', nov: 'ნოე', dec: 'დეკ',
};

/** "8:00 PM" → "20:00" */
const to24h = (s: string) =>
  s.replace(/\b(\d{1,2}):(\d{2}) (AM|PM)\b/g, (_, h: string, m: string, half: string) => {
    const hour = (Number(h) % 12) + (half === 'PM' ? 12 : 0);
    return `${String(hour).padStart(2, '0')}:${m}`;
  });

const normalize = (s: string) => to24h(s.replace(/\s+/g, ' ').trim());

const exact = new Map<string, string>();
for (const table of [CONTENT, INTERFACE])
  for (const [en, ka] of Object.entries(table)) exact.set(normalize(en).toLowerCase(), ka);

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Any text, but never an inline-element token like <0> (see ui.tsx).
const ANY = '((?:(?!<\\d>).)+?)';
const NUMBER = '([+~€]?\\d[\\d.,:/%–+ ]*?)';

function compile([en, ka]: readonly [string, string]) {
  const source = normalize(en)
    .split(/(\{\d(?::n)?\}|\(s\))/)
    .map((part) =>
      part === '(s)' ? 's?' : /^\{\d\}$/.test(part) ? ANY : /^\{\d:n\}$/.test(part) ? NUMBER : escape(part),
    )
    .join('');
  return { re: new RegExp(`^${source}$`, 'i'), ka, weight: en.replace(/\{\d(?::n)?\}|\(s\)/g, '').length };
}

// Most specific pattern first, so "{0} spots left!" wins over "{0} left!".
const patterns = [...INTERFACE_PATTERNS, ...CONTENT_PATTERNS].map(compile).sort((a, b) => b.weight - a.weight);

function inflect(word: string, form: string | undefined) {
  if (!form) return word;
  const suffix = form === 'in' ? 'ში' : 'ის';
  if (!/[ა-ჰ]$/.test(word)) return `${word}-${suffix}`;
  if (form === 'in') return word.replace(/ი$/, '') + suffix;
  if (/ი$/.test(word)) return `${word}ს`;
  if (/ა$/.test(word) || word === 'ვაკე') return word.slice(0, -1) + suffix;
  return `${word}ს`;
}

const hasLatin = /[A-Za-z]/;

/** "Dec 17" or "Dec 2026" */
function translateDate(s: string) {
  const m = /^([a-z]{3}) (\d{1,2}|\d{4})$/i.exec(s);
  const month = m && MONTHS[m[1].toLowerCase()];
  return m && month ? (m[2].length === 4 ? `${month} ${m[2]}` : `${m[2]} ${month}`) : null;
}

/** Splits a list like "Kreuzberg, Berlin" — only when every part is known, so prose is left alone. */
function translateList(s: string, separator: string, joiner: string): string | null {
  // Try each separator in turn: an item may contain one itself ("Arts & Creative").
  for (let at = s.indexOf(separator); at > 0; at = s.indexOf(separator, at + 1)) {
    const head = s.slice(0, at);
    const tail = s.slice(at + separator.length);
    const left = hasLatin.test(head) ? (exact.get(head.toLowerCase()) ?? translateDate(head)) : head;
    const right = left && (hasLatin.test(tail) ? lookup(tail) : tail);
    if (right) return left + joiner + right;
  }
  return null;
}

/** "Holzmarkt 25, Kreuzberg": the venue keeps its name, the neighborhood is translated. */
function translateAddress(s: string) {
  const m = /^([^,.!?]{2,40}), (\p{Lu}[^,]{1,23})$/u.exec(s);
  const area = m && exact.get(m[2].toLowerCase());
  return m && area ? `${m[1]}, ${area}` : null;
}

function lookup(s: string): string | null {
  const hit = exact.get(s.toLowerCase());
  if (hit !== undefined) return hit;

  // "· 120 reviews": a bullet that joins this text to a neighbouring element.
  if (s.startsWith('· ')) {
    const rest = lookup(s.slice(2));
    return rest && `· ${rest}`;
  }

  const bullet = /(?: · | • )/.exec(s)?.[0];
  if (bullet) {
    const parts = s.split(bullet);
    const out = parts.map((p) => lookup(p));
    return out.some((p) => p !== null) ? out.map((p, i) => p ?? parts[i]).join(bullet) : null;
  }

  for (const { re, ka } of patterns) {
    const m = re.exec(s);
    if (m) {
      return ka.replace(/\{(\d)(?::(\w+))?\}/g, (_, i: string, form?: string) =>
        inflect(translate(m[Number(i) + 1]), form),
      );
    }
  }

  // “Quoted”
  const quoted = /^“(.+)”(,?)$/.exec(s);
  if (quoted) {
    const inner = lookup(quoted[1]);
    return inner && `„${inner}“${quoted[2]}`;
  }

  const date = translateDate(s);
  if (date) return date;

  // "Marcus: Awesome, bringing cold drinks" (chat previews)
  const said = /^([^:]{1,24}): (.+)$/.exec(s);
  const message = said && exact.get(said[2].toLowerCase());
  if (said && message) return `${said[1]}: ${message}`;

  return (
    translateList(s, ' → ', ' → ') ??
    translateList(s, ', ', ', ') ??
    translateList(s, ' & ', ' და ') ??
    translateAddress(s)
  );
}

const cache = new Map<string, string>();

/** Georgian for an English UI string; returns the text unchanged when there is no translation. */
export function translate(text: string): string {
  if (!hasLatin.test(text)) return text;
  const cached = cache.get(text);
  if (cached !== undefined) return cached;

  const key = normalize(text);
  const found = lookup(key);
  // Keep the spaces around a fragment: it may sit next to other inline text.
  const out = found === null ? to24h(text) : (/^\s*/.exec(text)?.[0] ?? '') + found + (/\s*$/.exec(text)?.[0] ?? '');

  if (cache.size > 3000) cache.clear(); // Typed search terms end up here too.
  cache.set(text, out);
  return out;
}

/** Both languages in one lowercase string, so search works whichever one is typed. */
export const searchable = (...parts: string[]) =>
  parts.flatMap((p) => [p, translate(p)]).join(' ').toLowerCase();
