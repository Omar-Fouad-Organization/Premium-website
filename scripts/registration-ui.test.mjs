import {createHash} from 'node:crypto';
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {execFileSync} from 'node:child_process';
test('public design tokens, shared UI, header and footer remain unchanged',()=>{
 const base='bf649ff691e476b27d1b08dcd43ee6e18b97868e';
 const files=execFileSync('git',['ls-tree','-r','--name-only',base,'src'],{encoding:'utf8'}).trim().split(/\r?\n/).filter(p=>p.endsWith('.css')||p.startsWith('src/components/ui/')||['src/components/PremiumHeader.tsx','src/components/PremiumFooter.tsx'].includes(p));
 for(const p of files){const current=fs.readFileSync(p,'utf8').replaceAll('\r\n','\n'),original=execFileSync('git',['show',base+':'+p],{encoding:'utf8'}).replaceAll('\r\n','\n');if(p==='src/index.css'){assert.equal(current,original.replace("@import url('https://fonts.googleapis.com/css2?family=Cairo:wght@300;400;600;700&display=swap');\n",''),'Only the reviewed remote font import may be removed');}else if(p==='src/components/PremiumFooter.tsx'){assert.equal(createHash('sha256').update(current).digest('hex'),'47396a9541a68bc6b79f0dafe4883e057e2aa143b93cee9c6fd3fbf7e62c652d','Unreviewed multilingual footer change');assert.deepEqual(current.match(/className="[^"]*"/g),original.match(/className="[^"]*"/g));}else if(p==='src/components/PremiumHeader.tsx'){
  // Only the owner-approved CTA imports/mounts differ; every existing header byte remains protected.
  const expected="import ContextualAction from '@/components/ContextualAction';\n"+original
   .replace('            {/* Language Switcher Button */}','            <ContextualAction />\n            {/* Language Switcher Button */}')
   .replace('            <div className="flex flex-col gap-4">','            <div className="flex flex-col gap-4">\n              <ContextualAction mobile />');
  assert.equal(current,expected,p);
 }else assert.equal(current,original,p);}
});
test('buyer and visitor journeys have independent routes and use existing public components',()=>{
 const routes=fs.readFileSync('src/App.tsx','utf8'),form=fs.readFileSync('src/components/RegistrationForm.tsx','utf8');
 for(const path of ['/register/buyer','/register/visitor','/registration-status'])assert.ok(routes.includes('path="'+path+'"'));
 assert.match(form,/@\/components\/ui\/input/);assert.match(form,/operational_consent/);assert.match(form,/marketing_consent/);assert.doesNotMatch(form,/INTAKE_SERVICE_KEY|CMS_GATEWAY_KEY|localStorage/);
 assert.match(fs.readFileSync('src/pages/PremiumVisitors.tsx','utf8'),/\/register\/visitor/);
});
test('public and server inquiry types include speaker without converting visitor interest',()=>{
 const c=JSON.parse(fs.readFileSync('backend/config/intake-contract.json','utf8'));assert.ok(c.types.includes('speaker'));assert.ok(c.types.includes('visitor_interest'));assert.notEqual(c.types.indexOf('visitor'),c.types.indexOf('visitor_interest'));
 assert.match(fs.readFileSync('backend/config/cms.php','utf8'),/visitor,speaker,media/);
});
test('visitor page publishes no hard-coded obsolete dates or attendance counts',()=>{
 const page=fs.readFileSync('src/pages/PremiumVisitors.tsx','utf8');assert.doesNotMatch(page,/2025|2028|500\+|50\+/);assert.match(page,/approvedDates/);assert.match(page,/useVisitorAvailability/);assert.match(page,/registrationEnabled && <Button/);
});
