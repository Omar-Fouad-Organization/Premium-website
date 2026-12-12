import {Link} from 'react-router-dom';
import {usePageContent} from '@/hooks/usePageContent';
import {Button} from './ui/button';

export function Availability({state,retry}:{state:string;retry:()=>void}){
 const {get}=usePageContent('registration');
 return <div role="status" className="space-y-4">
 {state==='checking'?get('checking'):<><h2 className="text-2xl font-semibold">{get(state)}</h2><p>{get(state+'_text')}</p>
 <div className="flex gap-4 justify-center items-center flex-wrap"><Button type="button" variant="outline" onClick={retry}>{get('retry')}</Button>
 <Link className="underline text-primary" to="/registration-status">{get('manage')}</Link></div></>}
 </div>
}
