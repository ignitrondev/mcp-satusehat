import { afterEach, describe, expect, it, vi } from 'vitest';
import worker, { type WorkerEnv } from '../worker/src/worker.js';
const origin = 'https://satusehat-mcp.ignitrondev.space';
const env: WorkerEnv = {
  ASSETS: { fetch: async () => new Response('public asset') },
  GITHUB_CLIENT_ID: 'mock-client',
  GITHUB_CLIENT_SECRET: 'mock-secret',
  DASHBOARD_SESSION_SECRET: 'mock-session-secret-only-for-test-32-bytes',
};
const request = (path: string, init?: RequestInit, config = env) => worker.fetch(new Request(origin+path,init),config);
const cookiePair = (res: Response, name: string) => res.headers.getSetCookie().find(value => value.startsWith(name+'='))!.split(';')[0]!;
afterEach(()=>{vi.unstubAllGlobals();vi.useRealTimers()});
describe('developer dashboard requires a real OAuth session', () => {
  it('does not protect the public documentation or reference API', async()=>{
    expect(await (await request('/id/')).text()).toBe('public asset');
    expect((await request('/health')).status).toBe(200);
    const tools=await request('/mcp',{method:'POST',body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/list'})});
    expect((await tools.json() as {result:{tools:unknown[]}}).result.tools).toHaveLength(7);
  });
  it('fails closed if auth is unconfigured or a visitor is signed out', async()=>{
    expect((await request('/dashboard/')).headers.get('Location')).toBe('/login/');
    expect((await request('/dashboard/',undefined,{ASSETS:env.ASSETS})).headers.get('Location')).toBe('/login/');
    expect((await request('/auth/github',undefined,{ASSETS:env.ASSETS})).status).toBe(503);
    const login=await request('/login/');
    expect(await login.text()).toContain('Continue with GitHub');
    expect(login.headers.get('Cache-Control')).toContain('no-store');
  });
  it('rejects missing, mismatched and expired OAuth state without exchanging a code',async()=>{
    const fetch=vi.fn();vi.stubGlobal('fetch',fetch);
    const start=await request('/auth/github');
    const auth=new URL(start.headers.get('Location')!);
    expect(auth.origin).toBe('https://github.com');
    expect(auth.searchParams.get('code_challenge_method')).toBe('S256');
    expect(start.headers.getSetCookie()[0]).toMatch(/Secure; HttpOnly; SameSite=Lax/);
    const cookie=cookiePair(start,'__Host-satusehat_oauth');
    expect((await request('/auth/github/callback?state=wrong&code=test',{headers:{Cookie:cookie}})).headers.get('Location')).toContain('reason=state');
    const valid='/auth/github/callback?state='+auth.searchParams.get('state')+'&code=test';
    expect((await request(valid)).headers.get('Location')).toContain('reason=session');
    vi.useFakeTimers();vi.setSystemTime(Date.now()+11*60*1000);
    expect((await request(valid,{headers:{Cookie:cookie}})).headers.get('Location')).toContain('reason=session');
    expect(fetch).not.toHaveBeenCalled();
  });
  it('reports fixed OAuth failure categories without disclosing provider messages or tokens',async()=>{
    const start=await request('/auth/github');
    const state=new URL(start.headers.get('Location')!).searchParams.get('state');
    const oauthCookie=cookiePair(start,'__Host-satusehat_oauth');
    const callback='/auth/github/callback?code=mock-private-code&state='+state;
    const init={headers:{Cookie:oauthCookie}};
    const fetch=vi.fn();
    vi.stubGlobal('fetch',fetch);
    for(const [error,reason] of [
      ['incorrect_client_credentials','credentials'],
      ['redirect_uri_mismatch','callback'],
      ['arbitrary-provider-error','exchange'],
    ]){
      fetch.mockResolvedValueOnce(Response.json({error,error_description:'mock-sensitive-message'}));
      const res=await request(callback,init);
      expect(res.headers.get('Location')).toBe('/login/?error=oauth&reason='+reason);
      expect(res.headers.getSetCookie()).toEqual(expect.arrayContaining([expect.stringContaining('Max-Age=0')]));
      expect(res.headers.getSetCookie().some(c=>c.startsWith('__Host-satusehat_session='))).toBe(false);
      expect(res.headers.get('Location')).not.toContain('mock-private-code');
    }
    fetch.mockResolvedValueOnce(Response.json({access_token:'mock-private-token'})).mockResolvedValueOnce(new Response(null,{status:403}));
    expect((await request(callback,init)).headers.get('Location')).toContain('reason=profile');
    fetch.mockRejectedValueOnce(new Error('mock-sensitive-message'));
    expect((await request(callback,init)).headers.get('Location')).toContain('reason=network');
    expect((await request('/auth/github/callback?error=access_denied')).headers.get('Location')).toContain('reason=cancelled');
    const page=await request('/login/?error=oauth&reason=credentials');
    const errorHtml=await page.text();
    expect(errorHtml).toContain('<html lang="en">');
    expect(errorHtml).toContain('<p class="login-error" role="alert">GitHub authentication is misconfigured.');
    expect(errorHtml).not.toContain('class="notice" role="alert"');
    expect(errorHtml).toContain('href="/docs/"');
    expect(await (await request('/login/?error=oauth&reason=mock-sensitive-message')).text()).not.toContain('mock-sensitive-message');
  });
  it('uses a compatible manual redirect mode and refuses redirects at both OAuth endpoints',async()=>{
    const start=await request('/auth/github');
    const state=new URL(start.headers.get('Location')!).searchParams.get('state');
    const oauthCookie=cookiePair(start,'__Host-satusehat_oauth');
    const callback='/auth/github/callback?code=mock-code&state='+state;
    const init={headers:{Cookie:oauthCookie}};
    for(const stage of ['token','profile']){
      const fetch=vi.fn(async (_url: string, options: RequestInit)=>{
        // Workers compatibility_date 2025-04-01 rejects redirect:error before sending.
        if(options.redirect==='error') throw new TypeError('unsupported redirect mode');
        expect(options.redirect).toBe('manual');
        if(stage==='profile' && fetch.mock.calls.length===1) return Response.json({access_token:'mock-token'});
        return new Response(null,{status:302,headers:{Location:'https://unexpected.invalid/'}});
      });
      vi.stubGlobal('fetch',fetch);
      const response=await request(callback,init);
      expect(response.headers.get('Location')).toContain(stage==='token'?'reason=exchange':'reason=profile');
      expect(fetch).toHaveBeenCalledTimes(stage==='token'?1:2);
      expect(response.headers.getSetCookie().some(value=>value.startsWith('__Host-satusehat_session='))).toBe(false);
    }
  });
  it('authenticates with GitHub, serves a no-store dashboard, rejects cookie tampering, and logs out',async()=>{
    const start=await request('/auth/github');
    const state=new URL(start.headers.get('Location')!).searchParams.get('state');
    const oauthCookie=cookiePair(start,'__Host-satusehat_oauth');
    const fetch=vi.fn().mockResolvedValueOnce(Response.json({access_token:'mock-oauth-token'})).mockResolvedValueOnce(Response.json({id:123,login:'example-dev'}));
    vi.stubGlobal('fetch',fetch);
    const cb=await request('/auth/github/callback?code=test&state='+state,{headers:{Cookie:oauthCookie}});
    expect(cb.headers.get('Location')).toBe('/dashboard/');
    expect(fetch.mock.calls[0]![0]).toBe('https://github.com/login/oauth/access_token');
    expect(fetch.mock.calls[0]![1].body.get('code_verifier')).toBeTruthy();
    expect(fetch.mock.calls[1]![0]).toBe('https://api.github.com/user');
    const session=cookiePair(cb,'__Host-satusehat_session');
    expect(session).not.toContain('mock-oauth-token');
    const home=await request('/dashboard/',{headers:{Cookie:session}});
    expect(home.status).toBe(200);
    expect(home.headers.get('Cache-Control')).toContain('no-store');
    const html=await home.text();
    expect(html).toContain('Hello, example-dev.');
    const csrf=html.match(/name="csrf" value="([A-Za-z0-9_-]{43})"/)?.[1];
    expect(csrf).toBeTruthy();
    expect(html).not.toContain(session.split('=')[1]);
    const post=(originHeader: string | undefined, csrfValue: string | undefined, cookie=session, fetchSite?: string)=>request('/auth/logout',{
      method:'POST',headers:{Cookie:cookie,...(originHeader===undefined?{}:{Origin:originHeader}),...(fetchSite?{'Sec-Fetch-Site':fetchSite}:{})},
      body:new URLSearchParams(csrfValue===undefined?{}:{csrf:csrfValue}),
    });
    const split = session.lastIndexOf('.') + 1;
    const tampered = session.slice(0, split) + (session[split] === 'A' ? 'B' : 'A') + session.slice(split + 1);
    expect((await request('/dashboard/',{headers:{Cookie:tampered}})).headers.get('Location')).toBe('/login/');
    expect((await post('https://other.invalid',csrf)).status).toBe(403);
    expect((await post('null',csrf,session,'cross-site')).status).toBe(403);
    expect((await post('null',undefined)).status).toBe(403);
    expect((await post(origin,'a'.repeat(43)===csrf?'b'.repeat(43):'a'.repeat(43))).status).toBe(403);
    expect((await post('null',csrf,tampered)).status).toBe(403);
    const otherStart=await request('/auth/github');
    const otherState=new URL(otherStart.headers.get('Location')!).searchParams.get('state');
    fetch.mockResolvedValueOnce(Response.json({access_token:'mock-other-token'})).mockResolvedValueOnce(Response.json({id:456,login:'other-dev'}));
    const otherCb=await request('/auth/github/callback?code=test&state='+otherState,{headers:{Cookie:cookiePair(otherStart,'__Host-satusehat_oauth')}});
    const otherSession=cookiePair(otherCb,'__Host-satusehat_session');
    expect((await post('null',csrf,otherSession)).status).toBe(403);
    expect((await request('/auth/logout',{headers:{Cookie:session}})).status).toBe(404);
    expect((await post(origin,csrf)).status).toBe(303);
    expect((await post(undefined,csrf)).status).toBe(303);
    // Referrer-Policy: no-referrer can serialize an HTML form's Origin as "null".
    const logout=await post('null',csrf);
    expect(logout.headers.get('Location')).toBe('/login/');
    expect(logout.headers.getSetCookie()).toEqual(expect.arrayContaining([expect.stringContaining('Max-Age=0')]));
    vi.useFakeTimers();vi.setSystemTime(Date.now()+9*60*60*1000);
    expect((await request('/dashboard/',{headers:{Cookie:session}})).headers.get('Location')).toBe('/login/');
    expect((await post('null',csrf)).status).toBe(403);
  });
  it('rejects auth on alternate hostnames',async()=>{
    const res=await worker.fetch(new Request('https://preview.invalid/auth/github'),env);
    expect(res.status).toBe(404);
  });
});
