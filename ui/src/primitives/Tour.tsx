import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Joyride, type EventData, type TooltipRenderProps, type Step } from "react-joyride";
import { Button } from "@/kit/ui/button";
import { Card } from "@/kit/primitives/Card";
import { SafeImage } from "@/kit/primitives/SafeImage";
import { i18n } from "@/kit/i18n";

export interface TourStep {
  target?: string | HTMLElement | null;
  title: string;
  body: string;
  placement?: Step["placement"];
  media?: { src: string; poster: string; alt: string };
  tryIt?: { label: string; navigate?: string; state?: Record<string, unknown> };
  actionLabel?: string;
  onAction?: () => void;
}

export interface TourProps {
  steps: TourStep[];
  onFinish?: () => void;
  onSkip?: () => void;
  onTargetMissing?: (stepIndex: number) => void;
  onTryIt?: (destination: { navigate?: string; state?: Record<string, unknown> }) => void;
}

function TourTooltip({ onTryIt, ...props }: TooltipRenderProps & Pick<TourProps, "onTryIt">) {
  const titleId = useId();
  const bubbleRef = useRef<HTMLDivElement>(null);
  useEffect(() => bubbleRef.current?.focus({ preventScroll: true }), []);
  const title = String(props.step.title ?? "");
  const body = String(props.step.content ?? "");
  const stepExtras = props.step as typeof props.step & TourStep;
  const media = stepExtras.media;
  const tryIt = stepExtras.tryIt;
  const actionLabel = tryIt?.label ?? stepExtras.actionLabel;
  const onAction = tryIt && onTryIt
    ? () => onTryIt({ navigate: tryIt.navigate, state: tryIt.state })
    : stepExtras.onAction;
  const count = i18n._({ id: "ui.Step {current} of {total}", message: "Step {current} of {total}", values: { current: props.index + 1, total: props.size } });
  const reducedMotion = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  return (
    <Card label={title} className={`flex w-[calc(100vw-24px)] flex-col gap-3 rounded-[var(--radius-dock)] p-3 sm:w-[328px] ${media ? "min-[640px]:w-[464px] min-[640px]:flex-row" : ""}`}>
      <div ref={bubbleRef} {...props.tooltipProps} aria-labelledby={titleId} tabIndex={-1} className="flex min-w-0 flex-1 flex-col gap-3">
        {media ? reducedMotion ? <SafeImage src={media.poster} alt={media.alt} kind="video" className="aspect-video w-full rounded-lg border border-border object-cover min-[640px]:w-[192px]" /> : <video aria-label={media.alt} src={media.src} poster={media.poster} muted loop playsInline autoPlay className="aspect-video w-full rounded-lg border border-border object-cover min-[640px]:w-[192px]" /> : null}
        <div className="flex flex-1 flex-col gap-2">
          <h2 id={titleId} className="text-base font-semibold leading-6">{title}</h2>
          <p className="text-[13px] leading-5 text-muted-foreground">{body}</p>
          <div role="group" aria-label={count} className="mt-auto flex items-center gap-1.5 pt-2">
            {Array.from({ length: props.size }, (_, index) => <span key={index} aria-current={index === props.index ? "step" : undefined} className={`h-1.5 rounded-[4px] bg-primary transition-[width] duration-200 ${index === props.index ? "w-4" : "w-1.5 opacity-40"}`} />)}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 [&_button]:h-8 [&_button]:rounded-xl max-[639px]:[&_button]:h-11">
            <Button variant="ghost" {...props.skipProps}>{i18n._({ id: "ui.Skip", message: "Skip" })}</Button>
            <div className="flex gap-2">
              {actionLabel && onAction ? <Button variant="secondary" onClick={onAction}>{actionLabel}</Button> : null}
              <Button {...props.primaryProps}>{props.isLastStep ? i18n._({ id: "ui.Done", message: "Done" }) : i18n._({ id: "ui.Next", message: "Next" })}</Button>
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}

function useViewportSettings() {
  const [settings, setSettings] = useState({ phone: false, reducedMotion: false });
  useEffect(() => {
    const phoneQuery = window.matchMedia("(max-width: 639px)");
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setSettings({
      phone: phoneQuery.matches || window.innerWidth < 640,
      reducedMotion: motionQuery.matches,
    });
    update();
    phoneQuery.addEventListener?.("change", update);
    motionQuery.addEventListener?.("change", update);
    window.addEventListener("resize", update);
    return () => {
      phoneQuery.removeEventListener?.("change", update);
      motionQuery.removeEventListener?.("change", update);
      window.removeEventListener("resize", update);
    };
  }, []);
  return settings;
}

export function Tour({ steps, onFinish, onSkip, onTargetMissing, onTryIt }: TourProps) {
  const { phone, reducedMotion } = useViewportSettings();
  const hasShownStep = useRef(false);
  const previousFocus = useCallback(() => {
    const active = document.activeElement;
    return active instanceof HTMLElement ? active : null;
  }, []);
  const focusBeforeTour = useState(previousFocus)[0];

  const joyrideSteps: Step[] = steps.map((step) => {
    const centered = !step.target;
    return {
      target: step.target ?? "body",
      title: step.title,
      content: step.body,
      media: step.media,
      tryIt: step.tryIt,
      actionLabel: step.actionLabel,
      onAction: step.onAction,
      placement: centered ? "center" : phone ? "bottom" : step.placement ?? "bottom",
      hideOverlay: centered,
      targetWaitTimeout: 1000,
      scrollDuration: reducedMotion ? 0 : 300,
      skipBeacon: true,
    };
  });

  const handleEvent = useCallback((event: EventData) => {
    if (event.type === "tooltip") hasShownStep.current = true;
    if (event.type === "error:target_not_found") onTargetMissing?.(event.index);
    if (event.type === "tour:end") {
      if (event.status === "skipped") onSkip?.();
      else if (event.status === "finished" && hasShownStep.current) onFinish?.();
      focusBeforeTour?.focus({ preventScroll: true });
    }
  }, [focusBeforeTour, onFinish, onSkip, onTargetMissing]);

  if (joyrideSteps.length === 0) return null;

  return (
    <Joyride
      run
      continuous
      steps={joyrideSteps}
      onEvent={handleEvent}
      tooltipComponent={(props) => <TourTooltip {...props} onTryIt={onTryIt} />}
      loaderComponent={null}
      options={{
        targetWaitTimeout: 1000,
        dismissKeyAction: "close",
        scrollDuration: reducedMotion ? 0 : 300,
        width: phone ? "calc(100vw - 24px)" : 464,
      }}
      floatingOptions={{ hideArrow: true, shiftOptions: { padding: 16, crossAxis: true }, flipOptions: { padding: 16 } }}
      styles={{
        tooltip: { backgroundColor: "transparent", boxShadow: "none", padding: 0 },
        tooltipContainer: { padding: 0 },
        overlay: {
          backgroundColor: "color-mix(in srgb, var(--foreground) 55%, transparent)",
          ...(reducedMotion ? { transition: "none" } : {}),
        },
        spotlight: reducedMotion
          ? { style: { pointerEvents: "none", transition: "none" } }
          : {},
        floater: reducedMotion ? { transition: "none" } : {},
        beaconInner: reducedMotion ? { animation: "none" } : {},
        beaconOuter: reducedMotion ? { animation: "none" } : {},
      }}
    />
  );
}
