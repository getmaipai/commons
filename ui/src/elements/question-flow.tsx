"use client";

import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
} from "react";
import { cn } from "cn";
import { OptionList, type OptionListOption } from "./option-list";
import { ghostButton, mono, paper, attentionPaper } from "./surfaces";
import { i18n } from "@/kit/i18n"

export interface QuestionFlowStep {
  id: string;
  question: string;
  description?: string | undefined;
  options: readonly OptionListOption[];
  selectionMode?: "single" | "multiple" | undefined;
  minSelections?: number | undefined;
  maxSelections?: number | undefined;
}

export interface QuestionFlowProps extends Omit<
  ComponentProps<"div">,
  "children" | "defaultValue" | "onSubmit"
> {
  steps: readonly QuestionFlowStep[];
  defaultValue?: Readonly<Record<string, readonly string[]>> | undefined;
  onComplete?:
    | ((answers: Record<string, string[]>) => void | Promise<void>)
    | undefined;
  completeLabel?: string | undefined;
  /** Wording on the step button and the back button, and the progress text. */
  nextLabel?: string | undefined;
  backLabel?: string | undefined;
  progressLabel?: ((current: number, total: number) => string) | undefined;
  choice?: Readonly<Record<string, readonly string[]>> | undefined;
  /** Each option shows its number, and pressing that key picks it. */
  numbered?: boolean | undefined;
  /** One line only: the question and a button that hands back to the caller. */
  collapsed?: boolean | undefined;
  /** Called when the collapsed line's button is pressed. */
  onExpand?: (() => void) | undefined;
  /** The name above the question: "<name> asks". Absent keeps the plain frame. */
  askedBy?: string | undefined;
  /** "card" keeps the small card; "fill" spans its column, for a question pinned above a composer. */
  width?: "card" | "fill" | undefined;
  /** "steps" (default) lists the options under the question; "inline" is the compact ask pinned above a composer: the asker with a
   *  dot, a short title and the options side by side as numbered tiles (one short single-choice question). */
  layout?: "steps" | "inline" | undefined;
  /** "attention" marks a question the person has to answer: the same stronger surface as the approval card. */
  tone?: "default" | "attention" | undefined;
}

