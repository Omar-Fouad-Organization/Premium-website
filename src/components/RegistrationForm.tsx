import {Availability} from './Availability';
import {Withdraw,receiptLabel} from './ReceiptActions';
import {availability} from '@/hooks/useVisitorAvailability';
import {usePageContent} from '@/hooks/usePageContent';
import {useEffect,useRef,useState} from 'react';
import { visitorOpen, intakeOpen } from '@/lib/venueDetails';
import VisitorTicketReceipt from './VisitorTicketReceipt';
import {Link,useSearchParams} from 'react-router-dom';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Label} from '@/components/ui/label';
import {Textarea} from '@/components/ui/textarea';
import {Select,SelectContent,SelectItem,SelectTrigger,SelectValue} from '@/components/ui/select';
import {Checkbox} from '@/components/ui/checkbox';
import {request} from '@/integrations/api/client';
import {useLanguage} from '@/contexts/LanguageContext';
import {boothEnquiryMessage} from '@/lib/publicFloorplan';

export type RegistrationControl={open:boolean;dates:string[];timezone:string;policy_version:string;version:number;privacy_notice_en:string;privacy_notice_ar:string};
export type RegistrationConfiguration={exhibition_id:number;exhibition_name:string;site:string;ticket_dates_required?:boolean;ticket_email_available?:boolean;controls:Record<string,RegistrationControl>};
const choices=[['general','General enquiry','استفسار عام'],['exhibitor','Exhibiting','المشاركة كعارض'],['sponsor','Sponsorship','الرعاية'],['speaker','Speaking','المشاركة كمتحدث'],['media','Media','الإعلام'],['partnership','Partnership','التعاون والشراكات'],['visitor_interest','Visitor enquiry','استفسار عن الزيارة'],['other','Other','استفسار آخر']];

