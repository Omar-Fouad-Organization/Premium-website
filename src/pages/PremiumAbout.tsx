import {Page,Block,Cards,Edition,Action,general} from '@/components/Edition';
import {usePageContent} from '@/hooks/usePageContent';

export default function PremiumAbout(){
 const {get:g}=usePageContent("about");

 return <Page title={g('about_page_title')} intro={g('about_page_subtitle')} eyebrow={<Edition/>}>
 <Block title={g('mission_section_title')} body={g('mission_description')}/>
 <Block title={g('vision_section_title')} body={g('vision_description')}/>
 <Block title={g('values_section_title')}><Cards items={[1,2,3].map(i=>[g('value_'+i+'_title'),g('value_'+i+'_desc')])}/></Block>
 <Block title={g('organizer.title')} body={g('organizer.body')}><Edition detail/><Action to={general}>{g('cta')}</Action></Block>
 </Page>
}
