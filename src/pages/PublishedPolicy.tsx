import PremiumHeader from '@/components/PremiumHeader';
import PremiumFooter from '@/components/PremiumFooter';
import { usePageContent } from '@/hooks/usePageContent';
import { useLanguage } from '@/contexts/LanguageContext';
import { Link } from 'react-router-dom';

export default function PublishedPolicy({ kind }: { kind: 'privacy' | 'terms' }) {
  const { get, loading } = usePageContent('legal');
  const { isRTL, t } = useLanguage();
  const title = kind === 'privacy' ? t('footer_privacy', isRTL ? 'سياسة الخصوصية' : 'Privacy Policy')
    : t('footer_terms', isRTL ? 'شروط الاستخدام' : 'Terms of Service');
  const body = get(kind + '.body').trim();
  return <div className="min-h-screen bg-background">
    <PremiumHeader />
    <main className="container-premium pt-36 pb-20 lg:pt-44">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-premium-heading mb-8">{title}</h1>
        {loading ? <p role="status">{isRTL ? 'جار التحميل…' : 'Loading…'}</p> :
          body ? <article className="whitespace-pre-wrap break-words leading-relaxed">{body}</article> :
          <Link className="text-primary underline" to="/contact?scrollToForm=true">
            {isRTL ? 'تواصل مع المنظم للحصول على هذه الوثيقة' : 'Contact the organizer to request this document'}
          </Link>}
      </div>
    </main>
    <PremiumFooter />
  </div>;
}
