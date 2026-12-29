#!/usr/bin/env python3
"""Discover, corroborate, and save private On Point News drafts. Never publishes."""
import hashlib, html, json, os, re, sys, time
from html.parser import HTMLParser
from urllib.parse import urlencode, urlparse
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError
import xml.etree.ElementTree as ET

SUPABASE_URL = os.environ["SUPABASE_URL"].rstrip("/")
SUPABASE_KEY = os.environ["SUPABASE_SERVICE_ROLE_KEY"]
OPENROUTER_KEY = os.environ["OPENROUTER_API_KEY"]
AUTHOR_ID = os.environ["NEWS_AUTHOR_ID"]

CATEGORIES = [
    (1, "World", "diplomacy OR conflict OR international relations OR world news"),
    (2, "US", '"United States" OR Congress OR White House OR Supreme Court'),
    (3, "Politics", "election OR parliament OR government OR legislation"),
    (4, "Business", "business OR company OR earnings OR economy OR trade"),
    (5, "Technology", "technology OR artificial intelligence OR cybersecurity OR chips"),
    (6, "Health", "health OR medicine OR disease OR public health OR medical research"),
    (7, "Sports", "sports OR football OR basketball OR baseball OR soccer"),
    (8, "Entertainment", "entertainment OR film OR music OR television OR celebrity"),
    (9, "Lifestyle", "travel OR food OR consumer OR lifestyle OR culture"),
    (10, "Education", "education OR schools OR universities OR students"),
]

def clean_text(value):
    value = html.unescape(re.sub(r"<[^>]+>", " ", str(value or "")))
    return re.sub(r"\s+", " ", value).strip()

class PageParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.title, self.description, self.paragraphs = [], "", []
        self._in_title = self._in_p = self._in_jsonld = False
        self._p_parts, self._jsonld_parts, self.jsonld = [], [], []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "title": self._in_title = True
        if tag == "p": self._in_p, self._p_parts = True, []
        if tag == "meta":
            key = (attrs.get("name") or attrs.get("property") or "").lower()
            if key in ("description", "og:description", "twitter:description") and not self.description:
                self.description = attrs.get("content", "")
        if tag == "script" and attrs.get("type", "").lower() == "application/ld+json":
            self._in_jsonld, self._jsonld_parts = True, []

    def handle_endtag(self, tag):
        if tag == "title": self._in_title = False
        if tag == "p" and self._in_p:
            text = clean_text(" ".join(self._p_parts))
            if len(text) > 35: self.paragraphs.append(text)
            self._in_p = False
        if tag == "script" and self._in_jsonld:
            try:
                raw = "".join(self._jsonld_parts)
                if raw.strip(): self.jsonld.append(json.loads(raw))
            except Exception: pass
            self._in_jsonld = False

    def handle_data(self, data):
        if self._in_title: self.title.append(data)
        if self._in_p: self._p_parts.append(data)
        if self._in_jsonld: self._jsonld_parts.append(data)

def find_article_text(obj):
    found = []
    if isinstance(obj, dict):
        for key in ("articleBody", "description", "headline"):
            val = obj.get(key)
            if isinstance(val, str) and len(val) > 80: found.append(val)
        for value in obj.values(): found.extend(find_article_text(value))
    elif isinstance(obj, list):
        for value in obj: found.extend(find_article_text(value))
    return found

def http_json(url, headers=None, data=None, method=None, timeout=30):
    body = json.dumps(data).encode("utf-8") if data is not None else None
    req = Request(url, data=body, headers=headers or {}, method=method)
    with urlopen(req, timeout=timeout) as response:
        return json.loads(response.read().decode("utf-8"))

def fetch_page(url):
    try:
        req = Request(url, headers={"User-Agent": "OnPointNewsResearchBot/1.0 (+https://on-point-news-7lei.vercel.app)"})
        with urlopen(req, timeout=12) as response:
            final_url, raw = response.geturl(), response.read(900_000)
            charset = response.headers.get_content_charset() or "utf-8"
        parser = PageParser()
        parser.feed(raw.decode(charset, errors="replace"))
        parts = [parser.description]
        for obj in parser.jsonld: parts.extend(find_article_text(obj))
        parts.extend(parser.paragraphs)
        domain = (urlparse(final_url).hostname or "").lower().removeprefix("www.")
        # Google News links must resolve to the original publisher, not a Google-hosted page.
        if not domain or domain == "google.com" or domain.endswith(".google.com"):
            return None
        return {"url": final_url, "domain": domain, "title": clean_text(" ".join(parser.title)), "summary": clean_text(" ".join(parts))[:5000]}
    except HTTPError as exc:
        print(f"Publisher fetch HTTP {exc.code}: {urlparse(url).hostname or 'unknown host'}")
        return None
    except URLError as exc:
        print(f"Publisher fetch connection error: {urlparse(url).hostname or 'unknown host'} ({exc.reason})")
        return None
    except Exception as exc:
        print(f"Publisher fetch error: {urlparse(url).hostname or 'unknown host'} ({type(exc).__name__})")
        return None

