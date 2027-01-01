const siteUrl = "https://on-point-news-7lei.vercel.app";
const indexNowKey = "6f3a9d2c8b1e4f7a9c5d2e8b1a6f4c3d";

export async function submitIndexNowUrls(urls: string[]) {
  const allowedHost = new URL(siteUrl).host;
  const urlList = [...new Set(urls)].filter((value) => {
    try {
      const url = new URL(value);
      return url.protocol === "https:" && url.host === allowedHost;
    } catch {
      return false;
    }
  }).slice(0, 10000);

  if (urlList.length === 0) return;

  try {
    const response = await fetch("https://api.indexnow.org/IndexNow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        host: allowedHost,
        key: indexNowKey,
        keyLocation: `${siteUrl}/on-point-news-indexnow-key.txt`,
        urlList,
      }),
      cache: "no-store",
    });

    if (!response.ok) {
      console.warn("IndexNow submission was not accepted:", response.status);
    }
  } catch (error) {
    // IndexNow is a discovery signal; it must never block an editorial save or publication.
    console.warn("IndexNow submission failed:", error);
  }
}
