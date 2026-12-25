"use client";

// PRO-SKIN-01 story: the Pro skin's five Elements. Sample data is plain constants: story data, not kit text.
import { ActivityGlyph, activityGlyphVariants } from "./activity-glyph";
import { InlineDiff } from "./inline-diff";
import { RunningLine } from "./running-line";
import { StatusFooter } from "./status-footer";
import { ToolGroup } from "./tool-group";

export function ProKitShowcase() {
  return (
    <div data-testid="pro-kit" className="flex max-w-xl flex-col gap-4">
      <div className="flex gap-3">{(Object.keys(activityGlyphVariants) as (keyof typeof activityGlyphVariants)[]).map((v) => <ActivityGlyph key={v} variant={v} />)}</div>
      <RunningLine word="Working" elapsedSeconds={83} />
      <ToolGroup variant="burst" items={[{ id: "1", kind: "read", label: "src/a.ts" }, { id: "2", kind: "read", label: "src/b.ts" }, { id: "3", kind: "command", label: "bun test" }, { id: "4", kind: "command", label: "git status" }]} />
      <InlineDiff path="src/a.ts" patch={"@@ -1,2 +1,2 @@\n keep\n-old\n+new\n"} />
      <StatusFooter permissionMode="Ask first" filesChanged={3} model="coder-max" contextPercent={42} repo="home" branch="main" />
    </div>
  );
}
