import { setTimeout as pause } from 'node:timers/promises';

const api = 'https://127.0.0.1:5743/api/v1/';

export class Client {
  cookies = new Map();

  async send(method, path, body, csrf) {
    const headers = { cookie: [...this.cookies].map((pair) => pair.join('=')).join('; ') };
    if (csrf) headers['x-csrf-token'] = csrf;
    if (body && !(body instanceof FormData)) headers['content-type'] = 'application/json';
    const response = await fetch(api + path, {
      method,
      headers,
      redirect: 'error',
      body: body instanceof FormData ? body : body && JSON.stringify(body),
      signal: AbortSignal.timeout(30000),
    });
    for (const cookie of response.headers.getSetCookie()) {
      const [pair] = cookie.split(';');
      const at = pair.indexOf('=');
      const [name, value] = [pair.slice(0, at), pair.slice(at + 1)];
      if (value) this.cookies.set(name, value);
      else this.cookies.delete(name);
    }
    return response;
  }

  // A 429 answer means the server did nothing, so waiting and repeating is safe.
  async call(method, path, body, missing) {
    for (let attempt = 0; attempt < 4; attempt++) {
      const csrf =
        method === 'GET'
          ? undefined
          : (await (await this.send('GET', 'identity/csrf')).json()).requestToken;
      const response = await this.send(method, path, body, csrf);
      if (response.status === 429) {
        await pause(Math.min(Number(response.headers.get('retry-after')) || 61, 65) * 1000);
        continue;
      }
      if (response.status === missing) return null;
      // Never print bodies. They can hold account data.
      if (!response.ok) throw new Error(`${method} ${path.split('?')[0]} ${response.status}`);
      const text = await response.text();
      return text ? JSON.parse(text) : null;
    }
    throw new Error(`${method} ${path.split('?')[0]} is still limited`);
  }

  async list(path) {
    const items = [];
    for (let page = 1; ; page++) {
      const data = await this.call(
        'GET',
        `${path}${path.includes('?') ? '&' : '?'}page=${page}&pageSize=50`,
      );
      items.push(...data.items);
      if (!data.hasMore) return items;
    }
  }

  login(accountType, { email, password }) {
    return this.call('POST', 'identity/login', { accountType, identifier: email, password });
  }
}

export function pick(items, name, key = 'name') {
  const found = items.find((item) => item[key] === name);
  if (!found) throw new Error('Reference data is missing: ' + name);
  return found.id;
}

// Categories that already exist keep their ids.
export async function ensureCategories(admin, categories, activityId) {
  const ids = {};
  for (const { ar, en, parent } of categories) {
    const parentId = parent ? ids[parent] : null;
    const query = `activityId=${activityId}` + (parentId ? `&parentId=${parentId}` : '');
    const existing = await admin.list('admin/catalog/categories?' + query);
    ids[en] =
      existing.find((item) => item.nameEn === en || item.nameAr === ar)?.id ??
      (
        await admin.call('POST', 'admin/catalog/categories', {
          activityId,
          parentId,
          nameAr: ar,
          nameEn: en,
          isActive: true,
        })
      ).id;
  }
  return ids;
}
