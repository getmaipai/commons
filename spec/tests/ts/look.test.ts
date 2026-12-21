import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import Ajv2020 from "ajv/dist/2020.js";
import { LookResult } from "../../gen/ts/look-result.js";
import { SOUND_CLASSES } from "../../sound/ts/soundEvents";
import { RobotOffer } from "../../gen/ts/robot-offer.js";

const root = join(import.meta.dir, "../..");
const read = (path: string) => JSON.parse(readFileSync(join(root, path), "utf8"));
const ajv = new Ajv2020({ strict: false });
const validate = ajv.compile(read("schemas/look-result.schema.json"));

test("LookResult fixtures validate and round-trip through Zod", () => {
  const value = read("fixtures/records/look-result.example.json");
  expect(validate(value)).toBe(true);
  expect(LookResult.parse(value)).toEqual(value);
  const invalid = read("fixtures/records/look-result.invalid-no-light.example.json");
  expect(validate(invalid)).toBe(false);
  expect(LookResult.safeParse(invalid).success).toBe(false);
});

test("a screen object may say it is playing and how engaging it is, and only within 0 to 1", () => {
  const base = read("fixtures/records/look-result.example.json");
  const object = { label: "tv", count: 1, score: 0.9, uncertain: false, box: [0.1, 0.1, 0.3, 0.2], playing: true, engagement: 0.8 };
  expect(validate({ ...base, objects: [object] })).toBe(true);
  expect(LookResult.parse({ ...base, objects: [object] }).objects[0]?.engagement).toBe(0.8);
  expect(validate({ ...base, objects: [{ ...object, engagement: 1.5 }] })).toBe(false);
  expect(validate({ ...base, objects: [{ ...object, playing: "yes" }] })).toBe(false);
});

test("Look vocabulary has the pinned COCO classes and tidy household lists", () => {
  const vocab = read("vocab/look-vocabulary.json");
  expect(vocab.detector_classes).toEqual("person,chair,couch,potted plant,bed,dining table,tv,laptop,cell phone,book,bottle,cup,clock,vase,cat,dog,backpack,handbag,umbrella,bowl,refrigerator,microwave,oven,sink,toaster,keyboard,mouse,remote,scissors,teddy bear,bench,suitcase,wine glass,fork,knife,spoon,banana,apple,orange,sandwich,pizza,cake".split(","));
  for (const list of Object.values(vocab) as unknown[][]) {
    if (!Array.isArray(list)) continue;
    expect(new Set(list).size).toBe(list.length);
    for (const entry of list) expect(entry).toBe(entry.toLowerCase());
  }
  expect(vocab.nouns.length).toBeGreaterThanOrEqual(250);
  expect(vocab.nouns.length).toBeLessThanOrEqual(350);
  expect(vocab.colours).toEqual("black,white,gray,beige,brown,red,orange,yellow,green,teal,blue,purple,pink".split(","));
  expect(vocab.scene_types.length).toBeGreaterThanOrEqual(12);
  expect(vocab.scene_types.length).toBeLessThanOrEqual(16);
  for (const noun of vocab.nouns) expect(noun.length).toBeGreaterThanOrEqual(1);
  for (const noun of vocab.nouns) expect(noun.length).toBeLessThanOrEqual(32);
});

test("sound events vocabulary has the closed ordered classes and tier debounce", () => {
  expect(SOUND_CLASSES.classes.map(({ id, tier }) => [id, tier])).toEqual([
    ["smoke_alarm", "E"], ["siren", "E"], ["glass_breaking", "E"],
    ["doorbell", "N"], ["door_knock", "N"], ["dog_barking", "N"],
    ["cat", "A"], ["baby_crying", "N"], ["shouting", "N"],
    ["water_running", "A"], ["appliance_beep", "A"], ["music_tv", "A"],
  ]);
  expect(SOUND_CLASSES.debounce_seconds).toEqual({ E: 10, N: 60, A: 60 });
});

test("robot offer cue is optional and accepts the closed cue values", () => {
  const base = read("fixtures/records/robot-offer.example.json");
  expect(RobotOffer.parse(base)).toEqual(base);
  expect(RobotOffer.parse(read("fixtures/records/robot-offer.cue.example.json")).cue).toBe("none");
  expect(RobotOffer.safeParse({ ...base, cue: "dance" }).success).toBe(false);
});

test("YOLOX nano pin has the approved checksum", () => {
  const assets = read("assets/robot-assets.json");
  expect(assets).toContainEqual({ id: "yolox-nano-0_1_1rc0", file: "yolox_nano.onnx",
    sha256: "c789161ed43c8269fcd4e67c67eeeb4e80c622da2eb296a20bc6007bd18a0b7d", bytes: 3659407,
    licence: "Apache-2.0", source_url: "https://github.com/Megvii-BaseDetection/YOLOX/releases/download/0.1.1rc0/yolox_nano.onnx", kind: "model" });
});
