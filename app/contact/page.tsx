import type { Metadata } from "next";
import { JsonLd, listingJsonLd, withSeo } from "@/lib/seo";
import Link from "next/link";
import { PageHead } from "@/components/scorecard/page-head";
import { CONTACT_EMAIL } from "@/lib/constants/site";

export const metadata: Metadata = withSeo({ title: "Contact us", description: "Wrong number, missing film or a better idea? Mail us. Two fans read every mail." }, "/contact");

export default function ContactPage() {
  return (
    <div className="wrap pg read">
      <JsonLd data={listingJsonLd({ path: "/contact", name: "Contact us", description: String(metadata.description), type: "ContactPage" })} />
      <PageHead lite kicker="Write to us" title="Contact us" sub="Saw something off? Tell us ra, we’ll fix it." />
      <section className="card sec prose" aria-label="How to reach us" style={{ paddingTop: 22 }}>
        <p>
          Wrong figure, missing film, a button that does nothing, an idea we should steal. Mail us, whatever it is. We&rsquo;ll get on it as fast as two people with
          day jobs can.
        </p>
        <p>
          Edhaina thappu unna, edhaina update cheyyalanipinchina, edhaina pani cheyyakapoyina, edhemaina sare mail cheyandi. Veelainantha thvaraga chusukuntaam. Kalisi inka better cheddham! 🙏
        </p>
        <a href={`mailto:${CONTACT_EMAIL}`} className="pbtn pri" style={{ textDecoration: "none" }}>
          {CONTACT_EMAIL}
        </a>
        <p style={{ fontSize: 14 }}>
          Spotted a wrong number on one film? The <Link href="/annexure/corrections">correction form</Link> takes a source link and goes
          straight to the editor. Looking for film work, or hiring? See <Link href="/careers">Careers</Link>.
        </p>
      </section>
    </div>
  );
}
