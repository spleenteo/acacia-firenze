/* Create only the structured_text `content` field on codex_model and print raw response */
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
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null; try { json = text ? JSON.parse(text) : null; } catch {}
  const headers = Object.fromEntries(res.headers.entries());
  return { ok: res.ok, status: res.status, statusText: res.statusText, headers, json, text };
}

(async () => {
  const itemTypes = await request('GET', '/item-types');
  const model = (itemTypes.json?.data || []).find((it) => it?.attributes?.api_key === 'codex_model');
  if (!model) throw new Error('codex_model not found');
  const body = {
    data: { type: 'field', attributes: { label: 'Content', api_key: 'content', field_type: 'structured_text' } }
  };
  const res = await request('POST', `/item-types/${model.id}/fields`, body);
  console.log(JSON.stringify(res, null, 2));
  if (!res.ok) process.exit(1);
  const jobId = res.json?.data?.id;
  if (jobId) {
    for (let i = 0; i < 40; i++) {
      await new Promise((r) => setTimeout(r, 250));
      const jr = await request('GET', `/job-results/${jobId}`);
      const status = jr.json?.data?.attributes?.status;
      if (status) {
        console.log('job-result status:', status);
        if (status === 200) break;
      } else {
        console.log('job-result payload:', JSON.stringify(jr.json, null, 2));
        break;
      }
    }
  }
})().catch((e) => { console.error(e?.message || e); process.exit(1); });
