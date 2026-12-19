import path from "node:path";

function parseConfig() {
  const value = process.env.MAIPAI_APPROVAL;
  if (value === undefined) return { disabled: true };
  try {
    const config = JSON.parse(value);
    if (!config || !["ask", "auto_edit", "plan"].includes(config.mode) || typeof config.allowWrites !== "boolean" || typeof config.allowCommands !== "boolean" || !Array.isArray(config.grants)) throw new Error("invalid approval configuration");
    for (const grant of config.grants) {
      if (!grant || !["bash", "write", "edit"].includes(grant.tool) || typeof grant.key !== "string") throw new Error("invalid approval grant");
    }
    return config;
  } catch { return { invalid: true }; }
}
export default function (pi) {
  const config = parseConfig();
  if (config.disabled) return;
  const grants = [...(config.grants || [])];
  pi.on("tool_call", async (event, ctx) => {
    if (!["bash", "write", "edit"].includes(event.toolName)) return undefined;
    const input = event.input || {};
    const action = event.toolName === "bash"
      ? { tool: "bash", command: String(input.command || "") }
      : { tool: event.toolName, path: path.resolve(ctx.cwd, String(input.path || "")) };
    const block = (reason) => ({ block: true, terminate: true, reason });
    if (config.invalid) return block("Invalid MAIPAI_APPROVAL configuration. All actions are blocked.");
    if (config.mode === "plan") return block("Plan mode blocks commands and writes.");
    if (action.tool === "bash" && config.allowCommands) return undefined;
    if (action.tool !== "bash" && config.allowWrites) return undefined;
    const index = grants.findIndex((grant) => grant.tool === action.tool && grant.key === (action.command ?? action.path));
    if (index >= 0) { grants.splice(index, 1); return undefined; }
    // A person at the screen (the agent's own terminal interface) answers there; with no screen to ask on, the action stays blocked.
    if (config.interactive) {
      if (ctx.hasUI && await ctx.ui.confirm(action.tool === "bash" ? "Run this command?" : "Change this file?", action.command ?? action.path)) return undefined;
      return { block: true, reason: "The person did not allow that action. Do not try it again." };
    }
    const payload = action.tool === "bash" ? { tool: action.tool, command: action.command } : { tool: action.tool, path: action.path };
    return block("MAIPAI_NEEDS_APPROVAL " + JSON.stringify(payload));
  });
}
