import {Page,Block,Cards,Questions,Action,ValueCards,Sectors,exhibit} from '@/components/Edition';
import {usePageContent} from '@/hooks/usePageContent';
import ExhibitorPackages from '@/components/ExhibitorPackages';
import PublicFloorplanViewer from '@/components/PublicFloorplanViewer';
export default function PremiumExhibitors(){
 const {get:g}=usePageContent("exhibitors");

 return <Page title={g('exhibitors_page_title')} intro={g('exhibitors_page_subtitle')} eyebrow={g('eyebrow')} actions={<div className="flex flex-wrap gap-4 justify-center"><Action to={exhibit}>{g('primary')}</Action><Action outline to="/exhibitors#packages">{g('secondary')}</Action></div>}>
 <Block title={g('why_exhibit_title')}><ValueCards/></Block>
 <Block title={g('products.title')} body={g('products.body')}><Sectors/><Action to="/sectors">{g('products.cta')}</Action></Block>
 <Block id="packages" title={g('packages.title')} body={g('packages.body')}><ExhibitorPackages/><Action to={exhibit}>{g('packages.cta')}</Action></Block>
 <Block title={g('steps.heading')}><Cards items={[1,2,3,4].map(i=>[g('step'+i),g('body'+i)])}/></Block>
 <Block title={g('exhibitors_cta_title')}><ul className="text-start list-disc ps-6 max-w-xl mx-auto space-y-2">{g('requirements').split(/[;؛] /).map(item=><li key={item}>{item}</li>)}</ul></Block>
 <Block title={g('plan.title')}><PublicFloorplanViewer teaser={{body:g('plan.body'),cta:g('plan.cta')}}/></Block>
 <Questions items={[1,2,3,4,5,6,9]}/><Block><Action to={exhibit}>{g('exhibitors_cta_button')}</Action></Block>
 </Page>
}
