import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import worker, { type WorkerEnv } from '../worker/src/worker.js';
import { reserveReview, remainingReviews, reviewContext, GLOBAL_REVIEW_LIMIT, runCodeReview, type ReviewEnv } from '../worker/src/codeReview.js';

const origin='https://satusehat-mcp.ignitrondev.space';
const diff=['diff --git a/integration.ts b/integration.ts','--- a/integration.ts','+++ b/integration.ts','@@ -1,1 +1,3 @@',' existing();','+import { Encounter } from "./types";','+send({ resourceType: "Encounter" });'].join('\n');
function database() {
  const db=new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../worker/migrations/0001_review_usage.sql',import.meta.url),'utf8'));
  const binding: NonNullable<ReviewEnv['REVIEW_DB']> = {
    prepare(sql) {
      let args: Record<string,string|number>={};
      const statement={
        bind(...values:(string|number)[]){args=Object.fromEntries(values.map((v,i)=>[String(i+1),v]));return statement;},
        async first<T>() {return (db.prepare(sql).get(args) as T|undefined) ?? null;},
        async run(){return db.prepare(sql).run(args);},
      };
      return statement;
    },
  };
  return {db,binding};
}
const finding={severity:'medium',file:'integration.ts',line:3,title:'Check encounter fields',explanation:'Required references need verification.',suggestion:'Validate the Encounter payload first.'};
const result={summary:'Check the encounter payload.',findings:[finding]};
const ai=()=>({run:vi.fn(async()=>({response:JSON.stringify(result)}))});
const config: WorkerEnv={ASSETS:{fetch:async()=>new Response('asset')},GITHUB_CLIENT_ID:'fake-id',GITHUB_CLIENT_SECRET:'fake-secret',DASHBOARD_SESSION_SECRET:'synthetic-test-session-signing-key-32-bytes'};
const call=(path:string, env=config, init?:RequestInit)=>worker.fetch(new Request(origin+path,init),env);
const pair=(r:Response,name:string)=>r.headers.getSetCookie().find(v=>v.startsWith(name+'='))!.split(';')[0]!;
async function signIn(env:WorkerEnv) {
  const start=await call('/auth/github',env);
  const state=new URL(start.headers.get('Location')!).searchParams.get('state')!;
  vi.stubGlobal('fetch',vi.fn().mockResolvedValueOnce(Response.json({access_token:'fake-token'})).mockResolvedValueOnce(Response.json({id:4321,login:'test-dev'})));
  const r=await call('/auth/github/callback?code=test&state='+state,env,{headers:{Cookie:pair(start,'__Host-satusehat_oauth')}});
  expect(r.headers.get('Location')).toBe('/dashboard/');
  return pair(r,'__Host-satusehat_session');
}
afterEach(()=>vi.unstubAllGlobals());

describe('AI review workspace',()=>{
  it('extracts added line locations, resources and imports; refuses suspicious and oversized input',()=>{
    const p=reviewContext(diff);
    expect(p).toMatchObject({ok:true,context:{files:['integration.ts'],resourceNames:['Encounter'],lines:[{line:2},{line:3}]}});
    expect(reviewContext(diff+'\n+client_secret = "synthetic-sensitive-value"')).toMatchObject({ok:false});
    expect(reviewContext('x'.repeat(12001))).toMatchObject({ok:false});
    expect(reviewContext('not a git diff')).toMatchObject({ok:false});
  });

  it('atomically enforces personal and service-wide daily limits with actual SQLite',async()=>{
    const {db,binding}=database();
    try {
      const date=new Date('2026-12-27T12:00:00Z');
      const attempts=await Promise.all(Array.from({length:6},()=>reserveReview(binding,'one',date)));
      expect(attempts.filter(a=>a!==null)).toEqual([2,1,0]);
      expect(await remainingReviews(binding,'one',date)).toBe(0);
      const global=await Promise.all(Array.from({length:GLOBAL_REVIEW_LIMIT+10},(_,i)=>reserveReview(binding,'other-'+i,date)));
      expect(global.filter(a=>a!==null)).toHaveLength(GLOBAL_REVIEW_LIMIT-3);
      expect(await remainingReviews(binding,'new',date)).toBe(0);
      expect(await reserveReview(binding,'one',new Date('2026-12-28T00:00:00Z'))).toBe(2);
      const keys=db.prepare('SELECT * FROM review_usage').all();
      expect(Object.keys(keys[0]!)).toEqual(['day','account_key','attempts']);
    } finally {db.close();}
  });

  it('rejects fabricated line locations rather than displaying ungrounded findings',async()=>{
    const p=reviewContext(diff);
    if (!p.ok) throw Error('fixture failed');
    const model={run:vi.fn(async()=>({response:JSON.stringify({...result,findings:[{...finding,line:999}]})}))};
    await expect(runCodeReview(model,diff,p.context)).rejects.toThrow('Unverified review location');
  });

  it('protects review with login, opt-in, CSRF, input validation, enforced quotas and escaped result',async()=>{
    const {db,binding}=database();
    const model=ai();
    const env={...config,REVIEW_ENABLED:'true',REVIEW_AI:model,REVIEW_DB:binding};
    try {
      expect((await call('/dashboard/review/',env)).headers.get('Location')).toBe('/login/');
      const session=await signIn(env);
      const page=await call('/dashboard/review/',env,{headers:{Cookie:session}});
      const html=await page.text();
      const csrf=html.match(/name="csrf" value="([A-Za-z0-9_-]{43})"/)?.[1];
      expect(csrf).toBeTruthy();
      expect(html).toContain('3 / 3 reviews left today');
      const post=(params:Record<string,string>,originHeader='null',selectedEnv:WorkerEnv=env)=>call('/dashboard/review/',selectedEnv,{method:'POST',headers:{Cookie:session,Origin:originHeader},body:new URLSearchParams(params)});
      const valid={csrf:csrf!,consent:'yes',diff};
      expect((await post(valid,'null',{...env,REVIEW_ENABLED:'false'})).status).toBe(503);
      expect((await post(valid,'https://evil.invalid')).status).toBe(403);
      expect((await post({...valid,csrf:'bad'})).status).toBe(403);
      expect((await post({...valid,consent:'no'})).status).toBe(400);
      expect((await post({...valid,diff:diff+'\n+client_secret = "synthetic-sensitive-value"'})).status).toBe(400);
      expect(model.run).not.toHaveBeenCalled();
      model.run.mockResolvedValueOnce({response:JSON.stringify({...result,summary:'<script>bad()</script>'})});
      const reviewed=await post(valid);
      expect(reviewed.status).toBe(200);
      const output=await reviewed.text();
      expect(output).toContain('&lt;script&gt;bad()&lt;/script&gt;');
      expect(output).not.toContain('<script>bad()');
      expect(output).toContain('integration.ts:3');
      expect(output).not.toContain('send({ resourceType');
      expect(model.run.mock.calls).toHaveLength(1);
      model.run.mockRejectedValueOnce(new Error('private provider error'));
      const failed=await post(valid);
      expect(failed.status).toBe(502);
      expect(await failed.text()).not.toContain('private provider error');
      expect((await post(valid)).status).toBe(200);
      expect((await post(valid)).status).toBe(429);
      expect(model.run.mock.calls).toHaveLength(3);
      expect(db.prepare('SELECT sum(attempts) AS total FROM review_usage').get()).toMatchObject({total:3});
    } finally {db.close();}
  });
});
