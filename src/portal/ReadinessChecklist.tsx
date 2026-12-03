import {useEffect, useState} from 'react';
import {Button} from '@/components/ui/button';
import {Textarea} from '@/components/ui/textarea';
import {Input} from '@/components/ui/input';
import {portal, portalUpload} from '@/portal/api';

type Item = {
  id:number; version:number; requirement_version:number; title_en:string; title_ar?:string;
  description_en?:string; description_ar?:string; status:string; type:string; required:boolean;
  due_date?:string; feedback?:string; response?:string;
  document?:{enabled:boolean;verified:boolean;revision?:number;submitted_at?:string;file_id?:string;bytes?:number};
};
export type Readiness = {status:string; last_page:number; booth?:{name:string;hall?:string;size_sqm?:string}; items:Item[]; completed:number; applicable:number};

const statusLabels:Record<string,[string,string]> = {
  not_configured:['Operational requirements not configured.','لم تُحدَّد متطلبات التشغيل.'],
  pending:['Requirements pending','متطلبات قيد الاستكمال'],
  ready:['Operationally ready','جاهز للتشغيل'],
  not_started:['Not started','لم يبدأ'],
  awaiting_information:['Awaiting exhibitor information','بانتظار معلومات العارض'],
  submitted:['Submitted','تم الإرسال'],
  under_review:['Under organizer review','قيد مراجعة المنظم'],
  changes_requested:['Changes requested','مطلوب تعديل'],
  approved:['Approved','معتمد'],
  not_applicable:['Not applicable','غير منطبق'],
};

