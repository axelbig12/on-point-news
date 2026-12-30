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

# Direct publisher feeds; no news aggregator or paid discovery API is required.
PUBLISHER_FEEDS = {
    "World": [
        ("BBC News", "https://feeds.bbci.co.uk/news/world/rss.xml"),
        ("The Guardian", "https://www.theguardian.com/world/rss"),
        ("NPR", "https://feeds.npr.org/1004/rss.xml"),
    ],
    "US": [
        ("BBC News", "https://feeds.bbci.co.uk/news/world/us_and_canada/rss.xml"),
        ("The Guardian", "https://www.theguardian.com/us-news/rss"),
        ("NPR", "https://feeds.npr.org/1001/rss.xml"),
    ],
    "Politics": [
        ("BBC News", "https://feeds.bbci.co.uk/news/politics/rss.xml"),
        ("The Guardian", "https://www.theguardian.com/politics/rss"),
        ("NPR", "https://feeds.npr.org/1006/rss.xml"),
    ],
    "Business": [
        ("BBC News", "https://feeds.bbci.co.uk/news/business/rss.xml"),
        ("The Guardian", "https://www.theguardian.com/business/rss"),
        ("NPR", "https://feeds.npr.org/1006/rss.xml"),
    ],
    "Technology": [
        ("BBC News", "https://feeds.bbci.co.uk/news/technology/rss.xml"),
        ("The Guardian", "https://www.theguardian.com/technology/rss"),
        ("NPR", "https://feeds.npr.org/1019/rss.xml"),
    ],
    "Health": [
        ("BBC News", "https://feeds.bbci.co.uk/news/health/rss.xml"),
        ("The Guardian", "https://www.theguardian.com/society/health/rss"),
        ("NPR", "https://feeds.npr.org/1128/rss.xml"),
    ],
    "Sports": [
        ("BBC Sport", "https://feeds.bbci.co.uk/sport/rss.xml"),
        ("The Guardian", "https://www.theguardian.com/sport/rss"),
        ("ESPN", "https://www.espn.com/espn/rss/news"),
    ],
    "Entertainment": [
        ("BBC News", "https://feeds.bbci.co.uk/news/entertainment_and_arts/rss.xml"),
        ("The Guardian", "https://www.theguardian.com/culture/rss"),
        ("NPR", "https://feeds.npr.org/1008/rss.xml"),
    ],
    "Lifestyle": [
        ("The Guardian", "https://www.theguardian.com/lifeandstyle/rss"),
        ("BBC News", "https://feeds.bbci.co.uk/news/magazine/rss.xml"),
        ("NPR", "https://feeds.npr.org/1057/rss.xml"),
    ],
    "Education": [
        ("BBC News", "https://feeds.bbci.co.uk/news/education/rss.xml"),
        ("The Guardian", "https://www.theguardian.com/education/rss"),
        ("NPR", "https://feeds.npr.org/1016/rss.xml"),
    ],
}

def xml_child_text(item, names):
    for node in list(item):
        if node.tag.split("}")[-1].lower() in names and node.text:
            return clean_text(node.text)
    return ""

