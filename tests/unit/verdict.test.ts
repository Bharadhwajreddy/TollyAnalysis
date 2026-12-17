import { describe, expect, it } from "vitest";
import { findFilmPost, normaliseTradeVerdict, parseFilmPost, parseTradePage } from "@/lib/import/trade-blog";
import { articleVerdict, classifySentence, heroProseVerdicts, teluguVerdict } from "@/lib/import/verdict";

describe("sentence verdicts", () => {
  const cases: [string, string | null][] = [
    ["The film was a commercial success at the box office.", "hit"],
    ["The film was declared a blockbuster and grossed ₹100 crore.", "blockbuster"],
    ["It was a box-office bomb.", "disaster"],
    ["The film failed at the box office.", "flop"],
    ["It was a super hit.", "super_hit"],
    ["The film was an above-average grosser.", "above_average"],
    ["The film was declared an average grosser.", "average"],
    // Negation flips a success into a flop; a negated flop says nothing.
    ["However, the film was not commercially successful.", "flop"],
    ["Anji struggled to achieve commercial success due to its high budget.", "flop"],
    ["We made a profit and Nijam was not a flop.", null],
    // The month "May" is not speculation.
    ["Allari was released on 10 May 2002 and was a box office success.", "hit"],
    // Other films, songs, remakes, critics and speculation are ignored.
    ["The song became a chartbuster hit.", null],
    ["It's a remake of Tamil blockbuster Kaadhal Kondein.", null],
    ["Critics praised the performances.", null],
    ["It might prove a hit for Chiranjeevi.", null],
    ["Kithakithalu sneaked through with success as the other major summer releases bombed at cinemas.", "hit"],
    ["Being his biggest outing after two flops with Sakthi and Dammu, expectations were high.", null],
    ["The film was later remade in Hindi as Ready, which was a blockbuster.", null],
    ["The Hindi-dubbed version had not achieved equivalent commercial success.", null],
    ["The film performed well in the US on its first day.", null],
    ["It emerged as a box office bomb, though it became the second-highest grossing Telugu film of 2023.", "disaster"],
  ];
  for (const [s, v] of cases) it(s.slice(0, 60), () => expect(classifySentence(s)).toBe(v));

  it("reads 100-day runs only when nothing explicit is said", () => {
    expect(classifySentence("It completed 50 days in 92 centres and 100 days in 60 centres.", "days")).toBe("hit");
    expect(classifySentence("The film completed a 50-day run in 300 centres.", "days")).toBeNull();
    expect(classifySentence("The shooting was completed in 110 days.", "days")).toBeNull();
  });
});

describe("article verdicts", () => {
  it("prefers the box-office section and skips plot and awards", () => {
    const wt = `{{Infobox film | name = X }}
'''X''' is a 2010 film. It was a success.
== Plot ==
A bomb explodes and the hero is a flop at his job.
== Box office ==
The film was a box-office failure.
== Accolades ==
* "Blockbuster" – Nominated`;
    expect(articleVerdict(wt)?.verdict).toBe("flop");
  });
  it("keeps sentences separated by multi-line citations", () => {
    const wt = `Intro.<ref>{{cite web
* |title=x}}</ref>

The film was successful at the box office, collecting a share of ₹21 crore.`;
    expect(articleVerdict(wt)?.verdict).toBe("hit");
  });
  it("ignores a verdict that belongs to another film", () => {
    // Andhrawala: the industry hit is Simhadri.
    const andhrawala = `'''Andhrawala''' is a 2004 film. It is Rama Rao Jr.’s immediate follow up to the Telugu industry hit Simhadri.
Despite the historic anticipation, the movie underperformed at the box office.`;
    expect(articleVerdict(andhrawala)?.verdict).toBe("flop");
    // Bhalevadivi Basu: the tremendous success is Narasimha Naidu's.
    const basu = `'''Bhalevadivi Basu''' is a 2001 film. Bhalevadivi Basu generated significant anticipation as it followed the tremendous success of Narasimha Naidu and was intended to change his image.
However, the film was not commercially successful.`;
    expect(articleVerdict(basu)?.verdict).toBe("flop");
    // Sri Rama Rajyam: the 1963 blockbuster is Lava Kusa.
    const ramaRajyam = `'''Sri Rama Rajyam''' is a 2011 film. Sri Rama Rajyam is a reboot of the 1963 blockbuster film Lava Kusa, which is itself based on the Ramayanam.
Upon its release, Sri Rama Rajyam received positive reviews and became a commercial success.`;
    expect(articleVerdict(ramaRajyam)?.verdict).toBe("hit");
    // With nothing else to go on, a sentence about another film gives no verdict at all.
    expect(articleVerdict(`'''X''' is a 2012 film. It is a sequel to the blockbuster Y.`)).toBeNull();
    // The film's own result is still read.
    expect(articleVerdict(`'''X''' is a 2003 film. The film became the industry hit of 2003.`)?.verdict).toBe("blockbuster");
  });
});

