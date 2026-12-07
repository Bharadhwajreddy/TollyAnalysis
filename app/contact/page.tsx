import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/scorecard/page-head";
import { CONTACT_EMAIL } from "@/lib/constants/site";

export const metadata: Metadata = { title: "Contact us", description: "Found a mistake, have an idea, or something isn't working? Write to us." };

export default function ContactPage() {
  return (
    <div className="wrap pg read">
      <PageHead lite kicker="Write to us" title="Contact us" sub="Let's make it better together." />
      <section className="card sec prose" aria-label="How to reach us" style={{ paddingTop: 22 }}>
        <p>
          If anything on the site is wrong, if you think we should update something, or if something isn&apos;t working, please mail us. We&apos;ll work on it as soon as
          possible.
        </p>
        <p>
          Edhaina thappu unna, edhaina update cheyyalanipinchina, edhaina pani cheyyakapoyina, edhemaina sare mail cheyandi. Veelainantha thvaraga chusukuntaam. Kalisi inka better cheddham! 🙏
        </p>
        <a href={`mailto:${CONTACT_EMAIL}`} className="pbtn pri" style={{ textDecoration: "none" }}>
          {CONTACT_EMAIL}
        </a>
        <p style={{ fontSize: 14 }}>
          Spotted a wrong number for one film? The <Link href="/annexure/corrections">correction form</Link> takes a source link and goes
          straight to the editor. Looking for work in films, or have a job to post? See <Link href="/careers">Careers</Link>.
        </p>
      </section>
    </div>
  );
}
