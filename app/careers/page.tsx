import type { Metadata } from "next";
import { JsonLd, listingJsonLd, withSeo } from "@/lib/seo";
import { PageHead, Sec } from "@/components/scorecard/page-head";
import { JobForm } from "@/components/site/job-form";
import { CONTACT_EMAIL } from "@/lib/constants/site";

export const metadata: Metadata = withSeo({ title: "Careers", description: "Film jobs posted free, the day we have any. And a small favour from the two fans who run this site." }, "/careers");

export default function CareersPage() {
  return (
    <div className="wrap pg read">
      <JsonLd data={listingJsonLd({ path: "/careers", name: "Careers", description: String(metadata.description), type: "WebPage" })} />
      <PageHead lite kicker="Work in films" title="Careers" sub="Film jobs, posted free. And one small favour to ask." />

      <Sec id="openings" kicker="Right now" title="Openings">
        <div className="prose">
        <p>
          Future lo website peddaga ayyi, films lo connections dwara emaina offers vasthe ikkade pedathaam. Kaani prasthuthaniki emi levu, sorry! 🙏
        </p>
        <p className="muted">Nothing open right now. If this site grows and film connections send offers our way, you&rsquo;ll see them here before anywhere else.</p>
        </div>
      </Sec>

      <section aria-labelledby="us" className="phead" style={{ display: "block", marginTop: 28 }}>
        <span className="kicker">About us</span>
        <h2 id="us" className="disp" style={{ margin: 0, fontSize: "clamp(30px, 4vw, 40px)", lineHeight: 1 }}>A small request</h2>
        <p className="ph-sub">
          Memu Germany lo Automotive Engineering Masters chaduvuthunna students. Meeru emaina referrals ivvagaligithe please mail cheyandi, maa CV share chesthaam.
        </p>
        <p className="ph-sub" style={{ fontSize: 14, opacity: 0.75 }}>
          By day, we&rsquo;re Automotive Engineering master&rsquo;s students in Germany. If you can refer us for a role, drop us a mail and our CVs will be in your inbox.
        </p>
        <a href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Referral")}`} className="btn1" style={{ marginTop: 18 }}>
          {CONTACT_EMAIL}
        </a>
      </section>

      <Sec id="post" kicker="Free listing" title="Working in movies? Post your job here">
        <div className="prose">
        <p>
          Meeru cinemallo pani chesthunte, e role ki ayina opening unte ee form fill cheyandi. Mee job ni ikkada post chesthaam.
        </p>
        <p className="muted">Got an opening in any department, from the writers&rsquo; room to the edit suite? Fill in the form and we&rsquo;ll post it here, free.</p>
        <JobForm />
        </div>
      </Sec>

      <p className="disp" style={{ textAlign: "center", fontSize: 30, margin: "32px 0 0" }}>Andhariki maa Pranamulu 🙏</p>
    </div>
  );
}
