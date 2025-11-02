const API_BASE = 'https://site-api.datocms.com';
const token = process.env.DATOCMS_API_TOKEN;
const environment = process.env.DATOCMS_ENVIRONMENT || 'codextest';
if (!token) { console.error('Missing DATOCMS_API_TOKEN'); process.exit(1); }

async function request(path) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      authorization: `Bearer ${token}`,
      accept: 'application/json',
      'x-environment': environment,
      'x-api-version': '3',
    },
  });
  const text = await res.text();
  let json = null; try { json = text ? JSON.parse(text) : null; } catch {}
  console.log(res.status, res.statusText);
  console.log(JSON.stringify(json, null, 2));
}

(async () => {
  const serviceId = '2736';
  const params = new URLSearchParams();
  params.set('filter[type]', serviceId);
  params.set('version', 'current');
  params.set('page[limit]', '5');
  await request(`/items?${params.toString()}`);
})().catch((e) => { console.error(e?.message || e); process.exit(1); });
