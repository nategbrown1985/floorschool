// The member's account: sign-in by emailed link (and any providers the config lists), and their saved place on the server.
// Talks to the backend's public sign-in and data endpoints directly, so the app needs no library for it.
const KEY = 'fs:session';
let cfg = null;
let session = null;

const headers = (token) => ({ apikey: cfg.publicKey, Authorization: `Bearer ${token || cfg.publicKey}`, 'Content-Type': 'application/json' });
const keep = () => { try { session ? localStorage.setItem(KEY, JSON.stringify(session)) : localStorage.removeItem(KEY); } catch { /* in memory only */ } };

function adopt(data) {
  session = {
    access: data.access_token, refresh: data.refresh_token,
    expires: Date.now() + (Number(data.expires_in) || 3600) * 1000,
    email: data.user?.email || session?.email || '',
  };
  keep();
}

// Called once at start. Picks up a returning sign-in link, or restores the saved session.
export async function init(config) {
  cfg = config && config.backend && config.publicKey ? config : null;
  if (!cfg) return;
  try { session = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { session = null; }
  // A sign-in link opened in this tab, or finished in another tab, restarts the app signed in.
  addEventListener('hashchange', () => { if (location.hash.includes('access_token=')) location.reload(); });
  addEventListener('storage', (e) => { if (e.key === KEY && Boolean(e.newValue) !== signedIn()) location.reload(); });
  const hash = new URLSearchParams(location.hash.replace(/^#/, ''));
  if (hash.get('access_token')) {
    adopt({ access_token: hash.get('access_token'), refresh_token: hash.get('refresh_token'), expires_in: hash.get('expires_in') });
    history.replaceState(null, '', location.pathname + location.search);
    const me = await call('GET', '/auth/v1/user');
    if (me && me.email) { session.email = me.email; keep(); }
  }
}

export const available = () => Boolean(cfg);
export const signedIn = () => Boolean(session && session.access);
export const email = () => (session && session.email) || '';
export const providers = () => (cfg && cfg.providers) || [];
export const emailLink = () => Boolean(cfg && cfg.emailLink);
export const googleClientId = () => (cfg && cfg.googleClientId) || '';

// Finishes a sign-in made with Google's own button: trades Google's proof of who the member is for a session here.
// The nonce ties that proof to this one attempt. Resolves true when signed in.
export async function signInWithGoogle(idToken, nonce) {
  const res = await fetch(`${cfg.backend}/auth/v1/token?grant_type=id_token`, {
    method: 'POST', headers: headers(), body: JSON.stringify({ provider: 'google', id_token: idToken, nonce }),
  }).catch(() => null);
  if (!res || !res.ok) return false;
  adopt(await res.json());
  return signedIn();
}

async function token() {
  if (!session) return null;
  if (Date.now() < session.expires - 60000) return session.access;
  const res = await fetch(`${cfg.backend}/auth/v1/token?grant_type=refresh_token`, { method: 'POST', headers: headers(), body: JSON.stringify({ refresh_token: session.refresh }) });
  if (!res.ok) { session = null; keep(); return null; }
  adopt(await res.json());
  return session.access;
}

async function call(method, path, body, extra = {}) {
  const t = await token();
  if (!t) return null;
  const res = await fetch(cfg.backend + path, { method, headers: { ...headers(t), ...extra }, body: body ? JSON.stringify(body) : undefined });
  if (!res.ok) return null;
  const text = await res.text();
  return text ? JSON.parse(text) : true;
}

const here = () => location.origin + location.pathname + location.search;

// Emails a one-time sign-in link. Resolves to '' on success or a sentence to show the member.
export async function sendLink(address) {
  const res = await fetch(`${cfg.backend}/auth/v1/otp?redirect_to=${encodeURIComponent(here())}`, {
    method: 'POST', headers: headers(), body: JSON.stringify({ email: address, create_user: true }),
  }).catch(() => null);
  if (res && res.ok) return '';
  const info = res ? await res.json().catch(() => ({})) : {};
  if (res && res.status === 429) return 'Too many links were requested. Wait a minute and try again.';
  if (info.error_code === 'signup_disabled' || info.error_code === 'otp_disabled') return 'Sign-in is not open for this address.';
  if (info.error_code === 'validation_failed' || info.error_code === 'email_address_invalid') return 'That does not look like an email address.';
  return 'The link could not be sent. Check your connection and try again.';
}

export const providerUrl = (name, scopes) => `${cfg.backend}/auth/v1/authorize?provider=${encodeURIComponent(name)}&redirect_to=${encodeURIComponent(here())}${scopes ? `&scopes=${encodeURIComponent(scopes)}` : ''}`;


export const userId = () => {
  try { return session ? JSON.parse(atob(session.access.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub : ''; } catch { return ''; }
};

// Public reads work signed out: the public key is enough for counts and approved artifacts.
export async function pub(path, method = 'GET', body) {
  if (!cfg) return null;
  const res = await fetch(cfg.backend + path, { method, headers: headers(), body: body ? JSON.stringify(body) : undefined }).catch(() => null);
  if (!res || !res.ok) return null;
  const text = await res.text();
  return text ? JSON.parse(text) : true;
}
export const api = (method, path, body, extra) => call(method, path, body, extra);

// Uploads one image into the member's own folder. Resolves to the stored path, or '' when it failed.
export async function upload(file) {
  const t = await token();
  if (!t) return '';
  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  const path = `${userId()}/${crypto.randomUUID()}.${ext}`;
  const res = await fetch(`${cfg.backend}/storage/v1/object/fs-artifacts/${path}`, {
    method: 'POST', headers: { apikey: cfg.publicKey, Authorization: `Bearer ${t}`, 'Content-Type': file.type }, body: file,
  }).catch(() => null);
  return res && res.ok ? path : '';
}
export const imageUrl = (path) => (cfg && path ? `${cfg.backend}/storage/v1/object/public/fs-artifacts/${path}` : '');

export async function signOut() {
  if (session) await call('POST', '/auth/v1/logout');
  session = null; keep();
}
