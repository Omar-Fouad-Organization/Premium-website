import {test} from 'node:test';
import assert from 'node:assert/strict';
import {configuredBrandImage,bundledBrandLogo} from '../src/lib/brandAssets.ts';

test('loading, invalid and legacy CMS values cannot render sample branding',()=>{
  for(const path of ['',bundledBrandLogo,'/favicon.ico?v=2','/images/green-life-logo-sheet-384.webp','javascript:void(0)']){
    assert.equal(configuredBrandImage(path),'');
  }
  assert.equal(configuredBrandImage('/storage/premium_logos/current.png'),'/storage/premium_logos/current.png');
});
