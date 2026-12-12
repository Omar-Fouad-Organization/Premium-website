import {Page,Block,Cards,Questions,Action,sponsor} from '@/components/Edition';
import {usePageContent} from '@/hooks/usePageContent';
import ExhibitorPackages from '@/components/ExhibitorPackages';
export default function PremiumSponsors(){
 const {get:g}=usePageContent("sponsors");

 return <Page title={g('sponsors_page_title')} intro={g('sponsors_page_subtitle')} eyebrow={g('eyebrow')} actions={<div className="flex flex-wrap gap-4 justify-center"><Action to={sponsor}>{g('primary')}</Action><Action outline to="/sectors">{g('secondary')}</Action></div>}>
 <Block title={g('why_sponsor_title')}><Cards items={[1,2].map(i=>[g('sponsor_benefit_'+i+'_title'),g('sponsor_benefit_'+i+'_desc')])}/></Block>
 <Block id="packages" title={g('closing.title')} body={g('body')}><ExhibitorPackages sponsor/></Block>
 <Questions items={[1,3,9]}/><Block title={g('heading')}><Action to={sponsor}>{g('cta')}</Action></Block>
 </Page>
}
