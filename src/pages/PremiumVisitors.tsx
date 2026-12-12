import {Page,Block,Cards,Edition,Questions,Action,ask} from '@/components/Edition';
import {usePageContent} from '@/hooks/usePageContent';
import {useVisitorAvailability} from '@/hooks/useVisitorAvailability';
import {Availability} from '@/components/Availability';
export default function PremiumVisitors(){
 const {get:g}=usePageContent("visitors");
 const {open,state,retry,dates}=useVisitorAvailability();
 return <Page title={g('visitors_page_title')} intro={g('visitors_page_subtitle')} eyebrow={<Edition/>} actions={<div className="flex flex-wrap justify-center gap-4">
 <Action to={open?'/register/visitor':ask}>{g(open?'register':'ask')}</Action><Action outline to="/sectors">{g('sectors')}</Action></div>}>
 <Block title={g('what_to_expect_title')}><Cards items={[1,2,3].map(i=>[g('title'+i),g('expect_'+i)])}/></Block>
 <Block id="schedule"><Edition detail/>{open?<><p dir="ltr">{dates.join(' / ')}</p><Action to="/register/visitor">{g('register')}</Action></>:<Availability state={state} retry={retry}/>}</Block>
 <Block body={g('buyer')}><Action to="/register/buyer">{g('buyer_cta')}</Action></Block>
 <Block body={g('programme')}><Action to="/content">{g('programme_cta')}</Action></Block>
 <Questions items={[1,2,3,7,8]} state={state}/>
 </Page>
}
