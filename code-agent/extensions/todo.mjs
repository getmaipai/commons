// Adapted from Pi's examples/extensions/todo.ts (MIT). Headless: no TUI.
export default function (pi) {
  let todos = [], nextId = 1;
  const rebuild = (ctx) => {
    todos = []; nextId = 1;
    for (const e of ctx.sessionManager.getBranch()) {
      const m = e.type === "message" ? e.message : null;
      if (m && m.role === "toolResult" && m.toolName === "todo" && m.details) { todos = m.details.todos; nextId = m.details.nextId; }
    }
  };
  pi.on("session_start", async (_e, ctx) => rebuild(ctx));
  pi.registerTool({
    name: "todo", label: "Todo", description: "Keep the task list. Actions: list, add (text; about: one sentence on what it is and why; group: optional heading for long lists), toggle (id), clear.",
    parameters: { type: "object", properties: { action: { type: "string", enum: ["list", "add", "toggle", "clear"] }, text: { type: "string" }, about: { type: "string" }, group: { type: "string" }, id: { type: "number" } }, required: ["action"] },
    async execute(_id, params) {
      const render = () => todos.length
        ? todos.map((t) => `${t.done ? "[x]" : "[ ]"} ${t.id}. ${t.text}`).join("\n")
        : "(empty)";
      let note;
      if (params.action === "add") {
        if (!params.text || !params.text.trim()) return { content: [{ type: "text", text: "add needs text. Call todo again with action \"add\" and a non-empty text." }], details: { todos: [...todos], nextId } };
        const t = { id: nextId++, text: params.text.trim(), done: false };
        for (const key of ["about", "group"]) if (params[key]?.trim()) t[key] = params[key].trim();
        todos.push(t); note = `added #${t.id}: ${t.text}`;
      } else if (params.action === "toggle") {
        const t = todos.find((x) => x.id === params.id);
        if (!t) return { content: [{ type: "text", text: `no todo with id ${params.id}. Current list:\n${render()}` }], details: { todos: [...todos], nextId } };
        t.done = !t.done; note = `#${t.id} is now ${t.done ? "done" : "open"}`;
      } else if (params.action === "clear") {
        const n = todos.length; todos = []; nextId = 1; note = `cleared ${n} todo(s)`;
      } else {
        note = "current list";
      }
      return { content: [{ type: "text", text: `${note}\n${render()}` }], details: { todos: [...todos], nextId } };
    },
  });
}