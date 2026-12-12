export type PublicBooth={id:number;name:string;status:string;size_sqm?:number|string|null;footprint_width_m?:number|string|null;footprint_depth_m?:number|string|null;zone?:string|null;x:number;y:number;width:number;height:number};
export type PublicKeepout={id?:number|string;label?:string;kind?:string;x:number;y:number;width:number;height:number};
export type PublicFloorplan={id:number;exhibition_id:number;exhibition_name:string;hall:string;revision:number;width:number;height:number;background_url?:string|null;keepouts:PublicKeepout[];booths:PublicBooth[]};

function geometry(value:unknown):value is {x:number;y:number;width:number;height:number}{const v=value as Record<string,unknown>|null;return !!v&&['x','y','width','height'].every(k=>typeof v[k]==='number'&&Number.isFinite(v[k]))&&Number(v.width)>0&&Number(v.height)>0;}

/** Consume only the dedicated publication contract, never private ERP/CMS booth records. */
export function publishedFloorplans(body:unknown):PublicFloorplan[]{
 const rows=(body as {data?:unknown})?.data;if(!Array.isArray(rows))return [];
 return rows.filter((r):r is PublicFloorplan=>!!r&&Number.isSafeInteger(r.id)&&r.id>0&&Number.isSafeInteger(r.exhibition_id)&&r.exhibition_id>0&&Number.isSafeInteger(r.revision)&&r.revision>0&&typeof r.width==='number'&&Number.isFinite(r.width)&&r.width>0&&typeof r.height==='number'&&Number.isFinite(r.height)&&r.height>0&&typeof r.hall==='string'&&typeof r.exhibition_name==='string'&&Array.isArray(r.booths))
  .map(r=>({...r,booths:r.booths.filter(b=>Number.isSafeInteger(b.id)&&b.id>0&&typeof b.name==='string'&&typeof b.status==='string'&&geometry(b)),keepouts:Array.isArray(r.keepouts)?r.keepouts.filter(geometry):[]}));
}

export function floorplanBackground(plan:PublicFloorplan):string|undefined {
 if(typeof plan.background_url!=='string')return;
 const expected='/ERP/api/public/floorplans/'+plan.id+'/background';
 try {const u=new URL(plan.background_url,'https://public-floorplan.invalid');if(u.origin==='https://public-floorplan.invalid'&&u.pathname===expected&&u.searchParams.get('revision')===String(plan.revision)&&Array.from(u.searchParams.keys()).length===1&&!u.hash)return u.pathname+u.search;}catch{/* An unsafe or mismatched background is never rendered. */}
}

export function boothInquiry(plan:PublicFloorplan,booth:PublicBooth):string{return '/contact?type=exhibitor&booth='+encodeURIComponent(booth.id)+'&exhibition='+encodeURIComponent(plan.exhibition_id)+'&booth_label='+encodeURIComponent(booth.name.trim().slice(0,120))+'&scrollToForm=true';}

/** URL context is an editable enquiry message, never a trusted allocation command. */
export function boothEnquiryMessage(params:Pick<URLSearchParams,'get'>,arabic=false):string {
 const booth=params.get('booth')||'',exhibition=params.get('exhibition')||'';
 if(!/^[1-9]\d{0,14}$/.test(booth)||!/^[1-9]\d{0,14}$/.test(exhibition))return '';
 const label=(params.get('booth_label')||'').replace(/[\u0000-\u001f\u007f<>]/g,'').trim().slice(0,120);
 const reference=label?label+' (#'+booth+')':'#'+booth;
 return arabic?'استفسار عن الجناح '+reference+'، المعرض #'+exhibition+'. يرجى تأكيد التوافر.':'Booth enquiry: '+reference+', exhibition #'+exhibition+'. Please confirm availability.';
}

export function filterPublicBooths(booths:PublicBooth[],filters:{zone:string;status:string;min:string;max:string;search:string}):PublicBooth[]{
 const min=filters.min.trim()===''?null:Number(filters.min),max=filters.max.trim()===''?null:Number(filters.max);
 if((min!==null&&(!Number.isFinite(min)||min<0))||(max!==null&&(!Number.isFinite(max)||max<0))||(min!==null&&max!==null&&min>max))return [];
 const search=filters.search.trim().toLocaleLowerCase();
 return booths.filter(b=>(!filters.zone||b.zone===filters.zone)&&(!filters.status||b.status===filters.status)&&(!search||[b.name,b.zone||''].some(v=>v.toLocaleLowerCase().includes(search)))&&((min===null&&max===null)||(b.size_sqm!==null&&b.size_sqm!==undefined&&Number.isFinite(Number(b.size_sqm))&&(min===null||Number(b.size_sqm)>=min)&&(max===null||Number(b.size_sqm)<=max))));
}
