/*
  Creates two fields on the `codex_model` model in the DatoCMS environment.

  - title: string
  - content: structured_text

  Usage:
    DATOCMS_API_TOKEN=xxxxx \
    DATOCMS_ENVIRONMENT=codextest \
    node scripts/datocms/create-codex-fields.mjs

  Notes:
  - Requires a token with permission to edit schema (Developer/Admin role).
  - Node 18+ is recommended (uses global fetch).
*/

const API_BASE = 'https://site-api.datocms.com';

const token = process.env.DATOCMS_API_TOKEN;
if (!token) {
  console.error('Missing DATOCMS_API_TOKEN env var');
  process.exit(1);
}

const environment = process.env.DATOCMS_ENVIRONMENT || 'codextest';

async function request(method, path, body) {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      'authorization': `Bearer ${token}`,
      'accept': 'application/json',
      'content-type': 'application/json',
      'x-environment': environment,
      'x-api-version': '3',
      'user-agent': 'acacia-firenze/scripts:create-codex-fields',
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  const json = text ? JSON.parse(text) : null;

  if (!res.ok) {
    const errors = json && (json.errors || json.data);
    const msg = Array.isArray(errors)
      ? errors.map((e) => `${e.attributes?.code || e.id}: ${e.attributes?.details ? JSON.stringify(e.attributes.details) : ''}`).join(', ')
      : text;
    throw new Error(`${method} ${path} failed: ${res.status} ${res.statusText} - ${msg}`);
  }

  return json;
}

async function findModelByApiKey(apiKey) {
  const json = await request('GET', '/item-types');
  const items = json?.data || [];
  for (const it of items) {
    if (it?.attributes?.api_key === apiKey) return it;
  }
  return null;
}

async function listFields(itemTypeId) {
  const json = await request('GET', `/item-types/${itemTypeId}/fields`);
  return (json?.data || []).map((f) => ({
    id: f.id,
    api_key: f.attributes?.api_key,
    field_type: f.attributes?.field_type,
    label: f.attributes?.label,
  }));
}

async function createField(itemTypeId, attrs) {
  // DatoCMS CMA expects JSON:API envelope
  const body = {
    data: {
      type: 'field',
      attributes: attrs,
    },
  };
  const res = await request('POST', `/item-types/${itemTypeId}/fields`, body);
  const data = res?.data;
  if (data?.type === 'job' && data?.id) {
    const jobId = data.id;
    for (let i = 0; i < 20; i++) {
      await new Promise((r) => setTimeout(r, 300));
      const jr = await request('GET', `/job-results/${jobId}`);
      const status = jr?.data?.attributes?.status;
      if (typeof status === 'number') {
        if (status === 200) return jr;
        if (status >= 400) throw new Error(`JobResult ${jobId} failed: ${JSON.stringify(jr)}`);
      }
    }
    throw new Error(`JobResult ${jobId} did not complete in time`);
  }
  return data || res;
}

(async () => {
  const model = await findModelByApiKey('codex_model');
  if (!model) {
    throw new Error('Model with api_key "codex_model" not found');
  }

  const modelId = model.id;
  const existing = await listFields(modelId);

  const needTitle = !existing.find((f) => f.api_key === 'title');
  const needContent = !existing.find((f) => f.api_key === 'content');

  if (!needTitle && !needContent) {
    console.log('Fields already present: title, content');
    return;
  }

  if (needTitle) {
    await createField(modelId, {
      label: 'Title',
      api_key: 'title',
      field_type: 'string',
      // You can uncomment to make it required:
      // validators: { required: {} },
    });
    console.log('Created field: title (string)');
  } else {
    console.log('Field already exists: title');
  }

  if (needContent) {
    await createField(modelId, {
      label: 'Content',
      api_key: 'content',
      field_type: 'structured_text',
      // Required validator for structured text: specify allowed block models (empty array = no blocks)
      validators: { structured_text_blocks: { item_types: [] }, structured_text_links: { item_types: [] } },
    });
    console.log('Created field: content (structured_text)');
  } else {
    console.log('Field already exists: content');
  }
})().catch((err) => {
  console.error(err?.message || err);
  process.exit(1);
});
