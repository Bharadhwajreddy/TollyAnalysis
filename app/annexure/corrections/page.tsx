import type { Metadata } from "next";
import { PageHead } from "@/components/scorecard/page-head";
import { CorrectionForm } from "@/components/annexure/correction-form";

export const metadata: Metadata = { title: "Annexure · Suggest a Correction" };

export default async function CorrectionsPage(props: PageProps<"/annexure/corrections">) {
  const sp = await props.searchParams;
  const hero = typeof sp.hero === "string" ? sp.hero.slice(0, 120) : "";
  return (
    <div className="max-w-2xl">
      <PageHead lite kicker="Annexure · section 8" title={<>Suggest a Correction</>} sub={<>Every correction needs a source link. Submissions are private and never appear on public pages until an editor approves them
        and records the change in the Change Log.</>} />
      <div className="mt-5">
        <CorrectionForm defaultHero={hero} />
      </div>
    </div>
  );
}
