import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {sponsorCards} from '../src/lib/sponsorCards.ts';

test('published sponsor cards reflect CMS values and never show inactive or exhibitor packages',()=>{
  const row={package_type:'sponsor',is_active:true,package_name:'Synthetic CMS package',price:'By quotation',features:['Synthetic benefit'],is_popular:true,display_order:2};
  assert.deepEqual(sponsorCards([row,{...row,package_name:'Unpublished',is_active:false},{...row,package_type:'exhibitor'}]),[{tier:'Synthetic CMS package',tagline:'',price:'By quotation',features:['Synthetic benefit'],highlight:true}]);
  assert.deepEqual(sponsorCards([]),[]);
});
test('active exhibitors and sponsors use the existing bilingual page-content contract',()=>{
  for(const page of ['Exhibitors','Sponsors','Content','Sectors','Visitors','Contact']){const source=fs.readFileSync('src/pages/Premium'+page+'.tsx','utf8');assert.ok(source.includes('usePageContent('+JSON.stringify(page.toLowerCase())+')'));assert.ok(source.includes(page.toLowerCase()+'_page_title'));}
});

test('edition pages retain premium layout and localized, nonbinding actions',()=>{
 const layout=fs.readFileSync('src/components/Edition.tsx','utf8');
 for(const token of ['card-premium','container-premium','text-premium-heading','btn-premium-primary','PremiumHeader','PremiumFooter'])assert.ok(layout.includes(token));
 const {pages}=JSON.parse(fs.readFileSync('src/lib/edition.json'));
 for(const fields of Object.values(pages))for(const [en,ar] of Object.values(fields)){
   assert.ok(en && /[ء-ي]/.test(ar));assert.doesNotMatch(en,/2027|guaranteed ROI|leading platform/i);
 }
 assert.equal(Object.keys(pages.sectors).filter(k=>k.endsWith('.name')).length,6);
 assert.equal(Object.keys(pages.faq).filter(k=>k.endsWith('.answer')).length,10);
 for(const type of ['exhibitor','sponsor','visitor_interest'])assert.ok(layout.includes('/contact?type='+type+'&scrollToForm=true'));
});
