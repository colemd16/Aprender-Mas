"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { checkVerbAnswer, moreVerbCards, type VerbFeedback } from "@/app/[lang]/verbs/actions";
import { fillFrame, type VerbDrill } from "@/courses/types";
import type { ChallengeOptions, VerbCard } from "@/data/verbs";
import { Explanation } from "@/components/practice/explanation";
import { Morph } from "@/components/practice/morph";
import { ButtonLink } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { Dot, Pill } from "@/components/ui/pill";
import { ProgressBar } from "@/components/ui/progress-bar";
import { Spinner } from "@/components/ui/spinner";
import { Wordmark } from "@/components/ui/wordmark";
import { levelFor, nextLevel } from "@/domain/verbs/mastery";
import { useT } from "@/i18n/client";
import { useTargetVoice } from "@/i18n/target-context";
import { useVerbDrill } from "./drill-context";
import { SentenceSheet } from "./sentence-sheet";
import { InfoIcon, TenseInfo } from "./tense-guide";

type Feedback = Extract<VerbFeedback, { ok: true }>;
type Phase = "answering" | "checking" | "right" | "wrong";

const AUTO_NEXT_MS = 650; // a right answer moves on by itself after this long
const REFILL_AT = 5; // fetch more cards when this few are left

const countKey = (c: { infinitive: string; tenseId: string }) => `${c.infinitive}|${c.tenseId}`;

// A cue that calls for the card's tense, chosen steadily per card: "Si tú ___, todo sería
// distinto", "Yesterday she ___". Some verbs' cards bring their own (haber: "Tú ya ___ comido").
function frameFor(drill: VerbDrill, card: VerbCard) {
  if (card.frame) return card.frame;
  const frames = drill.guides[card.tenseId]?.frames ?? [];
  if (!frames.length) return null;
  const hash = [...card.key].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
  return fillFrame(frames[hash % frames.length], card.personLabel);
}

// Working toward a level: every picked verb, in every chosen tense, must reach `at` right answers.
type Goal = { at: number; name: string; verbs: string[]; items: { infinitive: string; tenseId: string; name: string; correct: number }[] };

// "she used to play / was playing" → "She used to play / was playing" ("(if) you spoke" stays).
const headline = (meaning: string) => meaning.charAt(0).toUpperCase() + meaning.slice(1);

function Frame({ text, lang }: { text: string; lang: string }) {
  const [before, after] = text.split("___");
  return (
    <p lang={lang} className="m-0 text-[17px] leading-snug text-fg-soft sm:text-xl">
      {before}
      <span aria-label="blank" className="mx-0.5 inline-block w-14 translate-y-[3px] border-b-2 border-accent/70" />
      {after}
    </p>
  );
}

