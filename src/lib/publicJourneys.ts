export type PublicAudience = 'exhibitor' | 'visitor';
export type PublishedFaq = {id:string;question:string;answer:string;category?:string;is_active:boolean;display_order?:number};

export function audienceFaqs(rows:PublishedFaq[],audience:PublicAudience):PublishedFaq[] {
  const categories=audience==='exhibitor'?['general','exhibitor','exhibitors','booth','booking']:['general','visitor','visitors','visit','registration','attendance'];
  return rows.filter(row=>row.is_active===true&&typeof row.id==='string'&&row.id.length>0&&typeof row.question==='string'&&row.question.trim()&&typeof row.answer==='string'&&row.answer.trim()&&categories.includes((row.category||'general').trim().toLowerCase()))
    .sort((a,b)=>Number(a.display_order||0)-Number(b.display_order||0));
}

/** A brochure is shown only when an editor configured a safe public address. */
export function configuredBrochureUrl(value:string):string|null {
  const href=value.trim();
  if(!href||/[\\\u0000-\u0020\u007f]/.test(href))return null;
  if(href.startsWith('/')&&!href.startsWith('//'))return href;
  try {const url=new URL(href);return ['https:','http:'].includes(url.protocol)&&!url.username&&!url.password?url.href:null;}catch{return null;}
}

export function contextualAction(pathname:string,visitorOpen=false){
  if(pathname==='/sponsors')return {href:'/contact?type=sponsor&scrollToForm=true',key:'header_sponsor_inquiry',en:'Discuss sponsorship',ar:'استفسر عن الرعاية'};
  if(pathname==='/visitors')return visitorOpen?{href:'/register/visitor',key:'header_visitor_registration',en:'Register to visit',ar:'سجّل للزيارة'}:{href:'/visitors#schedule',key:'header_plan_visit',en:'Plan your visit',ar:'خطّط لزيارتك'};
  if(pathname.startsWith('/register/')||pathname==='/registration-status'||pathname==='/visitor-ticket')return {href:'/visitors',key:'header_visit_information',en:'Visit information',ar:'معلومات الزيارة'};
  if(pathname==='/exhibitors')return {href:'/contact?type=exhibitor&scrollToForm=true',key:'header_exhibitor_inquiry',en:'Enquire about a stand',ar:'استفسر عن جناح'};
  return {href:'/exhibitors',key:'header_exhibit',en:'Exhibit with us',ar:'اعرض معنا'};
}
