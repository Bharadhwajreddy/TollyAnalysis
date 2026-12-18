/* eslint-disable @next/next/no-img-element -- the card is a generated PNG */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Bounce } from "@/components/share/bounce";
import { CALL_LABEL } from "@/lib/poll-game";
import { calledData, cardHero, duelData, pollData, top5Data } from "@/lib/og/data";
import { cardMetadata, requestOrigin } from "@/lib/og/meta";
import { CARD_KINDS, cardPath, isSlug, sharePath, type CardKind, type CardParams } from "@/lib/og/site";

const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);

interface Resolved {
  kind: CardKind;
  params: CardParams;
  title: string;
  description: string;
  alt: string;
  /** Where a person who taps the link ends up. */
  to: string;
  cta: string;
}

/** What a share link points at, checked against the data (unknown heroes or films: 404). */
async function resolve(kindRaw: string, sp: Record<string, string | string[] | undefined>): Promise<Resolved | null> {
  if (!(CARD_KINDS as readonly string[]).includes(kindRaw)) return null;
  const kind = kindRaw as CardKind;
  switch (kind) {
    case "duel": {
      const a = one(sp.a);
      const b = one(sp.b);
      const d = isSlug(a) && isSlug(b) ? await duelData(a, b) : null;
      if (!d) return null;
      const t = `${d.a.n} vs ${d.b.n}: who takes it?`;
      return {
        kind,
        params: { a: d.a.s, b: d.b.s },
        title: t,
        description: `${d.a.n} ${d.a.idx?.toFixed(1)} against ${d.b.n} ${d.b.idx?.toFixed(1)} on the Tolly Index, part by part. Settle it before the group chat does.`,
        alt: `${d.a.n} against ${d.b.n}, head to head on the Tolly Index`,
        to: `/?duel=${d.a.s},${d.b.s}#duel`,
        cta: "Open the head to head",
      };
    }
    case "hero": {
      const h = one(sp.h);
      const d = isSlug(h) ? await cardHero(h) : null;
      if (!d) return null;
      const hits = d.last5.filter((f) => f.o === "hit" || f.o === "blockbuster").length;
      return {
        kind,
        params: { h: d.s },
        title: `${d.n}: the last five Fridays`,
        description: `${hits} of his last ${d.last5.length} were hits: ${d.last5.map((f) => `${f.t} (${f.label})`).join(", ")}.`,
        alt: `${d.n}'s last five films as tickets, with their verdicts`,
        to: `/hero/${d.s}`,
        cta: `Open ${d.n}’s page`,
      };
    }
    case "top5": {
      const top = await top5Data();
      return {
        kind,
        params: {},
        title: "Who is Tollywood’s biggest hero?",
        description: `Tolly Index top five. ${top.map((h) => `${h.rank}. ${h.n} ${h.idx?.toFixed(1)}`).join(", ")}. Your hero not there? Come fight it out.`,
        alt: "The Tolly Index top five on a podium",
        to: "/#index",
        cta: "See the full leaderboard",
      };
    }
    case "poll": {
      const f = one(sp.f);
      const d = isSlug(f) ? await pollData(f) : null;
      if (!d) return null;
      return {
        kind,
        params: { f: d.slug },
        title: `${d.title}: hit or flop?`,
        description: d.verdict ? `Verdict is out. ${CALL_LABEL[d.verdict]}. Who called it right?` : `Fans are calling it before it opens. ${d.total ? `${d.total} ${d.total === 1 ? "call" : "calls"} so far.` : "Be the first to call it."} Make yours.`,
        alt: `How fans called ${d.title}, flop to blockbuster`,
        to: `/calls#poll-${d.slug}`,
        cta: "Make your call",
      };
    }
    case "called": {
      const id = one(sp.id);
      const d = id ? await calledData(id) : null;
      if (!d || !id) return null;
      const who = d.nickname ?? "A caller";
      return {
        kind,
        params: { id },
        title: `${who} called ${d.right}/${d.settled} right`,
        description: `${d.points} points on the Tollywood Analysis callers’ table. Think you can call Friday better? Prove it.`,
        alt: `${who}'s record calling Friday releases: ${d.right} of ${d.settled} right`,
        to: "/calls",
        cta: "Play the callers’ game",
      };
    }
  }
}

export async function generateMetadata(props: PageProps<"/share/[kind]">): Promise<Metadata> {
  const { kind } = await props.params;
  const r = await resolve(kind, await props.searchParams);
  if (!r) return { title: "Card not found", robots: { index: false, follow: false } };
  return {
    title: { absolute: `${r.title} · Tollywood Analysis` },
    description: r.description,
    // A share link only bounces on to its page: unfurl it, never index it.
    robots: { index: false, follow: true },
    ...cardMetadata(r.kind, r.params, { title: r.title, description: r.description, alt: r.alt, url: sharePath(r.kind, r.params), origin: await requestOrigin() }),
  };
}

/** A share link: unfurls with its card in chats, then sends the visitor on to the page it is about. */
export default async function SharePage(props: PageProps<"/share/[kind]">) {
  const { kind } = await props.params;
  const r = await resolve(kind, await props.searchParams);
  if (!r) notFound();
  return (
    <div className="wrap pg" style={{ display: "grid", justifyItems: "center", gap: 16, padding: "32px 16px" }}>
      <Bounce to={r.to} />
      <img src={cardPath(r.kind, r.params, "story")} alt={r.alt} width={540} height={675} style={{ maxWidth: "100%", height: "auto", borderRadius: 16 }} />
      <Link className="cmp" href={r.to}>
        {r.cta} →
      </Link>
    </div>
  );
}