function DocumentUpload({item,arabic,editable,busy,membership,event,submit}:{item:Item;arabic:boolean;editable:boolean;busy:boolean;membership:string;event:number;submit:(payload:unknown)=>void}) {
  const tr=(en:string,ar:string)=>arabic?ar:en;
  const [file,setFile]=useState<File|null>(null),[uploaded,setUploaded]=useState<{id:string;status?:string;ready_for_submission?:boolean}|null>(null);
  const [working,setWorking]=useState(false),[error,setError]=useState('');
  useEffect(()=>{setUploaded(null);setFile(null);setError('');},[item.version]);
  async function perform(action:()=>Promise<void>){setWorking(true);setError('');try{await action();}catch(e){setError((e as Error).message);}finally{setWorking(false);}}
  if(!item.document?.enabled)return <p>{tr('Document submission is unavailable. Contact the organizer.','إرسال المستندات غير متاح. تواصل مع المنظم.')}</p>;
  const state:Record<string,string>={quarantined_pending_scan:tr('Quarantined — waiting for scanning','محجور — بانتظار الفحص'),pending:tr('Waiting for scanning','بانتظار الفحص'),scanning:tr('Scanning','جارٍ الفحص'),clean:tr('Clean scan — not yet submitted for organizer review','الفحص سليم — لم يُرسل بعد لمراجعة المنظم'),infected:tr('Unsafe file — submission and download denied','ملف غير آمن — الإرسال والتنزيل ممنوعان'),unavailable:tr('Scanning or integrity verification unavailable','الفحص أو التحقق من سلامة الملف غير متاح')};
  return <div className="space-y-3">
    {item.document.revision&&<p>{tr('Submission revision','إصدار المستند')} #{item.document.revision} · {item.document.submitted_at}</p>}
    {item.document.revision&&!item.document.verified&&<p>{tr('Current file verification is unavailable; this document does not complete readiness.','التحقق الحالي من الملف غير متاح؛ المستند لا يستكمل الجاهزية.')}</p>}
    {item.document.file_id&&item.document.verified&&<a className="underline" href={'/api/portal/media/'+item.document.file_id+'?'+new URLSearchParams({membership_id:membership,exhibition_id:String(event)})}>{tr('Download current private evidence','تنزيل المستند الخاص الحالي')}</a>}
    {editable&&item.status!=='not_applicable'&&<>
      <label className="block" htmlFor={'readiness-pdf-'+item.id}>{tr('Private PDF — maximum 2 MB','مستند PDF خاص — بحد أقصى ٢ ميجابايت')}
        <Input id={'readiness-pdf-'+item.id} type="file" accept="application/pdf,.pdf" disabled={working||busy} onChange={e=>{setFile(e.target.files?.[0]??null);setUploaded(null);}}/>
      </label>
      <Button type="button" variant="outline" disabled={!file||working||busy} onClick={()=>void perform(async()=>{
        if(!file||file.size>2097152||file.size===0)throw Error(tr('Select a PDF no larger than 2 MB.','اختر ملف PDF بحجم لا يتجاوز ٢ ميجابايت.'));
        setUploaded(await portalUpload(file,membership,event,'evidence',{requirement_id:item.id,requirement_version:item.requirement_version,version:item.version}));
      })}>{working?tr('Processing…','جارٍ التنفيذ…'):tr('Upload / replace PDF','رفع / استبدال PDF')}</Button>
      {uploaded&&<>
        <p role="status">{state[uploaded.status??'pending']??tr('Verification pending','التحقق قيد الانتظار')}</p>
        <Button type="button" variant="outline" disabled={working||busy} onClick={()=>void perform(async()=>setUploaded(await portal<{id:string;status:string;ready_for_submission:boolean}>('media/'+uploaded.id+'/status?'+new URLSearchParams({membership_id:membership,exhibition_id:String(event)}))))}>{tr('Check scan status','تحديث حالة الفحص')}</Button>
        <Button type="button" disabled={!uploaded.ready_for_submission||working||busy} onClick={()=>submit({requirement_id:item.id,requirement_version:item.requirement_version,version:item.version,media_id:uploaded.id})}>{tr('Submit verified file for review','إرسال الملف المتحقق منه للمراجعة')}</Button>
        <p>{tr('Upload and a clean scan are not organizer approval. Submission is confirmed only by SPACE ERP.','الرفع ونجاح الفحص ليسا اعتمادًا من المنظم. لا يتأكد الإرسال إلا بإقرار نظام SPACE.')}</p>
      </>}
    </>}
    {error&&<p role="alert">{error}</p>}
  </div>;
}

export default function ReadinessChecklist({data, arabic, editable, busy, submit,membership,event}:{
  data:Readiness; arabic:boolean; editable:boolean; busy:boolean; submit:(payload:unknown)=>void;
  membership:string;event:number;
}) {
  const [responses,setResponses] = useState<Record<number,string>>({});
  const tr = (en:string,ar:string) => arabic ? ar : en;
  const status = (key:string) => statusLabels[key]?.[arabic?1:0] ?? key;
  return <section className="space-y-4">
    <div className="card-premium space-y-2">
      <h2 className="text-xl">{tr('Operational readiness','الجاهزية التشغيلية')}</h2>
      {data.booth && <p>{tr('Confirmed booth','الجناح المؤكد')} {data.booth.name} {data.booth.hall}</p>}
      <p>{status(data.status)}</p>
      {data.status!=='not_configured' && <p>{data.completed}/{data.applicable} {tr('applicable requirements approved','من المتطلبات المنطبقة معتمدة')}</p>}
    </div>
    {data.items.map(item => <article className="card-premium space-y-3 break-words" key={item.id}>
      <h3 className="text-lg">{arabic ? item.title_ar || item.title_en : item.title_en}</h3>
      <p>{arabic ? item.description_ar || item.description_en : item.description_en}</p>
      <p>{status(item.status)} · {item.required ? tr('Required','إلزامي') : tr('Optional','اختياري')}</p>
      {item.due_date && <p>{tr('Due date','تاريخ الاستحقاق')} <time dateTime={item.due_date}>{item.due_date}</time></p>}
      {item.feedback && <p className="whitespace-pre-wrap">{item.feedback}</p>}
      {item.response && <p className="whitespace-pre-wrap">{item.response}</p>}
      {item.type==='document' && <DocumentUpload item={item} arabic={arabic} editable={editable} busy={busy} membership={membership} event={event} submit={submit}/>}
      {editable && item.type==='information' && ['awaiting_information','changes_requested'].includes(item.status) &&
        <form className="space-y-3" onSubmit={event => {
          event.preventDefault();
          const response = responses[item.id]?.trim();
          if (response) submit({requirement_id:item.id, requirement_version:item.requirement_version, version:item.version, response});
        }}>
          <label className="block">{tr('Your response','ردك')}
            <Textarea required maxLength={1000} value={responses[item.id]??''} onChange={event => setResponses({...responses,[item.id]:event.target.value})}/>
          </label>
          <Button disabled={busy}>{tr('Submit for review','إرسال للمراجعة')}</Button>
        </form>}
    </article>)}
  </section>;
}