// The verb challenge: rapid-fire cards, one form each, as long as you like. The answer box
// never leaves the page (or loses focus), so on a phone the keyboard stays up throughout.
export function VerbChallenge({
  options,
  cards,
  title,
  backHref,
  changeHref,
  higherHref,
  taught,
  goal,
}: {
  options: ChallengeOptions;
  cards: VerbCard[];
  title: string;
  backHref: string;
  changeHref: string; // the setup flow, filled in with this challenge
  higherHref: string | null; // the same goal, one level up
  taught: string[];
  goal: Goal | null;
}) {
  const { verbs: t, common } = useT();
  const drill = useVerbDrill();
  const voice = useTargetVoice();
  const levelName = (name: string) => t.levels[name] ?? name;
  const [queue, setQueue] = useState(cards);
  const [index, setIndex] = useState(0);
  const [input, setInput] = useState("");
  const [phase, setPhase] = useState<Phase>("answering");
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [counts, setCounts] = useState(
    () =>
      new Map([
        ...(goal ? goal.items.map((t) => [countKey(t), t.correct] as const) : []),
        ...cards.map((c) => [countKey(c), c.correct] as const),
      ]),
  );
  // Working toward a goal: how many verb-and-tense pairs have reached it.
  const goalCount = (t: Goal["items"][number], m = counts) => m.get(countKey(t)) ?? t.correct;
  const goalReached = (m = counts) => !!goal && goal.items.every((t) => goalCount(t, m) >= goal.at);
  const [finished, setFinished] = useState(() => goalReached());
  const [tally, setTally] = useState({ right: 0, answered: 0, run: 0 });
  const [toast, setToast] = useState<{ text: string; big: boolean; id: number } | null>(null);
  // The form answered most recently, for "Use it in a sentence" (it outlasts a right
  // answer's quick move to the next card).
  const [lastAnswered, setLastAnswered] = useState<{ card: VerbCard; form: string } | null>(null);
  const [writing, setWriting] = useState(false);
  const [, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);
  const fetching = useRef(false);
  const waiting = useRef(false); // Next was pressed before more cards arrived
  const autoNext = useRef<ReturnType<typeof setTimeout>>(undefined);
  // Where things stand now, for code that runs later (the auto-next timer).
  const live = useRef({ index: 0, queue: cards, counts });
  useEffect(() => {
    live.current = { index, queue, counts };
  });

  const card = queue[index];
  const count = card ? (counts.get(countKey(card)) ?? card.correct) : 0;
  const next = nextLevel(count);
  const level = levelFor(count);

  // Top the queue up in the background, well before it runs out.
  useEffect(() => {
    if (fetching.current || queue.length - index > REFILL_AT) return;
    fetching.current = true;
    const last = queue[queue.length - 1];
    moreVerbCards(options, last && { infinitive: last.infinitive, tenseId: last.tenseId, person: last.person, impersonal: last.impersonal })
      .then((more) => {
        setCounts((m) => {
          const copy = new Map(m);
          for (const c of more) if (!copy.has(countKey(c))) copy.set(countKey(c), c.correct);
          return copy;
        });
        setQueue((q) => [...q, ...more]);
      })
      .catch(() => {})
      .finally(() => {
        fetching.current = false;
      });
  }, [index, queue, options]);

  // Pressed Next while the next card was still on its way: show it as soon as it's here.
  useEffect(() => {
    if (waiting.current && index < queue.length - 1) {
      waiting.current = false;
      advance();
    }
  });

  useEffect(() => () => clearTimeout(autoNext.current), []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), toast.big ? 3200 : 2400);
    return () => clearTimeout(t);
  }, [toast]);

  function submit() {
    if (!card || phase !== "answering" || !input.trim()) return;
    setPhase("checking");
    setError(null);
    startTransition(async () => {
      const res = await checkVerbAnswer({ infinitive: card.infinitive, tenseId: card.tenseId, person: card.person, impersonal: card.impersonal }, input).catch(() => null);
      if (!res || !res.ok) {
        setError(res?.message ?? t.checkFailed);
        setPhase("answering");
        return;
      }
      const right = res.verdict !== "incorrect";
      setFeedback(res);
      setLastAnswered({ card, form: res.corrected });
      setCounts((m) => new Map(m).set(countKey(card), res.correct));
      setTally((t) => ({ right: t.right + (right ? 1 : 0), answered: t.answered + 1, run: right ? t.run + 1 : 0 }));
      if (res.verbLevelUp) setToast({ text: t.verbLevelUp(card.infinitive, levelName(res.verbLevelUp)), big: true, id: Date.now() });
      else if (res.tenseLevelUp) setToast({ text: `${card.infinitive} · ${card.tenseName}: ${levelName(res.tenseLevelUp)}`, big: false, id: Date.now() });
      setPhase(right ? "right" : "wrong");
      if (!right) setInput("");
      // Right answers (without even a note to read) move on by themselves.
      if (right && !res.note) autoNext.current = setTimeout(advance, AUTO_NEXT_MS);
    });
  }

  function advance() {
    clearTimeout(autoNext.current);
    const { index: at, queue: q, counts: c } = live.current;
    if (goalReached(c)) {
      setFinished(true);
      setFeedback(null);
      setPhase("answering");
      return;
    }
    // Skip cards for tenses that have reached the goal since they were dealt.
    let to = at + 1;
    while (goal && to < q.length && (c.get(countKey(q[to])) ?? q[to].correct) >= goal.at) to++;
    if (to >= q.length) {
      waiting.current = true;
      return;
    }
    setIndex(to);
    setInput("");
    setFeedback(null);
    setPhase("answering");
    inputRef.current?.focus({ preventScroll: true });
  }

  // Buttons keep the answer box focused, so tapping them doesn't drop the phone keyboard.
  const keepFocus = (e: React.PointerEvent) => e.preventDefault();
  // Back to the answer box once a sheet closes.
  const refocus = (open: boolean) => !open && requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }));

  return (
    <div className="flex min-h-app flex-col">
      <header className="sticky top-[env(safe-area-inset-top)] z-40 flex items-center gap-2 bg-ground/70 py-2 pr-4 pl-2 backdrop-blur-xl sm:static sm:gap-4 sm:bg-transparent sm:px-8 sm:py-5 sm:backdrop-blur-none">
        <Link
          href={backHref}
          aria-label={t.endChallenge}
          className="flex size-10 flex-none items-center justify-center rounded-full text-fg-soft transition-[transform,color] duration-200 ease-spring active:scale-90 active:text-fg sm:hidden"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </Link>
        <span className="hidden sm:flex">
          <Wordmark />
        </span>
        <span
          lang={drill.to}
          className="min-w-0 flex-1 truncate text-[15px] font-semibold sm:flex-none sm:rounded-full sm:border sm:border-ink/[0.08] sm:bg-white/65 sm:px-3.5 sm:py-1.5 sm:text-[13px] sm:font-medium sm:text-fg-soft"
        >
          {title}
        </span>
        <span className="flex flex-none items-center gap-3 font-mono text-xs text-fg-muted sm:ml-auto">
          {tally.run >= 3 && <span className="animate-pop text-accent">{t.run(tally.run)}</span>}
          <span>
            <span className="text-ok">{tally.right}</span>/{tally.answered}
          </span>
        </span>
        {
          <Link
            href={changeHref}
            aria-label={t.changeSetup}
            className="-mr-2 flex size-10 flex-none items-center justify-center rounded-full text-fg-soft no-underline transition-[transform,color] duration-200 ease-spring hover:text-fg active:scale-90 sm:mr-0 sm:h-9 sm:w-auto sm:rounded-xl sm:px-3 sm:text-sm"
          >
            <svg
              width="19"
              height="19"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              aria-hidden="true"
              className="sm:hidden"
            >
              <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
              <circle cx="16" cy="7" r="2" />
              <circle cx="10" cy="17" r="2" />
            </svg>
            <span className="hidden sm:inline">{t.change}</span>
          </Link>
        }
        <Link href={backHref} className="hidden text-sm text-fg-soft no-underline hover:text-fg sm:inline">
          {t.done}
        </Link>
      </header>


      {toast && (
        <div
          key={toast.id}
          role="status"
          className={cn(
            "pointer-events-none fixed inset-x-4 top-[calc(env(safe-area-inset-top)+68px)] z-50 mx-auto flex max-w-[460px] animate-pop items-center justify-center gap-2.5 rounded-2xl px-4 py-3 text-center text-sm font-semibold",
            toast.big ? "bg-ok text-white shadow-[0_16px_36px_-10px_rgb(8_122_81/0.55)]" : "border border-accent/40 bg-ground/90 text-accent-strong backdrop-blur-xl",
          )}
        >
          <span aria-hidden="true">★</span>
          <span>{toast.text}</span>
        </div>
      )}

      <main className="mx-auto flex w-full max-w-[760px] flex-1 flex-col gap-5 px-4 pt-4 pb-16 sm:justify-center sm:gap-7 sm:px-8 sm:pb-20">
        {goal && !finished && (
          <GoalStrip
            goal={goal}
            reached={goal.items.filter((t) => goalCount(t) >= goal.at).length}
            done={goal.items.reduce((n, t) => n + Math.min(goalCount(t), goal.at), 0)}
          />
        )}
        {goal && finished ? (
          <GoalReached goal={goal} backHref={backHref} higherHref={higherHref} levelName={levelName} />
        ) : !card ? (
          <div className="glass-subtle flex flex-col items-start gap-4 rounded-[22px] p-6">
            <h1 className="m-0 text-2xl font-extrabold tracking-[-0.035em]">{t.noCards}</h1>
            <Link href="/verbs" className="text-accent">
              {t.backToVerbs}
            </Link>
          </div>
        ) : (
          <>
            {/* What to say is the headline, in the learner's language: reading it and answering in
                the other is the closest thing here to speaking. The verb, who it's about, the
                tense and a cue back it up. */}
            <div key={card.key} className="flex animate-rise flex-col items-start gap-2.5 sm:gap-3.5">
              <h1 className="m-0 text-[32px] leading-[1.1] font-semibold tracking-[-0.035em] text-balance sm:text-[52px]">{headline(card.meaning)}</h1>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <span className="flex items-baseline gap-2">
                  <span lang={drill.to} className="text-[20px] font-semibold tracking-[-0.02em] text-accent-strong sm:text-2xl">
                    {card.infinitive}
                  </span>
                  <span className="text-[14px] text-fg-muted sm:text-base">{card.gloss}</span>
                </span>
                <span className="flex flex-wrap gap-2">
                  {/* No-subject cards (hay, hubo) have no one to pick. */}
                  {card.personLabel && (
                    <Pill className="py-1">
                      <span lang={drill.to}>{card.personLabel}</span>
                    </Pill>
                  )}
                  <TenseInfo
                    tenseIds={[card.tenseId]}
                    title={t.whenUsed}
                    meaning={card.meaning}
                    taught={taught}
                    onOpenChange={refocus}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-ink/[0.08] bg-white/65 px-3 py-1 text-[13px] font-medium text-fg-soft transition-[transform,color,border-color] duration-200 ease-spring hover:bg-white/85 hover:text-fg active:scale-95"
                  >
                    {card.tenseName} <InfoIcon />
                  </TenseInfo>
                </span>
              </div>
              {frameFor(drill, card) && <Frame text={frameFor(drill, card)!} lang={drill.to} />}
            </div>

            <div className="relative">
              <form
                className="glass flex items-center gap-2 rounded-[22px] py-2 pr-2 pl-4 sm:py-3 sm:pr-3 sm:pl-6"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (phase === "answering") submit();
                  else if (phase !== "checking") advance();
                }}
              >
                <label htmlFor="verb-answer" className="sr-only">
                  {card.infinitive}, {card.tenseName}, {card.personLabel || t.noSubject}
                </label>
                <input
                  id="verb-answer"
                  ref={inputRef}
                  value={input}
                  // After a miss the box is free to retype the right form (not graded).
                  onChange={(e) => (phase === "answering" || phase === "wrong") && setInput(e.target.value)}
                  autoFocus
                  lang={drill.to}
                  autoComplete="off"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint={phase === "answering" ? "go" : "next"}
                  placeholder={voice.conjugate}
                  className="h-12 min-w-0 flex-1 bg-transparent text-[24px] font-medium tracking-[-0.02em] text-fg outline-none placeholder:text-fg-faint sm:h-14 sm:text-[34px]"
                />
                <button
                  type="submit"
                  onPointerDown={keepFocus}
                  aria-label={phase === "answering" || phase === "checking" ? t.check : common.next}
                  disabled={phase === "checking" || (phase === "answering" && !input.trim())}
                  className={cn(
                    "inline-flex size-11 flex-none cursor-pointer items-center justify-center rounded-[14px] font-semibold transition-[transform,filter,opacity,background] duration-200 ease-spring active:scale-[0.94] disabled:cursor-default disabled:opacity-40 sm:size-[52px] sm:rounded-2xl",
                    phase === "wrong" || phase === "right" ? "bg-fg text-white" : "glow-accent bg-accent text-white",
                  )}
                >
                  {phase === "checking" ? (
                    <Spinner />
                  ) : (
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      {phase === "answering" ? <path d="M12 19V5M5 12l7-7 7 7" /> : <path d="M5 12h14M13 6l6 6-6 6" />}
                    </svg>
                  )}
                </button>
              </form>
              {/* A ring that flashes green on a right answer, red on a miss. */}
              {(phase === "right" || phase === "wrong") && (
                <div
                  key={`${card.key}-${phase}`}
                  aria-hidden="true"
                  className={cn(
                    "pointer-events-none absolute inset-0 animate-pop rounded-[22px] ring-2",
                    phase === "right" ? "shadow-[0_14px_32px_-12px_rgb(8_122_81/0.45)] ring-ok/70" : "ring-bad/60",
                  )}
                />
              )}
            </div>

            {lastAnswered && (
              <button
                type="button"
                onClick={() => setWriting(true)}
                className="-mt-2 inline-flex cursor-pointer items-center gap-2 self-start rounded-full border border-ink/12 bg-white/55 px-3.5 py-2 text-[13px] text-fg-soft transition-[transform,color,border-color] duration-200 ease-spring hover:border-ink/25 hover:text-fg active:scale-95 sm:-mt-3"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
                </svg>
                <span>
                  {t.useInSentence[0]}{" "}
                  <em lang={drill.to} className="text-fg not-italic">
                    {lastAnswered.form}
                  </em>{" "}
                  {t.useInSentence[1]}
                </span>
              </button>
            )}

            {error && (
              <p role="alert" className="m-0 -mt-2 flex items-center gap-2.5 text-sm text-bad-soft">
                <Dot className="text-bad" />
                {error}
              </p>
            )}

            {feedback && (phase === "right" || phase === "wrong") && (
              <div key={`${card.key}-feedback`} aria-live="polite" className="flex animate-pop flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  {phase === "wrong" ? (
                    <Morph
                      ops={feedback.diff}
                      corrected={feedback.corrected}
                      className="text-[26px] leading-tight font-medium tracking-[-0.02em] sm:text-[34px]"
                    />
                  ) : (
                    <span lang={drill.to} className="text-[26px] leading-tight font-medium tracking-[-0.02em] text-ok sm:text-[34px]">
                      {feedback.corrected}
                    </span>
                  )}
                  <span className={cn("rounded-full px-3.5 py-2 text-sm font-semibold", phase === "right" ? "bg-ok/12 text-ok" : "bg-bad/12 text-bad")}>
                    {phase === "right" ? (feedback.verdict === "correct" ? voice.exact : t.rightNote) : t.notQuite}
                  </span>
                </div>
                {feedback.note && (
                  <div className="glass-subtle flex flex-col gap-1.5 rounded-[18px] p-4">
                    <span className={cn("flex items-center gap-2 text-[13px] font-semibold", phase === "wrong" ? "text-bad" : "text-note")}>
                      <Dot className={phase === "wrong" ? "text-bad" : "text-note"} />
                      {feedback.note.label}
                    </span>
                    <Explanation text={feedback.note.explanation} />
                  </div>
                )}
                {phase === "wrong" && <p className="m-0 text-[13px] text-fg-muted">{t.lockIn}</p>}
              </div>
            )}

            <div className="flex flex-col gap-2">
              <div className="flex items-baseline justify-between gap-3 text-[13px]">
                <span className="text-fg-muted">
                  <span lang={drill.to} className="text-fg-soft">
                    {card.infinitive}
                  </span>{" "}
                  · {card.tenseName}
                </span>
                <span className="font-mono text-xs text-fg-muted">
                  {level ? <span className="text-accent">{levelName(level.name)}</span> : t.new} · {count}
                  {next ? `/${next.at}` : ""}
                </span>
              </div>
              <ProgressBar value={next ? count / next.at : 1} label={t.rightCount(card.infinitive, card.tenseName, count)} />
            </div>
          </>
        )}
      </main>

      {lastAnswered && (
        <SentenceSheet
          key={lastAnswered.card.key}
          card={lastAnswered.card}
          form={lastAnswered.form}
          open={writing}
          onClose={() => {
            setWriting(false);
            refocus(false);
          }}
        />
      )}
    </div>
  );
}

