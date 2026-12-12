import test from 'node:test';
import assert from 'node:assert/strict';
import {audienceFaqs,configuredBrochureUrl,contextualAction} from '../src/lib/publicJourneys.ts';

test('published audience FAQs exclude inactive, unrelated and empty entries while retaining CMS order',()=>{
 const faq={id:'synthetic-general',question:'Synthetic question',answer:'Synthetic answer',is_active:true,category:'general',display_order:2};
 const rows=[faq,{...faq,id:'visitor',category:'VISITORS',display_order:1},{...faq,id:'exhibitor',category:'exhibitors'},{...faq,id:'draft',is_active:false},{...faq,id:'empty',question:''}];
 assert.deepEqual(audienceFaqs(rows,'visitor').map(r=>r.id),['visitor','synthetic-general']);
 assert.deepEqual(audienceFaqs(rows,'exhibitor').map(r=>r.id),['synthetic-general','exhibitor']);
 assert.equal(rows[0].id,'synthetic-general');assert.deepEqual(audienceFaqs([],'visitor'),[]);
});

test('a brochure link requires a configured public URL and rejects executable or credential-bearing values',()=>{
 for(const value of ['', ' ', 'javascript:alert(1)','data:text/html,hello','//other.example/file.pdf','https://user:secret@example.test/guide.pdf','/\\other/file.pdf','/guide\n.pdf'])assert.equal(configuredBrochureUrl(value),null,value);
 assert.equal(configuredBrochureUrl('/brochures/guide.pdf'),'/brochures/guide.pdf');
 assert.equal(configuredBrochureUrl('https://example.test/guide.pdf'),'https://example.test/guide.pdf');
});

test('contextual actions reuse existing routes and do not link to closed visitor registration',()=>{
 assert.equal(contextualAction('/exhibitors').href,'/contact?type=exhibitor&scrollToForm=true');
 assert.equal(contextualAction('/sponsors').href,'/contact?type=sponsor&scrollToForm=true');
 assert.equal(contextualAction('/visitors',false).href,'/visitors#schedule');
 assert.equal(contextualAction('/visitors',true).href,'/register/visitor');
 assert.equal(contextualAction('/register/buyer').href,'/visitors');
 assert.equal(contextualAction('/').href,'/exhibitors');
});
