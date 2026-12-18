import type { Metadata } from "next";
import { withSeo } from "@/lib/seo";
import { credit } from "@/lib/photo-credit";
import { PageHead } from "@/components/scorecard/page-head";
import { HeroAvatar } from "@/components/hero/hero-avatar";
import { INITIAL_ROSTER } from "@/lib/constants/roster";
import { HERO_PHOTOS } from "@/lib/constants/photos";
import { DIRECTOR_PHOTOS as DP } from "@/lib/director-photos";

const DIRECTOR_PHOTOS = Object.entries(DP);

export const metadata: Metadata = withSeo({ title: "Photo credits", description: "Who took every hero and director photo on the site, and the free licence each one is used under." }, "/annexure/photo-credits");

export default function PhotoCreditsPage() {
  const withPhoto = INITIAL_ROSTER.filter((h) => HERO_PHOTOS[h.slug]);
  const without = INITIAL_ROSTER.filter((h) => !HERO_PHOTOS[h.slug]);
  return (
    <div>
      <PageHead lite kicker="Annexure" title={<>Photo credits</>} sub={<>No studio stills, no fan-page crops. Every hero portrait comes from Wikimedia Commons under a free licence (Creative Commons, public domain or a government
        open licence), and each one is credited below with a link to its original file page, where the full licence lives.</>} />
      <ul className="mt-5 grid gap-2 sm:grid-cols-2">
        {withPhoto.map((h) => {
          const c = HERO_PHOTOS[h.slug];
          return (
            <li key={h.slug} className="card flex items-center gap-3 p-3 text-[13px]">
              <HeroAvatar name={h.name} photo={c.file} industry={h.industry} size={44} />
              <div className="min-w-0">
                <p className="font-semibold text-ink">{h.name}</p>
                <p className="text-ink-2 [overflow-wrap:anywhere]">
                  {credit(c.author)} · {c.license === "See file page" ? "licence on file page" : c.license}
                </p>
                <a href={c.page} target="_blank" rel="noopener noreferrer nofollow" className="text-wine underline">
                  Wikimedia Commons file
                </a>
              </div>
            </li>
          );
        })}
      </ul>
      {without.length > 0 && (
        <p className="mt-5 max-w-[68ch] text-sm text-ink-2">
          Still hunting for a freely licensed portrait of these heroes, so their initials stand in for now: {without.map((h) => h.name).join(", ")}.
        </p>
      )}
      <h2 id="directors" className="disp anx-h2">Directors</h2>
      <p className="mt-1.5 max-w-[68ch] text-[15px] text-ink-2">Director portraits, from the same place under the same kind of free licence. A director without a free photo gets his initials instead.</p>
      <ul className="mt-5 grid gap-2 sm:grid-cols-2">
        {DIRECTOR_PHOTOS.map(([slug, c]) => (
          <li key={slug} className="card flex items-center gap-3 p-3 text-[13px]">
            {/* eslint-disable-next-line @next/next/no-img-element -- small local portrait */}
            <img src={c.file} alt="" width={44} height={44} loading="lazy" className="h-11 w-11 shrink-0 rounded-[10px] object-cover object-[50%_18%]" />
            <div className="min-w-0">
              <p className="font-semibold text-ink">{c.name}</p>
              <p className="text-ink-2 [overflow-wrap:anywhere]">
                {credit(c.author)} · {c.license}
              </p>
              <a href={c.page} target="_blank" rel="noopener noreferrer nofollow" className="text-wine underline">
                Wikimedia Commons file
              </a>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
