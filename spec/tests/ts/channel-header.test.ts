import { expect, test } from "bun:test";
import Ajv2020 from "ajv/dist/2020";
import schema from "../../ui/schema.json";

test("a page accepts a channel_header node", () => {
  const validate = new Ajv2020({ strict: false }).compile(schema);
  const page = { type: "page", id: "p", title: "P", body: [{ type: "channel_header", bind: { source: "package", path: "channels" }, name_field: "title", avatar_field: "avatar", meta_field: "subscribers" }] };
  expect(validate(page)).toBe(true);
});
