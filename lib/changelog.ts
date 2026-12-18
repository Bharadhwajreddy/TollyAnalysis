import "server-only";
import { getLedger } from "@/lib/ledger";
import { getRegistry } from "@/lib/repositories";
import { listChangeLog } from "@/lib/repositories/corrections";
import { tollyMeta } from "@/lib/tolly/view";
import { int } from "@/lib/format";

/**
 * "What changed": the reader-facing history of the site, newest first. Written by the editors in plain words;
 * the one data refresh line takes its numbers from the same film list and registry the pages show, and
 * corrections readers sent in appear once an editor has approved them.
 */

export interface ChangeEntry {
  /** YYYY-MM-DD */
  date: string;
  title: string;
  body: string;
  kind: "data" | "site" | "method" | "correction";
}

const EDITORIAL: ChangeEntry[] = [
  {
    date: "2026-12-18",
    kind: "data",
    title: "Fresh verdicts for 2024 to 2026 films",
    body: "Irumudi is a blockbuster, mama. Little Hearts and Maharaja are super hits, Tillu Square and Mandaadi are hits. The Paradise, Lenin and Comrade Kalyan fell short. Ranabaali, AK47, Jack and Gam Gam Ganesha flopped, and Dilruba was a disaster. 28 films got their closing result, most from Koimoi’s closing tables. Films with a checked closing result count right away now. Korean Kanakaraju, Vishwanath & Sons, Meiyazhagan and Magudam stay blank, the trade reports don’t agree.",
  },
  {
    date: "2026-12-17",
    kind: "method",
    title: "Hit rate is now hits ÷ films",
    body: "Hit rate used to skip films with no reported result, so a page said 19 films and then divided by 17. Not anymore. It is hits out of every released film now. A film nobody reported counts as not a hit, same for straight to OTT. Only a film still running waits till its run is over. Nikhil Siddhartha is 10 hits from 19 films, 52.6%. Same rule everywhere, from hero and director pages to the leaderboards, Compare, last five, best runs and the Tolly Index.",
  },
  {
    date: "2026-12-17",
    kind: "data",
    title: "Hit rates checked hero by hero",
    body: "The Tolly Index now uses the same hit counts as the hero pages (it still showed 6 hits from 10 films for Sai Durgha Tej). Two films with the same title and year are no longer mixed up. Srikanth’s Telugu Lucky had taken the result of Yash’s Kannada Lucky. Four supporting roles stop counting as leads (Priyadarshi in Ghazi, Sunil in Gopi – Goda Meeda Pilli and Navvule Navvulu, Jagapathi Babu in Gopi – Goda Meeda Pilli). Seven results from a trade blog are cleared because the blog’s own numbers said otherwise. Those are Itlu Maredumilli Prajaneekam, Gurthunda Seethakalam, Cheppalani Undhi, Anni Manchi Sakunamule, Thunivu, Raja Raja Chora and Hello.",
  },
  {
    date: "2026-12-17",
    kind: "data",
    title: "26 lead roles that were missing",
    body: "Some heroes are credited under another spelling on Wikipedia (Tottempudi Gopichand, Manoj Manchu, Manchu Vishnu, Sai Tej, Akkineni Naga Chaitanya), so their lead roles were read as not listed. 26 films now count, among them Republic and Solo Brathuke So Better for Sai Durgha Tej, Wanted, Souryam and Lakshyam for Gopichand, Josh for Naga Chaitanya and Suryam for Manchu Vishnu. Nijam stays out for Gopichand (he played the villain), and the short film Soul of Satya is off Sai Durgha Tej’s list. Republic, Winner, Jawaan and Tej I Love You were flops and Solo Brathuke So Better a hit, each with its source.",
  },
  {
    date: "2026-12-17",
    kind: "data",
    title: "Results for 19 more director-only films",
    body: "19 of the films directors made without one of our heroes now have a checked result, from trade reports (Pinkvilla, Sacnilk, Cinejosh’s yearly lists and others) or from Wikipedia. Mahanati was a blockbuster, Lucky Baskhar a super hit, Ghaati and Sri Sri Sri Raja Vaaru disasters. Boo went straight to streaming, and the short film I Am That Change is off the list. The rest stay unrated until a report turns up.",
  },
  {
    date: "2026-12-17",
    kind: "data",
    title: "Directors get their whole Telugu career",
    body: "A director’s page used to count only his films with one of our heroes in the lead, so Sekhar Kammula’s Anand, Anaamika and Life Is Beautiful were missing. 204 such films are now on 101 directors’ pages and in their hit rates and rankings. They come from Wikidata’s director records and link to their Wikipedia page. A result shows only where that page gives one.",
  },
  {
    date: "2026-12-17",
    kind: "data",
    title: "Six more results put right",
    body: "Indian 2 is now a disaster, and Telusu Kada and Happy Wedding are flops. Dasavathaaram was a hit (the average result was its Hindi version’s). Colour Photo and Atrangi Re went straight to streaming, so they have no box-office verdict. Each now links to the report it comes from.",
  },
  {
    date: "2026-12-17",
    kind: "data",
    title: "78 box-office results checked again",
    body: "An editor rechecked 78 results against trade reports. Andhrawala and Nela Ticket were never hits. Pushpa 2, Baahubali: The Beginning and Indra get the Blockbuster tag they earned. Narappa went straight to streaming, so no box-office verdict. 35 films lose a result that came from a blog page’s “Hit or Flop” heading. They wait till a real verdict is checked. Hit rates and the rankings moved with them.",
  },
  {
    date: "2026-12-16",
    kind: "data",
    title: "Rajinikanth and Dulquer Salmaan step out",
    body: "Rajinikanth and Dulquer Salmaan are no longer on the site, by an editorial decision. Their films are gone from the rankings and film lists. Films they shared with another hero stay on his page.",
  },
  {
    date: "2026-12-08",
    kind: "method",
    title: "How stars from next door get a rank",
    body: "A few pages claimed only Telugu heroes get ranked. Not true, and Thalaivar fans noticed. Everyone plays by the same rules on his films released in Telugu. Stars from other industries also wait for a hand check of their Telugu box office. Rajinikanth, Dulquer Salmaan and Karthi have cleared it.",
  },
  {
    date: "2026-12-08",
    kind: "site",
    title: "The site found its voice",
    body: "Every page got rewritten the way a fan would say it, from the banner down to the error page. The numbers didn’t move an inch.",
  },
  {
    date: "2026-12-08",
    kind: "site",
    title: "Clearer reference pages",
    body: "The hero registry, Data coverage and this page were rewritten in plain words. Every count on Data coverage now matches the home page and How it works.",
  },
  {
    date: "2026-12-07",
    kind: "site",
    title: "A new look",
    body: "The whole site got a new look. Every film result is now a coloured ticket stub, each week’s releases get their own Friday card, and there’s a darker night-show theme for second-show people.",
  },
  {
    date: "2026-11-25",
    kind: "data",
    title: "Heroes from next door, and directors",
    body: "Fifteen more Tamil, Malayalam and Kannada stars walked in. Like every hero from next door, they count only for their films released in Telugu. Directors got pages of their own too.",
  },
  {
    date: "2026-11-25",
    kind: "site",
    title: "Releases, year by year",
    body: "A new Releases page counts every year’s Telugu films since 2000. Films that skip theatres and go straight to streaming now have to pass a stricter rule.",
  },
  {
    date: "2026-11-23",
    kind: "data",
    title: "Sharwanand’s results checked",
    body: "Every box-office verdict in his career was checked by hand, and Kanam is no longer counted twice.",
  },
  {
    date: "2026-11-19",
    kind: "method",
    title: "Box-office figures cleaned up",
    body: "Distributor shares and net figures can no longer pass themselves off as worldwide gross, and dubbed films’ grosses stay out of box-office totals.",
  },
  {
    date: "2026-11-19",
    kind: "site",
    title: "Most loved and biggest films",
    body: "The home page got two film lists, Most loved and Biggest box office, counting films made in Telugu only. Vishwak Sen’s and Dulquer Salmaan’s verdicts were checked by hand.",
  },
  {
    date: "2026-11-18",
    kind: "data",
    title: "The first heroes from other industries",
    body: "Rajinikanth, Suriya, Karthi and Dulquer Salmaan joined, counted only for their films released in Telugu. Thalaivar fans, welcome.",
  },
  {
    date: "2026-11-17",
    kind: "data",
    title: "Data refreshed to 17 November",
    body: "Hindi films with a Telugu hero in the lead now count, and upcoming films show up on hero pages, with no score until they release.",
  },
  {
    date: "2026-11-16",
    kind: "data",
    title: "Missing big films added",
    body: "A few big films that had gone missing from hero careers are back, and every film score now comes with a short explanation.",
  },
  {
    date: "2026-11-14",
    kind: "method",
    title: "Tolly Index, third edition",
    body: "The hero index now reads the whole career in five parts. How audiences took his films, the box office, recent form, fame and the career itself.",
  },
  {
    date: "2026-11-13",
    kind: "method",
    title: "Fame joins the index",
    body: "Follower counts from each hero’s official accounts now feed a Fame part, and any two heroes can finally go head to head.",
  },
  {
    date: "2026-11-07",
    kind: "site",
    title: "Terms and privacy",
    body: "Proper terms of use and a privacy policy, plus a credit for every source we lean on.",
  },
  {
    date: "2026-11-06",
    kind: "site",
    title: "More about each hero",
    body: "Hero pages now show age, birthplace, film family and awards. None of it counts towards the score.",
  },
  {
    date: "2026-10-19",
    kind: "method",
    title: "The Tolly Index goes live",
    body: "Day one. One number out of 100 for every Telugu hero, from how his films did with audiences and at the box office since 2000.",
  },
];

