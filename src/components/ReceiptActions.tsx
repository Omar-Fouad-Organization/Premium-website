import {useState} from 'react';
import {useLanguage} from '@/contexts/LanguageContext';
import {usePageContent} from '@/hooks/usePageContent';
import {Button} from './ui/button';

export function receiptLabel(status:string,ar:boolean){
 const labels:Record<string,string[]>={
  accepted:['Received','تم الاستلام'],accepted_awaiting_processing:['Received','تم الاستلام'],
  registered:['Registered','تم التسجيل'],withdrawn:['Your application has been withdrawn.','تم سحب طلبك.'],
  approved:['Approved','تمت الموافقة'],rejected:['Not approved','لم تتم الموافقة'],cancelled:['Cancelled','ملغى'],
  duplicate:['Duplicate','طلب مكرر'],under_review:['Under review','قيد المراجعة'],pending:['Under review','قيد المراجعة'],
  legacy_requires_review:['Review required','يتطلب المراجعة'],invalid:['Invalid details','بيانات غير صحيحة'],
  failed:['Please try again.','يرجى المحاولة مرة أخرى.']
 };
 return (labels[status]||['Status unavailable','الحالة غير متاحة'])[ar?1:0];
}
export function Withdraw({disabled,onConfirm}:{disabled:boolean;onConfirm:()=>void}){
 const [confirm,setConfirm]=useState(false);
 const {isRTL}=useLanguage(),{get}=usePageContent('registration');
 return confirm?<div className="space-y-3"><p>{get('confirm')}</p><div className="flex flex-wrap gap-3">
 <Button type="button" onClick={()=>setConfirm(false)}>{isRTL?'احتفظ بالطلب':'Keep application'}</Button>
 <Button type="button" disabled={disabled} variant="outline" onClick={()=>{setConfirm(false);onConfirm()}}>{isRTL?'أكّد سحب الطلب':'Confirm withdrawal'}</Button>
 </div></div>:<Button type="button" variant="outline" disabled={disabled} onClick={()=>setConfirm(true)}>{get('withdraw')}</Button>
}