def fetch_candidates():
    """Discover stories from direct publisher RSS feeds and retain publisher-provided evidence."""
    candidates, seen_urls = [], set()
    for category_id, category_name, _query in CATEGORIES:
        accepted, feed_errors, short_items = 0, 0, 0
        domains_seen = set()
        for publisher, feed_url in PUBLISHER_FEEDS.get(category_name, []):
            try:
                req = Request(feed_url, headers={"User-Agent": "Mozilla/5.0 (compatible; OnPointNewsResearchBot/1.0)", "Accept": "application/rss+xml, application/atom+xml, application/xml, text/xml"})
                with urlopen(req, timeout=20) as response:
                    feed_bytes = response.read(1_500_000)
                    content_type = response.headers.get("Content-Type", "unknown")
                root = ET.fromstring(feed_bytes)
                items = [node for node in root.iter() if node.tag.split("}")[-1].lower() in ("item", "entry")]
                print(f"Publisher feed {category_name}/{publisher}: {len(items)} item(s), {content_type}.")
            except Exception as exc:
                feed_errors += 1
                print(f"Publisher feed failed {category_name}/{publisher}: {type(exc).__name__}.")
                continue

            for item in items[:12]:
                link_node = next((node for node in list(item) if node.tag.split("}")[-1].lower() == "link"), None)
                link = ((link_node.attrib.get("href", "") if link_node is not None else "") or (link_node.text if link_node is not None else "") or "").strip()
                title = xml_child_text(item, {"title"})
                description = xml_child_text(item, {"description", "summary", "encoded", "content"})
                if not link.startswith("https://") or link in seen_urls:
                    continue
                domain = (urlparse(link).hostname or "").lower().removeprefix("www.")
                if not domain or domain in ("feeds.npr.org", "feeds.bbci.co.uk") or domain.endswith(".google.com"):
                    continue
                if len(description) < 100:
                    short_items += 1
                    continue
                seen_urls.add(link)
                page = fetch_page(link)
                time.sleep(0.2)
                page_text = page["summary"] if page and len(page["summary"]) >= 100 else description
                final_url = page["url"] if page else link
                final_domain = (urlparse(final_url).hostname or domain).lower().removeprefix("www.")
                if final_domain in domains_seen:
                    continue
                candidates.append({
                    "category_id": category_id,
                    "category": category_name,
                    "title": clean_text((page["title"] if page else "") or title)[:240],
                    "publisher": publisher,
                    "domain": final_domain,
                    "url": final_url,
                    "published_at": xml_child_text(item, {"pubdate", "published", "updated", "date"}),
                    "evidence_excerpt": page_text[:1800],
                })
                domains_seen.add(final_domain)
                accepted += 1
                if accepted >= 3:
                    break
            if accepted >= 3:
                break
        print(f"Direct publisher RSS {category_name}: {accepted} usable source(s); feed errors={feed_errors}, short items={short_items}.")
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
    # Keep each free-model request deliberately small. A single concise draft
    # is more reliable than asking a free model to write several long articles.
    compact_candidates = [
        {**item, "evidence_excerpt": item.get("evidence_excerpt", "")[:900]}
        for item in candidates[:18]
    ]
    prompt = {
        "task": "Prepare at most one original news draft for a human editor.",
        "rules": [
            "Use only facts clearly supported by supplied article excerpts. Never invent names, dates, numbers, quotes, motives, outcomes, or context.",
            "Only use a story supported by at least two genuinely independent publisher domains. Do not count duplicate syndications or near-identical wire copies as independent corroboration.",
            "Omit stories with thin, conflicting, stale, or unclear evidence. Returning zero stories is acceptable.",
            "Attribute disputed, preliminary, or allegation-based claims. Never state allegations as established facts.",
            "Write neutral original reporting in clear American English. Do not copy source phrasing or reproduce long quotations.",
            "No opinion pieces, financial advice, medical advice, or predictions. Be especially cautious with health and finance topics.",
            "Do not claim independent verification unless evidence supports it. Do not invent sources or URLs.",
            "Write one concise article of 200 to 300 words, with a clear lead and short paragraphs.",
        ],
        "output_format": {"stories": [{
            "headline": "string", "subtitle": "string", "category_id": "integer 1-10",
            "body": "string with paragraph breaks", "seo_title": "string",
            "seo_description": "string", "source_indices": ["integer indexes into candidates; at least two distinct domains"]
        }]},
        "candidates": compact_candidates,
    }
    payload = {"model": "openrouter/free", "temperature": 0.15, "max_tokens": 1800, "messages": [
        {"role": "system", "content": "You are a cautious newsroom editor. Return only valid JSON, with no markdown or commentary."},
        {"role": "user", "content": json.dumps(prompt, ensure_ascii=False)},
    ]}
    try:
        result = http_json("https://openrouter.ai/api/v1/chat/completions", headers={
            "Authorization": "Bearer " + OPENROUTER_KEY, "Content-Type": "application/json",
            "HTTP-Referer": "https://on-point-news-7lei.vercel.app", "X-Title": "On Point News Research",
        }, data=payload, method="POST", timeout=120)
    except HTTPError as exc:
        # Report the provider's safe error message so authentication, quota, and
        # model-access problems can be distinguished without exposing secrets.
        raw_error = exc.read().decode("utf-8", errors="replace")
        try:
            parsed_error = json.loads(raw_error)
            detail = parsed_error.get("error", {}).get("message") or parsed_error.get("message") or "No provider message returned."
            error_code = parsed_error.get("error", {}).get("code")
        except Exception:
            detail, error_code = "Provider returned a non-JSON error response.", None
        detail = str(detail).replace(OPENROUTER_KEY, "[REDACTED]")[:700]
        print(f"OpenRouter request rejected: HTTP {exc.code}; code={error_code}; message={detail}")
        request_id = exc.headers.get("X-Request-Id") or exc.headers.get("x-openrouter-request-id")
        if request_id:
            print(f"OpenRouter request ID: {request_id}")
        raise RuntimeError(f"OpenRouter API request failed with HTTP {exc.code}. See the diagnostic message above.") from None
    choices = result.get("choices") or []
    if not choices:
        raise ValueError("OpenRouter returned no choices.")
    message = choices[0].get("message") or {}
    content = message.get("content")
    if isinstance(content, list):
        content = "".join(
            part.get("text", "") for part in content
            if isinstance(part, dict) and isinstance(part.get("text"), str)
        )
    if not isinstance(content, str) or not content.strip():
        finish_reason = choices[0].get("finish_reason")
        refusal = message.get("refusal")
        print(f"OpenRouter returned empty/non-text content; finish_reason={finish_reason}; refusal={str(refusal)[:300] if refusal else 'none'}.")
        raise ValueError("OpenRouter returned no usable text content.")
    text = content.strip()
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
            if not headline or normalized in existing_titles or len(body.split()) < 180: continue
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
