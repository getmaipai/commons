import { describe, expect, test } from "bun:test";
import todo from "../extensions/todo.mjs";

const load = () => {
  let tool;
  todo({ on() {}, registerTool(t) { tool = t; } });
  return tool;
};

describe("todo", () => {
  test("an item keeps the about and group it was added with", async () => {
    const tool = load();
    const made = await tool.execute("1", { action: "add", text: "Sort newest first", about: "  The newest note shows at the top. ", group: "Sorting" });
    expect(made.details.todos[0]).toEqual({ id: 1, text: "Sort newest first", done: false, about: "The newest note shows at the top.", group: "Sorting" });
    expect(tool.parameters.properties.about.type).toBe("string");
    expect(tool.parameters.properties.group.type).toBe("string");
  });

  test("an item without them is as before", async () => {
    const tool = load();
    const made = await tool.execute("1", { action: "add", text: "Run the tests", about: " " });
    expect(made.details.todos[0]).toEqual({ id: 1, text: "Run the tests", done: false });
  });
});
