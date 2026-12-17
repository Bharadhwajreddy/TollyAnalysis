import type { Metadata } from "next";
import { Calls } from "@/components/game/calls";
import { PageBand } from "@/components/scorecard/page-band";

export const metadata: Metadata = {
  title: "Hit or flop? Call it",
  description: "Call every big Telugu release before it opens. Flop, average, hit or blockbuster? Sharpest callers top the table.",
};

export default function CallsPage() {
  return (
    <div className="wrap pg">
      <PageBand
        kicker="The callers’ game"
        title={
          <>
            Call it <em>before</em> Friday
          </>
        }
      >
        <p>Every fan in the ticket queue already knows if it&rsquo;s a hit. Prove it ra. Call the next few Fridays and let the verdicts talk.</p>
      </PageBand>
      <Calls />
    </div>
  );
}