describe("hero-article prose", () => {
  const films = [
    { key: "a", article: "Kithakithalu", title: "Kithakithalu", year: 2006 },
    { key: "b", article: "Gamyam", title: "Gamyam", year: 2008 },
    { key: "c", article: null, title: "Rambabu Gadi Pellam", year: 2010 },
    { key: "d", article: null, title: "Betting Bangaraju", year: 2010 },
    { key: "e", article: "Pandaga Chesko", title: "Pandaga Chesko", year: 2015 },
    { key: "f", article: "Shivam (2015 Telugu film)", title: "Shivam", year: 2015 },
    { key: "g", article: "Happy Days (2007 film)", title: "Happy Days", year: 2007 },
    { key: "h", article: "Kurradu", title: "Kurradu", year: 2009 },
  ];
  const text = `== Career ==
He established himself with commercial successes such as ''[[Kithakithalu]]'' (2006) and ''[[Gamyam]]'' (2008).
While ''Rambabu Gadi Pellam'' was a flop at the box office, ''Betting Bangaraju'' was a super hit at the box office.
While ''Pandaga Chesko'' directed by [[Gopichand Malineni]], was a commercial success, [[Shivam (2015 Telugu film)|''Shivam'']] ended up as one of the biggest failures of his career.
He made his debut with the coming-of-age blockbuster drama ''[[Happy Days (2007 film)|Happy Days]]'' (2007), and went on to star in films such as ''[[Kurradu]]'' (2009).`;
  const v = heroProseVerdicts(text, films);
  it("applies list verdicts to every listed film", () => {
    expect(v.get("a")?.verdict).toBe("hit");
    expect(v.get("b")?.verdict).toBe("hit");
  });
  it("reads contrasting clauses separately", () => {
    expect(v.get("c")?.verdict).toBe("flop");
    expect(v.get("d")?.verdict).toBe("super_hit");
    expect(v.get("e")?.verdict).toBe("hit");
    expect(v.get("f")?.verdict).toBe("disaster");
  });
  it("does not spread an adjective to other films in the sentence", () => {
    expect(v.get("g")?.verdict).toBe("blockbuster");
    expect(v.has("h")).toBe(false);
  });
});

describe("Telugu Wikipedia", () => {
  it("reads success and negated success", () => {
    expect(teluguVerdict("ఈ చిత్రం బాక్సాఫీస్ వద్ద విజయవంతమైంది.")?.verdict).toBe("hit");
    expect(teluguVerdict("ఈ చిత్రం బాక్సాఫీస్ వద్ద విజయం సాధించలేదు.")?.verdict).toBe("flop");
    expect(teluguVerdict("ఇది బాక్సాఫీస్ వద్ద ఒక మాదిరి విజయాన్ని సాధించింది.")?.verdict).toBe("average");
    // About another film: ignored.
    expect(teluguVerdict("వర్షం చిత్రం విజయవంతం అయిన వెంటనే ప్రభాస్ తదుపరి నటించిన చిత్రం ఇది.")).toBeNull();
  });
});

