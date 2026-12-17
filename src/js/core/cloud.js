'use strict';
/* Online family, transport side: the invitation code, the encryption and the calls to the sync server (cloud/).
 * The code is the family id (8 characters, not secret) + a 20-character secret (100 bits). From the secret come
 * the AES-GCM key that encrypts every document and the token the server checks; the secret itself never leaves
 * the family's devices, so the server only ever sees encrypted text. Nothing here touches the screen. */

const Cloud = {
  ALPHABET: '0123456789ABCDEFGHJKMNPQRSTVWXYZ', // Crockford base32: no I, L, O, U to confuse when typing
  SECRET: 20,
  TIMEOUT: 20000,
  keysCache: new Map(),

  /** Where the server is: the local dev server answers under /__cloud; published, APP.cloud (empty = off). */
  base() {
    const loc = typeof location !== 'undefined' ? location : null;
    if (loc && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(loc.hostname) && loc.protocol === 'http:') return loc.origin + '/__cloud';
    return APP.cloud || '';
  },
  available() { return !!Cloud.base() && typeof crypto !== 'undefined' && !!crypto.subtle; },

  newSecret() { return Array.from(crypto.getRandomValues(new Uint8Array(Cloud.SECRET)), b => Cloud.ALPHABET[b & 31]).join(''); },
  /** 'ABCD-EFGH-…' (7 groups of 4) for the parents to show or send. */
  code(family, secret) { return (family + secret).match(/.{1,4}/g).join('-'); },
  /** Reads a typed or pasted code (spaces, dashes, lower case, O for 0 and I/L for 1 are fine). */
  parseCode(text) {
    const s = String(text || '').toUpperCase().replace(/^.*#JOIN=/, '').replace(/[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
    if (s.length !== 8 + Cloud.SECRET || [...s].some(c => !Cloud.ALPHABET.includes(c))) return null;
    return { family: s.slice(0, 8), secret: s.slice(8) };
  },

  async keys(secret) {
    if (Cloud.keysCache.has(secret)) return Cloud.keysCache.get(secret);
    const te = s => new TextEncoder().encode(s);
    const raw = await crypto.subtle.importKey('raw', te(secret), 'HKDF', false, ['deriveKey', 'deriveBits']);
    const params = info => ({ name: 'HKDF', hash: 'SHA-256', salt: te('task-day-hero/family/1'), info: te(info) });
    const enc = await crypto.subtle.deriveKey(params('encrypt'), raw, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    const auth = Cloud.b64(new Uint8Array(await crypto.subtle.deriveBits(params('server-token'), raw, 256))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const keys = { enc, auth };
    Cloud.keysCache.set(secret, keys);
    return keys;
  },

  b64(bytes) {
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  },
  unb64(text) { return Uint8Array.from(atob(text), c => c.charCodeAt(0)); },
  async pipe(bytes, stream) { return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer()); },

  /** JSON → gzip (when the browser has it) → AES-GCM. The document's place (family/name) goes in as associated
   * data, so a document cannot be passed off as another. Layout: [format][iv 12][ciphertext], base64. */
  async seal(keys, family, name, obj) {
    let bytes = new TextEncoder().encode(JSON.stringify(obj));
    const zip = typeof CompressionStream !== 'undefined';
    if (zip) bytes = await Cloud.pipe(bytes, new CompressionStream('gzip'));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(family + '/' + name) }, keys.enc, bytes));
    const out = new Uint8Array(1 + 12 + ct.length);
    out[0] = zip ? 1 : 0;
    out.set(iv, 1);
    out.set(ct, 13);
    return Cloud.b64(out);
  },
  /** The reverse of seal; throws if the text was changed or belongs to another family or name. */
  async open(keys, family, name, text) {
    const all = Cloud.unb64(text);
    let bytes = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: all.subarray(1, 13), additionalData: new TextEncoder().encode(family + '/' + name) }, keys.enc, all.subarray(13)));
    if (all[0] === 1) bytes = await Cloud.pipe(bytes, new DecompressionStream('gzip'));
    return JSON.parse(new TextDecoder().decode(bytes));
  },

  /** One call to the server. Returns { status, body }; status 0 = no connection. */
  async call(path, body, auth, method = 'POST') {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), Cloud.TIMEOUT) : 0;
    try {
      const headers = { 'Content-Type': 'application/json' };
      if (auth) headers.Authorization = 'Bearer ' + auth;
      const res = await fetch(Cloud.base() + '/v1/families' + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal: ctrl ? ctrl.signal : undefined, cache: 'no-store' });
      let data = null;
      try { data = await res.json(); } catch (e) { /* empty or not JSON */ }
      return { status: res.status, body: data };
    } catch (e) {
      return { status: 0, body: null };
    } finally { clearTimeout(timer); }
  },
  create: auth => Cloud.call('', { auth }),
  pull: (family, auth, have) => Cloud.call('/' + family + '/pull', { have }, auth),
  push: (family, auth, docs) => Cloud.call('/' + family + '/push', { docs }, auth),
  erase: (family, auth) => Cloud.call('/' + family, undefined, auth, 'DELETE'),
};
