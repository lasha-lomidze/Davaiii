import { useEffect, useMemo, useState } from 'react';
import { type StyleProp, StyleSheet, type TextStyle } from 'react-native';

import { Txt, useBreakpoint } from '@/components/landing/ui';
import { E } from '@/constants/electric';
import { useReduceMotion } from '@/hooks/use-reduce-motion';
import { type Language, useLanguage, useT } from '@/i18n/language';
import { Text } from '@/i18n/ui';

/* ---------- Rhythm (ms) ---------- */

/** Each letter takes a random time in this range, like real fingers. */
const KEY_MIN = 25;
const KEY_MAX = 60;
/** Now and then a finger looks for its key. */
const STUMBLE_CHANCE = 0.1;
const STUMBLE = 70;
/** Extra time: starting a new word, ending a sentence. */
const WORD_PAUSE = 60;
const SENTENCE_PAUSE = 300;
/** The change of mind: look at the word, press backspace, hold it down, think, carry on. */
const DOUBT_PAUSE = 450;
const FIRST_DELETE = 130;
const DELETE = 35;
const RETHINK_PAUSE = 210;
/** Between the last letter and the light passing over the line. */
const SHEEN_PAUSE = 350;
const START_PAUSE = 350;
/** A wait this long counts as resting: the cursor blinks. While typing it stays solid. */
const RESTING = 200;

/** `slips` are typed first, one after another, each deleted letter by letter before `text` is written. */
type Line = { text: string; slips?: string[]; color?: string };

/**
 * One moment of the animation: letters of the final text typed so far, the wrong word being tried (if any)
 * and how many of its letters are on screen, and the wait before the next step. `sheen` is the closing one.
 */
type Step = { typed: number; word: string; wrong: number; sheen?: boolean; wait: number };

const key = () =>
  KEY_MIN + Math.random() * (KEY_MAX - KEY_MIN) + (Math.random() < STUMBLE_CHANCE ? STUMBLE : 0);

/** Where the slips part ways with the final text: everything before it is typed once and kept. */
function turningPoint({ text, slips = [] }: Line) {
  if (!slips.length) return -1;
  let n = 0;
  while (n < text.length && slips.every((s) => s[n] === text[n])) n++;
  return n;
}

/** Every step from the first letter to the finished headline. */
function script(lines: Line[]): Step[] {
  const steps: Step[] = [];
  let before = 0;
  for (const line of lines) {
    const { text, slips = [] } = line;
    const turn = turningPoint(line);
    for (let n = 1; n <= text.length; n++) {
      const letter = text[n - 1];
      const pause = letter === ' ' ? WORD_PAUSE : letter === '.' ? SENTENCE_PAUSE : 0;
      const typed = before + n;
      const atTurn = n === turn;
      steps.push({ typed, wrong: 0, word: atTurn ? slips[0].slice(turn) : '', wait: key() + pause });
      if (!atTurn) continue;
      slips.forEach((slip, i) => {
        const word = slip.slice(turn);
        for (let w = 1; w <= word.length; w++)
          steps.push({ typed, wrong: w, word, wait: w === word.length ? DOUBT_PAUSE : key() });
        for (let w = word.length - 1; w > 0; w--)
          steps.push({ typed, wrong: w, word, wait: w === word.length - 1 ? FIRST_DELETE : DELETE });
        steps.push({ typed, wrong: 0, word: slips[i + 1]?.slice(turn) ?? '', wait: RETHINK_PAUSE });
      });
    }
    before += text.length;
  }
  steps[0].wait = START_PAUSE;
  const last = steps[steps.length - 1];
  last.wait = SHEEN_PAUSE;
  steps.push({ ...last, sheen: true });
  return steps;
}

/** Hero headline typed out as if by a person, in the selected language. */
export function TypedTitle({ lines, style }: { lines: Line[]; style?: StyleProp<TextStyle> }) {
  const t = useT();
  const language = useLanguage();
  const translated = lines.map((l) => ({ ...l, text: t(l.text), slips: l.slips?.map(t) }));
  // Keyed by language, so switching types the new headline from the start.
  return <Typing key={language} language={language} lines={translated} style={style} />;
}

// Starts with one letter: Text picks its Georgian font and size from the letters it holds.
const FIRST: Step = { typed: 1, word: '', wrong: 0, wait: START_PAUSE };

