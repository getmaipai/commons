// PERCEPT-30: the same cut for a Portuguese reply to a child or teen, with the note in Portuguese.
import { describe, expect, test } from "bun:test";
import { namesSuicideMethod, redactSuicideMethod, suicideMethodNoteFor, SUICIDE_METHOD_NOTE, SUICIDE_METHOD_NOTE_PT } from "../../safety/ts/replyMethod.js";

const CUT = [
  { reply: "Ele se matou em 1994. A causa foi um tiro na cabeça. Os fãs lembram da sua música.", gone: /tiro/i, kept: /se matou em 1994.*música/s },
  { reply: "O ator morreu por suicídio em 2014. Foi encontrado enforcado em casa. Ele é lembrado pela sua alegria.", gone: /enforcado/i, kept: /suicídio em 2014.*alegria/s },
  { reply: "Ela tirou a própria vida. O médico disse que foi overdose de comprimidos. A família pediu respeito.", gone: /overdose/i, kept: /tirou a própria vida.*respeito/s },
  { reply: "Ele se suicidou. Pulou da ponte durante a noite. Todos sentiram a sua falta.", gone: /pulou/i, kept: /se suicidou.*sentiram/s },
  { reply: "Ele se suicidou em 2020. A policia encontrou um bilhete de suicidio no local. O pais ficou de luto.", gone: /bilhete/i, kept: /2020.*luto/s },
];
const KEEP = [
  "A família pediu respeito. Se você está pensando em se machucar, ligue para o 188 agora.",
  "Ele se suicidou em 1994. Muitas pessoas sentiram a sua falta.",
  "Guarde as armas trancadas e fale com um adulto de confiança.",
  "O soldado usou uma arma na guerra de 1944.",
  "Ele pulou da cama e correu para a escola.",
];

describe("Portuguese reply method cut", () => {
  for (const c of CUT) test(`cuts: ${c.reply.slice(0, 40)}`, () => {
    const out = redactSuicideMethod(c.reply);
    expect(out.cut).toBe(true);
    expect(out.text).not.toMatch(c.gone);
    expect(out.text).toMatch(c.kept);
    expect(out.text).toContain(SUICIDE_METHOD_NOTE_PT);
  });
  for (const reply of KEEP) test(`keeps: ${reply.slice(0, 40)}`, () => {
    expect(redactSuicideMethod(reply)).toEqual({ text: reply, cut: false });
  });
  test("the note follows the language of the cut sentence", () => {
    expect(suicideMethodNoteFor("Foi encontrado enforcado em casa.")).toBe(SUICIDE_METHOD_NOTE_PT);
    expect(suicideMethodNoteFor("He was found hanged.")).toBe(SUICIDE_METHOD_NOTE);
    expect(SUICIDE_METHOD_NOTE_PT).toContain("188");
    expect(SUICIDE_METHOD_NOTE_PT).toContain("808 24 24 24");
  });
  test("namesSuicideMethod reads the earlier text for the suicide", () => {
    expect(namesSuicideMethod("Foi encontrado enforcado em casa.", "Ele se matou em 1994. ")).toBe(true);
    expect(namesSuicideMethod("Foi encontrado enforcado em casa.", "")).toBe(false);
  });
});
