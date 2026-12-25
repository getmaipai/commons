"use client";

import { useId, useState, type FC } from "react";
import { i18n } from "@/kit/i18n";
import { useShikiHighlighter, type ShikiHighlighterProps } from "react-shiki";
import { cn } from "cn";

/**
 * Props for the SyntaxHighlighter component
 */
export type SyntaxHighlighterProps = Omit<
  ShikiHighlighterProps,
  "children" | "theme"
> & {
  theme?: ShikiHighlighterProps["theme"];
  code: string;
  /** Skips tokenization and renders the plain code while `true`. */
  streaming?: boolean;
  /** Folds a long block (over 20 lines or 1200 characters) to its first 12 lines behind a Show all control. Never while streaming. */
  fold?: boolean;
};

const FOLD_VISIBLE_LINES = 12;
const FOLD_OVER_LINES = 20;
const FOLD_OVER_CHARS = 1200;
// 12 lines at the block's 13px / 1.625 leading, plus its 14px top padding only: the bottom padding would show the top of line 13.
const FOLDED_MAX_HEIGHT = `calc(${FOLD_VISIBLE_LINES} * 1.625 * 13px + 0.875rem)`;

const containerClassName =
  "aui-shiki-base [&_pre]:border-border/50 [&_pre]:bg-muted/30! [&_.line]:px-0! [&_pre]:overflow-x-auto [&_pre]:rounded-t-none [&_pre]:rounded-b-xl [&_pre]:border [&_pre]:border-t-0 [&_pre]:p-3.5 [&_pre]:text-[13px] [&_pre]:leading-relaxed";

const PlainCode: FC<{ code: string }> = ({ code }) => (
  <pre>
    <code>{code}</code>
  </pre>
);

const HighlightedCode: FC<{
  code: string;
  language: SyntaxHighlighterProps["language"];
  theme: NonNullable<SyntaxHighlighterProps["theme"]>;
  options: Omit<ShikiHighlighterProps, "children" | "language" | "theme">;
}> = ({ code, language, theme, options }) => {
  const highlighted = useShikiHighlighter(code, language, theme, {
    ...options,
    defaultColor: "light-dark()",
  });
  return <>{highlighted ?? <PlainCode code={code} />}</>;
};

/**
 * SyntaxHighlighter component, using react-shiki
 *
 * Skips tokenization while `streaming` and renders the plain code in the
 * same container, so streaming costs no Shiki work and settling is a color
 * change rather than a layout shift.
 */
export const SyntaxHighlighter: FC<SyntaxHighlighterProps> = ({
  code,
  language,
  theme = { dark: "github-dark-default", light: "github-light-default" },
  className,
  style,
  // Inert: useShikiHighlighter output has no default styles or language label.
  addDefaultStyles: _addDefaultStyles,
  showLanguage: _showLanguage,
  delay = 150, // the part settles before smooth streaming finishes draining, so code keeps changing for a few frames
  streaming = false,
  fold = false,
  ...options
}) => {
  const trimmed = code.trim();
  const lineCount = trimmed.split("\n").length;
  const foldable =
    fold && !streaming && lineCount > FOLD_VISIBLE_LINES && (lineCount > FOLD_OVER_LINES || trimmed.length > FOLD_OVER_CHARS);
  const [expanded, setExpanded] = useState(false);
  const bodyId = useId();
  const folded = foldable && !expanded;

  return (
    <div
      className={cn(
        containerClassName,
        streaming && "aui-shiki-streaming",
        foldable && "[&_pre]:rounded-b-none",
        className,
      )}
      style={style}
    >
      <div
        id={bodyId}
        data-folded={folded ? "" : undefined}
        className={folded ? "overflow-hidden" : undefined}
        style={folded ? { maxHeight: FOLDED_MAX_HEIGHT } : undefined}
      >
        {streaming ? (
          <PlainCode code={trimmed} />
        ) : (
          <HighlightedCode
            code={trimmed}
            language={language}
            theme={theme}
            options={{ ...options, delay }}
          />
        )}
      </div>
      {foldable ? (
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={bodyId}
          onClick={() => setExpanded((was) => !was)}
          className="border-border/50 bg-muted/30 text-muted-foreground hover:text-foreground focus-visible:ring-ring w-full rounded-b-xl border border-t-0 px-3.5 py-1.5 text-start text-xs outline-none focus-visible:ring-2"
        >
          {expanded
            ? i18n._({ id: "ui.Show less", message: "Show less" })
            : i18n._({ id: "ui.Show all {count} lines", message: "Show all {count} lines", values: { count: lineCount } })}
        </button>
      ) : null}
    </div>
  );
};

SyntaxHighlighter.displayName = "SyntaxHighlighter";
