/* Lists fields for codex_model using env token */
const API_BASE = 'https://site-api.datocms.com';
const token = process.env.DATOCMS_API_TOKEN;
if (!token) { console.error('Missing DATOCMS_API_TOKEN'); process.exit(1); }
const environment = process.env.DATOCMS_ENVIRONMENT || 'codextest';

async function request(path) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      authorization: `Bearer ${token}`,
      accept: 'application/json',
      'x-environment': environment,
      'x-api-version': '3',
    },
  });
  const json = await res.json();
  if (!res.ok) throw new Error(JSON.stringify(json));
  return json;
}

(async () => {
  const itemTypes = await request('/item-types');
  const model = itemTypes.data.find((it) => it.attributes?.api_key === 'codex_model');
  if (!model) throw new Error('codex_model not found');
  const fields = await request(`/item-types/${model.id}/fields`);
  const out = fields.data.map((f) => ({
    id: f.id,
    api_key: f.attributes?.api_key,
    label: f.attributes?.label,
    field_type: f.attributes?.field_type,
  }));
  console.log(JSON.stringify({ environment, out }, null, 2));
})().catch((e) => { console.error(e?.message || e); process.exit(1); });

