import './edition.css';
import {useEffect,type ReactNode} from 'react';
import {Link,useLocation} from 'react-router-dom';
import {Apple,Leaf,Sparkles,Droplets,Recycle,House} from 'lucide-react';
import PremiumHeader from './PremiumHeader';
import PremiumFooter from './PremiumFooter';
import {useLanguage} from '@/contexts/LanguageContext';
import {usePageContent} from '@/hooks/usePageContent';

export const exhibit='/contact?type=exhibitor&scrollToForm=true';
export const sponsor='/contact?type=sponsor&scrollToForm=true';
export const ask='/contact?type=visitor_interest&scrollToForm=true';
export const general='/contact?scrollToForm=true';

export function Action({to,children,outline=false}:{to:string;children:ReactNode;outline?:boolean}){
 return <Link className={'btn-premium inline-flex justify-center items-center text-center !whitespace-normal !h-auto min-h-12 '+(outline?'btn-premium-outline':'btn-premium-primary')} to={to}>{children}</Link>
}

export function Edition({detail=false}){
 const {get}=usePageContent('edition');
 return <div className="space-y-2"><strong className="text-primary">{get('event.status')}</strong>{detail&&<p>{get('event.detail')}</p>}</div>
}

export function Page({title,intro,eyebrow,actions,children,image}:{title:string;intro?:string;eyebrow?:ReactNode;actions?:ReactNode;children?:ReactNode;image?:ReactNode}){
 const {hash}=useLocation();
 useEffect(()=>{
   if(!['#packages','#schedule'].includes(hash))return;
   const id=requestAnimationFrame(()=>document.getElementById(hash.slice(1))?.scrollIntoView());
   return ()=>cancelAnimationFrame(id);
 },[hash]);
 return <div className="min-h-screen bg-background" data-expo-home={image?'':undefined}><PremiumHeader/>
 <main className="edition-copy">
 <section data-expo-intro="" className="pt-32 pb-16 lg:pt-40 lg:pb-24 bg-gradient-to-b from-primary/5 to-background">
 <div className={'container-premium '+(image?'grid lg:grid-cols-2 gap-12 items-center':'text-center')}>
 <div className="space-y-6 max-w-4xl mx-auto">{eyebrow&&<div className="text-primary font-semibold">{eyebrow}</div>}
 <h1 className="text-premium-heading">{title}</h1>
 {intro&&<p className="text-xl text-muted-foreground leading-relaxed">{intro}</p>}{actions}</div>{image}</div>
 </section>{children}</main><PremiumFooter/></div>
}

export function Block({title,body,children,id}:{title?:string;body?:string;children?:ReactNode;id?:string}){
 return <section id={id} className="py-14 lg:py-20 even:bg-muted/30 scroll-mt-28">
 <div className="container-premium space-y-7 text-center">
 {title&&<h2 className="text-3xl lg:text-4xl font-semibold max-w-4xl mx-auto">{title}</h2>}
 {body&&<p className="text-lg leading-relaxed max-w-3xl mx-auto text-muted-foreground">{body}</p>}
 {children}</div></section>
}

export function Cards({items}:{items:[ReactNode,ReactNode,ReactNode?][]}){
 return <div className={'grid sm:grid-cols-2 gap-6 text-start '+(items.length===4?'xl:grid-cols-4':items.length===2?'max-w-4xl mx-auto':'lg:grid-cols-3')}>
 {items.map(([heading,body,link],i)=><article key={i} className="card-premium relative flex flex-col gap-4">
 <h3 className="font-semibold text-xl">{heading}</h3><div className="leading-relaxed text-muted-foreground flex-1">{body}</div>{link}</article>)}</div>
}

export function Sectors({full=false,linked=false}){
 const {get}=usePageContent('sectors'),{isRTL}=useLanguage();
 return <Cards items={[Apple,Leaf,Sparkles,Droplets,Recycle,House].map((Icon,i)=>{
 const field=(key:string)=>get('group'+(i+1)+'.'+key);
 const destination=['/sectors/natural-organic-food-beverages','/sectors#herbs-spices','/sectors/natural-beauty-personal-care','/sectors#botanical-oils','/sectors#everyday-products','/sectors#home-interiors'][i];
 return [linked?<Link className="after:absolute after:inset-0 hover:text-primary" to={destination}>{field('name')}</Link>:field('name'),<div className="space-y-4"><Icon aria-hidden className="text-primary"/>
 {full?<dl>{['short','detail','audience'].map((key,j)=><div key={key} className="mb-4">
 <dt className="font-semibold text-foreground">{(isRTL?['المنتجات','الجهات المناسبة للمشاركة','الجمهور المناسب']:['Products','Who can exhibit','Relevant audiences'])[j]}</dt><dd>{field(key)}</dd></div>)}</dl>:field('short')}</div>,
 full?<Link className="font-medium text-primary underline" to={exhibit}>{get('closing.cta')}</Link>:undefined]
 })}/>
}

export function ValueCards(){
 const {get}=usePageContent('exhibitors');
 return <Cards items={[1,2,3,4].map(i=>[get('benefit_'+i+'_title'),get('benefit_'+i+'_description')])}/>
}

export function Questions({items,state}:{items:number[];state?:string}){
 const {get}=usePageContent('faq'),{get:reg}=usePageContent('registration'),{isRTL}=useLanguage();
 return <Block title={isRTL?'الأسئلة الشائعة':'Frequently asked questions'}><div className="max-w-3xl mx-auto text-start divide-y">
 {items.map(i=><details key={i} className="py-5"><summary className="font-semibold cursor-pointer">{get('item'+i+'.question')}</summary>
 <p className="mt-3 leading-relaxed">{i!==7?get('item'+i+'.answer'):state==='error'?reg('error_text'):state==='checking'?reg('checking'):get('item7.'+(state==='planned'?'answer':state))}</p></details>)}</div></Block>
}

export function HomeChoices(){
 const {get:g}=usePageContent('home');
 return <div className="home-choices">
 <Block title={g('audience.heading')}><Cards items={['/exhibitors','/register/buyer','/sponsors','/visitors'].map((to,i)=>[g('audience.name'+(i+1)),g('audience.body'+(i+1)),<Action outline to={to}>{g('audience.cta'+(i+1))}</Action>])}/></Block>
 <Block title={g('sectors.title')} body={g('sectors.description')}><Sectors linked/><Action to="/sectors">{g('sectors.cta')}</Action></Block>
 </div>
}
