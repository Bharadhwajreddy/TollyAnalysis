/** Some Commons authors are recorded as a bare link; show a readable source name instead of the raw URL. */
export function credit(author: string) {
  const urls = author.match(/https?:\/\/[^\s,;()]+/g);
  if (!urls) return author;
  const host = (u: string) => {
    try {
      const h = new URL(u).hostname.replace(/^www\./, "");
      return /youtube\.com|youtu\.be/.test(h) ? "a YouTube channel" : h;
    } catch {
      return "the source site";
    }
  };
  const rest = author.replace(/https?:\/\/[^\s,;()]+/g, "").replace(/\(\s*\)/g, "").replace(/\s+/g, " ").replace(/^[\s,;:]+|[\s,;:]+$/g, "");
  const src = [...new Set(urls.map(host))].join(", ");
  return rest ? `${rest} (via ${src})` : `From ${src}`;
}