export default function RegistrationForm({kind='contact'}:{kind?:'contact'|'buyer'|'visitor'}){
 const {language,isRTL}=useLanguage(),[params]=useSearchParams();const tr=(en:string,ar:string)=>isRTL?ar:en;
 const {get:reg}=usePageContent('registration'),{get:contact}=usePageContent('contact');
 const [type,setType]=useState(kind==='contact'?(choices.some(c=>c[0]===params.get('type'))?params.get('type')!:'general'):kind);
 const [config,setConfig]=useState<RegistrationConfiguration|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true);
 const [fields,setFields]=useState<Record<string,string>>({name:'',email:'',company:'',job_title:'',country:'',country_code:'',phone:'',message:'',city:'',department:'',website:'',classification:'',interests:'',sourcing_interests:'',origin_markets:'',purchasing_requirements:'',supporting_information:'',visit_date:''});
 const contactLabel=(key:string,en:string,ar:string)=>kind==='contact'?contact('form_'+key+'_placeholder',tr(en,ar)):tr(en,ar);
 const messageEdited=useRef(false);
 useEffect(()=>{if(kind==='contact'&&!messageEdited.current)setFields(old=>({...old,message:boothEnquiryMessage(params,isRTL)}));},[kind,params,isRTL]);
 const [consent,setConsent]=useState(false),[marketing,setMarketing]=useState(false),[trap,setTrap]=useState('');
 const [receipt,setReceipt]=useState<{id:string;receipt_token:string|null;status:string}|null>(null);
 const attempt=useRef({key:crypto.randomUUID(),started:Math.floor(Date.now()/1000)});
 const load=async()=>{setLoading(true);setError('');const result=await request('/registrations/controls');if(result.error){setConfig(null);}else{setConfig(result.data);}setLoading(false);};
 useEffect(()=>{void load();},[]);
 const control=config?.controls[['buyer','visitor','exhibitor','sponsor'].includes(type)?type:'general'];
 const available=!loading&&(kind==='visitor'?visitorOpen(control, config?.ticket_dates_required):intakeOpen(control));
 const showNotice=type==='exhibitor'&&!loading&&!!control?.privacy_notice_en?.trim()&&!!control?.privacy_notice_ar?.trim()&&(available||control.policy_version==='GLX-EXHIBITOR-ENQUIRY-1.0');
 useEffect(()=>{
   if(showNotice&&window.location.hash==='#registration-privacy')document.getElementById('registration-privacy')?.scrollIntoView();
 },[showNotice]);
 const state=loading?'checking':availability(control,available);
 useEffect(()=>{setConsent(false);setMarketing(false);},[type,control?.policy_version]);
 const change=(key:string,value:string)=>{if(key==='message')messageEdited.current=true;setFields(old=>({...old,[key]:value}));};
 const field=(key:string,en:string,ar:string,required=false,inputType='text')=><div className="space-y-2" key={key}><Label htmlFor={'registration-'+key}>{contactLabel(key,en,ar)}{required?' *':''}</Label><Input dir={inputType==="email"||inputType==="tel"?"ltr":undefined} id={'registration-'+key} type={inputType} value={fields[key]} onChange={e=>change(key,e.target.value)} required={required} maxLength={key==='website'?2048:key==='country_code'?5:key==='phone'?50:['country','city'].includes(key)?100:255} placeholder={key==='country_code'?'+20':undefined} pattern={key==='country_code'?'[+]?[0-9]{1,4}':undefined}/></div>;
 const area=(key:string,en:string,ar:string,required=false)=><div className="space-y-2" key={key}><Label htmlFor={'registration-'+key}>{tr(en,ar)}{required?' *':''}</Label><Textarea placeholder={key==='message'?contact('form_message_placeholder'):undefined} id={'registration-'+key} value={fields[key]} onChange={e=>change(key,e.target.value)} required={required} maxLength={key==='message'?10000:key==='origin_markets'?1000:4000}/></div>;
 const submit=async(e:React.FormEvent)=>{e.preventDefault();if(!available||busy||!consent||!control)return;setBusy(true);setError('');
  const payload:Record<string,unknown>={name:fields.name,email:fields.email,phone:fields.phone||null,country_code:fields.country_code?'+'+fields.country_code.replace(/^\+/, ''):null,company:fields.company||null,job_title:fields.job_title||null,country:fields.country,language,operational_consent:consent,marketing_consent:type==='exhibitor'?false:marketing,policy_version:control.policy_version};
  if(kind==='contact')payload.message=fields.message;
  if(kind!=='contact')payload.interests=fields.interests.split(/[,،]/).map(v=>v.trim()).filter(Boolean);
  if(kind==='visitor'&&fields.visit_date)payload.visit_date=fields.visit_date;
  if(kind==='buyer')for(const key of ['city','department','website','classification','sourcing_interests','origin_markets','purchasing_requirements','supporting_information'])payload[key]=fields[key]||null;
  const result=await request('/registrations/submit','POST',{idempotency_key:attempt.current.key,started_at:attempt.current.started,type,payload,website_url:trap});
  if(result.error)setError("failure");else setReceipt(result.data);setBusy(false);
 };
 const receiptAction=async(action:'status'|'withdraw')=>{if(!receipt?.receipt_token)return;setBusy(true);setError('');const result=await request('/registrations/'+action,'POST',{id:receipt.id,token:receipt.receipt_token});if(result.error)setError("failed");else setReceipt({...receipt,status:result.data.status});setBusy(false);};
 if(receipt)return <div className="space-y-6" dir={isRTL?'rtl':'ltr'} role="status"><h3 className="text-2xl font-semibold">{receipt.status==='withdrawn'?reg('withdrawn'):kind==='contact'?contact('success'):kind==='buyer'&&receipt.status==='accepted'?reg('buyer_received'):kind==='visitor'&&receipt.status==='registered'?tr('Your registration has been completed successfully.','تم تسجيلك بنجاح في المعرض.'):receiptLabel(receipt.status,isRTL)}</h3><p>{kind==='visitor'?tr('Registration is separate from venue check-in. Keep your reference and private receipt key.','التسجيل منفصل عن دخول المعرض. احتفظ بمرجع التسجيل ومفتاح الإيصال الخاص.'):tr('Your details are saved for review. This receipt does not confirm attendance, buyer verification, Hosted Buyer acceptance or any commercial agreement. No email has been sent.','تم حفظ بياناتك للمراجعة. هذا الإيصال لا يؤكد الحضور أو اعتماد المشتري أو قبول برنامج المشترين المستضافين أو أي اتفاق تجاري. لم يتم إرسال بريد إلكتروني.')}</p><p>{tr('Registration reference','مرجع التسجيل')}: <span dir="ltr">{receipt.id}</span></p><p>{kind==='visitor'?tr('Registration status','حالة التسجيل'):tr('Processing status','حالة المعالجة')}: {receiptLabel(receipt.status,isRTL)}</p>{receipt.receipt_token?<><p>{tr('Save this private receipt key to check or withdraw your request. Keep it confidential; it expires after 90 days.','احفظ مفتاح الإيصال الخاص لمتابعة الطلب أو سحبه. احتفظ به سرياً؛ تنتهي صلاحيته بعد ٩٠ يوماً.')}</p><Input aria-label={tr('Private access key','رمز الوصول الخاص')} readOnly value={receipt.receipt_token} dir="ltr"/><div className="flex flex-wrap gap-3"><Button disabled={busy} onClick={()=>receiptAction('status')}>{tr('Check status','متابعة الحالة')}</Button><Withdraw disabled={busy||receipt.status==='withdrawn'} onConfirm={()=>void receiptAction('withdraw')}/></div></>:<p>{tr('The original submission was already saved. Use the private receipt key from its first confirmation, or contact the organizer for help.','تم حفظ الطلب مسبقاً. استخدم مفتاح الإيصال من التأكيد الأول أو تواصل مع المنظم.')}</p>}{kind==='visitor'&&receipt.receipt_token&&receipt.status==='registered'&&config?.ticket_dates_required&&<VisitorTicketReceipt emailAvailable={config.ticket_email_available===true} id={receipt.id} receiptKey={receipt.receipt_token} status={receipt.status}/>}<Link className="text-primary underline" to="/registration-status">{reg('manage')}</Link>{error&&<p role="alert">{receiptLabel(error,isRTL)}</p>}</div>;
 return <form onInvalid={event=>{
    const input=event.target as HTMLInputElement;
    const messages:Record<string,string>={'registration-name':tr('Enter your full name.','أدخل اسمك الكامل.'),'registration-email':tr('Enter a valid email address.','أدخل بريدًا إلكترونيًا صحيحًا.'),'registration-message':tr('Add a message so we can help.','اكتب رسالتك لنتمكن من مساعدتك.')};
    input.setCustomValidity(messages[input.id]||'');
  }} onInput={event=>(event.target as HTMLInputElement).setCustomValidity?.('')} onSubmit={submit} className="space-y-6" dir={isRTL?'rtl':'ltr'}>
  {loading&&<p role="status">{reg('checking')}</p>}
  {kind==='buyer'&&<p>{reg('buyer_helper')}</p>}
  {kind==='visitor'&&available&&<p>{reg('visitor_intro')}</p>}
  {kind==='contact'&&<div className="space-y-2"><Label htmlFor="registration-type">{contact('form_inquiry_type')+' *'}</Label><Select value={type} disabled={busy} onValueChange={setType}><SelectTrigger id="registration-type"><SelectValue/></SelectTrigger><SelectContent>{choices.map(c=><SelectItem key={c[0]} value={c[0]}>{isRTL?c[2]:c[1]}</SelectItem>)}</SelectContent></Select></div>}
  {showNotice&&<section id="registration-privacy" className="space-y-2" aria-labelledby="enquiry-notice-heading">
   <h3 id="enquiry-notice-heading" className="font-semibold">{tr('Exhibitor enquiry privacy notice','إشعار خصوصية استفسارات العارضين')}</h3>
   <bdi dir="ltr">{control?.policy_version}</bdi>
   <p className="whitespace-pre-wrap">{isRTL?control?.privacy_notice_ar:control?.privacy_notice_en}</p>
  </section>}
  {!loading&&!available&&(kind==='contact'?<div role="status" className="space-y-3"><p>{contact('unavailable')}</p><Button type="button" variant="outline" onClick={load}>{reg('retry')}</Button></div>:<>
    <Availability state={state} retry={load}/><Link className="underline text-primary" to={kind==='buyer'?'/contact?scrollToForm=true':'/contact?type=visitor_interest&scrollToForm=true'}>{kind==='buyer'?tr('Contact','تواصل معنا'):tr('Ask about visiting','استفسر عن الزيارة')}</Link></>)}
  {available&&<fieldset disabled={busy||!available} className="space-y-6">
  <div className="grid md:grid-cols-2 gap-6">{field('name',kind==='buyer'?'Contact person':'Full name',kind==='buyer'?'اسم جهة الاتصال':'الاسم الكامل',true)}{field('email',kind==='buyer'?'Business email':'Email address',kind==='buyer'?'البريد الإلكتروني للعمل':'البريد الإلكتروني',true,'email')}</div>
  {field('company',kind==='buyer'?'Organization name':'Company or organisation',kind==='buyer'?'اسم المؤسسة':'الشركة أو المؤسسة',kind==='buyer')}{field('job_title','Title','المسمى الوظيفي',kind==='buyer')}{field('country','Country','الدولة',true)}
  <div className="grid md:grid-cols-4 gap-4">{field('country_code','Country code','رمز الدولة')}<div className="md:col-span-3">{field('phone','Phone number','رقم الهاتف',kind==='buyer','tel')}</div></div>
  {kind==='contact'&&area('message','How can we help?','كيف يمكننا مساعدتك؟',true)}
  {kind==='buyer'&&<><div className="grid md:grid-cols-2 gap-6">{field('city','City','المدينة')}{field('department','Department','القسم')}</div>{field('website','Company website','موقع الشركة',false,'url')}<div className="space-y-2"><Label htmlFor="registration-classification">{tr('Buyer classification *','تصنيف المشتري *')}</Label><Select value={fields.classification} onValueChange={v=>change('classification',v)} required><SelectTrigger id="registration-classification"><SelectValue placeholder={tr('Select classification','اختر التصنيف')}/></SelectTrigger><SelectContent>{[['importer','Importer','مستورد'],['distributor','Distributor','موزع'],['retailer','Retailer','تاجر تجزئة'],['wholesaler','Wholesaler','تاجر جملة'],['procurement','Procurement department','قسم مشتريات'],['hospitality','Hospitality group','مجموعة ضيافة'],['other','Other trade buyer','مشتري تجاري آخر']].map(c=><SelectItem key={c[0]} value={c[0]}>{isRTL?c[2]:c[1]}</SelectItem>)}</SelectContent></Select></div></>}
  {kind!=='contact'&&field('interests','Product categories / areas of interest (comma-separated)','فئات المنتجات / مجالات الاهتمام (مفصولة بفواصل)',kind==='buyer')}
  {kind==='buyer'&&<>{area('sourcing_interests','Sourcing interests','اهتمامات التوريد',true)}{area('origin_markets','Preferred origin markets','أسواق المنشأ المفضلة')}{area('purchasing_requirements','General purchasing requirements','متطلبات الشراء العامة')}{area('supporting_information','Optional supporting information (no sensitive documents)','معلومات داعمة اختيارية (بدون مستندات حساسة)')}</>}
  {kind==='visitor'&&!!control?.dates.length&&<div className="space-y-2"><Label htmlFor="registration-date">{tr('Preferred visit date','تاريخ الزيارة المفضل')} ({control.timezone})</Label><Select required={!!config?.ticket_dates_required} value={fields.visit_date} onValueChange={v=>change('visit_date',v)}><SelectTrigger id="registration-date"><SelectValue placeholder={tr('Select approved date','اختر تاريخاً معتمداً')}/></SelectTrigger><SelectContent>{control.dates.map(date=><SelectItem key={date} value={date}>{date}</SelectItem>)}</SelectContent></Select></div>}
  <div className="hidden" aria-hidden="true"><Label htmlFor="registration-website-url">Website URL</Label><Input id="registration-website-url" tabIndex={-1} autoComplete="off" value={trap} onChange={e=>setTrap(e.target.value)}/></div>
  {type!=='exhibitor'&&<div id="registration-privacy" className="space-y-2"><h3 className="font-semibold">{tr('Privacy notice','إشعار الخصوصية')} </h3><p className="whitespace-pre-wrap">{isRTL?control?.privacy_notice_ar:control?.privacy_notice_en}</p></div>}
  <div className="flex gap-3 items-start"><Checkbox id="registration-consent" checked={consent} onCheckedChange={v=>setConsent(v===true)}/><Label htmlFor="registration-consent">{tr('I acknowledge the privacy notice and agree to processing and contact for this request.','أقر بإشعار الخصوصية وأوافق على معالجة بياناتي والتواصل معي بشأن هذا الطلب.')} <button type="button" onClick={e=>{e.preventDefault();document.getElementById('registration-privacy')?.scrollIntoView({behavior:'smooth',block:'center'});}} className="underline">{tr('Privacy notice','إشعار الخصوصية')}</button> </Label></div>
  {type!=='exhibitor'&&<div className="flex gap-3 items-start"><Checkbox id="registration-marketing" checked={marketing} onCheckedChange={v=>setMarketing(v===true)}/><Label htmlFor="registration-marketing">{tr('Optional: I agree to receive marketing updates.','اختياري: أوافق على تلقي تحديثات تسويقية.')}</Label></div>}
  <Button type="submit" disabled={busy||!consent||!available} className="btn-premium btn-premium-primary w-full">{kind==='contact'?contact(busy?'sending':'submit'):busy?tr('Saving…','جار الحفظ…'):reg(kind+'_submit')}</Button>
  </fieldset>}{error&&<p role="alert" className="text-destructive">{kind==='contact'?contact('failure'):receiptLabel('failed',isRTL)}</p>}
  {kind==='contact'&&<p><Link className="text-primary underline" to="/register/buyer">{tr('Buyer participation','مشاركة المشترين')}</Link> · <Link className="text-primary underline" to="/register/visitor">{tr('Visitor registration','تسجيل الزوار')}</Link></p>}
 </form>;
}
