import { describe, expect, test } from "bun:test";
import schema from "./schema.json";

describe("player actions in the JSON schema", () => {
  test("an action may name a menu, and only a player action", () => {
    const items = (schema as any).$defs.player.properties.actions.items.properties;
    expect(Object.keys(items)).toEqual(expect.arrayContaining(["menu", "menu_icon"]));
    expect((schema as any).$defs.billboard_action.properties.menu).toBeUndefined();
    expect((schema as any).$defs.player.properties.actions.maxItems).toBe(14);
  });
});
