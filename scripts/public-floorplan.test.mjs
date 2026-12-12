import test from 'node:test';
import assert from 'node:assert/strict';
import {publishedFloorplans,floorplanBackground,filterPublicBooths,boothInquiry,boothEnquiryMessage} from '../src/lib/publicFloorplan.ts';
const booth={id:11,name:'Synthetic A1',status:'available',size_sqm:'12',zone:'Synthetic green',x:10,y:10,width:6,height:2};
const plan={id:3,exhibition_id:7,exhibition_name:'Synthetic exhibition',hall:'Synthetic Hall A',revision:2,width:100,height:60,background_url:'/ERP/api/public/floorplans/3/background?revision=2',keepouts:[],booths:[booth]};

test('public floorplan contract gracefully handles unavailable or malformed publication data',()=>{
 for(const body of [{data:[]},null,{}, {data:[{...plan,revision:0}]}, {data:[{...plan,width:NaN}]}])assert.deepEqual(publishedFloorplans(body),[]);
 const result=publishedFloorplans({data:[{...plan,booths:[booth,{...booth,id:12,width:0}],keepouts:[{x:1,y:1,width:2,height:3,label:'Synthetic entrance'},{x:1,y:1,width:-1,height:2}]}]});
 assert.equal(result.length,1);assert.equal(result[0].booths.length,1);assert.equal(result[0].keepouts.length,1);
});

test('backgrounds stay on the public ERP contract and exact published revision',()=>{
 assert.equal(floorplanBackground(plan),plan.background_url);
 for(const background_url of ['https://elsewhere.test/map.svg','//elsewhere.test/map.svg','javascript:alert(1)','/ERP/api/attachments/3','/ERP/api/public/floorplans/3/background?revision=1','/ERP/api/public/floorplans/3/background?revision=2&token=private'])assert.equal(floorplanBackground({...plan,background_url}),undefined);
});

test('zone, status, decimal size and search filters use published booth facts only',()=>{
 const rows=[booth,{...booth,id:12,name:'Synthetic B1',status:'reserved',zone:'Synthetic blue',size_sqm:24},{...booth,id:13,name:'Synthetic unknown size',size_sqm:null}];
 const filters={zone:'',status:'',min:'',max:'',search:''};
 assert.equal(filterPublicBooths(rows,filters).length,3);
 assert.deepEqual(filterPublicBooths(rows,{...filters,zone:'Synthetic blue'}).map(b=>b.id),[12]);
 assert.deepEqual(filterPublicBooths(rows,{...filters,status:'available',min:'11.5',max:'12.5',search:'a1'}).map(b=>b.id),[11]);
 assert.deepEqual(filterPublicBooths(rows,{...filters,min:'25',max:'12'}),[]);
 assert.deepEqual(filterPublicBooths(rows,{...filters,min:'broken'}),[]);
 assert.equal(boothInquiry(plan,booth),'/contact?type=exhibitor&booth=11&exhibition=7&booth_label=Synthetic%20A1&scrollToForm=true');
});

test('booth context becomes bounded editable text only when both references are valid',()=>{
 const params=new URLSearchParams('booth=11&exhibition=7&booth_label=Synthetic+A1');
 assert.equal(boothEnquiryMessage(params),'Booth enquiry: Synthetic A1 (#11), exhibition #7. Please confirm availability.');
 assert.match(boothEnquiryMessage(params,true),/استفسار عن الجناح/);
 for(const query of ['booth=-1&exhibition=7','booth=1&exhibition=x','booth=01&exhibition=7','booth=9999999999999999&exhibition=7','exhibition=7'])assert.equal(boothEnquiryMessage(new URLSearchParams(query)),'');
 assert.equal(boothEnquiryMessage(new URLSearchParams('booth=11&exhibition=7&booth_label=%3C%3E%0A')),'Booth enquiry: #11, exhibition #7. Please confirm availability.');
 assert(boothEnquiryMessage(new URLSearchParams('booth=11&exhibition=7&booth_label='+('x'.repeat(1000)))).length<220);
});
