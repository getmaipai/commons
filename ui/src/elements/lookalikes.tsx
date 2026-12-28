import type { ReactNode } from "react";

/** Letters from other alphabets that draw like a Latin one (Cyrillic, Greek, Armenian, dotless i), and punctuation that draws like a shell's own. */
const LOOKS_LIKE = "\u0430\u0435\u043E\u0440\u0441\u0443\u0445\u0455\u0456\u0458\u0501\u051B\u051D\u04BB\u0410\u0412\u0415\u041A\u041C\u041D\u041E\u0420\u0421\u0422\u0425\u0405\u0406\u0408\u03B1\u03BF\u03B9\u03BD\u03C1\u0391\u0392\u0395\u0396\u0397\u0399\u039A\u039C\u039D\u039F\u03A1\u03A4\u03A5\u03A7\u0585\u057D\u0131\u0261\u2010\u2011\u2012\u2013\u2014\u2015\u2212\u2018\u2019\u201C\u201D\u2024\u2044\u2215\u29F8\u037E";
/** Fullwidth and mathematical forms of ASCII. */
const FORMS = /[\uFF01-\uFF5E\u{1D400}-\u{1D7FF}]/u;
/** Characters that draw as nothing, as an ordinary space, or reorder the text around them. */
const HIDDEN = /[^\S \t\n]|[\p{Cc}\p{Cf}\p{Variation_Selector}\u115F\u1160\u3164\uFFA0\u2800]/u;

const hidden = (ch: string): boolean => ch !== "\n" && ch !== "\t" && HIDDEN.test(ch);
const odd = (ch: string): boolean => hidden(ch) || LOOKS_LIKE.includes(ch) || FORMS.test(ch);
const code = (ch: string): string => `U+${ch.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0")}`;

export function hasLookalikes(text: string): boolean {
  return Array.from(text).some(odd);
}

/** The text with every such character marked. A hidden one is written as its code, so it can be seen and cannot reorder anything. */
export function markLookalikeText(text: string): ReactNode {
  const out: ReactNode[] = [];
  let run = "";
  Array.from(text).forEach((ch, index) => {
    if (!odd(ch)) { run += ch; return; }
    if (run) out.push(run);
    run = "";
    out.push(
      <mark key={index} data-slot="lookalike" title={code(ch)} className="bg-status-warning/25 text-foreground rounded-sm px-0.5">
        {hidden(ch) ? code(ch) : ch}
      </mark>,
    );
  });
  if (run) out.push(run);
  return out;
}
