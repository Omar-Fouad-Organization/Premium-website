import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {pages,publicSeo,origin} from '../src/lib/publicSeo.ts';

test('public search pages match the sitemap and have unique bilingual metadata',()=>{
  assert.deepEqual(Object.keys(pages).sort(),Array.from(fs.readFileSync('public/sitemap.xml','utf8').matchAll(/<loc>([^<]+)<\/loc>/g),m=>new URL(m[1]).pathname).sort());
  for(const ar of [false,true]){
    const rows=Object.keys(pages).map(p=>publicSeo(p,ar));
    for(const field of ['name','description','url'])assert.equal(new Set(rows.map(r=>r[field])).size,9);
    for(const row of rows){
      assert.equal(row.graph['@graph'][2].url,row.url);
      assert.equal(row.graph['@graph'][2].inLanguage,ar?'ar':'en');
      assert.ok(row.image.startsWith(origin+'/'));
      assert.doesNotMatch(JSON.stringify(row.graph),/startDate|endDate|aggregateRating|ticketPrice/);
    }
  }
});
test('no marketing documents for private pages, query parameters or arbitrary slugs',()=>{
  for(const key of ['/admin','/ERP/','/register/buyer','/portal','/contact?token=x','/blog/unpublished','constructor'])assert.equal(publicSeo(key),null);
});
