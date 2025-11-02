/*
  Alternative migration using GraphQL API to read `service` items, then CMA to create `codex_model` items.
  Uses DATOCMS_CDA_TOKEN (GraphQL Content Delivery) for reads, and DATOCMS_API_TOKEN for writes.
*/

const GQL_URL = 'https://graphql.datocms.com/';
const SITE_API = 'https://site-api.datocms.com';
const env = process.env.DATOCMS_ENVIRONMENT || 'codextest';
const cdaToken = process.env.DATOCMS_CDA_TOKEN || process.env.DATOCMS_API_TOKEN;
const cmaToken = process.env.DATOCMS_API_TOKEN;
if (!cdaToken || !cmaToken) { console.error('Missing DATOCMS_CDA_TOKEN or DATOCMS_API_TOKEN'); process.exit(1); }

async function gql(query, variables) {
  const res = await fetch(GQL_URL, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${cdaToken}`,
      'content-type': 'application/json',
      'x-environment': env,
    },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  if (!res.ok || json.errors) {
    throw new Error(`GraphQL error: ${res.status} ${res.statusText} - ${JSON.stringify(json.errors || json)}`);
  }
  return json.data;
}

async function cma(method, path, body) {
  const res = await fetch(`${SITE_API}${path}`, {
    method,
    headers: {
      authorization: `Bearer ${cmaToken}`,
      accept: 'application/json',
      'content-type': 'application/json',
      'x-environment': env,
      'x-api-version': '3',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  const json = text ? JSON.parse(text) : null;
  if (!res.ok) throw new Error(`${method} ${path} failed: ${res.status} ${res.statusText} - ${text}`);
  return json;
}

function toDast(text) {
  const t = (text || '').trim();
  if (!t) return null;
  return {
    schema: 'dast',
    document: {
      type: 'root',
      children: [
        { type: 'paragraph', children: [{ type: 'span', marks: [], value: t }] },
      ],
    },
  };
}

(async () => {
  // Fetch model ID for codex_model to create records
  const it = await cma('GET', '/item-types');
  const codex = (it.data || []).find((m) => m.attributes?.api_key === 'codex_model');
  if (!codex) throw new Error('codex_model not found');

  // Fetch services via GraphQL all locales
  let after = null;
  let created = 0;
  let skipped = 0;
  const seen = new Set();
  const query = `
    query Services($first: IntType!, $skip: IntType) {
      allServices(first: $first, skip: $skip) {
        id
        name
        description_en: description(locale: en)
        description_it: description(locale: it)
      }
      _allServicesMeta { count }
    }
  `;
  let skip = 0;
  const first = 50;
  for (;;) {
    const data = await gql(query, { first, skip });
    const nodes = data.allServices || [];
    for (const node of nodes) {
      const title = (node.name || `Service ${node.id}`).trim();
      if (seen.has(title)) { skipped++; continue; }
      seen.add(title);
      // try to pick en then it
      let desc = '';
      if (node.description && typeof node.description === 'object') {
        desc = node.description.en || node.description.it || '';
      } else if (typeof node.description === 'string') {
        desc = node.description;
      }
      const dast = toDast(desc);
      const body = {
        data: {
          type: 'item',
          attributes: { title, content: dast },
          relationships: { item_type: { data: { type: 'item_type', id: codex.id } } },
        },
      };
      await cma('POST', '/items', body);
      created++;
      console.log(`Created: ${title}`);
    }
    skip += nodes.length;
    if (nodes.length < first) break;
  }
  console.log(JSON.stringify({ created, skipped }, null, 2));
})().catch((e) => { console.error(e?.message || e); process.exit(1); });
