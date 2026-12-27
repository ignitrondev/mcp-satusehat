// Developer dashboard. Authentication is independent from the SATUSEHAT API.
export interface DashboardEnv {
  GITHUB_CLIENT_ID?: string;
  GITHUB_CLIENT_SECRET?: string;
  DASHBOARD_SESSION_SECRET?: string;
}
interface CatalogStats { version: string; resources: number; workflows: number; endpoints: number; remoteTools: number }
type Session = { kind: 'session'; id: number; login: string; exp: number };
type State = { kind: 'oauth'; state: string; verifier: string; exp: number };
const origin = 'https://satusehat-mcp.ignitrondev.space';
const callback = origin + '/auth/github/callback';
const sessionCookie = '__Host-satusehat_session';
const stateCookie = '__Host-satusehat_oauth';
const sessionAge = 8 * 60 * 60;
const stateAge = 10 * 60;
const encoder = new TextEncoder();
const decoder = new TextDecoder();
const seconds = () => Math.floor(Date.now() / 1000);
const b64 = (data: Uint8Array) => btoa(String.fromCharCode(...data)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const decode = (value: string) => Uint8Array.from(atob(value.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const random = () => b64(crypto.getRandomValues(new Uint8Array(32)));
const key = (secret: string) => crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);

async function seal(value: State | Session, secret: string): Promise<string> {
  const payload = b64(encoder.encode(JSON.stringify(value)));
  const signature = await crypto.subtle.sign('HMAC', await key(secret), encoder.encode(payload));
  return payload + '.' + b64(new Uint8Array(signature));
}
async function unseal(value: string | undefined, secret: string): Promise<unknown> {
  if (!value || value.length > 2048) return null;
  try {
    const parts = value.split('.');
    if (parts.length !== 2 || !parts.every(part => /^[A-Za-z0-9_-]+$/.test(part))) return null;
    const [payload, signature] = parts as [string,string];
    if (!await crypto.subtle.verify('HMAC', await key(secret), decode(signature), encoder.encode(payload))) return null;
    return JSON.parse(decoder.decode(decode(payload)));
  } catch { return null; }
}
function cookie(request: Request, name: string): string | undefined {
  const entry = request.headers.get('Cookie')?.split(';').map(v => v.trim()).find(v => v.startsWith(name + '='));
  return entry?.slice(name.length + 1);
}
const setCookie = (name: string, value: string, age: number) =>
  `${name}=${value}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${age}`;
const common = {
  'Cache-Control': 'private, no-store',
  'X-Robots-Tag': 'noindex, nofollow',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
};
const redirect = (location: string, cookies: string[] = []) => {
  const headers = new Headers({ ...common, Location: location });
  cookies.forEach(value => headers.append('Set-Cookie', value));
  return new Response(null, { status: 303, headers });
};
const escape = (value: string) => value.replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[char]!));
function page(title: string, content: string, status = 200) {
  return new Response(`<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escape(title)} | SATUSEHAT MCP</title><link rel="icon" href="/mark.svg"><style>
  :root{color-scheme:light dark;--bg:#fafaf9;--panel:#fff;--ink:#211e1b;--muted:#716b66;--line:#e7e4e1;--accent:#d9490b}
  @media(prefers-color-scheme:dark){:root{--bg:#121110;--panel:#1c1a18;--ink:#f5f2ef;--muted:#b4aaa1;--line:#36312c;--accent:#ff8a4d}}
  *{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.55 system-ui,sans-serif}a{color:var(--accent);text-decoration:none}a:hover{text-decoration:underline}button,a:focus-visible{outline-offset:4px}header{border-bottom:1px solid var(--line);background:var(--panel)}.bar{max-width:1120px;margin:auto;padding:16px 24px;display:flex;gap:15px;align-items:center;justify-content:space-between}.brand{display:flex;align-items:center;gap:10px;color:var(--ink);font-weight:700}.brand img{width:30px;height:30px}.meta{font-size:12px;color:var(--muted)}main{max-width:1120px;margin:0 auto;padding:58px 24px 72px}.login{max-width:470px;margin:38px auto}.card{background:var(--panel);border:1px solid var(--line);border-radius:15px;padding:22px}.login .card{padding:34px}.eyebrow{font-size:12px;color:var(--accent);font-weight:700;letter-spacing:.09em;text-transform:uppercase;margin:0 0 10px}h1,h2,h3,p{margin-top:0}h1{font-size:clamp(30px,4vw,42px);letter-spacing:-.045em;line-height:1.15;margin-bottom:12px}h2{font-size:19px;letter-spacing:-.025em;margin-bottom:12px}h3{font-size:15px;margin-bottom:4px}.muted{color:var(--muted)}.btn{display:inline-flex;align-items:center;justify-content:center;border:1px solid var(--line);border-radius:9px;background:var(--panel);color:var(--ink);padding:10px 14px;font:inherit;font-weight:600;cursor:pointer;white-space:nowrap}.primary{background:var(--accent);border-color:var(--accent);color:white}.wide{width:100%}.grid{display:grid;gap:14px;grid-template-columns:repeat(3,minmax(0,1fr));margin:26px 0}.stat strong{display:block;font-size:30px;font-variant-numeric:tabular-nums;letter-spacing:-.03em}.stat span{color:var(--muted)}.cols{display:grid;grid-template-columns:1.2fr 1fr;gap:16px}.row{display:block;padding:12px 0;border-top:1px solid var(--line);color:var(--ink)}.row span{font-size:13px;color:var(--muted);display:block;margin-top:3px}.pill{background:var(--bg);border:1px solid var(--line);border-radius:99px;font-size:12px;padding:4px 10px;color:var(--muted)}.stack{display:grid;gap:10px}.notice{margin-top:20px;padding:14px 16px;border:1px solid var(--line);border-left:3px solid var(--accent);border-radius:9px;font-size:13px;color:var(--muted)}footer{max-width:1120px;margin:auto;padding:20px 24px;border-top:1px solid var(--line);color:var(--muted);font-size:12px}code{font-size:12px;overflow-wrap:anywhere}.login p{margin-bottom:18px}
  @media(max-width:650px){main{padding:32px 16px 48px}.bar{padding:14px 16px}.grid{grid-template-columns:repeat(2,minmax(0,1fr))}.grid .stat:last-child{grid-column:1/-1}.cols{grid-template-columns:1fr}.card{padding:18px}.login .card{padding:24px}.brand{font-size:13px}}
  </style></head><body><header><div class="bar"><a class="brand" href="/id/"><img src="/mark.svg" alt=""> SATUSEHAT MCP</a><a class="meta" href="/id/docs/">Dokumentasi ↗</a></div></header>${content}<footer>IgnitronDev · Proyek independen, tidak berafiliasi dengan Kementerian Kesehatan RI.</footer></body></html>`, { status, headers: { ...common, 'Content-Type': 'text/html; charset=utf-8' } });
}
const oauthErrors = {
  cancelled: 'Otorisasi GitHub dibatalkan atau ditolak.',
  session: 'Sesi login tidak ditemukan atau kedaluwarsa. Buka login di browser yang sama, lalu coba lagi.',
  state: 'Sesi login tidak cocok. Mulai ulang dari halaman login.',
  code: 'GitHub tidak memberikan kode otorisasi yang valid. Coba lagi.',
  credentials: 'Konfigurasi autentikasi GitHub perlu diperiksa oleh pengelola.',
  callback: 'Alamat callback GitHub perlu diperiksa oleh pengelola.',
  exchange: 'Pertukaran kode otorisasi dengan GitHub gagal. Coba lagi.',
  profile: 'Identitas GitHub tidak dapat diverifikasi. Coba lagi.',
  network: 'Koneksi autentikasi ke GitHub gagal. Coba lagi.',
} as const;
type OAuthError = keyof typeof oauthErrors;
function loginPage(configured: boolean, failed: boolean, reason: string | null) {
  const detail = reason && Object.hasOwn(oauthErrors, reason) ? oauthErrors[reason as OAuthError] : '';
  return page('Masuk', `<main class="login"><div class="card"><p class="eyebrow">Developer workspace</p><h1>Masuk ke dashboard</h1><p class="muted">Akses workspace developer SATUSEHAT MCP menggunakan akun GitHub.</p>${configured ? '<a class="btn primary wide" href="/auth/github">Lanjutkan dengan GitHub →</a>' : '<p class="notice">Login belum dikonfigurasi. Hubungi pengelola workspace.</p>'}${failed ? '<p class="notice" role="alert">Autentikasi gagal atau dibatalkan. Silakan coba lagi.</p>' + (detail ? '<p class="meta">' + escape(detail) + '</p>' : '') : ''}<p class="meta" style="margin-top:20px">Kami menggunakan identitas GitHub untuk sesi login. Jangan kirim data pasien asli atau secret ke workspace ini.</p><a href="/id/">Kembali ke situs</a></div></main>`);
}
function dashboard(user: Session, stats: CatalogStats) {
  return page('Dashboard', `<main><p class="eyebrow">Developer workspace</p><div style="display:flex;justify-content:space-between;align-items:start;gap:14px;flex-wrap:wrap"><div><h1>Halo, ${escape(user.login)}.</h1><p class="muted">Mulai dan periksa integrasi SATUSEHAT FHIR R4.</p><span class="pill">GitHub terautentikasi</span> <span class="pill">v${escape(stats.version)}</span></div><form method="post" action="/auth/logout"><button class="btn" type="submit">Keluar</button></form></div>
  <div class="grid"><div class="card stat"><span>API target</span><strong>${stats.resources}</strong><a href="/id/docs/catalog/">Lihat katalog →</a></div><div class="card stat"><span>Playbook integrasi</span><strong>${stats.workflows}</strong><a href="/id/docs/business-flows/">Lihat alur →</a></div><div class="card stat"><span>Endpoint referensi</span><strong>${stats.endpoints}</strong><a href="/id/docs/catalog/#sources">Lihat sumber →</a></div></div>
  <div class="cols"><section class="card"><h2>Workspace integrasi</h2><p class="muted">Alat yang dapat dipakai saat ini.</p><a class="row" href="/id/docs/"><h3>Hubungkan AI agent ↗</h3><span>Konfigurasi MCP untuk client yang kamu gunakan.</span></a><a class="row" href="/id/#validator"><h3>Validator payload ↗</h3><span>Periksa JSON FHIR dengan contoh sintetis di browser.</span></a><a class="row" href="/id/docs/architecture/"><h3>Blueprint SIMRS ↗</h3><span>Rancang pemetaan resource dan sinkronisasi.</span></a><a class="row" href="/id/docs/catalog/#tools"><h3>Katalog tool MCP ↗</h3><span>${stats.remoteTools} tool publik; akses API live dilakukan lokal.</span></a></section>
  <section class="card"><h2>Langkah pengujian</h2><div class="stack"><p class="muted">1. Pilih workflow layanan yang sesuai.</p><p class="muted">2. Gunakan contoh sintetis untuk menyusun payload.</p><p class="muted">3. Jalankan validasi lokal dan uji di sandbox dengan kredensial yang sah.</p></div><p class="notice">Tidak ada penyimpanan payload atau kredensial fasyankes di dashboard ini. Login GitHub tidak memberi akses data pasien atau API resmi.</p></section></div></main>`);
}
export function isDashboardPath(path: string) {
  return path === '/dashboard' || path.startsWith('/dashboard/') || path === '/login' || path.startsWith('/login/') || path === '/auth' || path.startsWith('/auth/');
}
export async function handleDashboard(request: Request, env: DashboardEnv, stats: CatalogStats): Promise<Response> {
  const url = new URL(request.url);
  // Only the registered callback origin is accepted, including on Workers preview URLs.
  if (url.origin !== origin) return new Response('Not found', { status: 404, headers: common });
  const configured = Boolean(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET && env.DASHBOARD_SESSION_SECRET && encoder.encode(env.DASHBOARD_SESSION_SECRET).length >= 32);
  const secret = configured ? env.DASHBOARD_SESSION_SECRET! : '';
  const path = url.pathname.replace(/\/$/, '');
  if (path === '/login' && request.method === 'GET') return loginPage(configured, url.searchParams.has('error'), url.searchParams.get('reason'));
  if (!configured) return path === '/dashboard' && request.method === 'GET' ? redirect('/login/') : page('Login belum aktif', '<main><h1>Login belum dikonfigurasi</h1><a href="/login/">Kembali</a></main>', 503);

  if (path === '/auth/github' && request.method === 'GET') {
    const oauth: State = { kind:'oauth', state:random(), verifier:random(), exp:seconds() + stateAge };
    const challenge = b64(new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(oauth.verifier))));
    const authorize = new URL('https://github.com/login/oauth/authorize');
    authorize.search = new URLSearchParams({ client_id:env.GITHUB_CLIENT_ID!, redirect_uri:callback, scope:'read:user', state:oauth.state, code_challenge:challenge, code_challenge_method:'S256' }).toString();
    return redirect(authorize.toString(), [setCookie(stateCookie, await seal(oauth, secret), stateAge)]);
  }
  if (path === '/auth/github/callback' && request.method === 'GET') {
    const clear = setCookie(stateCookie, '', 0);
    // Return only fixed diagnostic category values, never provider response bodies or credentials.
    const fail = (reason: OAuthError) => redirect('/login/?error=oauth&reason=' + reason, [clear]);
    if (url.searchParams.has('error')) return fail('cancelled');
    const state = await unseal(cookie(request,stateCookie),secret) as Partial<State> | null;
    const code = url.searchParams.get('code');
    if (!state || state.kind !== 'oauth' || typeof state.exp !== 'number' || state.exp <= seconds()) return fail('session');
    if (typeof state.state !== 'string' || state.state !== url.searchParams.get('state') || typeof state.verifier !== 'string') return fail('state');
    if (!code || code.length > 512) return fail('code');
    try {
      // Manual redirect mode works with older Workers compatibility dates.
      // Reject non-2xx responses below; never forward OAuth credentials to redirect targets.
      const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
        method:'POST', redirect:'manual', signal:AbortSignal.timeout(10000),
        headers:{ Accept:'application/json', 'Content-Type':'application/x-www-form-urlencoded' },
        body:new URLSearchParams({ client_id:env.GITHUB_CLIENT_ID!, client_secret:env.GITHUB_CLIENT_SECRET!, code, redirect_uri:callback, code_verifier:state.verifier }),
      });
      if (!tokenRes.ok) return fail('exchange');
      const token = await tokenRes.json() as { access_token?: unknown; error?: unknown };
      if (token.error === 'incorrect_client_credentials') return fail('credentials');
      if (token.error === 'redirect_uri_mismatch') return fail('callback');
      if (typeof token.access_token !== 'string' || !token.access_token) return fail('exchange');
      const userRes = await fetch('https://api.github.com/user', {
        redirect:'manual', signal:AbortSignal.timeout(10000),
        headers:{ Authorization:`Bearer ${token.access_token}`, Accept:'application/vnd.github+json', 'User-Agent':'IgnitronDev-SATUSEHAT-MCP' },
      });
      if (!userRes.ok) return fail('profile');
      const user = await userRes.json() as { id?: unknown; login?: unknown };
      if (typeof user.id !== 'number' || !Number.isSafeInteger(user.id) || user.id <= 0 ||
        typeof user.login !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9-]{0,38}$/.test(user.login)) return fail('profile');
      const session: Session = { kind:'session', id:user.id, login:user.login, exp:seconds()+sessionAge };
      return redirect('/dashboard/', [clear,setCookie(sessionCookie,await seal(session,secret),sessionAge)]);
    } catch { return fail('network'); }
  }
  if (path === '/auth/logout' && request.method === 'POST') {
    if (request.headers.get('Origin') !== origin) return new Response('Forbidden', { status:403, headers:common });
    return redirect('/login/', [setCookie(sessionCookie,'',0),setCookie(stateCookie,'',0)]);
  }
  if (path === '/dashboard' && request.method === 'GET') {
    const value = await unseal(cookie(request,sessionCookie),secret) as Partial<Session> | null;
    if (!value || value.kind !== 'session' || typeof value.id !== 'number' || typeof value.login !== 'string' ||
      typeof value.exp !== 'number' || value.exp <= seconds()) return redirect('/login/');
    return dashboard(value as Session,stats);
  }
  return new Response('Not found', { status:404, headers:common });
}