// How far the goal is along, across every verb and tense in it.
function GoalStrip({ goal, reached, done }: { goal: Goal; reached: number; done: number }) {
  const t = useT().verbs;
  const total = goal.items.length;
  const tenses = new Set(goal.items.map((i) => i.tenseId)).size;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3 text-[13px]">
        <span className="text-fg-muted">
          {t.goal}
          <span className="font-bold text-fg-soft">{t.levels[goal.name] ?? goal.name}</span> ({goal.at}) · {t.goalScope(goal.verbs.length, tenses)}
        </span>
        <span className="text-xs font-bold text-fg-muted">
          <span className="text-ok">{reached}</span>/{total}
          {t.there}
        </span>
      </div>
      <ProgressBar value={total ? done / (goal.at * total) : 0} label={t.atGoal(reached, total)} />
    </div>
  );
}

// Every picked verb reached the goal in every chosen tense.
function GoalReached({ goal, backHref, higherHref, levelName }: { goal: Goal; backHref: string; higherHref: string | null; levelName: (name: string) => string }) {
  const t = useT().verbs;
  const lang = useVerbDrill().to;
  const one = goal.verbs.length === 1 ? goal.verbs[0] : null;
  const tenses = [...new Set(goal.items.map((i) => i.name))];
  const level = levelName(goal.name);
  return (
    <section
      aria-live="polite"
      className="flex animate-pop flex-col items-start gap-5 rounded-[28px] border border-ok/30 bg-white/80 p-6 shadow-[0_22px_44px_-20px_rgb(8_122_81/0.35)] backdrop-blur-xl sm:p-8"
    >
      <span className="text-[11px] font-extrabold tracking-[0.08em] text-ok">{t.goalReached}</span>
      <h1 className="m-0 text-[34px] leading-[1.05] font-extrabold tracking-[-0.045em] sm:text-[48px]">
        {one ? (
          <>
            <span lang={lang}>{one}</span>
            {t.oneIs(level)}
          </>
        ) : (
          t.allAre(goal.verbs.length, level)
        )}
      </h1>
      <p className="m-0 text-[15px] leading-relaxed text-fg-soft">
        {t.goalBody(goal.at, tenses.length === 1 ? tenses[0].toLowerCase() : t.allChosen(tenses.length))}
        {!one && (
          <>
            {t.forVerbs}
            <span lang={lang}>{goal.verbs.join(", ")}</span>
          </>
        )}
        {t.wellDone}
      </p>
      <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row">
        {higherHref && (
          <ButtonLink href={higherHref} size="lg" className="w-full sm:w-auto">
            {t.nextLevel} <span aria-hidden="true">→</span>
          </ButtonLink>
        )}
        {one && (
          <ButtonLink href={backHref} variant="secondary" size="lg" className="w-full sm:w-auto">
            <span>
              {t.backTo}
              <span lang={lang}>{one}</span>
            </span>
          </ButtonLink>
        )}
        <ButtonLink href="/verbs/start" variant="secondary" size="lg" className="w-full sm:w-auto">
          {t.somethingElse}
        </ButtonLink>
      </div>
    </section>
  );
}