def fetch_candidates():
    """Use Bing News RSS for free discovery, then fetch original publisher pages."""
    candidates, seen = [], set()
    for category_id, category_name, query in CATEGORIES:
        params = urlencode({
            "q": f"{query} freshness:Day",
            "format": "rss",
        })
        feed_url = "https://www.bing.com/news/search?" + params
        try:
            req = Request(feed_url, headers={"User-Agent": "Mozilla/5.0 (compatible; OnPointNewsResearchBot/1.0)"})
            with urlopen(req, timeout=25) as response:
                feed_bytes = response.read(1_500_000)
            content_type = response.headers.get("Content-Type", "unknown")
            root = ET.fromstring(feed_bytes)
        except HTTPError as exc:
            print(f"Bing News RSS failed for {category_name}: HTTP {exc.code}")
            continue
        except URLError as exc:
            print(f"Bing News RSS connection failed for {category_name}: {exc.reason}")
            continue
        except Exception as exc:
            preview = feed_bytes[:180].decode("utf-8", errors="replace") if "feed_bytes" in locals() else ""
            print(f"Bing News RSS failed for {category_name}: {type(exc).__name__}; response preview={clean_text(preview)[:120]}")
            continue

        # Accept standard RSS item elements and Atom entry elements, including namespaced feeds.
        feed_items = [node for node in root.iter() if node.tag.split("}")[-1].lower() in ("item", "entry")]
        if not feed_items:
            print(f"Bing feed diagnostic {category_name}: root={root.tag}, content-type={content_type}, bytes={len(feed_bytes)}, items=0, preview={clean_text(feed_bytes[:220].decode('utf-8', errors='replace'))[:160]}")
        else:
            print(f"Bing feed diagnostic {category_name}: root={root.tag}, content-type={content_type}, items={len(feed_items)}")

        accepted = attempted = rejected_short = rejected_fetch = 0
        for item in feed_items:
            fields = {node.tag.split("}")[-1].lower(): node for node in list(item)}
            link_node = fields.get("link")
            link = ((link_node.attrib.get("href", "") if link_node is not None else "") or (link_node.text if link_node is not None else "") or "").strip()
            rss_title = clean_text(fields.get("title").text if fields.get("title") is not None else "")
            published_node = fields.get("pubdate") or fields.get("published") or fields.get("updated")
            published = clean_text(published_node.text if published_node is not None else "")
            if not link.startswith("https://") or link in seen:
                continue
            seen.add(link)
            attempted += 1
            page = fetch_page(link)
            time.sleep(0.25)
            if not page:
                rejected_fetch += 1
                continue
            if len(page["summary"]) < 100:
                rejected_short += 1
                continue
            candidates.append({
                "category_id": category_id,
                "category": category_name,
                "title": clean_text(page["title"] or rss_title)[:240],
                "publisher": page["domain"],
                "domain": page["domain"],
                "url": page["url"],
                "published_at": published,
                "evidence_excerpt": page["summary"][:1800],
            })
            accepted += 1
            if accepted >= 2:
                break
        print(
            f"Bing News RSS: {category_name}: {accepted} usable page(s) from "
            f"{attempted} attempted; fetch failures={rejected_fetch}, "
            f"short excerpts={rejected_short}."
        )
    return candidates

def supabase_request(path, method="GET", payload=None, prefer=None):
    headers = {"apikey": SUPABASE_KEY, "Authorization": "Bearer " + SUPABASE_KEY, "Content-Type": "application/json"}
    if prefer: headers["Prefer"] = prefer
    body = json.dumps(payload).encode("utf-8") if payload is not None else None
    req = Request(SUPABASE_URL + "/rest/v1/" + path, data=body, headers=headers, method=method)
    with urlopen(req, timeout=30) as response:
        raw = response.read()
        return json.loads(raw.decode("utf-8")) if raw else None

