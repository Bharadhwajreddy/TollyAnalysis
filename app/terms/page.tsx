import type { Metadata } from "next";
import { withSeo } from "@/lib/seo";
import Link from "next/link";
import { PageHead } from "@/components/scorecard/page-head";

export const metadata: Metadata = withSeo({ title: "Terms of use", description: "The house rules for Tollywood Analysis in plain words. What the scores are and how you can use them." }, "/terms");

const UPDATED = "7 November 2026";

export default function TermsPage() {
  return (
    <div className="wrap pg read">
      <PageHead lite kicker="The fine print" title="Terms of use" sub={`Last updated ${UPDATED}. The house rules, in plain words. Short, we promise.`} />
      <div className="card sec prose legal">
        <Section title="1. What this site is">
          Tollywood Analysis is an independent, non-commercial look at Telugu film careers, run by fans. Its scores, ranks and verdicts (the Tolly Index included)
          are opinions produced by a method of our own, built from our own research. They are not statements of fact about any person, not
          audited figures, and not financial or investment information. No studio, actor, platform or data provider endorses this site, and we are not affiliated
          with any of them.
        </Section>
        <Section title="2. Where the data comes from">
          Every source and its licence is listed on the <Link href="/annexure/sources">data credits</Link>, and every photo&rsquo;s
          author and licence on <Link href="/annexure/photo-credits">photo credits</Link>. Raw numbers from data
          providers are used only to compute scores and are never republished here.
        </Section>
        <Section title="3. Accuracy">
          We check every input and show what is missing rather than guessing, but public data can be wrong or out of date, and scores change when data or the
          method changes (each method version is recorded). Use the site as one view among many in a fan fight. If something is wrong,{" "}
          <Link href="/annexure/corrections">tell us</Link>.
        </Section>
        <Section title="4. Names and trademarks">
          Film titles, people&rsquo;s names, logos and trademarks belong to their owners. They appear here only to identify the films and people discussed.
        </Section>
        <Section title="5. How you may use this site">
          You&rsquo;re welcome to read, share and quote individual scores for personal or editorial use, with a credit and a link to the page. Several of our data
          sources forbid bulk use, so you may not copy the site&rsquo;s data in bulk, scrape it, or reuse it in a commercial product or another database.
        </Section>
        <Section title="6. What you send us">
          Corrections and suggestions you submit may be used to fix the data, edited, or declined. Please do not include personal information about anyone
          other than public career facts. How we handle what you send is explained in the{" "}
          <Link href="/privacy">privacy policy</Link>.
        </Section>
        <Section title="7. Removal requests">
          If you are a person featured here, or you hold rights in something shown, and you want it corrected or removed, use the{" "}
          <Link href="/annexure/corrections">corrections form</Link> and say so. We review every request and aim to respond
          within 7 days.
        </Section>
        <Section title="8. No warranty">
          The site is provided as it is, without warranties of any kind. To the extent the law allows, we are not liable for any loss arising from using it or
          relying on its scores.
        </Section>
        <Section title="9. Changes and law">
          We may update these terms. The date above shows the latest version. These terms are governed by the laws of India.
        </Section>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2>{title}</h2>
      <p style={{ margin: 0 }}>{children}</p>
    </section>
  );
}
