// PLACE-02: PlaceView and PlaceLandmark, the records behind the robot's place memory (home docs/design/place-memory-2026-12-15.md).
// Each fixture goes through the schema (Ajv) and the generated zod; the vector length is checked by validatePlaceView because a schema
// cannot read another field's length.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { PlaceView } from "../../gen/ts/place-view.js";
import { PlaceLandmark } from "../../gen/ts/place-landmark.js";
import { validatePlaceView } from "../../records/ts/validate.js";

const SPEC = join(import.meta.dir, "..", "..");
const read = (path: string) => JSON.parse(readFileSync(join(SPEC, path), "utf-8"));
const ajv = new Ajv2020({ strict: false, allErrors: true });
addFormats(ajv);
const checkView = ajv.compile(read("schemas/place-view.schema.json"));
const checkLandmark = ajv.compile(read("schemas/place-landmark.schema.json"));
const view = () => read("fixtures/records/place-view.example.json");
const landmark = () => read("fixtures/records/place-landmark.example.json");

describe("place records", () => {
  test("the example records validate in the schema and the generated zod", () => {
    expect(checkView(view())).toBe(true);
    expect(PlaceView.safeParse(view()).success).toBe(true);
    expect(checkLandmark(landmark())).toBe(true);
    expect(PlaceLandmark.safeParse(landmark()).success).toBe(true);
  });

  test("a view's vector length must match dim", () => {
    expect(validatePlaceView(view())).toEqual([]);
    const problems = validatePlaceView({ ...view(), dim: 5 });
    expect(problems.length).toBe(1);
    expect(problems[0]).toContain("they must agree");
  });

  test("a view needs a checksum, a known light and a place id", () => {
    expect(checkView({ ...view(), model_sha256: "abc" })).toBe(false);
    expect(checkView({ ...view(), light: "blinding" })).toBe(false);
    expect(checkView({ ...view(), place_id: "room-1" })).toBe(false);
  });

  test("a record has no tombstone: forgetting deletes the row", () => {
    expect(checkView({ ...view(), deleted_at: null })).toBe(false);
    expect(checkLandmark({ ...landmark(), deleted_at: null })).toBe(false);
  });

  test("a landmark's class is a closed set and a person is not one", () => {
    expect(checkLandmark({ ...landmark(), class: "person" })).toBe(false);
    for (const kind of ["object", "text", "screen", "framed_picture", "mirror", "window", "pet"]) expect(checkLandmark({ ...landmark(), class: kind })).toBe(true);
  });

  test("scores stay between 0 and 1 and counts are not negative", () => {
    expect(checkLandmark({ ...landmark(), stability: 1.2 })).toBe(false);
    expect(checkLandmark({ ...landmark(), distinctiveness: -0.1 })).toBe(false);
    expect(checkLandmark({ ...landmark(), times_missed: -1 })).toBe(false);
  });

  test("a guess needs a confidence, a basis and an audience, and a guest is not one", () => {
    const guess = landmark().guesses[0];
    expect(checkLandmark({ ...landmark(), guesses: [{ ...guess, basis: [] }] })).toBe(false);
    expect(checkLandmark({ ...landmark(), guesses: [{ ...guess, confidence: 2 }] })).toBe(false);
    expect(checkLandmark({ ...landmark(), guesses: [{ ...guess, audience: "guest" }] })).toBe(false);
    expect(checkLandmark({ ...landmark(), guesses: [{ ...guess, audience: "admin" }] })).toBe(true);
  });

  test("a thing's own fingerprint follows the same rules as a view's", () => {
    const fingerprint = { model_id: "image-tool-dinov2-base", model_sha256: view().model_sha256, dim: 4, embedding_b64: view().embedding_b64 };
    expect(checkLandmark({ ...landmark(), fingerprint })).toBe(true);
    expect(checkLandmark({ ...landmark(), fingerprint: { ...fingerprint, embedding_b64: "not base64!" } })).toBe(false);
  });
});

test("a landmark may say how high the thing was and which source saw it; a source may name its room", async () => {
  const landmark = JSON.parse(await Bun.file(new URL("../../schemas/place-landmark.schema.json", import.meta.url)).text());
  const source = JSON.parse(await Bun.file(new URL("../../schemas/perception-source.schema.json", import.meta.url)).text());
  expect(Object.keys(landmark.properties)).toEqual(expect.arrayContaining(["elevation_deg", "source_id"]));
  expect(Object.keys(source.properties)).toContain("place_id");
});
