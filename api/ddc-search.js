// Vercel Serverless Function：即時代理檢索《法鼓全集 2020 紀念版》（零外部相依套件）

function decodeHtml(str) {
  return String(str || '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)));
}

function stripTags(str) {
  return decodeHtml(String(str || '').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
}

function cleanQuery(raw) {
  const cleaned = String(raw || '')
    .replace(
      /什麼是|甚麼是|請問|法鼓山的|法鼓山|聖嚴法師在|聖嚴法師|的故事|怎麼辦|怎麼樣|怎麼|如何|為什麼|為何|可以嗎|嗎|呢|的|[？?！!。，,\s、：「」『』（）()]/g,
      ' '
    )
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || String(raw || '').trim();
}

async function queryDdc(term) {
  const enc = encodeURIComponent(term);
  const searchUrl = `https://ddc.shengyen.org/search.php?q=${enc}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  let html = '';
  try {
    const resp = await fetch(searchUrl, {
      signal: controller.signal,
      headers: { 'User-Agent': 'FagushanZenTour/1.0' }
    });
    html = await resp.text();
  } finally {
    clearTimeout(timer);
  }

  const hitsMatch = html.match(/有\s*(\d+)\s*篇符合/);
  const totalHits = hitsMatch ? Number(hitsMatch[1]) : 0;

  const results = [];
  const listIdx = html.indexOf('id="card-result-list"');
  if (listIdx > 0) {
    const sub = html.slice(listIdx);
    const chunks = sub.split('<div class="card">').slice(1);
    for (const chunk of chunks) {
      if (results.length >= 3) break;
      const linkMatch = chunk.match(/<a[^>]+class="card-link"[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/);
      if (!linkMatch) continue;

      const relHref = linkMatch[1].replace(/^\.\//, '');
      const linkInner = linkMatch[2];
      const bookMatch = linkInner.match(/<span class="book-title">([\s\S]*?)<\/span>/);
      const book = bookMatch ? stripTags(bookMatch[1]) : '法鼓全集';
      const chapter = stripTags(linkInner.replace(/<span class="book-title">[\s\S]*?<\/span>/, ''));

      const snippets = [];
      const liRegex = /<li class="list-item">([\s\S]*?)<\/li>/g;
      let liMatch;
      while ((liMatch = liRegex.exec(chunk)) !== null && snippets.length < 2) {
        const cleanedLi = liMatch[1].replace(/<span[^>]+back-reader-btn[^>]*>[\s\S]*?<\/span>/, '');
        let txt = stripTags(cleanedLi);
        if (txt.length > 160) txt = `${txt.slice(0, 160)}⋯`;
        if (txt) snippets.push(txt);
      }

      results.push({
        book,
        chapter,
        url: `https://ddc.shengyen.org/${relHref}`,
        snippets
      });
    }
  }

  return {
    usedQuery: term,
    totalHits,
    searchUrl,
    results
  };
}

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');

  try {
    const rawQ = String((req.query && req.query.q) || '').trim();
    if (!rawQ) {
      res.status(200).json({
        ok: true,
        usedQuery: '',
        totalHits: 0,
        searchUrl: 'https://ddc.shengyen.org/',
        results: []
      });
      return;
    }

    const cleaned = cleanQuery(rawQ);
    const candidates = [cleaned];
    const parts = cleaned.split(/\s+/).filter((p) => p.length >= 2);
    if (parts.length > 1) {
      candidates.push(...parts.sort((a, b) => b.length - a.length));
    }
    if (cleaned.length > 4 && parts.length === 1) {
      candidates.push(cleaned.slice(0, 4), cleaned.slice(-4));
    }

    const uniqueCandidates = Array.from(new Set(candidates));
    let payload = null;
    for (const cand of uniqueCandidates) {
      const result = await queryDdc(cand);
      payload = result;
      if (result.results.length > 0) break;
    }

    res.status(200).json({
      ok: true,
      ...(payload || {
        usedQuery: rawQ,
        totalHits: 0,
        searchUrl: 'https://ddc.shengyen.org/',
        results: []
      })
    });
  } catch (err) {
    res.status(500).json({
      ok: false,
      results: []
    });
  }
};
