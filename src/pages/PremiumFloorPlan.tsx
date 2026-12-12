import PremiumHeader from '@/components/PremiumHeader';
import PremiumFooter from '@/components/PremiumFooter';
import PublicFloorplanViewer from '@/components/PublicFloorplanViewer';
import {usePageContent} from '@/hooks/usePageContent';
import {useLanguage} from '@/contexts/LanguageContext';

export default function PremiumFloorPlan(){
 const {get}=usePageContent('floor_plan'),{isRTL}=useLanguage();
 return <div className="min-h-screen bg-background"><PremiumHeader/><main className="pt-32 pb-20 lg:pt-40" dir={isRTL?'rtl':'ltr'}><div className="container-premium space-y-8"><div className="max-w-3xl"><h1 className="text-premium-heading mb-5">{get('title',isRTL?'استكشف مخطط المعرض':'Explore the exhibition floor plan')}</h1><p className="text-lg text-muted-foreground">{get('description',isRTL?'استعرض القاعات المنشورة ومواقع الأجنحة، ثم تواصل مع فريقنا بشأن المشاركة.':'Explore published halls and booth locations, then contact our team about exhibiting.')}</p></div><PublicFloorplanViewer/></div></main><PremiumFooter/></div>;
}
