import { Badge } from "@/elements/ui/badge";
import { Button } from "@/elements/ui/button";
import { StudioLayout } from "@/kit/elements/studio-layout";
import { TrackStudio } from "@/kit/elements/track-studio";

export function StudioLayoutShowcase() {
  return <StudioLayout
    title="Appearance studio"
    subtitle="My Rivet · draft"
    actions={<Button>Save changes</Button>}
    navLabel="Appearance sections"
    nav={<div className="flex gap-2 lg:flex-col"><Badge variant="secondary">Basics</Badge><Badge variant="outline">Appearance</Badge><Badge variant="outline">Voice</Badge></div>}
    rail={<section className="grid gap-3"><h2 className="font-medium">Reference</h2><div className="rounded-lg border border-border bg-card p-4 text-card-foreground">Portrait and style notes</div><h2 className="font-medium">Checks</h2><p className="text-sm text-muted-foreground">All changes are ready to review.</p></section>}
  >
    <section className="grid gap-4 rounded-xl border border-border bg-muted p-6">
      <h2 className="text-lg font-medium">Planned clips</h2>
      <TrackStudio lanes={[{ id: "video", pieces: [
        { id: "planned", ref: "planned", src: "planned-placeholder", label: "Opening shot", in_s: 0, out_s: 10, state: "planned" },
        { id: "running", ref: "running", src: "running-placeholder", label: "Garden path", in_s: 0, out_s: 8, state: "running", progress: 0.5 },
        { id: "failed", ref: "failed", src: "failed-placeholder", label: "Close-up", in_s: 0, out_s: 6, state: "failed", reason: "The clip could not finish. Try again." },
      ] }, { id: "voice", pieces: [] }, { id: "music", pieces: [] }]} generate={{ prompt: "A quiet garden after rain", length_s: 10, limits: { min: 4, max: 20, step: 2 }, onPrompt: () => {}, onLength: () => {}, onGenerate: () => {}, note: "Ready to generate" }} onRetryPiece={() => {}} onReport={() => {}} />
    </section>
  </StudioLayout>;
}
