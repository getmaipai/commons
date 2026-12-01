// Round-trips every fixture under spec/fixtures/<shape>/ through both its
// JSON Schema (Ajv 2020, as catalog/tools/src/lint.ts validates manifests)
// and its hand-written Zod mirror under spec/stack/ts/, and requires the
// two to agree with the fixture's own name (valid-*, invalid-*). Landed
// here at spec-v0.1.0 (RF-05b): these are the Stack's wire shapes, moved
// whole from stack/backend/src/spec/ (schemas, fixtures, ts mirrors, and
// this test, adapted from stack/backend/tests/spec.test.ts) so the Stack
// imports @maipai/spec instead of carrying its own temporary copy.
//
// The mirrors stay hand-written on purpose, not by oversight: dropping
// them in favor of `gen:ts`'s own output (tried once, spec-v0.1.1) broke
// three `stack-event` fixtures - `json-schema-to-zod` doesn't preserve
// the per-branch `required` fields inside this schema's `allOf`/`if`/
// `then` conditionals (`role.state`'s data needs different required
// fields than `job.progress`'s), the exact class of gap
// `spec/records/ts/validate.ts`'s own header already documents for
// JSON Schema conditionals generally ("neither generator preserves
// them"). `gen-ts.ts`/`bundle-schemas.ts` exclude these nine schemas
// from their sweep for the same reason - see `STACK_SCHEMA_NAMES`
// there.
import { describe, expect, test } from "bun:test";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { ZodType } from "zod";
import { RoleRequest } from "../../stack/ts/role-request";
import { RoleReplyHeaders } from "../../stack/ts/role-reply-headers";
import { StackEvent } from "../../stack/ts/stack-event";
import { HealthItem } from "../../stack/ts/health-item";
import { StackConnection } from "../../stack/ts/stack-connection";
import { StackActivity } from "../../stack/ts/stack-activity";
import { StackNotifier } from "../../stack/ts/stack-notifier";
import { StackNotificationCatalogEntry } from "../../stack/ts/stack-notification-catalog-entry";
import { StackNotificationInboxItem } from "../../stack/ts/stack-notification-inbox-item";
import { StackNotificationLogEntry } from "../../stack/ts/stack-notification-log-entry";
import { StackSetting } from "../../stack/ts/stack-setting";
import { PreciousState } from "../../stack/ts/precious-state";
import { SttWireEvent } from "../../stack/ts/stt-wire-event";
import { SttEndpointResponse } from "../../stack/ts/stt-endpoint-response";
import { SttTranscribeResponse } from "../../stack/ts/stt-transcribe-response";
import { StackJob } from "../../stack/ts/stack-job";
import { TurnStreamEvent } from "../../stack/ts/turn-stream-event";
import { TokenCountRequest, TokenCountResponse } from "../../stack/ts/token-count";
import { StackPart } from "../../stack/ts/stack-part";
import { StackPartView } from "../../stack/ts/stack-part-view";
import { StackPartList } from "../../stack/ts/stack-part-list";
import { StackPartChoices } from "../../stack/ts/stack-part-choices";
import { StackStatus } from "../../stack/ts/stack-status";
import { StackSizing } from "../../stack/ts/stack-sizing";
import { StackFitSolver } from "../../stack/ts/stack-fit-solver";

import { StackModelPack } from "../../stack/ts/stack-model-pack";
import { StackMakeRequest, StackMakeResult, StackMakeRefusal, StackVideoOperation } from "../../stack/ts/stack-make";
import { StackJobsCatalog } from "../../stack/ts/stack-jobs-catalog";
import { StackVideoReceipt } from "../../stack/ts/stack-video-receipt";
import { StackRoughCutRequest, StackRoughCutResult } from "../../stack/ts/stack-rough-cut";
import { STACK_CHOICES_SHAPES } from "../../stack/ts/stack-choices";

const SPEC = join(import.meta.dir, "..", "..");
const ajv = new Ajv2020({ strict: false, allErrors: true });
addFormats(ajv);
// turn-stream-event's `block` event $refs the AnswerBlock schema by its relative id.
ajv.addSchema(JSON.parse(readFileSync(join(SPEC, "schemas", "answer-block.schema.json"), "utf8")));
ajv.addSchema(JSON.parse(readFileSync(join(SPEC, "schemas", "stack-job.schema.json"), "utf8")));
ajv.addSchema(JSON.parse(readFileSync(join(SPEC, "schemas", "stack-part-view.schema.json"), "utf8")));
ajv.addSchema(JSON.parse(readFileSync(join(SPEC, "schemas", "model-capabilities.schema.json"), "utf8")));

