import {Withdraw,receiptLabel} from '@/components/ReceiptActions';
import {usePageContent} from '@/hooks/usePageContent';
import {useState} from 'react';
import PremiumHeader from '@/components/PremiumHeader';
import PremiumFooter from '@/components/PremiumFooter';
import RegistrationForm from '@/components/RegistrationForm';
import VisitorTicketReceipt from '@/components/VisitorTicketReceipt';
import {useLanguage} from '@/contexts/LanguageContext';
import {Input} from '@/components/ui/input';
import {Label} from '@/components/ui/label';
import {Button} from '@/components/ui/button';
import {request} from '@/integrations/api/client';

export default function PremiumRegistration({kind}:{kind:'buyer'|'visitor'|'status'}){
 const {isRTL}=useLanguage(),tr=(en:string,ar:string)=>isRTL?ar:en;
 const [id,setId]=useState(''),[token,setToken]=useState(''),[result,setResult]=useState(''),[busy,setBusy]=useState(false);
 const [ticket,setTicket]=useState<{email:boolean}|null>(null);
 const clearResult=()=>{setResult('');setTicket(null);};
 const {get}=usePageContent('registration');
 const title=get('copy.'+kind);
 const manage=async(action:'status'|'withdraw')=>{
  if(busy||!id.trim()||!token.trim())return;
  setBusy(true);clearResult();
  try {
   const response=await request('/registrations/'+action,'POST',{id:id.trim(),token:token.trim()});
   if(response.error){setResult([404,422].includes(response.error.status||0)?'invalid':'failed');return;}
   setResult(response.data.status);
   if(response.data.ticket_available===true)setTicket({email:response.data.ticket_email_available===true});
  } finally {setBusy(false);}
 };
 return <div className="min-h-screen bg-background"><PremiumHeader/><section className="pt-32 pb-20 lg:pt-40 lg:pb-32 bg-gradient-to-b from-primary/5 to-background"><div className="container-premium"><div className="max-w-4xl mx-auto text-center"><h1 className="text-premium-heading mb-6">{title}</h1><p className="text-xl text-muted-foreground leading-relaxed">{kind==='visitor'?'':get('copy.'+kind+'_intro')}</p></div></div></section><section className="section-premium bg-white"><div className="container-premium"><div className="card-premium max-w-3xl mx-auto">{kind!=='status'?<RegistrationForm kind={kind}/>:<form className="space-y-6" dir={isRTL?'rtl':'ltr'} onSubmit={e=>{e.preventDefault();void manage('status');}}><Label htmlFor="receipt-id">{tr('Registration reference','مرجع التسجيل')}</Label><Input dir="ltr" id="receipt-id" value={id} disabled={busy} onChange={e=>{clearResult();setId(e.target.value);}} required/><Label htmlFor="receipt-token">{tr('Private access key','رمز الوصول الخاص')}</Label><Input dir="ltr" id="receipt-token" type="password" autoComplete="off" value={token} disabled={busy} onChange={e=>{clearResult();setToken(e.target.value);}} required/><div className="flex flex-wrap gap-3"><Button disabled={busy} type="submit">{busy?tr('Checking…','جارٍ التحقق…'):tr('Check status','متابعة الحالة')}</Button>{result&&!['withdrawn','failed','invalid'].includes(result)&&<Withdraw disabled={busy||!id||!token} onConfirm={()=>void manage('withdraw')}/>} </div><p role="status">{result==='invalid'?get('invalid'):result&&receiptLabel(result,isRTL)}</p>{ticket&&<VisitorTicketReceipt id={id.trim()} receiptKey={token.trim()} emailAvailable={ticket.email} status={result}/>}</form>}</div></div></section><PremiumFooter/></div>;
}
