import {Page,Block,Edition,Questions,Action,Sectors,exhibit} from '@/components/Edition';
import {usePageContent} from '@/hooks/usePageContent';

export default function PremiumSectors(){
 const {get:g}=usePageContent("sectors");

 return <Page title={g('sectors_page_title')} intro={g('sectors_page_subtitle')} eyebrow={<Edition/>}><Block><Sectors full/></Block><Questions items={[10]}/><Block body={g('closing.body')}><Action to={exhibit}>{g('cta')}</Action></Block>
 </Page>
}