def call_ai(candidates):
    prompt = {
        "task": "Prepare at most three original news drafts for a human editor.",
        "rules": [
            "Use only facts clearly supported by supplied article excerpts. Never invent names, dates, numbers, quotes, motives, outcomes, or context.",
            "Only use stories supported by at least two genuinely independent publisher domains. Do not count duplicate syndications or near-identical wire copies as independent corroboration.",
            "Omit stories with thin, conflicting, stale, or unclear evidence. Fewer drafts are better than weak drafts.",
            "Attribute disputed, preliminary, or allegation-based claims. Never state allegations as established facts.",
            "Write neutral original reporting in clear American English. Do not copy source phrasing or reproduce long quotations.",
            "No opinion pieces, financial advice, medical advice, or predictions. Be especially cautious with health and finance topics.",
            "Do not claim independent verification unless evidence supports it. Do not invent sources or URLs.",
            "Write 300 to 500 words per story, with a clear lead and short paragraphs. Omit stories whose evidence cannot support that length.",
        ],
        "output_format": {"stories": [{
            "headline": "string", "subtitle": "string", "category_id": "integer 1-10",
            "body": "string with paragraph breaks", "seo_title": "string",
            "seo_description": "string", "source_indices": ["integer indexes into candidates; at least two distinct domains"]
        }]},
        "candidates": candidates,
    }
    payload = {"model": "openrouter/free", "temperature": 0.15, "max_tokens": 5500, "messages": [
        {"role": "system", "content": "You are a cautious newsroom editor. Return only valid JSON, with no markdown or commentary."},
        {"role": "user", "content": json.dumps(prompt, ensure_ascii=False)},
    ]}
    result = http_json("https://openrouter.ai/api/v1/chat/completions", headers={
        "Authorization": "Bearer " + OPENROUTER_KEY, "Content-Type": "application/json",
        "HTTP-Referer": "https://on-point-news-7lei.vercel.app", "X-Title": "On Point News Research",
    }, data=payload, method="POST", timeout=120)
    text = result["choices"][0]["message"]["content"].strip()
    fence = chr(96) * 3
    text = re.sub(r"^" + re.escape(fence) + r"(?:json)?\s*|\s*" + re.escape(fence) + r"$", "", text, flags=re.I)
    start, end = text.find("{"), text.rfind("}")
    if start < 0 or end <= start: raise ValueError("AI did not return a JSON object.")
    return json.loads(text[start:end + 1])

def slugify(value):
    base = re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")[:65].strip("-")
    return (base or "news-story") + "-" + hashlib.sha256(value.encode("utf-8")).hexdigest()[:7]

def save_drafts(stories, candidates):
    existing = supabase_request("articles?select=headline&limit=500") or []
    existing_titles = {re.sub(r"[^a-z0-9]+", " ", (x.get("headline") or "").lower()).strip() for x in existing}
    saved = 0
    for story in stories[:3]:
        try:
            headline = clean_text(story.get("headline", ""))[:220]
            body = str(story.get("body", "")).strip()
            category_id = int(story.get("category_id", 0))
            if category_id not in {x[0] for x in CATEGORIES}: continue
            normalized = re.sub(r"[^a-z0-9]+", " ", headline.lower()).strip()
            if not headline or normalized in existing_titles or len(body.split()) < 250: continue
            valid = []
            for index in story.get("source_indices", []):
                try: candidate = candidates[int(index)]
                except (ValueError, TypeError, IndexError): continue
                if candidate["url"].startswith("https://") and candidate not in valid: valid.append(candidate)
            if len({x["domain"] for x in valid}) < 2:
                print(f"Skipped draft without two independent domains: {headline[:80]}")
                continue
            article = {
                "headline": headline, "subtitle": clean_text(story.get("subtitle", ""))[:300] or None,
                "body": body, "category_id": category_id, "author_id": AUTHOR_ID,
                "slug": slugify(headline), "status": "draft",
                "seo_title": clean_text(story.get("seo_title", ""))[:70] or headline[:70],
                "seo_description": clean_text(story.get("seo_description", ""))[:180] or None,
            }
            created = supabase_request("articles", method="POST", payload=article, prefer="return=representation")
            article_id = created[0]["id"]
            source_rows = [{"article_id": article_id, "name": x["publisher"], "url": x["url"],
                "internal_note": "Automated research source; source page was fetched for this draft."} for x in valid]
            try:
                supabase_request("sources", method="POST", payload=source_rows, prefer="return=minimal")
            except Exception:
                supabase_request(f"articles?id=eq.{article_id}", method="DELETE")
                raise
            existing_titles.add(normalized)
            saved += 1
            print(f"Saved private draft: {headline}")
        except Exception as exc:
            print(f"Skipped one AI result after validation/save error: {type(exc).__name__}: {exc}")
    return saved

def main():
    if not all((SUPABASE_URL, SUPABASE_KEY, OPENROUTER_KEY, AUTHOR_ID)):
        raise RuntimeError("Required workflow secrets are missing.")
    print("Starting 12-hour On Point News research run.")
    candidates = fetch_candidates()
    print(f"Fetched {len(candidates)} source pages with usable excerpts.")
    if len(candidates) < 4:
        print("Not enough source evidence for a responsible AI draft. Nothing saved.")
        return
    result = call_ai(candidates)
    saved = save_drafts(result.get("stories", []) if isinstance(result, dict) else [], candidates)
    print(f"Research run complete. Saved {saved} private draft(s); nothing was published.")

if __name__ == "__main__":
    try: main()
    except Exception as exc:
        print(f"Research run failed: {type(exc).__name__}: {exc}")
        sys.exit(1)
