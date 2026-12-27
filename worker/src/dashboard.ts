// Developer dashboard. Authentication is independent from the SATUSEHAT API.
import { reviewEnabled, remainingReviews, reserveReview, readReviewForm, reviewContext, runCodeReview, REVIEW_LIMIT, GLOBAL_REVIEW_LIMIT, type ReviewEnv, type ReviewResult, type ReviewContext } from './codeReview.js';
export interface DashboardEnv extends ReviewEnv {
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
function isSession(value: unknown): value is Session {
  const session = value as Partial<Session> | null;
  return Boolean(session && session.kind === 'session' && typeof session.id === 'number' &&
    typeof session.login === 'string' && typeof session.exp === 'number' && session.exp > seconds());
}
const actionMessage = (action: 'logout' | 'review', session: string) => encoder.encode(action + '-csrf:' + session);
async function actionToken(action: 'logout' | 'review', session: string, secret: string): Promise<string> {
  return b64(new Uint8Array(await crypto.subtle.sign('HMAC', await key(secret), actionMessage(action,session))));
}
async function accountKey(user: Session, secret: string): Promise<string> {
  return b64(new Uint8Array(await crypto.subtle.sign('HMAC', await key(secret), encoder.encode('review-account:'+user.id))));
}
function acceptableFormOrigin(request: Request): boolean {
  const source=request.headers.get('Origin'), site=request.headers.get('Sec-Fetch-Site');
  return !((source && source !== 'null' && source !== origin) || site === 'cross-site' || site === 'same-site');
}
async function verifyActionToken(action: 'logout' | 'review', params: URLSearchParams, session: string, secret: string): Promise<boolean> {
  const values=params.getAll('csrf');
  if (values.length !== 1 || !/^[A-Za-z0-9_-]{43}$/.test(values[0]!)) return false;
  try { return await crypto.subtle.verify('HMAC', await key(secret), decode(values[0]!), actionMessage(action,session)); }
  catch { return false; }
}
async function verifyLogoutToken(request: Request, session: string, secret: string): Promise<boolean> {
  // A no-referrer HTML form can send Origin: null. Require a session-bound
  // HMAC instead of trusting a nullable Origin header; refuse explicit cross-origin requests.
  if (!acceptableFormOrigin(request)) return false;
  if (request.headers.get('Content-Type')?.split(';')[0]?.trim() !== 'application/x-www-form-urlencoded') return false;
  if (Number(request.headers.get('Content-Length') || 0) > 1024) return false;
  try {
    const body = await request.text();
    if (body.length > 1024) return false;
    return verifyActionToken('logout',new URLSearchParams(body),session,secret);
  } catch { return false; }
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
  return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escape(title)} | SATUSEHAT MCP</title><link rel="icon" href="/mark.svg"><style>
  :root{color-scheme:light dark;--bg:#fafaf9;--panel:#fff;--ink:#211e1b;--muted:#716b66;--line:#e7e4e1;--accent:#d9490b;--error:#b42318}
  @media(prefers-color-scheme:dark){:root{--bg:#121110;--panel:#1c1a18;--ink:#f5f2ef;--muted:#b4aaa1;--line:#36312c;--accent:#ff8a4d;--error:#ffb4ab}}
  *{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.55 system-ui,sans-serif}a{color:var(--accent);text-decoration:none}a:hover{text-decoration:underline}button,a:focus-visible{outline-offset:4px}header{border-bottom:1px solid var(--line);background:var(--panel)}.bar{max-width:1120px;margin:auto;padding:16px 24px;display:flex;gap:15px;align-items:center;justify-content:space-between}.brand{display:flex;align-items:center;gap:10px;color:var(--ink);font-weight:700}.brand img{width:30px;height:30px}.meta{font-size:12px;color:var(--muted)}main{max-width:1120px;margin:0 auto;padding:58px 24px 72px}.login{max-width:470px;margin:38px auto}.card{background:var(--panel);border:1px solid var(--line);border-radius:15px;padding:22px}.login .card{padding:34px}.eyebrow{font-size:12px;color:var(--accent);font-weight:700;letter-spacing:.09em;text-transform:uppercase;margin:0 0 10px}h1,h2,h3,p{margin-top:0}h1{font-size:clamp(30px,4vw,42px);letter-spacing:-.045em;line-height:1.15;margin-bottom:12px}h2{font-size:19px;letter-spacing:-.025em;margin-bottom:12px}h3{font-size:15px;margin-bottom:4px}.muted{color:var(--muted)}.btn{display:inline-flex;align-items:center;justify-content:center;border:1px solid var(--line);border-radius:9px;background:var(--panel);color:var(--ink);padding:10px 14px;font:inherit;font-weight:600;cursor:pointer;white-space:nowrap}.primary{background:var(--accent);border-color:var(--accent);color:white}.wide{width:100%}.grid{display:grid;gap:14px;grid-template-columns:repeat(3,minmax(0,1fr));margin:26px 0}.stat strong{display:block;font-size:30px;font-variant-numeric:tabular-nums;letter-spacing:-.03em}.stat span{color:var(--muted)}.cols{display:grid;grid-template-columns:1.2fr 1fr;gap:16px}.row{display:block;padding:12px 0;border-top:1px solid var(--line);color:var(--ink)}.row span{font-size:13px;color:var(--muted);display:block;margin-top:3px}.pill{background:var(--bg);border:1px solid var(--line);border-radius:99px;font-size:12px;padding:4px 10px;color:var(--muted)}.stack{display:grid;gap:10px}.notice{margin-top:20px;padding:14px 16px;border:1px solid var(--line);border-left:3px solid var(--accent);border-radius:9px;font-size:13px;color:var(--muted)}footer{max-width:1120px;margin:auto;padding:20px 24px;border-top:1px solid var(--line);color:var(--muted);font-size:12px}code{font-size:12px;overflow-wrap:anywhere}.login p{margin-bottom:18px}.review-shell{max-width:860px}.review-form label{display:block;font-weight:600;margin-bottom:8px}.review-form textarea{display:block;width:100%;min-height:220px;resize:vertical;background:var(--panel);color:var(--ink);border:1px solid var(--line);border-radius:8px;padding:14px;font:13px/1.55 ui-monospace,monospace}.review-form .consent{display:flex;gap:9px;align-items:start;font-weight:400;margin:12px 0 20px}.review-form .consent input{margin-top:5px;flex:none}.review-error{color:var(--error);font-size:14px;margin:12px 0}.review-finding{padding:16px 0;border-top:1px solid var(--line)}.review-finding p{margin:6px 0;overflow-wrap:anywhere}.review-heading{display:flex;justify-content:space-between;gap:10px;align-items:start;flex-wrap:wrap}.review-loc{font:12px ui-monospace,monospace;color:var(--muted);overflow-wrap:anywhere}.review-form button:disabled{opacity:.6;cursor:not-allowed}.login .login-error{color:var(--error);font-size:13px;line-height:1.5;margin:10px 0 0;overflow-wrap:anywhere}
  @media(max-width:650px){main{padding:32px 16px 48px}.bar{padding:14px 16px}.grid{grid-template-columns:repeat(2,minmax(0,1fr))}.grid .stat:last-child{grid-column:1/-1}.cols{grid-template-columns:1fr}.card{padding:18px}.login .card{padding:24px}.brand{font-size:13px}}
  </style></head><body><header><div class="bar"><a class="brand" href="/"><img src="/mark.svg" alt=""> SATUSEHAT MCP</a><a class="meta" href="/docs/">Documentation ↗</a></div></header>${content}<footer>IgnitronDev · Independent project, not affiliated with the Indonesian Ministry of Health.</footer></body></html>`, { status, headers: { ...common, 'Content-Type': 'text/html; charset=utf-8' } });
}
const oauthErrors = {
  cancelled: 'GitHub authorization was cancelled or denied.',
  session: 'Your sign-in session expired. Try again in the same browser.',
  state: 'Your sign-in session does not match. Try signing in again.',
  code: 'GitHub did not return a valid authorization code. Try again.',
  credentials: 'GitHub authentication is misconfigured. Contact the workspace administrator.',
  callback: 'The GitHub callback URL is misconfigured. Contact the workspace administrator.',
  exchange: 'Could not complete GitHub authorization. Try again.',
  profile: 'Could not verify your GitHub identity. Try again.',
  network: 'Could not connect to GitHub. Try again.',
} as const;
type OAuthError = keyof typeof oauthErrors;
function loginPage(configured: boolean, failed: boolean, reason: string | null) {
  const detail = reason && Object.hasOwn(oauthErrors, reason) ? oauthErrors[reason as OAuthError] : '';
  return page('Sign in', `<main class="login"><div class="card"><p class="eyebrow">Developer workspace</p><h1>Sign in to your dashboard</h1><p class="muted">Access your SATUSEHAT MCP developer workspace with GitHub.</p>${configured ? '<a class="btn primary wide" href="/auth/github">Continue with GitHub →</a>' : '<p class="login-error" role="status">Sign-in is unavailable. Contact the workspace administrator.</p>'}${failed ? '<p class="login-error" role="alert">' + escape(detail || 'Sign-in failed. Try again.') + '</p>' : ''}<p class="meta" style="margin-top:20px">GitHub identifies your sign-in session. Do not submit real patient data or secrets to this workspace.</p><a href="/">Back to website</a></div></main>`);
}
function dashboard(user: Session, stats: CatalogStats, csrf: string) {
  return page('Dashboard', `<main><p class="eyebrow">Developer workspace</p><div style="display:flex;justify-content:space-between;align-items:start;gap:14px;flex-wrap:wrap"><div><h1>Hello, ${escape(user.login)}.</h1><p class="muted">Set up and validate your SATUSEHAT FHIR R4 integration.</p><span class="pill">Signed in with GitHub</span> <span class="pill">v${escape(stats.version)}</span></div><form method="post" action="/auth/logout"><input type="hidden" name="csrf" value="${escape(csrf)}"><button class="btn" type="submit">Sign out</button></form></div>
  <div class="grid"><div class="card stat"><span>API targets</span><strong>${stats.resources}</strong><a href="/docs/catalog/">Browse catalog →</a></div><div class="card stat"><span>Integration playbooks</span><strong>${stats.workflows}</strong><a href="/docs/business-flows/">Browse workflows →</a></div><div class="card stat"><span>Reference endpoints</span><strong>${stats.endpoints}</strong><a href="/docs/catalog/#sources">View sources →</a></div></div>
  <div class="cols"><section class="card"><h2>Integration workspace</h2><p class="muted">Tools available in your workspace.</p><a class="row" href="/dashboard/review/"><h3>AI code review ↗</h3><span>Review a redacted Git diff against SATUSEHAT FHIR integration context.</span></a><a class="row" href="/docs/"><h3>Connect your AI agent ↗</h3><span>Configure MCP for your preferred client.</span></a><a class="row" href="/#validator"><h3>Payload validator ↗</h3><span>Check FHIR JSON using synthetic examples in your browser.</span></a><a class="row" href="/docs/architecture/"><h3>Hospital system blueprint ↗</h3><span>Plan resource mapping and synchronization.</span></a><a class="row" href="/docs/catalog/#tools"><h3>MCP tool catalog ↗</h3><span>${stats.remoteTools} public tools; live API access runs locally.</span></a></section>
  <section class="card"><h2>Test your integration</h2><div class="stack"><p class="muted">1. Choose the workflow for your use case.</p><p class="muted">2. Build a payload using synthetic examples.</p><p class="muted">3. Validate locally and test in the sandbox using authorized credentials.</p></div><p class="notice">This dashboard does not store payloads or healthcare facility credentials. GitHub sign-in does not grant access to patient data or official APIs.</p></section></div></main>`);
}
function reviewPage(csrf: string, enabled: boolean, remaining: number | null, error = '', status = 200, result?: ReviewResult, context?: ReviewContext) {
  const output = result ? `<section aria-labelledby="review-result"><h2 id="review-result">Review result</h2><p>${escape(result.summary)}</p><p class="meta">${context?.files.length ?? 0} files · ${context?.lines.length ?? 0} added lines · ${context?.resourceNames.length ?? 0} catalog resources considered</p>${result.findings.map(f=>`<article class="review-finding"><div class="review-heading"><h3>${escape(f.title)}</h3><span class="pill">${escape(f.severity)}</span></div><p class="review-loc">${escape(f.file)}:${f.line}</p><p>${escape(f.explanation)}</p><p><strong>Suggested change:</strong> ${escape(f.suggestion)}</p></article>`).join('') || '<p class="muted">No issue was evidenced in the submitted diff. This is not a safety or conformance certification.</p>'}</section>` : '';
  return page('AI Code Review', `<main class="review-shell"><a class="meta" href="/dashboard/">← Dashboard</a><div class="review-heading" style="margin-top:20px"><div><h1>AI code review</h1><p class="muted">Review a redacted SATUSEHAT FHIR integration diff. Read-only; no code is executed or changed.</p></div><span class="pill">${enabled && remaining !== null ? remaining + ' / ' + REVIEW_LIMIT + ' reviews left today' : 'Unavailable'}</span></div><p class="meta">Daily limits reset at 00:00 UTC. ${GLOBAL_REVIEW_LIMIT} review attempts are shared across the service. An accepted attempt consumes quota even if the AI fails.</p>
  ${enabled ? '' : '<p class="muted">AI review is not enabled for this workspace yet.</p>'}
  <form class="review-form" method="post" action="/dashboard/review/"><input type="hidden" name="csrf" value="${escape(csrf)}"><label for="diff">Unified Git diff</label><textarea id="diff" name="diff" maxlength="12000" spellcheck="false" required placeholder="git diff --cached"></textarea><p class="meta">Up to 12 KB, 12 files and 180 added lines. Code is sent to Cloudflare Workers AI for inference; this application does not save the diff or review result. Provider data handling may differ. <a href="https://developers.cloudflare.com/workers-ai/platform/data-usage/">Data usage</a>.</p><label class="consent"><input type="checkbox" name="consent" value="yes" required><span>I am authorized to share this redacted diff. It contains no patient data, real identifiers, secrets, or proprietary code I cannot disclose.</span></label><button class="btn primary" type="submit"${!enabled || remaining === 0 ? ' disabled' : ''}>Run review</button></form>${error?'<p class="review-error" role="alert">'+escape(error)+'</p>':''}${output}<p class="meta" style="margin-top:24px">AI findings are suggestions, not clinical or official SATUSEHAT validation. Verify them against documentation and tests.</p></main>`,status);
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
  if (!configured) return path === '/dashboard' && request.method === 'GET' ? redirect('/login/') : page('Sign-in unavailable', '<main><h1>Sign-in is unavailable</h1><a href="/login/">Back</a></main>', 503);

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
  if (path === '/dashboard/review' && (request.method === 'GET' || request.method === 'POST')) {
    const raw = cookie(request,sessionCookie);
    const value = await unseal(raw,secret);
    if (!raw || !isSession(value)) return redirect('/login/');
    const csrf = await actionToken('review',raw,secret);
    const enabled = reviewEnabled(env);
    if (!enabled) return reviewPage(csrf,false,null,'',request.method==='POST'?503:200);
    const db=env.REVIEW_DB!, ai=env.REVIEW_AI!, account=await accountKey(value,secret);
    if (request.method==='GET') {
      try { return reviewPage(csrf,true,await remainingReviews(db,account)); }
      catch { return reviewPage(csrf,false,null,'Review quota service is unavailable.',503); }
    }
    if (!acceptableFormOrigin(request)) return reviewPage(csrf,true,null,'Invalid review request.',403);
    const form=await readReviewForm(request);
    if (!form || !await verifyActionToken('review',form,raw,secret)) return reviewPage(csrf,true,null,'Invalid review request. Reload the page.',403);
    const diff=form.get('diff') || '';
    if (form.get('consent') !== 'yes') return reviewPage(csrf,true,null,'Confirm authorization and redaction before submitting.',400);
    const parsed=reviewContext(diff);
    if (!parsed.ok) return reviewPage(csrf,true,null,parsed.error,400);
    let remaining: number | null;
    try { remaining=await reserveReview(db,account); }
    catch { return reviewPage(csrf,false,null,'Review quota service is unavailable.',503); }
    if (remaining===null) return reviewPage(csrf,true,0,'Daily review limit reached. Try again after 00:00 UTC.',429);
    try {
      // Only the counter persists. Never log source code, AI output, or credentials.
      const result=await runCodeReview(ai,diff,parsed.context);
      return reviewPage(csrf,true,remaining,'',200,result,parsed.context);
    } catch { return reviewPage(csrf,true,remaining,'Review could not be completed. This attempt counts toward your limit.',502); }
  }
  if (path === '/auth/logout' && request.method === 'POST') {
    const raw = cookie(request, sessionCookie);
    if (!raw || !isSession(await unseal(raw,secret)) || !await verifyLogoutToken(request,raw,secret)) {
      return page('Sign-out unavailable', '<main><h1>Sign-out request expired or invalid.</h1><p class="muted">Return to your dashboard and try again.</p><a href="/dashboard/">Back to dashboard</a></main>', 403);
    }
    return redirect('/login/', [setCookie(sessionCookie,'',0),setCookie(stateCookie,'',0)]);
  }
  if (path === '/dashboard' && request.method === 'GET') {
    const raw = cookie(request,sessionCookie);
    const value = await unseal(raw,secret);
    if (!raw || !isSession(value)) return redirect('/login/');
    return dashboard(value,stats,await actionToken('logout',raw,secret));
  }
  return new Response('Not found', { status:404, headers:common });
}
