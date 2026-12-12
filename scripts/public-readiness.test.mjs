import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { contactDetails, venueMap, intakeOpen, visitorOpen } from '../src/lib/venueDetails.ts';
import { packageCards } from '../src/lib/sponsorCards.ts';
import { publishedHighlights } from '../src/lib/publicStatistics.ts';

const get = values => (key, fallback = '') => values[key] ?? fallback;
test('missing or sample contact data never creates an invented destination', () => {
  const empty = contactDetails(get({ contact_phone: '+20 123 456 7890', contact_email: 'info@greenlifeexpo.com', social_facebook:'https://facebook.com/' }));
  assert.deepEqual(Object.values(empty), ['', '', '', '', '', '']);
  const valid = contactDetails(get({ contact_phone:'+20 100 987 6543',contact_email:'desk@expo.example',facebook_url:'https://facebook.com/organizer' }));
  assert.equal(valid.contact_phone, '+20 100 987 6543');
  assert.equal(valid.contact_email, 'desk@expo.example');
  assert.equal(valid.social_facebook, 'https://facebook.com/organizer');
});
test('maps require a validated embed or a complete in-range coordinate pair', () => {
  for (const data of [{}, {map_latitude:'12'}, {map_latitude:'91',map_longitude:'1'}, {map_embed_url:'https://www.google.com.example/maps'}, {map_embed_url:'https://www.google.com/maps/embed?pb=3453.123456789'}]) assert.equal(venueMap(get(data)), null);
  assert.match(venueMap(get({map_latitude:'0',map_longitude:'-12.3'})), /q=0%2C-12.3/);
  assert.equal(venueMap(get({map_embed_url:'https://www.google.com/maps/embed?pb=abc'})), 'https://www.google.com/maps/embed?pb=abc');
});
test('a closed, incomplete or rehearsal policy never offers registration, and enabled tickets need visit dates', () => {
  const current = {open:true,policy_version:'approved',privacy_notice_en:'Notice',privacy_notice_ar:'إشعار',dates:[]};
  assert.equal(intakeOpen(current), true);
  for (const delta of [{open:false},{privacy_notice_ar:''},{policy_version:'phase12-synthetic-v1'}]) assert.equal(intakeOpen({...current,...delta}), false);
  assert.equal(visitorOpen(current,true),false);
  assert.equal(visitorOpen({...current,dates:['2030-01-02']},true),true);
});
test('only named, active exhibitor packages appear in the exhibitor journey', () => {
  const row = {package_name:'Stand', package_type:'exhibitor', is_active:true};
  const rows = [row, {...row,package_type:'sponsor'}, {...row,is_active:false}, {...row,package_name:' '}];
  assert.deepEqual(packageCards(rows,'exhibitor').map(x=>x.tier), ['Stand']);
});
test('no public dummy routes or default highlights, and audience metrics stay hidden', () => {
  assert.doesNotMatch(fs.readFileSync('src/App.tsx','utf8'), /photo-test|admin\/demo|PhotoTest|DemoLayout/);
  assert.deepEqual(publishedHighlights(get({})), []);
  assert.deepEqual(publishedHighlights(get({'highlights.title_1':'81', 'highlights.label_1':'زوار المعرض'})), []);
  assert.equal(publishedHighlights(get({'highlights.title_1':'Organic', 'highlights.label_1':'Products'})).length, 1);
});
