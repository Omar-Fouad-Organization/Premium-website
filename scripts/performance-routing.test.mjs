import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
const moduleFrom = async path => import('data:text/javascript;base64,'+Buffer.from(ts.transpileModule(fs.readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText).toString('base64'));
const {cleanLegacyRoute}=await moduleFrom('src/lib/legacyRoutes.ts');
test('old public hash bookmarks upgrade to same-origin clean paths, preserving query and anchor',()=>{
 let target='';cleanLegacyRoute({pathname:'/',hash:'#/exhibitors?category=1#packages'},{state:null,replaceState:(s,t,u)=>target=u});assert.equal(target,'/exhibitors?category=1#packages');
 for(const hash of ['#//evil.test/a','#/api/auth/me','#/ERP/','#/storage/private','#/\\evil.test','#/about\n']) cleanLegacyRoute({pathname:'/',hash},{state:null,replaceState:()=>assert.fail('unsafe destination accepted')});
 cleanLegacyRoute({pathname:'/about',hash:'#section'},{state:null,replaceState:()=>assert.fail('ordinary anchor modified')});
});
test('legacy activation proof is scrubbed before upgrading route; secrets never move into request path',async()=>{
 const {captureProof}=await moduleFrom('src/portal/entryProof.ts');let url='';const location={pathname:'/',search:'',hash:'#/portal/activate?email=synthetic%40example.test&token='+'s'.repeat(64)};const history={state:null,replaceState:(s,t,u)=>{url=u;const p=new URL(u,'https://example.test');location.pathname=p.pathname;location.hash=p.hash;location.search=p.search;}};
 assert.equal(captureProof(location,history).token,'s'.repeat(64));cleanLegacyRoute(location,history);assert.equal(url,'/portal/activate');assert(!url.includes('token'));
});
test('only overlapping public CMS reads coalesce; subsequent reads are fresh and admin/private reads never coalesce',async()=>{
 const oldWindow=globalThis.window,oldFetch=globalThis.fetch;globalThis.window={location:{pathname:'/',hash:''}};let count=0,release;globalThis.fetch=async()=>{count++;await new Promise(r=>release=r);return {ok:true,status:200,json:async()=>({data:[{value:count}]})};};
 try{const {request}=await moduleFrom('src/integrations/api/client.ts');const a=request('/resources/site_settings'),b=request('/resources/site_settings');assert.equal(count,1);release();assert.deepEqual(await a,await b);const c=request('/resources/site_settings');assert.equal(count,2);release();await c;
 let urls=[];globalThis.fetch=async url=>{urls.push(url);return {ok:true,status:200,json:async()=>({data:[]})};};window.location.pathname='/admin/settings';await Promise.all([request('/resources/site_settings'),request('/resources/site_settings')]);assert.deepEqual(urls,['/api/admin/resources/site_settings','/api/admin/resources/site_settings']);urls=[];await Promise.all([request('/auth/me'),request('/auth/me')]);assert.equal(urls.length,2);
 for(const [pathname,hash] of [['/admin/login',''],['/admin/login/',''],['/','#/admin/login?next=dashboard'],['/about','#/admin/settings']]){
   urls=[];window.location={pathname,hash};await request('/resources/site_settings');
   assert.deepEqual(urls,['/api/resources/site_settings']);
 }
 }finally{globalThis.window=oldWindow;globalThis.fetch=oldFetch;}
});
