import { useEffect, useState } from 'react';
import { request } from '@/integrations/api/client';
import { visitorOpen } from '@/lib/venueDetails';

// An unconfigured edition has no published policy. Configured but paused intake stays closed.
export function availability(control:{policy_version?:string}|undefined,open:boolean){
 return !control?'error':open?'open':control.policy_version?.trim()?'closed':'planned';
}

export function useVisitorAvailability() {
  const [reload,setReload]=useState(0);
  const [state, setState] = useState({ state:"checking", open: false, dates: [] as string[], loading: true });
  useEffect(() => {
    let current = true;
    setState({state:'checking',open:false,dates:[],loading:true});
    void request('/registrations/controls').then(({data, error}) => {
      if (!current) return;
      const visitor = error ? null : data?.controls?.visitor;
      const dates = visitor?.policy_version !== 'phase12-synthetic-v1' && Array.isArray(visitor?.dates) ? visitor.dates : [];
      const open=visitorOpen(visitor,data?.ticket_dates_required===true);
      setState({ state:availability(visitor,open),open, dates, loading: false });
    });
    return () => { current = false; };
  }, [reload]);
  return {...state,retry:()=>setReload(n=>n+1)};
}