describe("trade blog lists", () => {
  it("normalises the blog's wording", () => {
    expect(normaliseTradeVerdict("ALL TIME INDUSTRY HIT")).toBe("blockbuster");
    expect(normaliseTradeVerdict("SUPER HITT")).toBe("super_hit");
    expect(normaliseTradeVerdict("Semi Hit")).toBe("above_average");
    expect(normaliseTradeVerdict("AVERGE")).toBe("average");
    expect(normaliseTradeVerdict("UTTER FLOP")).toBe("disaster");
    expect(normaliseTradeVerdict("Upcoming Release")).toBeNull();
    expect(normaliseTradeVerdict("OTT Release")).toBeNull();
  });
  it("parses list items and verdict tables", () => {
    const html = `<ul><li>POKIRI : ALL TIME INDUSTRY HIT</li><li>KITHAKITHALU : SUPER HIT</li></ul>
<table><tr><th>S. No.</th><th>Movie</th><th>Release Year</th><th>Languages</th><th>Verdict (Hit or Flop)</th></tr>
<tr><td>61</td><td>Krack</td><td>9-Jan-21</td><td>Telugu</td><td>Blockbuster</td></tr>
<tr><td>62</td><td>Khiladi</td><td>11-Feb-22</td><td>Telugu</td><td>Flop</td></tr></table>`;
    const rows = parseTradePage(html, 2006);
    expect(rows).toContainEqual(expect.objectContaining({ title: "KITHAKITHALU", year: 2006, verdict: "super_hit" }));
    expect(rows).toContainEqual(expect.objectContaining({ title: "Krack", year: 2021, verdict: "blockbuster" }));
    expect(rows).toContainEqual(expect.objectContaining({ title: "Khiladi", year: 2022, verdict: "flop" }));
  });
});

describe("trade blog film pages", () => {
  // Every film page carries the template wording, released or not (here: a page with no result yet).
  const page = (verdictLine: string) => `<html><head><script>{"description": "Yatra 2 Telugu Movie Box Office Collection, Budget, Profit, Verdict Hit or Flop Here is"}</script></head>
<div class="post-body"><div>HomeTelugu Movie Box Office Verdict Hit or FlopYatra 2 Telugu Movie Budget, Hit or Flop, Box Office Collection</div>
<p>Yatra 2 Movie Budget, Total Box Office, Profit, Loss and Verdict Hit or Flop?:-</p>
<p>Release Date:- 8 February 2024<br/>Budget:- 50 crores<br/>Box Office Verdict (Hit or Flop):- ${verdictLine}</p>
<p>Tags: Box Office Verdict Hit or Flop Hit-or-Flop Telugu</p></div></html>`;
  it("never reads the template heading 'Verdict Hit or Flop' as a verdict", () => {
    expect(parseFilmPost(page("--"))).toBeNull();
    expect(parseFilmPost("<div class='post-body'>Kalki Telugu Movie Verdict Hit or Flop. Hits and Flops of 2019.</div>")).toBeNull();
    expect(parseFilmPost("<div class='post-body'>Verdict: Hit / Flop? Check below.</div>")).toBeNull();
  });
  it("still reads a stated verdict", () => {
    expect(parseFilmPost(page("Flop"))?.verdict).toBe("flop");
    expect(parseFilmPost(page("Super Hit"))?.verdict).toBe("super_hit");
    expect(parseFilmPost("<div class='post-body'>The film was declared a Blockbuster by trade analysts.</div>")?.verdict).toBe("blockbuster");
  });
  it("matches a film's own post only", () => {
    const urls = [
      "https://www.mtwikiblog.com/2023/11/Kalki-2898-AD-Telugu-Movie-Box-Office-Hit-or-Flop.html",
      "https://www.mtwikiblog.com/2026/10/dada-telugu-movie-2026-budget-hit-or.html",
      "https://www.mtwikiblog.com/2021/10/lakshya-2021-budget-hit-or.html",
    ];
    expect(findFilmPost(urls, "Kalki", 2019)).toBeNull();
    expect(findFilmPost(urls, "Dada", 2026)).toBe(urls[1]);
    expect(findFilmPost(urls, "Lakshya", 2021)).toBe(urls[2]);
    expect(findFilmPost(urls, "Lakshya", 2019)).toBeNull();
  });
});
