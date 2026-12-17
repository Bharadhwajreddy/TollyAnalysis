/* eslint-disable @next/next/no-img-element -- small local portraits */
import Link from "next/link";
import { initials } from "@/components/home2/util";

/** One place on a podium: who, where it links, the number on the step and the line a screen reader hears. */
export interface PodPlace {
  s: string;
  href: string;
  n: string;
  img: string | null;
  /** The score shown under the name. */
  v: string;
  rank: number;
  tied: boolean;
  /** Accessible name of the place's link. */
  label: string;
}

/**
 * The top three on a podium, in the home banner's look (globals.css, "The podium"): in rank order for screen readers
 * and the keyboard, laid out 2 1 3 on screen. Used in the page bands of /heroes and /directors.
 */
export function Podium({ places, label }: { places: PodPlace[]; label: string }) {
  return (
    <ol className="podium three" aria-label={label}>
      {places.slice(0, 3).map((p, i) => (
        <li key={p.s} className={`pod p${i + 1}`}>
          <Link href={p.href} aria-label={p.label}>
            {p.img ? <img src={p.img} alt="" width={112} height={112} /> : <span className="pmono">{initials(p.n)}</span>}
            <b>{p.n}</b>
            <strong>{p.v}</strong>
            <span className="blk">{p.tied ? `=${p.rank}` : p.rank}</span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
