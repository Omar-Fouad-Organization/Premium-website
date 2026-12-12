import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const edition = JSON.parse(fs.readFileSync(new URL('../backend/resources/seo-edition.json',import.meta.url)))
test('Public edition has paired content, complete sector links and unique metadata',()=>{
 const titles = new Set()
 for(const [key,fields] of Object.entries(edition.pages)){
   if(key==='floor_plan')continue
   const blog=edition.blogs.find(post=>post.slug===key)
   for(const locale of [0,1]){
     const title=fields['editorial.title'][locale]
     assert(title && !titles.has(title))
     titles.add(title)
     const html=blog?blog[locale?'content_ar':'content']:fields['editorial.body'][locale]
     assert(html && (!locale||/\p{Script=Arabic}/u.test(html)))
     assert.doesNotMatch(html,/<script|Implementation note|Primary CTA:|\*\*/)
     if(key==='sectors')for(const path of ['natural-beauty-personal-care','natural-organic-food-beverages'])assert(html.includes('/sectors/'+path))
     if(blog)assert(html.includes('<table>'))
   }
 }
 assert.equal(titles.size,28)
 assert.equal(new Set(edition.blogs.map(post=>post.slug)).size,3)
})
