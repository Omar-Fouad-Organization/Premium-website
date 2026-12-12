import {useSiteSettings} from '@/hooks/useSiteSettings';
import {Page,Block,Cards,Edition,Action,ValueCards,Sectors,exhibit,sponsor} from '@/components/Edition';
import {usePageContent} from '@/hooks/usePageContent';
import {usePhotos} from '@/hooks/usePhotos';
import {useLanguage} from '@/contexts/LanguageContext';
export default function PremiumIndex(){
 const {get:getSetting}=useSiteSettings();
 const {get:g}=usePageContent('home');
 const {getPhotoProps}=usePhotos('home'),{isRTL}=useLanguage();
 return <Page title={g('hero.title')} intro={g('hero.subtitle')} eyebrow={isRTL?'جرين لايف إكسبو 2028':'GREEN LIFE EXPO 2028'}
 image={<img fetchPriority="high" decoding="async" {...getPhotoProps('hero','https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=800&auto=format&fit=crop&q=80')} alt={isRTL?'يدان تحملان نبتة صغيرة':'Hands holding a young plant'} className="w-full aspect-[4/3] object-cover rounded-2xl shadow-2xl"/>}
 actions={<><Edition detail/><div className="flex flex-wrap gap-4"><Action to={exhibit}>{g('closing.cta')}</Action><Action outline to="/sectors">{isRTL?getSetting("hero_cta_secondary_ar",g('sectors.cta')):getSetting("hero_cta_secondary",g('sectors.cta'))}</Action></div></>}>
 <Block title={g('audience.heading')}><Cards items={['/exhibitors','/register/buyer','/sponsors','/visitors'].map((to,i)=>[g('name'+(i+1)),g('body'+(i+1)),<Action outline to={to}>{g('cta'+(i+1))}</Action>])}/></Block>
 <Block title={g('sectors.title')} body={g('sectors.description')}><Sectors/><Action to="/sectors">{g('sectors.cta')}</Action></Block>
 <Block title={g('value_prop.title')} body={g('value_prop.description')}><ValueCards/><Action to="/exhibitors">{g('value_prop.cta')}</Action></Block>
 {Object.entries({buyer:'/register/buyer',programme:'/content',organizer:'/about',closing:exhibit}).map(([key,to])=>
 <Block key={key} title={g(key+'.title')} body={g(key+'.description')}><div className="flex flex-wrap justify-center gap-4"><Action to={to}>{g(key+'.cta')}</Action>{key==='closing'&&<Action outline to={sponsor}>{g('closing.secondary')}</Action>}</div></Block>)}
 </Page>
}
