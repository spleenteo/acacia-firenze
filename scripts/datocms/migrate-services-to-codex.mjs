/*
  Migrates all records from model `service` to `codex_model` in the specified DatoCMS environment.
  - Maps: service.name -> codex_model.title (string)
  - Maps: service.description -> codex_model.content (structured_text)

  Description handling:
  - If description is localized object, picks `en`, then `it`, then first non-empty value.
  - If it's HTML, it strips tags to plain text and wraps into a minimal DAST paragraph.

  Usage:
    DATOCMS_API_TOKEN=... DATOCMS_ENVIRONMENT=codextest node scripts/datocms/migrate-services-to-codex.mjs
*/

const API_BASE = 'https://site-api.datocms.com';
const token = process.env.DATOCMS_API_TOKEN;
if (!token) { console.error('Missing DATOCMS_API_TOKEN'); process.exit(1); }
const environment = process.env.DATOCMS_ENVIRONMENT || 'codextest';

async function request(method, path, body) {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      authorization: `Bearer ${token}`,
      accept: 'application/json',
      'content-type': 'application/json',
      'x-environment': environment,
      'x-api-version': '3',
      'user-agent': 'acacia-firenze/scripts:migrate-services-to-codex',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null; try { json = text ? JSON.parse(text) : null; } catch {}
  if (!res.ok) {
    const msg = json?.errors || json?.data || text;
    throw new Error(`${method} ${path} failed: ${res.status} ${res.statusText} - ${JSON.stringify(msg)}`);
  }
  return json;
}

async function findModel(apiKey) {
  const json = await request('GET', '/item-types');
  return (json?.data || []).find((it) => it?.attributes?.api_key === apiKey) || null;
}

async function listItemsByType(typeOrId, page = { offset: 0, limit: 100 }) {
  const params = new URLSearchParams();
  params.set('filter[type]', typeOrId);
  params.set('page[offset]', String(page.offset || 0));
  params.set('page[limit]', String(page.limit || 100));
  params.set('version', 'published');
  // We don't set nested here; `description` is plain text/HTML and returns as-is
  const json = await request('GET', `/items?${params.toString()}`);
  return json?.data || [];
}

function pickDescription(desc) {
  if (!desc) return '';
  if (typeof desc === 'string') return desc;
  if (typeof desc === 'object') {
    if (desc.en && desc.en.trim()) return desc.en;
    if (desc.it && desc.it.trim()) return desc.it;
    const first = Object.values(desc).find((v) => typeof v === 'string' && v.trim());
    if (first) return first;
  }
  return '';
}

function htmlToPlainText(html) {
  if (!html) return '';
  return String(html)
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<br\s*\/>/gi, '\n')
    .replace(/<\/(div|p|h[1-6]|li|ul|ol|section|article)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+$/gm, '')
    .replace(/[\t ]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function toDast(text) {
  // Minimal valid DAST document wrapping text in a paragraph with spans
  const children = text
    ? text.split(/\n+/).flatMap((line, idx, arr) => {
        const nodes = [{ type: 'span', marks: [], value: line }];
        // Separate paragraphs if multiple lines
        return [{ type: 'paragraph', children: nodes }];
      })
    : [{ type: 'paragraph', children: [{ type: 'span', marks: [], value: '' }] }];
  return { schema: 'dast', document: { type: 'root', children } };
}

async function createCodexRecord(codexModelId, { title, contentDast }) {
  const body = {
    data: {
      type: 'item',
      attributes: {
        title: title || '',
        content: contentDast || null,
      },
      relationships: {
        item_type: { data: { type: 'item_type', id: codexModelId } },
      },
    },
  };
  const res = await request('POST', '/items', body);
  return res?.data;
}

async function publishItem(itemId) {
  // Publish entire record (all locales & non-localized)
  try {
    const res = await request('POST', `/items/${itemId}/publish`);
    return res?.data;
  } catch (e) {
    // If draft/published is disabled for the model, endpoint is invalid: ignore
    if (String(e.message).includes('INVALID_ENDPOINT')) return null;
    throw e;
  }
}

async function listCodexByTitle(title, codexTypeOrId) {
  const params = new URLSearchParams();
  params.set('filter[type]', codexTypeOrId);
  params.set('filter[fields][title][eq]', title);
  params.set('page[limit]', '1');
  params.set('version', 'current');
  const json = await request('GET', `/items?${params.toString()}`);
  return (json?.data || [])[0] || null;
}

(async () => {
  const serviceModel = await findModel('service');
  const codexModel = await findModel('codex_model');
  if (!serviceModel) throw new Error('Model "service" not found');
  if (!codexModel) throw new Error('Model "codex_model" not found');

  const codexId = codexModel.id;
  
  let offset = 0;
  const limit = 100;
  let created = 0;
  let skipped = 0;

  for (;;) {
    const batch = await listItemsByType(serviceModel.id, { offset, limit });
    if (offset === 0) console.log('debug_first_batch_length', batch.length);
    if (!batch.length) break;
    for (const item of batch) {
      const name = item?.attributes?.name ?? item?.name ?? null;
      const desc = item?.attributes?.description ?? item?.description ?? null;
      const title = typeof name === 'string' && name.trim() ? name.trim() : `Service ${item.id}`;
      const existing = await listCodexByTitle(title, codexId);
      if (existing) { skipped++; continue; }
      const html = pickDescription(desc);
      const plain = htmlToPlainText(html);
      const dast = toDast(plain);
      try {
        const createdItem = await createCodexRecord(codexId, { title, contentDast: plain ? dast : null });
        if (createdItem?.id) {
          await publishItem(createdItem.id);
        }
        created++;
        console.log(`Created codex_model for service ${item.id}: ${title}`);
      } catch (err) {
        console.error('Failed creating codex_model for service', item.id, err?.message || err);
      }
    }
    offset += batch.length;
  }

  console.log(JSON.stringify({ created, skipped }, null, 2));
})().catch((e) => { console.error(e?.message || e); process.exit(1); });
