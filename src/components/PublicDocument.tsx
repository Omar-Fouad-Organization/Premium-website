import {HomeChoices} from './Edition';
import {useEffect, useState} from 'react';
import {createPortal} from 'react-dom';
import PremiumHeader from './PremiumHeader';
import PremiumFooter from './PremiumFooter';
import RegistrationForm from './RegistrationForm';
import ExhibitorPackages from './ExhibitorPackages';
import {Availability} from './Availability';
import {useVisitorAvailability} from '@/hooks/useVisitorAvailability';
import {useLanguage} from '@/contexts/LanguageContext';
import {publishedFloorplans} from '@/lib/publicFloorplan';
import {usePageContent} from '@/hooks/usePageContent';

function VisitorState(){
 const {open,state,retry}=useVisitorAvailability();
 const {isRTL}=useLanguage();
 return open?<a href={isRTL?'/ar/register/visitor':'/register/visitor'}>{isRTL?'سجّل للزيارة':'Register to visit'}</a>:<Availability state={state} retry={retry}/>;
}

function GuideFilters(){
 const {isRTL}=useLanguage();
 const [query,setQuery]=useState(''),[category,setCategory]=useState('');
 const cards=Array.from(document.querySelectorAll<HTMLElement>('.guide-cards article'));
 const categories=[...new Set(cards.map(card=>card.dataset.category).filter(Boolean))];
 useEffect(()=>{
   for(const card of cards){
     card.hidden=!!((category&&card.dataset.category!==category)||!card.textContent?.toLowerCase().includes(query.trim().toLowerCase()));
   }
   document.getElementById('guide-empty')!.hidden=cards.some(c=>!c.hidden);
 },[query,category]);
 return <div className="flex flex-wrap gap-3 mb-6">
 <input type="search" className="border rounded-lg p-3 flex-1 min-w-0" aria-label={isRTL?'البحث في الأدلة':'Search guides'} placeholder={isRTL?'ابحث في الأدلة':'Search guides'} value={query} onChange={e=>setQuery(e.target.value)}/>
 <select className="border rounded-lg p-3 max-w-full" aria-label={isRTL?'التصنيف':'Category'} value={category} onChange={e=>setCategory(e.target.value)}>
 <option value="">{isRTL?'جميع الأدلة':'All guides'}</option>{categories.map(c=><option key={c}>{c}</option>)}</select></div>
}

function PlanStatus(){
 const {get}=usePageContent('floor_plan'),{isRTL}=useLanguage();
 useEffect(()=>{
   const controller=new AbortController();
   fetch('/ERP/api/public/floorplans',{credentials:'omit',headers:{Accept:'application/json'},signal:controller.signal})
    .then(r=>r.ok?r.json():null).then(data=>{
      const target=document.querySelector('#floor-plan + p');
      if(target&&publishedFloorplans(data).length){
        const link=document.createElement('a');
        link.href=isRTL?'/ar/floor-plan':'/floor-plan';
        link.textContent=isRTL?'استعرض مخطط المعرض':'View the floor plan';
        target.replaceChildren(get('published')+' ',link);
      }
    }).catch(()=>{});
   return ()=>controller.abort();
 },[get,isRTL]);
 return null;
}

export default function PublicDocument(){
 const slot=(id:string,node:React.ReactNode)=>{
   const target=document.getElementById(id);
   return target?createPortal(node,target):null;
 };
 useEffect(()=>{
   if(new URLSearchParams(location.search).get('scrollToForm')==='true'){
     document.getElementById('contact-form')?.scrollIntoView();
   }
 },[]);
 return <><PremiumHeader/>
 {slot('home-choices',<HomeChoices/>)}
 {slot('enquiry',<RegistrationForm kind="contact"/>)}
 {slot('visitor-state',<VisitorState/>)}
 {slot('guide-search',<GuideFilters/>)}
 {slot('public-packages',<><PlanStatus/><ExhibitorPackages/></>)}
 {slot('public-sponsorships',<ExhibitorPackages sponsor/>)}
 {slot('document-footer',<PremiumFooter/>)}</>
}
