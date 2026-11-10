export type ResearchSource = "arxiv" | "pubmed";

export type ResearchPaper = {
  source: ResearchSource;
  externalId: string;
  title: string;
  authors: string;
  abstract: string;
  year: number | null;
  url: string;
  pdfUrl: string | null;
};

const decodeXml = (value: string) => value
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
  .replace(/&amp;/g, "&")
  .replace(/&lt;/g, "<")
  .replace(/&gt;/g, ">")
  .replace(/&quot;/g, '"')
  .replace(/&#39;/g, "'")
  .replace(/&#x27;/g, "'")
  .trim();

const tag = (block: string, name: string) => {
  const match = block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "i"));
  return match ? decodeXml(match[1]).replace(/\s+/g, " ") : "";
};

const tags = (block: string, name: string) => Array.from(block.matchAll(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "gi"))).map(match => decodeXml(match[1]).replace(/\s+/g, " "));

async function fetchText(url: string) {
  const response = await fetch(url, { headers: { accept: "application/xml, application/json" } });
  if (!response.ok) throw new Error(`Research source unavailable: ${response.status}`);
  return response.text();
}

async function searchArxiv(query: string): Promise<ResearchPaper[]> {
  const xml = await fetchText(`https://export.arxiv.org/api/query?search_query=all:${encodeURIComponent(query)}&start=0&max_results=12&sortBy=relevance`);
  return Array.from(xml.matchAll(/<entry>([\s\S]*?)<\/entry>/gi)).map(match => {
    const block = match[1];
    const idUrl = tag(block, "id");
    const externalId = idUrl.split("/abs/").pop() || idUrl;
    const pdfLink = block.match(/<link[^>]+title=["']pdf["'][^>]+href=["']([^"']+)["']/i)?.[1] || null;
    const published = tag(block, "published");
    return {
      source: "arxiv" as const,
      externalId,
      title: tag(block, "title"),
      authors: tags(block, "name").join(", "),
      abstract: tag(block, "summary"),
      year: published ? Number(published.slice(0, 4)) || null : null,
      url: idUrl,
      pdfUrl: pdfLink,
    };
  }).filter(paper => paper.externalId && paper.title);
}

async function searchPubmed(query: string): Promise<ResearchPaper[]> {
  const searchUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&term=${encodeURIComponent(query)}&retmode=json&retmax=12&sort=relevance`;
  const searchResponse = await fetch(searchUrl, { headers: { accept: "application/json" } });
  if (!searchResponse.ok) throw new Error(`PubMed search unavailable: ${searchResponse.status}`);
  const searchJson = await searchResponse.json() as { esearchresult?: { idlist?: string[] } };
  const ids = searchJson.esearchresult?.idlist || [];
  if (!ids.length) return [];
  const summaryUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=pubmed&id=${ids.join(",")}&retmode=json`;
  const summaryResponse = await fetch(summaryUrl, { headers: { accept: "application/json" } });
  if (!summaryResponse.ok) throw new Error(`PubMed summary unavailable: ${summaryResponse.status}`);
  const summaryJson = await summaryResponse.json() as { result?: Record<string, any> };
  const abstractResponse = await fetchText(`https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pubmed&id=${ids.join(",")}&retmode=xml`);
  const abstractById = new Map<string, string>();
  for (const match of abstractResponse.matchAll(/<PubmedArticle>([\s\S]*?)<\/PubmedArticle>/gi)) {
    const block = match[1];
    const id = tag(block, "PMID");
    const abstract = tags(block, "AbstractText").join(" ").trim();
    if (id) abstractById.set(id, abstract);
  }
  return ids.map(id => {
    const item = summaryJson.result?.[id] || {};
    const year = Number(String(item.pubdate || "").slice(0, 4)) || null;
    return {
      source: "pubmed" as const,
      externalId: id,
      title: String(item.title || "Untitled PubMed paper"),
      authors: Array.isArray(item.authors) ? item.authors.map((author: any) => author.name).filter(Boolean).join(", ") : "",
      abstract: abstractById.get(id) || "Abstract unavailable in the PubMed response. Open the source record for the full abstract and full-text availability.",
      year,
      url: `https://pubmed.ncbi.nlm.nih.gov/${id}/`,
      pdfUrl: null,
    };
  });
}

export async function searchResearch(query: string, source: "all" | ResearchSource = "all") {
  const clean = query.trim();
  if (clean.length < 2) return [];
  const jobs = source === "all" ? [searchArxiv(clean), searchPubmed(clean)] : [source === "arxiv" ? searchArxiv(clean) : searchPubmed(clean)];
  const results = await Promise.allSettled(jobs);
  const papers = results.flatMap(result => result.status === "fulfilled" ? result.value : []);
  if (!papers.length && results.every(result => result.status === "rejected")) throw new Error("Both paper sources are temporarily unavailable. Try again shortly.");
  return papers;
}
