import {Page,Block,Action} from '@/components/Edition';
import {usePageContent} from '@/hooks/usePageContent';

export default function PremiumContent(){
 const {get:g}=usePageContent("content");

 return <Page title={g('content_page_title')} intro={g('content_page_subtitle')} eyebrow={g('program_title')}>
 <Block title={g('topics_title')}><ul className="grid md:grid-cols-2 gap-6 text-start">{[1,2,3,4,5,6].map(i=><li className="card-premium text-lg font-medium" key={i}>{g('topic_'+i)}</li>)}</ul></Block>
 <Block title={g('contribute.title')} body={g('body')}><Action to="/contact?type=speaker&scrollToForm=true">{g('cta')}</Action></Block>
 </Page>
}