/** A reader's correction, once approved, in the editor's words (the internal status trail is dropped). */
async function approvedCorrections(): Promise<ChangeEntry[]> {
  const log = await listChangeLog();
  return log
    .filter((e) => e.action.startsWith("review:approved"))
    .map((e) => ({
      date: e.createdAt.slice(0, 10),
      kind: "correction" as const,
      title: "Corrected after a reader’s note",
      body: e.reason.replace(/\s*\(was [^)]*\)\s*$/, "").trim() || "A reader sent a source, an editor checked it, and the number was fixed. Thank you.",
    }));
}

export async function getWhatChanged(): Promise<ChangeEntry[]> {
  const [ledger, registry, corrections] = await Promise.all([getLedger(), getRegistry(), approvedCorrections()]);
  const leads = registry.reduce((s, r) => s + r.leadFilms, 0);
  const refresh: ChangeEntry = {
    date: tollyMeta.asOf,
    kind: "data",
    title: "Film data refreshed",
    body: `Films, release dates and box-office verdicts refreshed from Wikipedia and Wikidata. ${int(ledger.films.length)} films and ${int(leads)} lead roles, and every score worked out again from scratch.`,
  };
  return [...corrections, refresh, ...EDITORIAL].sort((a, b) => b.date.localeCompare(a.date));
}
