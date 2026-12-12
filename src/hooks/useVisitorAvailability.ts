import { useEffect, useState } from 'react';
import { request } from '@/integrations/api/client';
import { visitorOpen } from '@/lib/venueDetails';

export function useVisitorAvailability() {
  const [state, setState] = useState({ open: false, dates: [] as string[], loading: true });
  useEffect(() => {
    let current = true;
    void request('/registrations/controls').then(({data, error}) => {
      if (!current) return;
      const visitor = error ? null : data?.controls?.visitor;
      const dates = visitor?.policy_version !== 'phase12-synthetic-v1' && Array.isArray(visitor?.dates) ? visitor.dates : [];
      setState({ open: visitorOpen(visitor, data?.ticket_dates_required === true), dates, loading: false });
    });
    return () => { current = false; };
  }, []);
  return state;
}
