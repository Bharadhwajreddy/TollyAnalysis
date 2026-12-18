import type { Metadata } from "next";
import { withSeo } from "@/lib/seo";
import Link from "next/link";
import { PageHead } from "@/components/scorecard/page-head";

export const metadata: Metadata = withSeo({ title: "Privacy policy", description: "No accounts, no ads, no tracking. What little we keep and how to get it deleted." }, "/privacy");

const UPDATED = "8 December 2026";

export default function PrivacyPage() {
  return (
    <div className="wrap pg read">
      <PageHead lite kicker="Your data" title="Privacy policy" sub={`Last updated ${UPDATED}. What we collect (very little), why, and your rights.`} />
      <div className="card sec prose legal">
        <Section title="The short version">
          No visitor accounts, no ads, no analytics or tracking scripts, and we sell nothing to anybody. We keep only what you choose to send us, plus an
          anonymous cookie if you make a Friday call or rate a film. That&rsquo;s the whole list.
        </Section>
        <Section title="What we collect">
          <ul>
            <li>
              <b>Corrections you submit.</b> The text you write and, only if you give it, your email address, so we can follow up. Neither is ever shown
              publicly.
            </li>
            <li>
              <b>Your Friday call and your stars.</b> Your box-office prediction for a film before it releases (blockbuster, hit, average or flop) and, once
              it is out, your star rating out of five. With them we keep a random device ID in a cookie (it lasts about 13 months), so each device counts once
              and you can change your mind. The ID is not linked to your name, email or anything else about you.
            </li>
            <li>
              <b>Editors.</b> A sign-in cookie for the small team that reviews corrections.
            </li>
            <li>
              <b>Server logs.</b> Our host (Vercel) keeps standard request logs, such as IP address and browser type, for security and reliability.
            </li>
          </ul>
        </Section>
        <Section title="Why, and for how long">
          Corrections are used only to check and fix the data, and an email address only to reply about that correction. We keep them while the correction is
          being handled and delete the email address when it is closed, or earlier if you ask. Predictions and ratings are kept as part of each film&rsquo;s
          tally. They carry only the device ID, never who you are.
        </Section>
        <Section title="People featured on this site">
          Heroes&rsquo; career facts and profile details (such as birth date, family members in films, awards and public follower counts) come from public
          sources such as Wikipedia, Wikidata and their official profiles, and each is linked to its source. If you are featured and something is wrong or you
          want it removed, use the <Link href="/annexure/corrections">corrections form</Link>.
        </Section>
        <Section title="Your rights">
          Under India&rsquo;s Digital Personal Data Protection Act, 2023, you can ask to see, correct or delete the personal data you gave us, and raise a grievance.
          Send any such request through the <Link href="/annexure/corrections">corrections form</Link>. We aim to respond within 7
          days.
        </Section>
        <Section title="Children">This site is not directed at children and does not knowingly collect their data.</Section>
        <Section title="Changes">If this policy changes, the date above changes with it.</Section>
        <p className="muted" style={{ fontSize: 13 }}>
          See also the <Link href="/terms">terms of use</Link> and the{" "}
          <Link href="/annexure/sources">data credits</Link>.
        </p>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2>{title}</h2>
      <div>{children}</div>
    </section>
  );
}
