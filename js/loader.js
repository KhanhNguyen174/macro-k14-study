// The only place that reads learning content. The rest of the app does not know
// whether content came from plain files (local development) or from content.enc.
//
// Source selection (explicit):
//   ?src=plain  -> ./content/*.json  (default on localhost / 127.0.0.1)
//   ?src=enc    -> ./content.enc     (default everywhere else, i.e. GitHub Pages)
//   ?enc=<file> -> use another envelope file, e.g. content.dev.enc for local testing
import { decryptBundle } from './crypto.js';

const params = new URLSearchParams(location.search);
const LOCAL = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);

export const source = params.get('src') === 'plain' ? 'plain'
  : params.get('src') === 'enc' ? 'enc'
  : LOCAL ? 'plain' : 'enc';

const encFile = (params.get('enc') || 'content.enc').replace(/[^\w.-]/g, '');

let bundle = null; // decrypted files, memory only (never written to storage)
const cache = new Map();
const figureUrls = new Map();

export const needsUnlock = () => source === 'enc' && !bundle;

export async function fetchEnvelope() {
  const r = await fetch(`./${encFile}`, { cache: 'no-cache' });
  if (!r.ok) throw new Error(`MISSING_ENVELOPE ${r.status}`);
  return r.json();
}

export async function unlock(envelope, passphrase, username = '') {
  bundle = (await decryptBundle(envelope, passphrase, username)).files;
}

export async function getJSON(path) {
  if (cache.has(path)) return cache.get(path);
  let data;
  if (source === 'enc') {
    if (!bundle) throw new Error('LOCKED');
    data = bundle[path];
    if (data === undefined) throw new Error(`NOT_FOUND ${path}`);
  } else {
    const r = await fetch(`./content/${path}`);
    if (!r.ok) throw new Error(`NOT_FOUND ${path}`);
    data = await r.json();
  }
  cache.set(path, data);
  return data;
}

// Figures are WebP files; inside the encrypted bundle they are base64 strings.
export function figureUrl(name) {
  if (source === 'plain') return `./content/figures/${encodeURIComponent(name)}`;
  if (!figureUrls.has(name)) {
    const b64 = bundle?.[`figures/${name}`];
    if (!b64) return '';
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    figureUrls.set(name, URL.createObjectURL(new Blob([bytes], { type: name.endsWith('.png') ? 'image/png' : 'image/webp' })));
  }
  return figureUrls.get(name);
}
