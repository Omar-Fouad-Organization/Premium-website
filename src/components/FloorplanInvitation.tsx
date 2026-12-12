import {Link} from 'react-router-dom';
import {Map} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {useLanguage} from '@/contexts/LanguageContext';
import {usePageContent} from '@/hooks/usePageContent';

export default function FloorplanInvitation(){
 const {isRTL}=useLanguage(),{get}=usePageContent('exhibitors');
 return <section className="section-premium bg-muted/30" dir={isRTL?'rtl':'ltr'}><div className="container-premium"><div className="card-premium flex flex-col md:flex-row items-start md:items-center gap-6"><div className="w-14 h-14 shrink-0 rounded-xl bg-primary/10 flex items-center justify-center"><Map className="h-7 w-7 text-primary"/></div><div className="flex-1"><h2 className="text-2xl font-semibold mb-3">{get('floor_plan_title',isRTL?'استكشف القاعات والأجنحة':'Explore the halls and booths')}</h2><p className="text-muted-foreground">{get('floor_plan_description',isRTL?'استعرض المخططات المنشورة وتواصل مع الفريق بشأن الجناح المناسب لشركتك.':'Browse published layouts and discuss the right booth for your business with our team.')}</p></div><Button asChild className="btn-premium btn-premium-primary"><Link to="/floor-plan">{get('floor_plan_action',isRTL?'عرض مخطط المعرض':'View the floor plan')}</Link></Button></div></div></section>;
}
