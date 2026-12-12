import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '@/contexts/LanguageContext';
import { api } from '@/integrations/api/client';
import { packageCards, type SponsorCard } from '@/lib/sponsorCards';
import { Button } from '@/components/ui/button';

export default function ExhibitorPackages({sponsor=false}:{sponsor?:boolean}) {
  const { isRTL } = useLanguage();
  const [packages, setPackages] = useState<SponsorCard[] | null>(null);
  useEffect(() => {
    let current = true;
    api.from('packages').select('*').eq('package_type', sponsor?'sponsor':'exhibitor').eq('is_active', true).order('display_order')
      .then(({ data, error }) => { if (current) setPackages(error ? [] : packageCards(data ?? [], sponsor?'sponsor':'exhibitor')); });
    return () => { current = false; };
  }, [sponsor]);
  if(!packages?.length)return null;

  return <section className="section-premium scroll-mt-28 bg-white">
    <div className="container-premium">
      <h2 className="text-premium-heading mb-8 text-center">{isRTL?'الباقات':'Packages'}</h2>
      <div className="grid gap-8 lg:grid-cols-3">
          {packages.map((pkg, index) => <article key={index} className="card-premium flex flex-col gap-5">
            <h3 className="text-2xl font-semibold">{pkg.tier}</h3>
            {pkg.price && <p className="text-2xl font-bold text-primary">{pkg.price}</p>}
            <ul className="space-y-2 flex-1 list-disc ps-5">{pkg.features.map((feature, i) => <li key={i}>{feature}</li>)}</ul>
            <Button asChild><Link to={sponsor?'/contact?type=sponsor&scrollToForm=true':'/contact?type=exhibitor&scrollToForm=true'}>{isRTL?'استفسر عن المشاركة':'Enquire about participation'}</Link></Button>
          </article>)}
      </div>
    </div>
  </section>;
}
