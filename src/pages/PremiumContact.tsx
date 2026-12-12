import {useSiteSettings} from '@/hooks/useSiteSettings';
import RegistrationForm from "@/components/RegistrationForm";
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { contactDetails, venueMap } from '@/lib/venueDetails';
import PremiumHeader from "@/components/PremiumHeader";
import PremiumFooter from "@/components/PremiumFooter";
import { Mail, Phone, MapPin, CheckCircle } from "lucide-react";
import { usePageContent } from "@/hooks/usePageContent";
import { useLanguage } from "@/contexts/LanguageContext";

const PremiumContact = () => {
  const { get } = usePageContent("contact");
  const { isRTL } = useLanguage();
  const { search } = useLocation();
  useEffect(() => {
    if (new URLSearchParams(search).get('scrollToForm') !== 'true') return;
    const frame = requestAnimationFrame(() => document.getElementById('contact-form')?.scrollIntoView({block: 'start'}));
    return () => cancelAnimationFrame(frame);
  }, [search]);

  const {get:getSetting} = useSiteSettings();
  const contactSettings = contactDetails(getSetting);
  const mapSource = venueMap(getSetting);
  const contactInfo = [
    {icon: Mail, title: isRTL ? 'البريد الإلكتروني' : 'Email Us', details: [contactSettings.contact_email], href: 'mailto:' + contactSettings.contact_email},
    {icon: Phone, title: isRTL ? 'اتصل بنا' : 'Call Us', details: [contactSettings.contact_phone], href: 'tel:' + contactSettings.contact_phone.replace(/[^+\d]/g, '')},
    {icon: MapPin, title: isRTL ? 'العنوان' : 'Visit Us', details: contactSettings.contact_address.split(',').map(s => s.trim()), href: ''},
  ].filter(info => info.details.some(Boolean));

  const trustSignals = [
    isRTL ? "معلومات الأجنحة" : "Booth options and availability",
    isRTL ? "فرص الرعاية" : "Sponsorship opportunities",
    isRTL ? "معلومات التسجيل" : "Registration support",
  ];

  return (
    <div className="min-h-screen bg-background">
      <PremiumHeader />

      {/* Hero Section */}
      <section className="pt-32 pb-20 lg:pt-40 lg:pb-32 bg-gradient-to-b from-primary/5 to-background">
        <div className="container-premium">
          <div className="max-w-4xl mx-auto text-center">
            <h1 className="text-premium-heading mb-6">
              {get("contact_page_title", "Let's Start a Conversation")}
            </h1>

            <p className="text-xl text-muted-foreground leading-relaxed max-w-3xl mx-auto">
              {get("contact_page_subtitle", "Whether you're interested in exhibiting, sponsoring, or visiting, our team is here to help you make the most of Green Life Expo.")}
            </p>
          </div>
        </div>
      </section>

      {/* Contact Form & Info */}
      <section id="contact-form" className="section-premium bg-white" style={{ scrollMarginTop: '7rem' }}>
        <div className="container-premium">
          <div className="grid lg:grid-cols-3 gap-12">
            {/* Contact Form */}
            <div className="lg:col-span-2">
              <div className="card-premium">
                <h2 className="text-2xl font-semibold mb-6">{get("form_title", "Send Us a Message")}</h2>

                <RegistrationForm key={search} kind="contact"/>
              </div>
            </div>

            {/* Contact Info */}
            <div className="space-y-6">
              {contactInfo.map((info, index) => (
                <div key={index} className="card-premium">
                  <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                    <info.icon className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="font-semibold mb-3">{info.title}</h3>
                  <div className="space-y-2">
                    {info.details.map((detail, idx) => (
                      <p key={idx} className="text-sm text-muted-foreground">
                        {info.href ? <a dir="ltr" href={info.href}>{detail}</a> : detail}
                      </p>
                    ))}
                  </div>
                </div>
              ))}

              {/* Trust Signals */}
              <div className="card-premium bg-primary/5">
                <h3 className="font-semibold mb-4">{isRTL ? 'كيف يمكننا مساعدتك؟' : 'How can we help?'}</h3>
                <ul className="space-y-3">
                  {trustSignals.map((signal, index) => (
                    <li key={index} className="flex items-start gap-3 text-sm">
                      <CheckCircle className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                      <span className="text-muted-foreground">{signal}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {mapSource && (
      <section className="section-premium bg-muted/30">
        <div className="container-premium">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <h2 className="text-premium-heading mb-6">
              Find Us
            </h2>
            <p className="text-lg text-muted-foreground">
              {getSetting('event_location', contactSettings.contact_address)}
            </p>
          </div>

          <div className="aspect-video rounded-2xl overflow-hidden shadow-xl">
            <iframe
              src={mapSource}
              title={isRTL ? "موقع المعرض" : "Exhibition location"}
              width="100%"
              height="100%"
              style={{ border: 0 }}
              allowFullScreen
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </section>)}

      <PremiumFooter />
    </div>
  );
};

export default PremiumContact;
