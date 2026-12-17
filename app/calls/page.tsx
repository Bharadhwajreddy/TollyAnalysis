import type { Metadata } from "next";
import { Calls } from "@/components/game/calls";
import { PageBand } from "@/components/scorecard/page-band";

export const metadata: Metadata = {
  title: "Call it: hit or flop?",
  description: "Call every big Telugu release before it opens: flop, average, hit or blockbuster. Right calls score when the verdict lands, and the sharpest callers top the table.",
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
        <p>Every fan in the theatre queue already knows if it&rsquo;s a hit. Prove it. Call the big releases of the next few Fridays, and when the verdict lands we&rsquo;ll see who really reads the box office.</p>
      </PageBand>
      <Calls />
    </div>
  );
}
