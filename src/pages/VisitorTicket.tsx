import {useEffect,useState} from 'react';
import {ticketAccessKey,forgetTicketAccessKey} from '@/visitorTickets/access';
import PremiumHeader from '@/components/PremiumHeader';
import PremiumFooter from '@/components/PremiumFooter';
import {VisitorTicketCard,type VisitorTicket as Ticket} from '@/components/VisitorTicketReceipt';
import {useLanguage} from '@/contexts/LanguageContext';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Label} from '@/components/ui/label';
import {request} from '@/integrations/api/client';

export default function VisitorTicket(){
 const {isRTL}=useLanguage(),tr=(en:string,ar:string)=>isRTL?ar:en;const [accessKey]=useState(ticketAccessKey),[ticket,setTicket]=useState<Ticket|null>(null),[email,setEmail]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
 useEffect(()=>{if(!accessKey)return;forgetTicketAccessKey();let active=true;setBusy(true);void request('/registrations/ticket-access','POST',{ticket_key:accessKey}).then(r=>{if(!active)return;if(r.error)setMessage(tr('This private link is expired or unavailable. Use your registration receipt to check availability.','هذا الرابط الخاص منتهي أو غير متاح. استخدم إيصال التسجيل للتحقق من التوافر.'));else setTicket(r.data);}).finally(()=>{if(active)setBusy(false);});return()=>{active=false;};},[accessKey]);
 const [canRecover,setCanRecover]=useState(false);
 useEffect(()=>{let current=true;void request('/registrations/controls').then(r=>{if(current)setCanRecover(!r.error&&r.data?.ticket_email_available===true);});return()=>{current=false;};},[]);
 const recover=async()=>{setBusy(true);const r=await request('/registrations/ticket-recovery','POST',{email});setMessage(r.error?tr('The request is unavailable. Try again later.','الطلب غير متاح. حاول لاحقاً.'):tr('If an eligible registration exists and approved email delivery is available, a private access link will be requested. Delivery is not yet confirmed.','إذا وُجد تسجيل مؤهل وكانت خدمة البريد المعتمدة متاحة، سيُطلب إرسال رابط خاص. لم يتم تأكيد التسليم بعد.'));setBusy(false);};
 return <div className="min-h-screen bg-background"><PremiumHeader/><main className="section-premium pt-32"><div className="container-premium"><div className="card-premium max-w-3xl mx-auto space-y-6" dir={isRTL?'rtl':'ltr'}><h1 className="text-premium-heading">{tr('Private visitor ticket','تذكرة زيارة خاصة')}</h1>{ticket&&<VisitorTicketCard ticket={ticket}/>}{canRecover?<form className="space-y-4" onSubmit={e=>{e.preventDefault();void recover();}}><Label htmlFor="ticket-recovery-email">{tr('Recover access using your registered email','استعادة الوصول بالبريد الإلكتروني المسجل')}</Label><Input id="ticket-recovery-email" type="email" value={email} onChange={e=>setEmail(e.target.value)} required maxLength={254}/><Button disabled={busy} type="submit">{tr('Request private access link','طلب رابط وصول خاص')}</Button></form>:<a className="block text-primary underline" href="/registration-status">{tr("Manage your registration with a receipt","إدارة التسجيل باستخدام الإيصال")}</a>}{message&&<p role="status">{message}</p>}</div></div></main><PremiumFooter/></div>;
}
