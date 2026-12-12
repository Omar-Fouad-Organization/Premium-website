import {Link} from 'react-router-dom';
import {ArrowRight,BriefcaseBusiness,Building2,Download,Users} from 'lucide-react';
import {useLanguage} from '@/contexts/LanguageContext';
import {usePageContent} from '@/hooks/usePageContent';
import {useSiteSettings} from '@/hooks/useSiteSettings';
import {Button} from '@/components/ui/button';
import {configuredBrochureUrl} from '@/lib/publicJourneys';

export default function AudienceJourneys(){
 const {isRTL}=useLanguage(),{get}=usePageContent('home'),{get:getSetting}=useSiteSettings();
 const text=(key:string,en:string,ar:string)=>get('journeys.'+key,isRTL?ar:en);
 const journeys=[
  {key:'exhibitor',icon:Building2,href:'/exhibitors',title:text('exhibitor_title','I want to exhibit','أريد المشاركة كعارض'),description:text('exhibitor_description','Explore exhibiting options and discuss your space with our team.','تعرّف على خيارات المشاركة وتواصل مع فريقنا بشأن مساحة جناحك.'),action:text('exhibitor_action','Explore exhibiting','خيارات العرض')},
  {key:'buyer',icon:BriefcaseBusiness,href:'/register/buyer',title:text('buyer_title','I am a business buyer','أنا مشترٍ تجاري'),description:text('buyer_description','Tell us about your sourcing needs. Buyer applications are reviewed by the team.','أخبرنا باحتياجاتك الشرائية. يراجع الفريق طلبات المشترين.'),action:text('buyer_action','Buyer application','طلب مشاركة كمشترٍ')},
  {key:'visitor',icon:Users,href:'/visitors',title:text('visitor_title','I want to visit','أريد زيارة المعرض'),description:text('visitor_description','Plan your visit and check the current registration information.','خطّط لزيارتك واطّلع على معلومات التسجيل الحالية.'),action:text('visitor_action','Plan my visit','خطّط لزيارتي')},
 ];
 const brochure=configuredBrochureUrl(getSetting(isRTL?'brochure_url_ar':'brochure_url',getSetting('brochure_url','')));
 return <section className="section-premium bg-white" aria-labelledby="participation-journeys-title" dir={isRTL?'rtl':'ltr'}><div className="container-premium"><div className="max-w-3xl mb-10"><h2 id="participation-journeys-title" className="text-3xl md:text-4xl font-semibold mb-4">{text('title','Your next step at Green Life Expo','خطوتك التالية في جرين لايف إكسبو')}</h2><p className="text-lg text-muted-foreground">{text('description','Choose the route that fits your visit or business goals.','اختر المسار المناسب لزيارتك أو لأهداف شركتك.')}</p></div><div className="grid md:grid-cols-3 gap-6">{journeys.map(j=><div key={j.key} className="card-premium hover-lift flex flex-col items-start"><div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-5"><j.icon className="h-6 w-6 text-primary"/></div><h3 className="text-xl font-semibold mb-3">{j.title}</h3><p className="text-muted-foreground leading-relaxed mb-6 flex-1">{j.description}</p><Button variant="outline" asChild className="btn-premium btn-premium-outline w-full whitespace-normal h-auto px-4 py-3"><Link to={j.href}>{j.action}<ArrowRight className={`h-4 w-4 shrink-0 ms-2 ${isRTL?'rotate-180':''}`}/></Link></Button></div>)}</div>{brochure&&<div className="mt-8"><Button variant="outline" asChild><a href={brochure} target="_blank" rel="noopener noreferrer"><Download className="h-4 w-4 me-2"/>{text('brochure_action','Download the brochure','تحميل البروشور')}</a></Button></div>}</div></section>;
}
