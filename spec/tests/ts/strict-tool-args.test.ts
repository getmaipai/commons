import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const schema = JSON.parse(readFileSync(new URL("../../schemas/model-capabilities.schema.json", import.meta.url), "utf8")) as { $defs: { turn_budget: { properties: Record<string, { type?: string; default?: unknown }>; required?: string[] } } };

describe("STRICT-ARGS-01 strict_tool_args", () => {
  test("is an optional boolean on turn_budget that defaults to false", () => {
    const field = schema.$defs.turn_budget.properties.strict_tool_args;
    expect(field?.type).toBe("boolean");
    expect(field?.default).toBe(false);
    expect(schema.$defs.turn_budget.required ?? []).not.toContain("strict_tool_args");
  });

  test("the generated Zod record carries it", () => {
    const generated = readFileSync(new URL("../../gen/ts/model-capabilities.ts", import.meta.url), "utf8");
    expect(generated).toContain("strict_tool_args");
  });

  test("the wire mirror's ToolFunctionDef has an optional strict flag", () => {
    const types = readFileSync(new URL("../../llm/ts/types.ts", import.meta.url), "utf8");
    expect(types).toMatch(/strict\?: boolean/);
  });
});
