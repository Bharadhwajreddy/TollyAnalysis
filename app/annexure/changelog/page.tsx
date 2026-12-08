import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/scorecard/page-head";
import { getWhatChanged, type ChangeEntry } from "@/lib/changelog";
import { date } from "@/lib/format";

export const metadata: Metadata = {
  title: "Annexure · What changed",
  description: "What changed on Tollywood Analysis and when: data refreshes, new heroes, method changes and corrections.",
};
// Approved reader corrections appear as soon as an editor approves them.
export const dynamic = "force-dynamic";

const KIND: Record<ChangeEntry["kind"], string> = {
  data: "Data",
  site: "Site",
  method: "Method",
  correction: "Correction",
};

export default async function ChangeLogPage() {
  const log = await getWhatChanged();
  return (
    <div>
      <PageHead
        lite
        kicker="Annexure"
        title={<>What changed</>}
        sub={
          <>
            Every update to the site, newest on top: heroes who joined, fresh data, tweaks to the formula and corrections readers sent in. Spotted something off? <Link href="/annexure/corrections">Tell us</Link>.
          </>
        }
      />
      <ol className="card clog">
        {log.map((e, i) => (
          <li key={`${e.date}-${i}`}>
            <time dateTime={e.date}>{date(e.date)}</time>
            <div>
              <span className={`clog-k k-${e.kind}`}>{KIND[e.kind]}</span>
              <h2>{e.title}</h2>
              <p>{e.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
