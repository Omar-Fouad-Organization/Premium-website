import {Link} from 'react-router-dom';
import {Button} from '@/components/ui/button';
import {useLanguage} from '@/contexts/LanguageContext';

export default function ContextualAction({mobile=false}:{mobile?:boolean}){
  const {t}=useLanguage();
  return <Button size="sm" asChild className={mobile?'btn-premium btn-premium-primary w-full':'btn-premium btn-premium-primary hidden xl:inline-flex px-4'}>
    <Link to="/contact?type=exhibitor&scrollToForm=true">{t('hero_cta_exhibit')}</Link>
  </Button>;
}
