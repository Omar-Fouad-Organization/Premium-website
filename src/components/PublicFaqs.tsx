import {useEffect,useState} from 'react';
import {api} from '@/integrations/api/client';
import {useLanguage} from '@/contexts/LanguageContext';
import {Accordion,AccordionContent,AccordionItem,AccordionTrigger} from '@/components/ui/accordion';
import {audienceFaqs,type PublicAudience,type PublishedFaq} from '@/lib/publicJourneys';

export default function PublicFaqs({audience}:{audience:PublicAudience}){
 const {t,isRTL}=useLanguage();const [rows,setRows]=useState<PublishedFaq[]>([]);
 useEffect(()=>{let active=true;api.from('faqs').select('*').eq('is_active',true).order('display_order',{ascending:true}).then(({data,error})=>{if(active)setRows(error?[]:audienceFaqs(Array.isArray(data)?data:[],audience));});return()=>{active=false;};},[audience]);
 if(!rows.length)return null;
 return <section className="section-premium bg-white" aria-labelledby={audience+'-faq-title'} dir={isRTL?'rtl':'ltr'}><div className="container-premium"><div className="max-w-3xl mx-auto"><h2 id={audience+'-faq-title'} className="text-3xl font-semibold mb-8">{t('public_faq_title',isRTL?'أسئلة شائعة':'Frequently asked questions')}</h2><Accordion type="single" collapsible>{rows.map(row=><AccordionItem key={row.id} value={row.id}><AccordionTrigger className="text-start">{t('faq_'+row.id+'_question',row.question)}</AccordionTrigger><AccordionContent className="whitespace-pre-wrap text-muted-foreground leading-relaxed">{t('faq_'+row.id+'_answer',row.answer)}</AccordionContent></AccordionItem>)}</Accordion></div></div></section>;
}
