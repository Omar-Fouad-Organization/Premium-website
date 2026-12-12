import PremiumHeader from '@/components/PremiumHeader';
import PremiumFooter from '@/components/PremiumFooter';
import PublicFloorplanViewer from '@/components/PublicFloorplanViewer';
import {usePageContent} from '@/hooks/usePageContent';
import {useLanguage} from '@/contexts/LanguageContext';

export default function PremiumFloorPlan(){
 const {get}=usePageContent('floor_plan'),{isRTL}=useLanguage();
 return <div className="min-h-screen bg-background"><PremiumHeader/><main className="pt-32 pb-20 lg:pt-40" dir={isRTL?'rtl':'ltr'}><div className="container-premium space-y-8"><div className="max-w-3xl"><h1 className="text-premium-heading mb-5">{get('plan.title')}</h1></div><PublicFloorplanViewer/><a href={isRTL?'/ar/exhibitors':'/exhibitors'} className="underline text-primary">{isRTL?'معلومات العارضين':'Exhibitor information'}</a></div></main><PremiumFooter/></div>;
}
