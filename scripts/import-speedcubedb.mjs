#!/usr/bin/env node
import fs from "node:fs/promises";
import path from "node:path";

const BASE_URL = "https://speedcubedb.com";
const OUT_DIR = path.resolve("public/data/speedcubedb");
const MODELS = [
  { id: "3x3", label: "3×3×3" },
  { id: "2x2", label: "2×2×2" },
  { id: "4x4", label: "4×4×4" },
  { id: "5x5", label: "5×5×5" },
  { id: "Megaminx", label: "Megaminx" },
  { id: "Pyraminx", label: "Pyraminx" },
  { id: "Skewb", label: "Skewb" },
  { id: "SQ1", label: "Square-1" },
];

const USER_AGENT =
  "CFOP-Sub5-Lab-CatalogImporter/1.0 (+https://github.com/cfop-sub5-lab)";
const CONCURRENCY = 3;
const BATCH_DELAY_MS = 120;

const htmlCache = new Map();

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function decodeHtml(str) {
  if (!str) return "";
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(Number(d)));
}

function stripTags(html) {
  return decodeHtml(html.replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function slugify(str) {
  return (
    str
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "") || "case"
  );
}

function parseAttrs(tag) {
  const attrs = {};
  const re = /([a-zA-Z0-9_-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  let m;
  while ((m = re.exec(tag)) !== null) {
    attrs[m[1].toLowerCase()] = decodeHtml(m[2] ?? m[3] ?? "");
  }
  return attrs;
}

async function fetchHtml(relPath) {
  const cleanRel = relPath.replace(/^\/+/, "");
  if (htmlCache.has(cleanRel)) {
    return htmlCache.get(cleanRel);
  }
  const url = `${BASE_URL}/${encodeURI(decodeURI(cleanRel))}`;
  let lastErr = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": USER_AGENT, Accept: "text/html" },
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} for ${url}`);
      }
      const text = await res.text();
      if (
        text.includes("cf-turnstile") ||
        text.includes("Just a moment...") ||
        res.status === 403
      ) {
        throw new Error(`Anti-bot challenge detected on ${url}`);
      }
      htmlCache.set(cleanRel, text);
      return text;
    } catch (err) {
      lastErr = err;
      await sleep(400 * attempt);
    }
  }
  throw lastErr;
}

async function runPool(items, worker, concurrency = CONCURRENCY) {
  const results = new Array(items.length);
  let cursor = 0;
  async function runner() {
    while (cursor < items.length) {
      const idx = cursor++;
      results[idx] = await worker(items[idx], idx);
      if (BATCH_DELAY_MS > 0) await sleep(BATCH_DELAY_MS);
    }
  }
  const workers = Array.from(
    { length: Math.min(concurrency, items.length) },
    () => runner()
  );
  await Promise.all(workers);
  return results;
}

function extractSetLinksFromModelPage(html, modelId) {
  // Prefer links inside <div id="search-result"> if present, else whole body
  const srIdx = html.indexOf('id="search-result"');
  const scope = srIdx >= 0 ? html.slice(srIdx) : html;
  const escapedModel = modelId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(
    `<a[^>]+href=["']/?a/${escapedModel}/([^"'#?/]+)["'][^>]*>([\\s\\S]*?)</a>`,
    "gi"
  );
  const seen = new Map();
  let m;
  while ((m = re.exec(scope)) !== null) {
    const setId = decodeURIComponent(m[1]).trim();
    if (!setId) continue;
    const rawBody = m[2];
    const attrs = parseAttrs(m[0]);
    const labelText = stripTags(
      rawBody.replace(/<div class="tree-progress"[\s\S]*?<\/div>/gi, "")
    );
    const label = labelText || attrs["data-search"] || setId;
    if (!seen.has(setId)) {
      seen.set(setId, { id: setId, label });
    }
  }
  return Array.from(seen.values());
}

function extractHubSublinks(html, modelId, parentSetId) {
  const srIdx = html.indexOf('id="search-result"');
  const scope = srIdx >= 0 ? html.slice(srIdx) : html;
  const escapedModel = modelId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(
    `<a[^>]+href=["']/?a/${escapedModel}/([^"'#?/]+)["'][^>]*>([\\s\\S]*?)</a>`,
    "gi"
  );
  const seen = new Map();
  let m;
  while ((m = re.exec(scope)) !== null) {
    const childId = decodeURIComponent(m[1]).trim();
    if (!childId || childId === parentSetId) continue;
    const attrs = parseAttrs(m[0]);
    const bodyText = stripTags(
      m[2].replace(/<div class="tree-progress"[\s\S]*?<\/div>/gi, "")
    );
    const label = bodyText || attrs["data-search"] || childId;
    if (!seen.has(childId)) {
      seen.set(childId, { id: childId, label });
    }
  }
  return Array.from(seen.values());
}

function extractVisualFromBlock(block, modelId) {
  const jcubeMatch = block.match(/<div[^>]*class="[^"]*\bjcube\b[^"]*"[^>]*>/i);
  if (jcubeMatch) {
    const a = parseAttrs(jcubeMatch[0]);
    return {
      kind: "jcube",
      rank: Number(a["data-rank"]) || (modelId === "2x2" ? 2 : modelId === "4x4" ? 4 : modelId === "5x5" ? 5 : 3),
      us: a["data-us"] || "",
      ub: a["data-ub"] || "",
      uf: a["data-uf"] || "",
      ul: a["data-ul"] || "",
      ur: a["data-ur"] || "",
    };
  }
  const icubeMatch = block.match(/<div[^>]*class="[^"]*\bicube\b[^"]*"[^>]*>/i);
  if (icubeMatch) {
    const a = parseAttrs(icubeMatch[0]);
    return {
      kind: "icube",
      rank: Number(a["data-rank"]) || 3,
      fl: a["data-fl"] || "",
    };
  }
  const sqcubeMatch = block.match(/<div[^>]*class="[^"]*\bsqcube\b[^"]*"[^>]*>/i);
  if (sqcubeMatch) {
    const a = parseAttrs(sqcubeMatch[0]);
    return {
      kind: "sqcube",
      display: a["data-display"] || "2",
      tr: a["data-tr"] || "",
      br: a["data-br"] || "",
      t: a["data-t"] || "",
      b: a["data-b"] || "",
    };
  }
  const pcubeMatch = block.match(/<div[^>]*class="[^"]*\bpcube\b[^"]*"[^>]*>/i);
  if (pcubeMatch) {
    const a = parseAttrs(pcubeMatch[0]);
    return {
      kind: "pcube",
      display: a["data-display"] || "Pyra",
      alg: a["data-alg"] || "",
    };
  }
  const megaImgMatch = block.match(
    /\/template\/renderers\/cache\/megacube\/\d+\/([^"'.]+)\.png/i
  );
  if (megaImgMatch && modelId === "Megaminx") {
    const raw = megaImgMatch[1];
    const [top = "", sides = ""] = raw.split("-");
    return {
      kind: "megaminx",
      top,
      sides,
    };
  }
  if (modelId === "Skewb") {
    return { kind: "skewb" };
  }
  if (modelId === "Megaminx") {
    return { kind: "megaminx", top: "yyyyyyyyyyy", sides: "lllllllllllllll" };
  }
  return { kind: "badge" };
}

function parseSingleAlgorithmBlocks(html, modelId, setId, subsetLabel, maxAlgsPerOri = 6) {
  const marker = 'class="row singlealgorithm';
  const indices = [];
  let pos = 0;
  while (true) {
    const found = html.indexOf(marker, pos);
    if (found < 0) break;
    // back up to '<div'
    const tagStart = html.lastIndexOf("<div", found);
    indices.push(tagStart >= 0 ? tagStart : found);
    pos = found + marker.length;
  }

  const parsed = [];
  for (let i = 0; i < indices.length; i++) {
    const start = indices[i];
    const end = i + 1 < indices.length ? indices[i + 1] : html.length;
    const block = html.slice(start, end);

    const openTagEnd = block.indexOf(">");
    const openTag = openTagEnd > 0 ? block.slice(0, openTagEnd + 1) : "";
    const rowAttrs = parseAttrs(openTag);

    const h2Match = block.match(/<h2[^>]*>([\s\S]*?)<\/h2>/i);
    const codeRaw =
      rowAttrs["data-alg"] ||
      (h2Match ? stripTags(h2Match[1]) : "") ||
      `Case ${i + 1}`;
    const code = codeRaw.replace(/\s+/g, " ").trim();

    let rawSubgroup = (rowAttrs["data-subgroup"] || "").trim();
    if (!rawSubgroup) {
      const catLinkMatch = block.match(/data-filter="([^"]+)"/i);
      if (catLinkMatch) rawSubgroup = decodeHtml(catLinkMatch[1]).trim();
    }
    const subgroup =
      subsetLabel && rawSubgroup && rawSubgroup.toLowerCase() !== subsetLabel.toLowerCase()
        ? `${subsetLabel} · ${rawSubgroup}`
        : rawSubgroup || subsetLabel || "Geral";

    let setup = "";
    const setupMatch = block.match(
      /<div class="setup-case[^"]*">[\s\S]*?<\/div>([\s\S]*?)<\/div>/i
    );
    if (setupMatch) {
      setup = stripTags(setupMatch[1]);
    }

    let standardAlg = "";
    const stdMatch = block.match(
      /<div class="scdb-panel[^"]*">\s*<div[^>]*>\s*Standard Alg:\s*<\/div>([\s\S]*?)<\/div>/i
    );
    if (stdMatch) {
      standardAlg = stripTags(stdMatch[1]);
    }

    // Orientation tab labels if present
    const oriLabels = new Map();
    const tabMatches = block.matchAll(
      /<a[^>]*data-ori=['"](\d+)['"][^>]*>([\s\S]*?)<\/a>/gi
    );
    for (const tm of tabMatches) {
      const lbl = stripTags(tm[2]);
      if (lbl) oriLabels.set(tm[1], lbl);
    }

    // Extract orientations and their formatted-alg items
    const orientations = [];
    const oriSplit = block.split(/<div\s+data-ori=['"](\d+)['"][^>]*>/i);
    if (oriSplit.length > 1) {
      for (let k = 1; k < oriSplit.length; k += 2) {
        const oriIdx = oriSplit[k];
        const oriBody = oriSplit[k + 1] || "";
        const algs = [];
        const seenAlg = new Set();
        const algMatches = oriBody.matchAll(
          /<div class="formatted-alg"[^>]*>([\s\S]*?)<\/div>/gi
        );
        for (const am of algMatches) {
          const algText = stripTags(am[1]);
          if (algText && !seenAlg.has(algText)) {
            seenAlg.add(algText);
            algs.push(algText);
            if (algs.length >= maxAlgsPerOri) break;
          }
        }
        if (algs.length > 0) {
          orientations.push({
            index: Number(oriIdx),
            label: oriLabels.get(oriIdx) || (oriLabels.size > 0 ? `Slot ${Number(oriIdx) + 1}` : "Padrão"),
            algs,
          });
        }
      }
    } else {
      const algs = [];
      const seenAlg = new Set();
      const algMatches = block.matchAll(
        /<div class="formatted-alg"[^>]*>([\s\S]*?)<\/div>/gi
      );
      for (const am of algMatches) {
        const algText = stripTags(am[1]);
        if (algText && !seenAlg.has(algText)) {
          seenAlg.add(algText);
          algs.push(algText);
          if (algs.length >= maxAlgsPerOri) break;
        }
      }
      if (algs.length > 0) {
        orientations.push({ index: 0, label: "Padrão", algs });
      }
    }

    if (!standardAlg && orientations[0]?.algs?.[0]) {
      standardAlg = orientations[0].algs[0];
    } else if (standardAlg && orientations.length === 0) {
      orientations.push({ index: 0, label: "Padrão", algs: [standardAlg] });
    }

    if (!standardAlg) continue;

    const visual = extractVisualFromBlock(block, modelId);

    parsed.push({
      id: `scdb:${modelId}:${setId}:${slugify(code)}`,
      code,
      model: modelId,
      setId,
      subgroup,
      setup,
      standardAlg,
      orientations,
      visual,
    });
  }
  return parsed;
}

async function importSet(modelId, setMeta) {
  const html = await fetchHtml(`a/${modelId}/${setMeta.id}`);
  const maxAlgsPerOri = setMeta.id === "1LLL" ? 4 : 6;
  let cases = parseSingleAlgorithmBlocks(html, modelId, setMeta.id, "", maxAlgsPerOri);

  if (cases.length === 0) {
    const sublinks = extractHubSublinks(html, modelId, setMeta.id);
    if (sublinks.length > 0) {
      const subResults = await runPool(sublinks, async (sub) => {
        const subHtml = await fetchHtml(`a/${modelId}/${sub.id}`);
        return parseSingleAlgorithmBlocks(
          subHtml,
          modelId,
          setMeta.id,
          sub.label,
          maxAlgsPerOri
        );
      });
      cases = subResults.flat();
    }
  }

  // Deduplicate deterministic IDs in case two sub-pages share a code
  const seenIds = new Map();
  for (const c of cases) {
    const count = seenIds.get(c.id) ?? 0;
    seenIds.set(c.id, count + 1);
    if (count > 0) {
      c.id = `${c.id}_${count + 1}`;
    }
  }

  const subgroups = Array.from(new Set(cases.map((c) => c.subgroup))).filter(Boolean);
  return {
    model: modelId,
    setId: setMeta.id,
    label: setMeta.label,
    totalCases: cases.length,
    subgroups,
    cases,
  };
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  const manifestModels = [];
  let totalSets = 0;
  let totalCases = 0;

  for (const model of MODELS) {
    console.log(`\n[Model ${model.id}] Fetching sets list...`);
    const modelHtml = await fetchHtml(`a/${model.id}`);
    const setsList = extractSetLinksFromModelPage(modelHtml, model.id);
    console.log(
      `  Found ${setsList.length} sets: ${setsList.map((s) => s.id).join(", ")}`
    );

    const modelOutDir = path.join(OUT_DIR, model.id);
    await fs.mkdir(modelOutDir, { recursive: true });

    const manifestSets = [];
    let modelCases = 0;

    for (const setMeta of setsList) {
      const setData = await importSet(model.id, setMeta);
      const outPath = path.join(modelOutDir, `${setMeta.id}.json`);
      await fs.writeFile(outPath, JSON.stringify(setData), "utf8");
      const sizeKb = (Buffer.byteLength(JSON.stringify(setData), "utf8") / 1024).toFixed(1);
      console.log(
        `    -> ${model.id}/${setMeta.id}: ${setData.totalCases} cases (${setData.subgroups.length} subgroups, ${sizeKb} KB)`
      );
      manifestSets.push({
        id: setData.setId,
        label: setData.label,
        file: `/data/speedcubedb/${model.id}/${setData.setId}.json`,
        caseCount: setData.totalCases,
        subgroups: setData.subgroups,
      });
      totalSets++;
      totalCases += setData.totalCases;
      modelCases += setData.totalCases;
    }

    manifestModels.push({
      id: model.id,
      label: model.label,
      totalCases: modelCases,
      sets: manifestSets,
    });
  }

  const manifest = {
    generatedAt: new Date().toISOString(),
    source: "https://speedcubedb.com",
    totalModels: manifestModels.length,
    totalSets,
    totalCases,
    models: manifestModels,
  };

  await fs.writeFile(
    path.join(OUT_DIR, "manifest.json"),
    JSON.stringify(manifest, null, 2),
    "utf8"
  );
  console.log(
    `\nDONE! Imported ${totalCases} cases across ${totalSets} sets and ${manifestModels.length} models.`
  );
}

main().catch((err) => {
  console.error("FATAL:", err);
  process.exit(1);
});