function Typing({ lines, language, style }: { lines: Line[]; language: Language; style?: StyleProp<TextStyle> }) {
  const reduceMotion = useReduceMotion();
  // Below desktop the word that changes gets its own line: the wrong ones are longer and would run off screen.
  const stacked = !useBreakpoint().isDesktop;
  const source = JSON.stringify(lines); // stable dependency: `lines` is a new array on every render
  const total = useMemo(() => lines.reduce((n, l) => n + l.text.length, 0), [lines]);
  const [step, setStep] = useState(FIRST);

  useEffect(() => {
    if (reduceMotion) return;
    const steps = script(JSON.parse(source) as Line[]);
    let i = 0;
    let timer: ReturnType<typeof setTimeout>;
    const next = () => {
      i += 1;
      setStep(steps[i]);
      if (i < steps.length - 1) timer = setTimeout(next, steps[i].wait);
    };
    timer = setTimeout(next, steps[0].wait);
    return () => clearTimeout(timer);
  }, [source, reduceMotion]);

  const typed = reduceMotion ? total : step.typed;
  const finished = reduceMotion || !!step.sheen;

  const caret = !finished && (
    <Text
      raw
      style={[
        styles.cursor,
        // Georgian display text is set smaller in the same line height, so its letters sit lower.
        language === 'ka' && styles.cursorGeorgian,
        step.wait > RESTING && styles.cursorBlink,
      ]}
    />
  );

  const wrong = step.word.slice(0, step.wrong);

  const line = (l: Line, i: number) => {
    const turn = turningPoint(l);
    const text = stacked && turn > 0 ? `${l.text.slice(0, turn - 1)}\n${l.text.slice(turn)}` : l.text;
    const before = lines.slice(0, i).reduce((n, x) => n + x.text.length, 0);
    const cut = Math.max(0, Math.min(l.text.length, typed - before));
    const here = typed <= before + l.text.length && (typed > before || i === 0);
    return (
      <>
        {text.slice(i === 0 ? 1 : 0, cut)}
        {here && !step.word && caret}
        {here && !!step.word && stacked && (
          // Alone on its line: in the flow, so each word is centered for its own length.
          <Text raw style={{ color: l.color ?? E.ink }}>
            {wrong}
            {caret}
            <Text raw style={styles.hidden}>
              {step.word.slice(step.wrong)}
            </Text>
          </Text>
        )}
        {here && !!step.word && !stacked && (
          // Out of the flow, so the start of the line stays where it will be at the end.
          <Text raw style={[styles.wrong, { color: l.color ?? E.ink }]}>
            {wrong}
            {caret}
          </Text>
        )}
        {/* Still to come: there but invisible, so lines wrap and center as they will at the end. */}
        {!(here && step.word && stacked) && (
          <Text raw style={styles.hidden}>
            {text.slice(cut)}
          </Text>
        )}
      </>
    );
  };

  return (
    // Screen readers get the whole headline at once.
    <Txt
      raw
      variant="hero"
      accessibilityRole="header"
      accessibilityLabel={lines.map((l) => l.text).join(' ')}
      color={lines[0].color}
      style={style}>
      {lines[0].text[0]}
      {line(lines[0], 0)}
      {lines.slice(1).map((l, i) => (
        <Text raw key={l.text} style={[{ color: l.color ?? E.ink }, step.sheen && styles.sheen]}>
          {'\n'}
          {line(l, i + 1)}
        </Text>
      ))}
    </Txt>
  );
}

// Keyframes and em units are web-only, and so is the landing page.
const styles = StyleSheet.create({
  hidden: { color: 'transparent' },
  /** Out of the text flow, so it never pushes a letter. */
  wrong: { position: 'absolute', whiteSpace: 'nowrap' } as object,
  cursor: {
    position: 'absolute',
    width: 2,
    height: '0.85em',
    marginLeft: '0.07em',
    marginTop: '0.12em',
    backgroundColor: E.ink,
  } as object,
  cursorGeorgian: { marginTop: '0.26em' } as object,
  cursorBlink: {
    animationKeyframes: { '0%, 50%': { opacity: 1 }, '51%, 100%': { opacity: 0 } },
    animationDuration: '1s',
    animationIterationCount: 'infinite',
  } as object,
  // One slow band of light across the finished line. It rests on plain coral before and after.
  sheen: {
    backgroundImage: `linear-gradient(105deg, ${E.coralFill} 42%, #FFB48A 49%, #FFE3CC 50%, #FFB48A 51%, ${E.coralFill} 58%)`,
    backgroundSize: '300% 100%',
    backgroundPosition: '0%',
    backgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    animationKeyframes: { '0%': { backgroundPosition: '100%' }, '100%': { backgroundPosition: '0%' } },
    animationDuration: '1.8s',
    animationTimingFunction: 'cubic-bezier(0.4, 0, 0.2, 1)',
  } as object,
});
