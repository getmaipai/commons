// COMPANION-PROMPT-01: reads vocab/bot-capabilities.json. Pure: no I/O beyond the JSON import.
import vocab from "../../vocab/bot-capabilities.json" with { type: "json" };

export interface BotCapabilityClause { has: string; lacks: string }
export interface BotCapabilityVocab { preamble: string; closing: string; order: readonly string[]; clauses: Readonly<Record<string, BotCapabilityClause>> }
export const BOT_CAPABILITY_CLAUSES: BotCapabilityVocab = vocab as BotCapabilityVocab;

/**
 * The body sentences for a robot. `declared` is the capability names the robot reported, or null when it has not reported (unknown is not
 * absent, so a never-reported robot gets no clause). Otherwise: the preamble, then for each name in `order` the has sentence when declared
 * and the lacks sentence when not, then the closing. Unknown declared names are ignored.
 */
export function bodyClauses(declared: readonly string[] | null | undefined): string[] {
  if (declared === null || declared === undefined) return [];
  const have = new Set(declared);
  const { preamble, closing, order, clauses } = BOT_CAPABILITY_CLAUSES;
  const body = order.map((name) => (have.has(name) ? clauses[name]!.has : clauses[name]!.lacks));
  return [preamble, ...body, closing];
}
