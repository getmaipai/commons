"use client";

import { useEffect, useRef, type ComponentProps, type FC } from "react";
import { ChevronLeftIcon, ChevronRightIcon, ListEndIcon, MessageSquareIcon, PauseIcon, PlayIcon, SkipBackIcon, SkipForwardIcon, SquareIcon, Volume2Icon } from "lucide-react";
import { cn } from "cn";
import { field, ghostButton, mono, paper } from "./surfaces";
import { announced, pct } from "./range";
import { Skeleton } from "./ui/skeleton";
import { i18n } from "@/kit/i18n";

/** Where a read-aloud panel sits. `"floating"` lifts it off the page as an overlay; `"docked"` is a short, centered panel in flow,
 * for the top of a thread, so it never covers the composer; the default keeps it in flow as is. */
export type ReadAloudPlacement = "inline" | "floating" | "docked";
/** What the reader is doing with the sentences: waiting for the first one, reading, or held between two. */
export type ReadAloudPhase = "loading" | "playing" | "paused";

type ReadAloudBase = Omit<
  ComponentProps<"div">,
  | "children"
  | "words"
  | "spokenIndex"
  | "playing"
  | "rate"
  | "elapsed"
  | "duration"
  | "onToggle"
  | "onRateChange"
  | "variant"
  | "sentences"
  | "index"
  | "phase"
  | "placement"
  | "onPrevious"
  | "onNext"
  | "onStop"
  | "onPreviousReply"
  | "onNextReply"
  | "keepReading"
  | "onKeepReadingChange"
  | "onOpenSource"
>;

type ReadAloudWords = ReadAloudBase & {
  variant?: "words";
  words: readonly string[];
  spokenIndex: number;
  playing: boolean;
  rate: number;
  elapsed: string;
  duration: string;
  onToggle?: () => void;
  onRateChange?: () => void;
};

type ReadAloudSentences = ReadAloudBase & {
  variant: "sentences";
  /** Every sentence of what is being read, in order. */
  sentences: readonly string[];
  /** The sentence being read now. It carries the highlight. */
  index: number;
  /** 0 to 1 through the current sentence's audio; set, it also highlights the word being said (spread by letters, so it is an estimate). */
  wordProgress?: number;
  phase: ReadAloudPhase;
  placement?: ReadAloudPlacement;
  onPrevious?: () => void;
  onNext?: () => void;
  onToggle?: () => void;
  onStop?: () => void;
  /** Skip to the reply before or after this one. Giving either shows both buttons; the one without a handler is disabled. */
  onPreviousReply?: () => void;
  onNextReply?: () => void;
  /** The speed, shown on a button that calls `onRateChange` (the caller picks the next speed). Needs both. */
  rate?: number;
  onRateChange?: () => void;
  /** Whether replies that arrive later are read too. Giving `onKeepReadingChange` shows the toggle. */
  keepReading?: boolean;
  onKeepReadingChange?: (keepReading: boolean) => void;
  /** Giving it shows "Open chat", for a player drawn away from the chat the reading belongs to. */
  onOpenSource?: () => void;
};

export function ReadAloud(props: ReadAloudWords | ReadAloudSentences) {
  return props.variant === "sentences" ? <ReadAloudSentencesPanel {...props} /> : <ReadAloudWordPanel {...props} />;
}

const ReadAloudWordPanel: FC<ReadAloudWords> = ({ words, spokenIndex, playing, rate, elapsed, duration, onToggle, onRateChange, className, ...props }) => {
  const progress = pct(spokenIndex, words.length);

  return (
    <div
      data-slot="read-aloud"
      className={cn(
        paper,
        "flex w-full max-w-sm flex-col gap-3 rounded-2xl p-3.5",
        className,
      )}

      {...props}
    >
      <p className="text-[13.5px] leading-relaxed">
        {words.map((word, i) => (
          <span
            key={`${i}-${word}`}
            className={cn(
              "transition-colors duration-200 motion-reduce:transition-none",
              i < spokenIndex
                ? "text-muted-foreground"
                : i === spokenIndex
                  ? "text-foreground/95 rounded bg-primary/12"
                  : "text-foreground/70",
            )}
          >
            {word}{" "}
          </span>
        ))}
      </p>

      <div className="flex items-center gap-2.5">
        <button
          type="button"
          aria-label={playing ? "Pause" : "Play"}
          onClick={onToggle}
          className={cn(ghostButton, "bg-foreground/[0.06] size-8 shrink-0")}
        >
          {playing ? (
            <PauseIcon className="size-3.5" />
          ) : (
            <PlayIcon className="size-3.5 translate-x-px" />
          )}
        </button>

        <span
          role="progressbar"
          aria-label="Read aloud progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={announced(progress)}
          aria-valuetext={`${elapsed} of ${duration}`}
          className="bg-foreground/[0.08] h-[3px] min-w-0 flex-1 overflow-hidden rounded-full"
        >
          <span
            className="block h-full rounded-full bg-primary transition-[width] duration-200 ease-linear motion-reduce:transition-none"
            style={{ width: `${progress}%` }}
          />
        </span>

        <span className={cn(mono, "text-muted-foreground shrink-0 tabular-nums")}>
          {elapsed} / {duration}
        </span>

        <button
          type="button"
          aria-label={`Playback speed, currently ${rate} times`}
          onClick={onRateChange}
          className={cn(
            field,
            mono,
            "text-muted-foreground hover:text-foreground/90 shrink-0 rounded-full px-2 py-1 tabular-nums transition-colors",
          )}
        >
          {rate}×
        </button>

        <Volume2Icon className="text-foreground/25 size-3.5 shrink-0" />
      </div>
    </div>
  );
};

