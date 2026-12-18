import type { Metadata } from "next";
import { withSeo } from "@/lib/seo";
import { PageHead } from "@/components/scorecard/page-head";
import { CorrectionForm } from "@/components/annexure/correction-form";

export const metadata: Metadata = withSeo({ title: "Annexure · Suggest a Correction", description: "Found a wrong verdict, gross or date? Send it with a source link and an editor checks it before anything changes." }, "/annexure/corrections");

export default async function CorrectionsPage(props: PageProps<"/annexure/corrections">) {
  const sp = await props.searchParams;
  const hero = typeof sp.hero === "string" ? sp.hero.slice(0, 120) : "";
  return (
    <div className="max-w-2xl">
      <PageHead lite kicker="Annexure" title={<>Suggest a correction</>} sub={<>Fan-club rumours won&rsquo;t cut it. Every correction needs a source link. What you send stays private, and nothing shows up on a public
        page until an editor approves it and the fix is listed under What changed.</>} />
      <div className="mt-5">
        <CorrectionForm defaultHero={hero} />
      </div>
    </div>
  );
}
