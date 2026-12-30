"use client";

import type { ComponentProps } from "react";
import {
  BanknoteIcon,
  CalendarDaysIcon,
  Code2Icon,
  CreditCardIcon,
  FileTextIcon,
  HeartPulseIcon,
  LightbulbIcon,
  MailIcon,
  MapPinIcon,
  Music2Icon,
  PersonStandingIcon,
  SearchIcon,
  ShoppingBagIcon,
  SmartphoneIcon,
  PlaneIcon,
  VideoIcon,
  ImageIcon,
  CloudIcon,
} from "lucide-react";
import { cn } from "cn";
import { paper } from "./surfaces";

const DOT_DELAYS = ["-0.32s", "-0.16s", "0s"];

export const TYPING_INDICATOR_ICONS = [
  "payment", "calendar", "weather", "place", "music", "photo", "video", "document", "mail", "search", "shopping", "travel", "health", "code", "money", "device", "person", "idea",
] as const;
export type TypingIndicatorIcon = (typeof TYPING_INDICATOR_ICONS)[number];

const ICONS = {
  payment: CreditCardIcon,
  calendar: CalendarDaysIcon,
  weather: CloudIcon,
  place: MapPinIcon,
  music: Music2Icon,
  photo: ImageIcon,
  video: VideoIcon,
  document: FileTextIcon,
  mail: MailIcon,
  search: SearchIcon,
  shopping: ShoppingBagIcon,
  travel: PlaneIcon,
  health: HeartPulseIcon,
  code: Code2Icon,
  money: BanknoteIcon,
  device: SmartphoneIcon,
  person: PersonStandingIcon,
  idea: LightbulbIcon,
} satisfies Record<TypingIndicatorIcon, typeof CreditCardIcon>;

/** The small mark for what the person asked about, shared by the dots and the status line. */
export function TopicIcon({ icon }: { icon: TypingIndicatorIcon }) {
  const Icon = TYPING_INDICATOR_ICONS.includes(icon) ? ICONS[icon] : undefined;
  return Icon ? (
    <Icon
      data-slot="typing-indicator-icon"
      data-icon={icon}
      aria-hidden
      size={16}
      className="text-muted-foreground size-4 shrink-0 animate-in fade-in motion-reduce:animate-none"
    />
  ) : null;
}

export function TypingIndicator({
  variant = "bubble",
  label = "Assistant is typing",
  icon,
  className,
  ...props
}: Omit<
  ComponentProps<"div">,
  "children" | "variant" | "role" | "aria-label" | "label"
> & {
  variant?: "bubble" | "bare";
  /** The accessible name announced for the dots (translate it). */
  label?: string;
  icon?: TypingIndicatorIcon;
}) {
  const topicIcon = icon ? <TopicIcon icon={icon} /> : null;
  const dots = DOT_DELAYS.map((delay) => (
    <span
      key={delay}
      aria-hidden
      className="bg-foreground/40 size-1.5 animate-bounce rounded-full motion-reduce:animate-none"
      style={{ animationDelay: delay, animationDuration: "1.1s" }}
    />
  ));

  if (variant === "bare") {
    return (
      <div
        data-slot="typing-indicator"
        data-variant="bare"
        role="status"
        aria-label={label}
        className={cn("flex gap-1", className)}
        {...props}
      >
        {topicIcon}{dots}
      </div>
    );
  }

  return (
    <div
      data-slot="typing-indicator"
      data-variant="bubble"
      className={cn(paper, "w-fit rounded-full px-4 py-3.5", className)}
      {...props}
    >
      <div
        role="status"
        aria-label={label}
        className="flex gap-1"
      >
        {topicIcon}{dots}
      </div>
    </div>
  );
}
