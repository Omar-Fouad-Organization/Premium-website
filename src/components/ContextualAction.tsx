import {useEffect,useState} from 'react';
import {Link,useLocation} from 'react-router-dom';
import {Button} from '@/components/ui/button';
import {useLanguage} from '@/contexts/LanguageContext';
import {request} from '@/integrations/api/client';
import {visitorOpen as registrationOpen} from '@/lib/venueDetails';
import {contextualAction} from '@/lib/publicJourneys';

export default function ContextualAction({mobile=false}:{mobile?:boolean}){
  const {pathname}=useLocation(),{t,isRTL}=useLanguage();
  const [visitorOpen,setVisitorOpen]=useState(false);
  useEffect(()=>{let active=true;setVisitorOpen(false);if(pathname==='/visitors')request('/registrations/controls').then(({data,error})=>{if(active)setVisitorOpen(!error&&registrationOpen(data?.controls?.visitor, data?.ticket_dates_required));});return()=>{active=false;};},[pathname]);
  const action=contextualAction(pathname,visitorOpen);
  const label=t(action.key,isRTL?action.ar:action.en);
  return <Button size="sm" asChild className={mobile?'btn-premium btn-premium-primary w-full':'btn-premium btn-premium-primary hidden xl:inline-flex px-4'}>{action.href==='/visitors#schedule'?<a href="#schedule">{label}</a>:<Link to={action.href}>{label}</Link>}</Button>;
}