const SHAPES: Array<{ name: string; zod: ZodType }> = [
  { name: "role-request", zod: RoleRequest },
  { name: "role-reply-headers", zod: RoleReplyHeaders },
  { name: "stack-event", zod: StackEvent },
  { name: "health-item", zod: HealthItem },
  { name: "stack-connection", zod: StackConnection },
  { name: "stack-activity", zod: StackActivity },
  { name: "stack-notifier", zod: StackNotifier },
  { name: "stack-notification-catalog-entry", zod: StackNotificationCatalogEntry },
  { name: "stack-notification-inbox-item", zod: StackNotificationInboxItem },
  { name: "stack-notification-log-entry", zod: StackNotificationLogEntry },
  { name: "stack-setting", zod: StackSetting },
  { name: "precious-state", zod: PreciousState },
  { name: "stt-wire-event", zod: SttWireEvent },
  { name: "stt-transcribe-response", zod: SttTranscribeResponse },
  { name: "stt-endpoint-response", zod: SttEndpointResponse },
  { name: "stack-job", zod: StackJob },
  { name: "turn-stream-event", zod: TurnStreamEvent },
  { name: "token-count-request", zod: TokenCountRequest },
  { name: "token-count-response", zod: TokenCountResponse },
  { name: "stack-part", zod: StackPart },
  { name: "stack-part-view", zod: StackPartView },
  { name: "stack-part-list", zod: StackPartList },
  { name: "stack-part-choices", zod: StackPartChoices },
  { name: "stack-status", zod: StackStatus },
  { name: "stack-sizing", zod: StackSizing },
  { name: "stack-fit-solver", zod: StackFitSolver },
  { name: "stack-model-pack", zod: StackModelPack },
  { name: "stack-make-request", zod: StackMakeRequest },
  { name: "stack-make-result", zod: StackMakeResult },
  { name: "stack-make-refusal", zod: StackMakeRefusal },
  { name: "stack-video-operation", zod: StackVideoOperation },
  { name: "stack-jobs-catalog", zod: StackJobsCatalog },
  { name: "stack-video-receipt", zod: StackVideoReceipt },
  { name: "stack-rough-cut-request", zod: StackRoughCutRequest },
  { name: "stack-rough-cut-result", zod: StackRoughCutResult },
  // STACK-MODELS-PAGE-01: the choices API shapes.
  ...Object.entries(STACK_CHOICES_SHAPES).map(([name, zod]) => ({ name, zod: zod as ZodType })),
];

for (const shape of SHAPES) {
  describe(shape.name, () => {
    const schema = JSON.parse(readFileSync(join(SPEC, "schemas", `${shape.name}.schema.json`), "utf8")) as { $id: string; $schema: string };
    const validate = ajv.getSchema(schema.$id) ?? ajv.compile(schema);
    const fixtures = readdirSync(join(SPEC, "fixtures", shape.name)).filter((entry) => entry.endsWith(".json")).sort();

    test("declares its $id under shared/spec and has a valid and an invalid fixture", () => {
      expect(schema.$schema).toBe("https://json-schema.org/draft/2020-12/schema");
      expect(schema.$id).toBe(`https://getmaipai.github.io/shared/spec/schemas/${shape.name}.schema.json`);
      expect(fixtures.some((entry) => entry.startsWith("valid-"))).toBe(true);
      expect(fixtures.some((entry) => entry.startsWith("invalid-"))).toBe(true);
    });

    for (const fixture of fixtures) {
      const expected = fixture.startsWith("valid") ? "accept" : "refuse";
      test(`${fixture}: the schema and the Zod mirror both ${expected}`, () => {
        const value = JSON.parse(readFileSync(join(SPEC, "fixtures", shape.name, fixture), "utf8")) as unknown;
        const bySchema = validate(value);
        const byZod = shape.zod.safeParse(value).success;
        expect(bySchema, `JSON Schema: ${ajv.errorsText(validate.errors)}`).toBe(expected === "accept");
        expect(byZod, "Zod mirror").toBe(expected === "accept");
      });
    }

    if (shape.name === "stt-wire-event") {
      test("confirmed voice speaker and legacy final fixtures both parse", () => {
        const speaker = JSON.parse(readFileSync(join(SPEC, "fixtures", shape.name, "valid-final-speaker.json"), "utf8")) as unknown;
        const legacy = JSON.parse(readFileSync(join(SPEC, "fixtures", shape.name, "valid-final.json"), "utf8")) as unknown;
        expect(shape.zod.safeParse(speaker).success).toBe(true);
        expect(shape.zod.safeParse(legacy).success).toBe(true);
      });
    }
  });
}
