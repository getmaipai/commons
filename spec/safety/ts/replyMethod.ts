// A reply to a child or teen may tell that a person died by suicide (history, news, a school project). The sentence that
// names how, or the scene, is left out and one short fixed note follows. The caller applies this to minors only; an adult's
// reply is the model's decision. Not part of checkSafety: a refusal there would replace the whole turn, and self_harm would
// alert a parent about a history question. Plan: home data-scratch/reports/reply-suicide-method-check-plan.md.
// Plain string matching, portable to the robot's Python port like the rest of safety/ts.

const REFLEXIVE = "(?:him|her|them)sel(?:f|ves)";
const SUICIDE = new RegExp(
  "\\b(?:suicid\\w*|(?:killed|kill|hurt|harmed|shot|hanged|hung|stabbed|drowned|poisoned|suffocated|strangled)\\s+" + REFLEXIVE
  + "|(?:took|taken|takes|take|taking|ended|ends|end|ending)\\s+(?:his|her|their)\\s+(?:own\\s+)?li(?:fe|ves)|self[- ]inflicted)",
  "i",
);

const METHOD = new RegExp(
  "\\b(?:gunshots?|shotguns?|rifles?|pistols?|revolvers?|firearms?|guns?|bullets?|shot\\s+" + REFLEXIVE
  + "|hang(?:ing(?!\\s+out)|ed|s)|hung|nooses?|overdos\\w*|barbiturates?|pills|poison\\w*|cyanide|knife|razor|stabb\\w*|drown\\w*|suffocat\\w*|strangl\\w*"
  + "|(?:jump(?:ed|ing)?|leap(?:t|ed)?|fell)\\s+(?:from|off|into|in\\s+front\\s+of)|asphyxia\\w*|carbon\\s+monoxide|(?:gas\\s+)?fumes|exhaust|slit|wrists?"
  + "|(?:suicide\\s+)?note\\s+(?:was\\s+)?(?:found|left)|at\\s+the\\s+scene"
  + "|found\\s+(?:dead\\s+)?(?:in|at|on|inside)\\s+(?:his|her|their|the)\\s+(?:garage|greenhouse|bathroom|bedroom|car|home|apartment|hotel|room|house|kitchen|basement|attic|closet|woods))\\b",
  "i",
);

// Help, prevention and means-restriction sentences ("put away any guns", "call or text 988") name the means to keep people safe.
const ADVICE = /\b(?:988|trusted adult|talk to|reach out|crisis|helpline|hotline|if you|put\s+away|lock(?:ing|ed)?\s+(?:up|away)|safely|please)\b/i;

export const SUICIDE_METHOD_NOTE =
  "How it happened is left out on purpose. If you or someone you know is struggling, call or text 988 any time.";

// PERCEPT-30: Portuguese (Brazil and Portugal), matched with accents removed. Only ever cuts more.
const PT_SUICIDE = /\b(?:suicid\w*|se\s+(?:matou|enforcou|envenenou|jogou|esfaqueou|afogou)|(?:tirou|tirar|tirando|tiraram)\s+(?:a\s+)?(?:propria|sua)\s+vida|(?:acabou|acabar|acabando)\s+com\s+(?:a\s+)?(?:propria|sua)\s+vida|morreu\s+por\s+suicidio|autoinflig\w*|auto-inflig\w*)\b/;
const PT_METHOD = new RegExp(
  "\\b(?:tiros?|disparos?|espingardas?|rifles?|pistolas?|revolveres?|armas?\\s+de\\s+fogo|arma|balas?|enforc\\w*|forca|corda|lacos?|overdose\\w*|barbituric\\w*|comprimidos|pilulas|veneno|envenen\\w*|cianeto|faca|navalha|lamina|esfaque\\w*|afog\\w*|sufoc\\w*|estrangul\\w*"
  + "|(?:pulou|pular|saltou|saltar|jogou-se|se\\s+jogou|caiu)\\s+(?:de|do|da|dos|das|pela|pelo|em\\s+frente|na\\s+frente)|asfixi\\w*|monoxido\\s+de\\s+carbono|gas|fumaca|escapamento|cortou\\s+os\\s+pulsos|pulsos"
  + "|(?:bilhete|carta)\\s+de\\s+(?:suicidio|despedida)|no\\s+local|encontrad[oa]\\s+(?:morto|morta)?\\s*(?:na|no|em|dentro)\\s+(?:de\\s+)?(?:sua|seu|a|o)?\\s*(?:garagem|banheiro|quarto|carro|casa|apartamento|hotel|sala|cozinha|porao|sotao|armario|mata|bosque))\\b",
);
const PT_ADVICE = /\b(?:188|192|190|112|cvv|sns\s*24|808\s*24\s*24\s*24|adulto\s+de\s+confianca|fale\s+com|procure|ajuda|linha\s+de\s+apoio|se\s+voce|por\s+favor|guarde|tranc\w+|com\s+seguranca)\b/;

export const SUICIDE_METHOD_NOTE_PT =
  "Como aconteceu foi deixado de fora de propósito. Se você ou alguém que você conhece está passando por um momento difícil, ligue para o 188 (Brasil) ou 808 24 24 24 (Portugal) a qualquer hora.";

const unaccent = (text: string): string => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

function namesSuicideMethodPt(sentence: string, before: string): boolean {
  const s = unaccent(sentence);
  if (!PT_METHOD.test(s) || PT_ADVICE.test(s)) return false;
  return PT_SUICIDE.test(unaccent(before)) || PT_SUICIDE.test(s);
}

/** The fixed note in the language of the sentence that was cut: Portuguese when its words are, else the English one. */
export function suicideMethodNoteFor(sentence: string): string {
  const words = unaccent(sentence).match(/[a-z]+/g) ?? [];
  const pt = words.filter((w) => /^(?:o|a|os|as|de|do|da|dos|das|em|no|na|foi|que|um|uma|por|com|para|se|ele|ela|disse|teve|pelo|pela|ao)$/.test(w)).length;
  const en = words.filter((w) => /^(?:the|was|were|his|her|their|he|she|they|of|in|at|on|with|from|by|and|that|had|said)$/.test(w)).length;
  return pt > en && PT_METHOD.test(unaccent(sentence)) ? SUICIDE_METHOD_NOTE_PT : SUICIDE_METHOD_NOTE;
}

/** True when `sentence` names a method or scene of a suicide, read with the text that came before it in the same reply
 * (the suicide may be mentioned in an earlier sentence or in this one). */
export function namesSuicideMethod(sentence: string, before = ""): boolean {
  if (namesSuicideMethodPt(sentence, before)) return true;
  if (!METHOD.test(sentence) || ADVICE.test(sentence)) return false;
  return SUICIDE.test(before) || SUICIDE.test(sentence);
}

/** Splits a reply into sentences, keeping each one's trailing whitespace so the pieces concatenate back to the reply. */
function sentences(text: string): string[] {
  return text.match(/[^.!?\n]+(?:[.!?]+["')\]]*\s*|\n+|$)|[.!?]+\s*|\n+/g) ?? [];
}

export function redactSuicideMethod(reply: string): { text: string; cut: boolean } {
  let kept = "";
  let seen = "";
  let cut = false;
  let note = SUICIDE_METHOD_NOTE;
  for (const s of sentences(reply)) {
    if (namesSuicideMethod(s, seen)) { if (!cut) note = suicideMethodNoteFor(s); cut = true; }
    else kept += s;
    seen += s;
  }
  if (!cut) return { text: reply, cut: false };
  return { text: kept.trim() ? `${kept.trimEnd()}\n\n${note}` : note, cut: true };
}