export function QuestionFlow({
  steps,
  defaultValue,
  onComplete,
  completeLabel = i18n._({ id: "ui.Submit", message: "Submit" }),
  nextLabel = i18n._({ id: "ui.Next", message: "Next" }),
  backLabel = i18n._({ id: "ui.Back", message: "Back" }),
  progressLabel = (current, total) => i18n._({ id: "ui.{current} of {total}", message: "{current} of {total}", values: { current, total } }),
  choice,
  numbered,
  collapsed,
  onExpand,
  askedBy,
  width = "card",
  layout = "steps",
  className,
  tone = "default",
  ...props
}: QuestionFlowProps) {
  const inline = layout === "inline";
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string[]>>(() => {
    const initial: Record<string, string[]> = {};
    for (const [id, value] of Object.entries(defaultValue ?? {})) {
      initial[id] = [...value];
    }
    return initial;
  });
  const [confirmedAnswers, setConfirmedAnswers] = useState<
    Record<string, string[]> | undefined
  >();
  const [isCompleting, setIsCompleting] = useState(false);
  const questionPrefix = useId();
  const optionListRef = useRef<HTMLDivElement>(null);
  const currentIndex = Math.min(stepIndex, Math.max(0, steps.length - 1));
  const currentStep = steps[currentIndex];
  const previousStepId = useRef(currentStep?.id);

  useLayoutEffect(() => {
    if (previousStepId.current === currentStep?.id) return;
    previousStepId.current = currentStep?.id;
    optionListRef.current
      ?.querySelector<HTMLButtonElement>(
        'button:not([disabled]):not([aria-disabled="true"])',
      )
      ?.focus();
  }, [currentStep?.id]);

  const root = cn(
    tone === "attention" ? attentionPaper : paper,
    "flex w-full flex-col rounded-[var(--radius-card)] p-2",
    width === "fill" ? "max-w-none" : "max-w-sm",
    className,
  );

  const completedChoice = choice ?? confirmedAnswers;

  const askerLine = askedBy ? (
    inline ? (
      <p data-slot="question-flow-asker" className="flex items-center gap-1.5 px-1 text-xs font-medium text-[var(--status-attention-ink)]">
        <span aria-hidden className="size-1.5 rounded-full bg-current" />
        {i18n._({ id: "ui.{name} asks", message: "{name} asks", values: { name: askedBy } })}
      </p>
    ) : (
      <p className={cn(mono, "text-muted-foreground px-2")}>
        {i18n._({ id: "ui.{name} asks", message: "{name} asks", values: { name: askedBy } })}
      </p>
    )
  ) : null;

  if (collapsed && currentStep) {
    return (
      <div
        {...props}
        data-slot="question-flow"
        data-state="collapsed"
        className={cn(root, "gap-2")}
      >
        {askerLine}
        <div className="flex items-center justify-between gap-3 px-2 pt-1 pb-1">
          <p className="text-[13.5px] leading-5 font-medium">
            {currentStep.question}
          </p>
          <button
            type="button"
            onClick={() => onExpand?.()}
            className={cn(ghostButton, "h-7 shrink-0 px-2.5 text-xs font-medium")}
          >
            {i18n._({ id: "ui.Answer", message: "Answer" })}
          </button>
        </div>
      </div>
    );
  }

  if (completedChoice !== undefined) {
    return (
      <div
        {...props}
        data-slot="question-flow"
        data-state="receipt"
        className={cn(root, "gap-3")}
      >
        {steps.flatMap((step) => {
          const selected = completedChoice[step.id];
          if (!selected?.length) return [];
          const labels = step.options
            .filter((option) => selected.includes(option.id))
            .map((option) => option.label)
            .join(", ");
          return (
            <div key={step.id} className="flex flex-col gap-0.5 px-2 py-1">
              <span className="text-muted-foreground text-xs leading-4">
                {step.question}
              </span>
              <span className="text-foreground/80 text-[13.5px] leading-5 break-words">
                {labels}
              </span>
            </div>
          );
        })}
      </div>
    );
  }

  if (!onComplete) {
    return (
      <div
        {...props}
        data-slot="question-flow"
        data-state="open"
        className={cn(root, "gap-5")}
      >
        {askerLine}
        {steps.map((step) => {
          const questionId = `${questionPrefix}-${step.id}`;
          return (
            <div key={step.id} className="flex flex-col gap-3">
              <div className="flex flex-col gap-0.5 px-2 pt-1">
                <p
                  id={questionId}
                  className="text-[13.5px] leading-5 font-medium"
                >
                  {step.question}
                </p>
                {step.description ? (
                  <p className="text-muted-foreground text-xs leading-4">
                    {step.description}
                  </p>
                ) : null}
              </div>
              <OptionList
                aria-labelledby={questionId}
                options={step.options}
                numbered={numbered}
                className="max-w-none border-0 bg-transparent p-0 dark:bg-transparent"
              />
            </div>
          );
        })}
      </div>
    );
  }

  if (!currentStep) {
    return (
      <div
        {...props}
        data-slot="question-flow"
        data-state="open"
        className={root}
      />
    );
  }

  const questionId = `${questionPrefix}-${currentStep.id}`;
  const currentAnswer = answers[currentStep.id];
  const finalStep = currentIndex === steps.length - 1;

  const confirm = (ids: string[]) => {
    const nextAnswers = { ...answers, [currentStep.id]: ids };
    if (!finalStep) {
      setAnswers(nextAnswers);
      setStepIndex(currentIndex + 1);
      return;
    }
    const stepIds = new Set(steps.map((step) => step.id));
    const completedAnswers = Object.fromEntries(
      Object.entries(nextAnswers).filter(([id]) => stepIds.has(id)),
    );
    setIsCompleting(true);
    try {
      return Promise.resolve(onComplete(completedAnswers)).then(
        () => {
          setAnswers(nextAnswers);
          setConfirmedAnswers(completedAnswers);
        },
        (error) => {
          setIsCompleting(false);
          throw error;
        },
      );
    } catch (error) {
      setIsCompleting(false);
      return Promise.reject(error);
    }
  };

  return (
    <div
      {...props}
      data-slot="question-flow"
      data-state="open"
      data-layout={layout}
      className={cn(root, inline ? "gap-2 p-2.5" : "gap-3")}
    >
      {askerLine}
      {/* One question has no progress to show: no "1 of 1" and no bar. */}
      {steps.length > 1 ? (<>
      <div className="flex items-center justify-between gap-3 px-2 pt-1">
        <span className={cn(mono, "text-muted-foreground tabular-nums")}>
          {progressLabel(currentIndex + 1, steps.length)}
        </span>
        {currentIndex > 0 ? (
          <button
            type="button"
            disabled={isCompleting}
            onClick={() => setStepIndex(currentIndex - 1)}
            className={cn(
              ghostButton,
              "h-7 px-2.5 text-xs font-medium",
              isCompleting && "cursor-default opacity-40",
            )}
          >
            {backLabel}
          </button>
        ) : null}
      </div>
      <div
        role="progressbar"
        aria-valuenow={currentIndex + 1}
        aria-valuemin={1}
        aria-valuemax={steps.length}
        aria-valuetext={progressLabel(currentIndex + 1, steps.length)}
        className="bg-foreground/[0.08] mx-2 h-[3px] overflow-hidden rounded-full"
      >
        <div
          style={{ width: `${((currentIndex + 1) / steps.length) * 100}%` }}
          className="bg-foreground/80 h-full transition-[width] duration-200 motion-reduce:transition-none"
        />
      </div>
      </>) : null}
      <div className={cn("flex flex-col gap-0.5", inline ? "px-1" : "px-2")}>
        <p id={questionId} className="text-[13.5px] leading-5 font-medium">
          {currentStep.question}
        </p>
        {currentStep.description && !inline ? (
          <p className="text-muted-foreground text-xs leading-4">
            {currentStep.description}
          </p>
        ) : null}
      </div>
      <div ref={optionListRef}>
        <OptionList
          key={currentStep.id}
          aria-labelledby={questionId}
          options={currentStep.options}
          numbered={numbered}
          selectionMode={currentStep.selectionMode}
          defaultValue={currentAnswer}
          minSelections={currentStep.minSelections}
          maxSelections={currentStep.maxSelections}
          onConfirm={confirm}
          confirmLabel={finalStep ? completeLabel : nextLabel}
          layout={inline ? "row" : "list"}
          className="max-w-none border-0 bg-transparent p-0 dark:bg-transparent"
        />
      </div>
    </div>
  );
}
