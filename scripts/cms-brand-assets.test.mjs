import test from 'node:test';
import assert from 'node:assert/strict';
import {bundledBrandLogo,publicBrandImage,isBundledLogoSheet,faviconMime} from '../src/lib/brandAssets.ts';

test('only the original bundled logo path is a variation sheet',()=>{
 assert.equal(isBundledLogoSheet(bundledBrandLogo),true);
 assert.equal(isBundledLogoSheet('https://public.example.test'+bundledBrandLogo),true);
 for(const src of ['/storage/premium_logos/test.webp','/storage/premium_logos/'+bundledBrandLogo.split('/').pop(),'/storage/test.webp?old='+bundledBrandLogo])assert.equal(isBundledLogoSheet(src),false);
});
test('missing or unsafe public brand sources keep the real bundled fallback',()=>{
 for(const src of ['', 'javascript:alert(1)', '//unknown.example.test/image.png','data:image/svg+xml,test'])assert.equal(publicBrandImage(src),bundledBrandLogo);
 for(const src of ['/storage/premium_logos/test.png','https://public.example.test/logo.webp'])assert.equal(publicBrandImage(src),src);
 assert.equal(publicBrandImage('', '/favicon.ico'),'/favicon.ico');
});
test('favicon MIME follows the saved filename rather than the old ICO declaration',()=>{
 assert.equal(faviconMime('/storage/premium_logos/random.png'),'image/png');
 assert.equal(faviconMime('https://public.example.test/random.WEBP?version=1'),'image/webp');
 assert.equal(faviconMime('/favicon.ico'),'image/x-icon');
 assert.equal(faviconMime('https://public.example.test/image'),undefined);
});

test('logo renditions target only safe local public uploads',async()=>{
 const {publicLogoSources}=await import('../src/lib/brandAssets.ts');
 assert.match(publicLogoSources('/storage/premium_logos/synthetic.png'),/^\/api\/public-logos\/synthetic.png\/480.webp 480w/);
 for(const source of ['https://public.example.test/logo.png','/storage/private/secret.png','/storage/premium_logos/../secret.png','/storage/premium_logos/animated.gif'])assert.equal(publicLogoSources(source),undefined);
});

test('absolute CMS logos optimize only the current verified origin',async()=>{
 const {publicLogoSources}=await import('../src/lib/brandAssets.ts');
 const origin='https://greenlife-expo.com',path='/storage/premium_logos/synthetic.png';
 assert.equal(publicLogoSources(origin+path,origin),publicLogoSources(path,origin));
 for(const source of ['https://other.example.test'+path,origin+path+'?v=secret',origin+path+'#private','https://greenlife-expo.com.evil.test'+path])assert.equal(publicLogoSources(source,origin),undefined);
});