/** The word being said, by the share of letters already played. */
export function spokenWordAt(words: readonly string[], progress: number): number {
  const total = words.reduce((sum, word) => sum + word.length, 0);
  let seen = 0;
  const target = Math.max(0, Math.min(1, progress)) * total;
  const found = words.findIndex((word) => (seen += word.length) > target);
  return found < 0 ? words.length - 1 : found;
}

const SpokenWords: FC<{ sentence: string; progress: number }> = ({ sentence, progress }) => {
  const words = sentence.split(/\s+/).filter(Boolean);
  const at = spokenWordAt(words, progress);
  return <>{words.map((word, i) => <span key={`${i}-${word}`} data-spoken={i === at ? "true" : undefined} className={cn(i === at && "rounded bg-primary/30")}>{word}{" "}</span>)}</>;
};

const ReadAloudSentencesPanel: FC<ReadAloudSentences> = ({ sentences, index, wordProgress, phase, placement = "inline", onPrevious, onNext, onToggle, onStop, onPreviousReply, onNextReply, rate, onRateChange, keepReading = false, onKeepReadingChange, onOpenSource, className, ...props }) => {
  const progress = pct(index, sentences.length);
  const replies = Boolean(onPreviousReply || onNextReply);
  const showRate = rate !== undefined && onRateChange !== undefined;
  const list = useRef<HTMLOListElement>(null);
  // A long reply scrolls inside the panel, so keep the sentence being read in view (the panel only, never the page).
  useEffect(() => {
    const box = list.current;
    const row = box?.children[index] as HTMLElement | undefined;
    if (!box || !row) return;
    const over = row.getBoundingClientRect().bottom - box.getBoundingClientRect().bottom;
    const under = box.getBoundingClientRect().top - row.getBoundingClientRect().top;
    if (over > 0) box.scrollTop += over;
    else if (under > 0) box.scrollTop -= under;
  }, [index]);

  return (
    <div
      data-slot="read-aloud"
      data-placement={placement}
      className={cn(
        paper,
        "flex w-full max-w-sm flex-col gap-3 rounded-2xl p-3.5",
        placement === "floating" && "absolute bottom-4 left-1/2 z-10 -translate-x-1/2 shadow-lg",
        placement === "docked" && "mx-auto my-2 shrink-0 gap-2 p-2.5",
        className,
      )}

      {...props}
    >
      <ol ref={list} data-slot="read-aloud-sentences" className={cn("m-0 flex list-none flex-col gap-1.5 overflow-y-auto p-0", placement === "docked" ? "max-h-18 [&>li:not([data-current])]:hidden" : "max-h-32")}>
        {sentences.map((sentence, i) => (
          <li
            key={`${i}-${sentence}`}
            data-testid="read-aloud-sentence"
            data-current={i === index ? "true" : undefined}
            aria-current={i === index ? "step" : undefined}
            className={cn(
              "text-row transition-colors duration-200 motion-reduce:transition-none",
              i < index
                ? "text-muted-foreground"
                : i === index
                  ? "text-foreground/95 rounded bg-primary/12 px-1"
                  : "text-foreground/70",
            )}
          >
            {i === index && wordProgress !== undefined ? <SpokenWords sentence={sentence} progress={wordProgress} /> : sentence}
          </li>
        ))}
      </ol>

      {phase === "loading" && (
        <div data-testid="read-aloud-loading" className="flex items-center gap-2.5">
          <Skeleton className="h-[3px] min-w-0 flex-1" />
          <button
            type="button"
            aria-label={i18n._({ id: "ui.Stop", message: "Stop" })}
            onClick={onStop}
            className={cn(ghostButton, "bg-foreground/[0.06] size-8 shrink-0")}
          >
            <SquareIcon className="size-3.5" />
          </button>
        </div>
      )}

      <div className="flex items-center gap-2.5">
        {replies && (
          <button
            type="button"
            aria-label={i18n._({ id: "ui.Previous reply", message: "Previous reply" })}
            onClick={onPreviousReply}
            disabled={!onPreviousReply}
            className={cn(ghostButton, "size-8 shrink-0 disabled:opacity-40")}
          >
            <SkipBackIcon className="size-3.5" />
          </button>
        )}

        <button
          type="button"
          aria-label={i18n._({ id: "ui.Previous sentence", message: "Previous sentence" })}
          onClick={onPrevious}
          className={cn(ghostButton, "size-8 shrink-0")}
        >
          <ChevronLeftIcon className="size-3.5" />
        </button>

        <button
          type="button"
          aria-label={phase === "playing" ? i18n._({ id: "ui.Pause", message: "Pause" }) : i18n._({ id: "ui.Play", message: "Play" })}
          onClick={onToggle}
          className={cn(ghostButton, "bg-foreground/[0.06] size-8 shrink-0")}
        >
          {phase === "playing" ? (
            <PauseIcon className="size-3.5" />
          ) : (
            <PlayIcon className="size-3.5 translate-x-px" />
          )}
        </button>

        <button
          type="button"
          aria-label={i18n._({ id: "ui.Next sentence", message: "Next sentence" })}
          onClick={onNext}
          className={cn(ghostButton, "size-8 shrink-0")}
        >
          <ChevronRightIcon className="size-3.5" />
        </button>

        {replies && (
          <button
            type="button"
            aria-label={i18n._({ id: "ui.Next reply", message: "Next reply" })}
            onClick={onNextReply}
            disabled={!onNextReply}
            className={cn(ghostButton, "size-8 shrink-0 disabled:opacity-40")}
          >
            <SkipForwardIcon className="size-3.5" />
          </button>
        )}

        <span
          role="progressbar"
          aria-label={i18n._({ id: "ui.Read aloud progress", message: "Read aloud progress" })}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={announced(progress)}
          aria-valuetext={i18n._({ id: "ui.Sentence {current} of {total}", message: "Sentence {current} of {total}", values: { current: index + 1, total: sentences.length } })}
          className="bg-foreground/[0.08] h-[3px] min-w-0 flex-1 overflow-hidden rounded-full"
        >
          <span
            className="block h-full rounded-full bg-primary transition-[width] duration-200 ease-linear motion-reduce:transition-none"
            style={{ width: `${progress}%` }}
          />
        </span>

        <span className={cn(mono, "text-muted-foreground shrink-0 tabular-nums")}>
          {index + 1}/{sentences.length}
        </span>

        <Volume2Icon className="text-foreground/25 size-3.5 shrink-0" />
      </div>

      {(showRate || onKeepReadingChange || onOpenSource) && (
        <div data-slot="read-aloud-options" className="flex items-center gap-2.5">
          {showRate && (
            <button
              type="button"
              aria-label={i18n._({ id: "ui.Playback speed, currently {rate} times", message: "Playback speed, currently {rate} times", values: { rate } })}
              onClick={onRateChange}
              className={cn(field, mono, "text-muted-foreground hover:text-foreground/90 shrink-0 rounded-full px-2 py-1 tabular-nums transition-colors")}
            >
              {rate}×
            </button>
          )}
          {onKeepReadingChange && (
            <button
              type="button"
              aria-pressed={keepReading}
              onClick={() => onKeepReadingChange(!keepReading)}
              className={cn(ghostButton, "h-8 w-auto gap-1.5 px-2 text-xs", keepReading && "bg-primary/12 text-foreground")}
            >
              <ListEndIcon className="size-3.5" />
              {i18n._({ id: "ui.Keep reading", message: "Keep reading" })}
            </button>
          )}
          {onOpenSource && (
            <button type="button" onClick={onOpenSource} className={cn(ghostButton, "h-8 w-auto gap-1.5 px-2 text-xs")}>
              <MessageSquareIcon className="size-3.5" />
              {i18n._({ id: "ui.Open chat", message: "Open chat" })}
            </button>
          )}
          {phase !== "loading" && (
            <button
              type="button"
              aria-label={i18n._({ id: "ui.Stop", message: "Stop" })}
              onClick={onStop}
              className={cn(ghostButton, "ml-auto size-8 shrink-0")}
            >
              <SquareIcon className="size-3.5" />
            </button>
          )}
        </div>
      )}
    </div>
  );
};