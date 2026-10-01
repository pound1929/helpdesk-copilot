import { AskWorkspace } from "@/components/ask-workspace";
import { PageHeader } from "@/components/page-header";

export default function Home() {
  return (
    <>
      <PageHeader
        eyebrow="Employee workspace"
        title="Ask Copilot"
        description="Get an evidence-linked answer, clarify the request, or hand off safely."
        badge="Replay mode"
      />
      <AskWorkspace />
    </>
  );
}
