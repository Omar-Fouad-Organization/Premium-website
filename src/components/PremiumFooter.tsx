import { contactDetails } from '@/lib/venueDetails';
import { usePageContent } from '@/hooks/usePageContent';
import {useSiteSettings} from '@/hooks/useSiteSettings';
import BrandLogo from "@/components/BrandLogo";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Facebook, Instagram, Linkedin, Mail, MapPin, Phone } from "lucide-react";
import { api } from "@/integrations/api/client";
import { useLanguage } from "@/contexts/LanguageContext";

// Helper function to validate image URLs
const isValidImageUrl = (url: string): boolean => {
  if (!url || typeof url !== 'string') return false;

  // Check if it's a valid URL format
  try {
    // Handle relative URLs
    if (url.startsWith('/')) return true;

    // Handle absolute URLs
    const urlObj = new URL(url);
    return urlObj.protocol === 'http:' || urlObj.protocol === 'https:';
  } catch {
    return false;
  }
};

const PremiumFooter = () => {
  const { t, isRTL } = useLanguage();
  const [logoUrl, setLogoUrl] = useState("/images/green_life_expo_logo_variations_20251225134629_1.webp");
  const {get:getSetting}=useSiteSettings();
  const settings = contactDetails(getSetting);
  const { get: policy } = usePageContent('legal');
  const [partners, setPartners] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      // Load logo
      const { data: logoData } = await api
        .from("site_settings")
        .select("setting_value")
      .eq("setting_key", "logo_url")
        .limit(1)
        .single();

      if (logoData?.setting_value) {
        setLogoUrl(logoData.setting_value);
      }

      // Load partners
      const { data: partnersData, error: partnersError } = await api
        .from("partners")
        .select("*")
        .eq("is_active", true)
        .order("display_order", { ascending: true });

      if (partnersError) {
        console.error("Error loading partners:", partnersError);
      } else {
        setPartners(partnersData || []);
      }
    } catch (err) {
      console.error("Error in loadSettings:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <footer className="bg-primary text-primary-foreground">
      {/* Main Footer */}
      <div className="container-premium py-20 md:py-24">
        <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-16 ${isRTL ? 'text-right' : 'text-left'}`}>
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-4">
            <BrandLogo src={logoUrl} className="h-32 md:h-40" />
            <p className="text-primary-foreground/80 leading-relaxed max-w-sm">
              {t("footer_description", "Egypt's leading platform for sustainable living, organic products, and green innovation.")}
            </p>
            <div className={`flex gap-4 ${isRTL ? 'flex-row-reverse justify-end' : ''}`}>
              {settings.social_facebook && (
                <a
                  href={settings.social_facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 rounded-full bg-primary-foreground/10 hover:bg-primary-foreground/20 flex items-center justify-center transition-colors"
                  aria-label="Facebook"
                >
                  <Facebook className="h-5 w-5" />
                </a>
              )}
              {settings.social_instagram && (
                <a
                  href={settings.social_instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 rounded-full bg-primary-foreground/10 hover:bg-primary-foreground/20 flex items-center justify-center transition-colors"
                  aria-label="Instagram"
                >
                  <Instagram className="h-5 w-5" />
                </a>
              )}
              {settings.social_linkedin && (
                <a
                  href={settings.social_linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 rounded-full bg-primary-foreground/10 hover:bg-primary-foreground/20 flex items-center justify-center transition-colors"
                  aria-label="LinkedIn"
                >
                  <Linkedin className="h-5 w-5" />
                </a>
              )}
            </div>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-2">
            <h3 className="font-semibold text-lg mb-8">{t("footer_participate", "Participate")}</h3>
            <ul className="space-y-4">
              <li>
                <Link to="/exhibitors" className="text-primary-foreground/80 hover:text-primary-foreground transition-colors text-sm">
                  {t("nav_exhibitors", "Exhibit With Us")}
                </Link>
              </li>
              <li>
                <Link to="/sponsors" className="text-primary-foreground/80 hover:text-primary-foreground transition-colors text-sm">
                  {t("nav_sponsors", "Become a Sponsor")}
                </Link>
              </li>
              <li>
                <Link to="/visitors" className="text-primary-foreground/80 hover:text-primary-foreground transition-colors text-sm">
                  {t("nav_visitors", "Visit the Expo")}
                </Link>
              </li>
              <li>
                <Link to="/content" className="text-primary-foreground/80 hover:text-primary-foreground transition-colors text-sm">
                  {t("nav_content", "Content & Talks")}
                </Link>
              </li>
            </ul>
          </div>

          {/* Explore */}
          <div className="lg:col-span-2">
            <h3 className="font-semibold text-lg mb-8">{t("footer_explore", "Explore")}</h3>
            <ul className="space-y-4">
              <li>
                <Link to="/about" className="text-primary-foreground/80 hover:text-primary-foreground transition-colors text-sm">
                  {t("nav_about", "About Us")}
                </Link>
              </li>
              <li>
                <Link to="/sectors" className="text-primary-foreground/80 hover:text-primary-foreground transition-colors text-sm">
                  {t("nav_sectors", "Sectors")}
                </Link>
              </li>
              <li>
                <Link to="/contact" className="text-primary-foreground/80 hover:text-primary-foreground transition-colors text-sm">
                  {t("nav_contact", "Contact")}
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div className="lg:col-span-4">
            <h3 className="font-semibold text-lg mb-8">{t("footer_get_in_touch", "Get in Touch")}</h3>
            {!(settings.contact_address || settings.contact_phone || settings.contact_email) && <Link to={'/contact?scrollToForm=true'}>{isRTL ? 'أرسل رسالة' : 'Send a message'}</Link>}
            <ul className="space-y-5">
              {settings.contact_address && (<li className={`flex items-start gap-3 text-sm ${isRTL ? 'flex-row-reverse' : ''}`}>
                <MapPin className="h-5 w-5 mt-0.5 flex-shrink-0 text-primary-foreground/60" />
                <span className="text-primary-foreground/80">
                  {settings.contact_address}
                </span>
              </li>)}
              {settings.contact_phone && (<li className={`flex items-center gap-3 text-sm ${isRTL ? 'flex-row-reverse' : ''}`}>
                <Phone className="h-5 w-5 flex-shrink-0 text-primary-foreground/60" />
                <a dir="ltr" href={`tel:${settings.contact_phone.replace(/[^+\d]/g, '')}`} className="text-primary-foreground/80 hover:text-primary-foreground transition-colors">
                  {settings.contact_phone}
                </a>
              </li>)}
              {settings.contact_email && (<li className={`flex items-center gap-3 text-sm ${isRTL ? 'flex-row-reverse' : ''}`}>
                <Mail className="h-5 w-5 flex-shrink-0 text-primary-foreground/60" />
                <a href={`mailto:${settings.contact_email}`} className="text-primary-foreground/80 hover:text-primary-foreground transition-colors">
                  {settings.contact_email}
                </a>
              </li>)}
            </ul>
          </div>
        </div>
      </div>

      {/* Partners Section */}
      {partners.length > 0 && (
        <div className="border-t border-primary-foreground/10">
          <div className="container-premium py-8">
            <div className="text-center">
              <h3 className="text-lg font-semibold mb-6 text-primary-foreground/90">
                {t("footer_partners", "Our Partners")}
              </h3>
              <div className={`flex flex-wrap items-center justify-center gap-8 ${isRTL ? 'flex-row-reverse' : ''}`}>
                {partners
                  .filter(partner => partner.is_active && isValidImageUrl(partner.logo_url))
                  .map((partner) => (
                  <div key={partner.id} className="flex-shrink-0">
                    {partner.website_url ? (
                      <a
                        href={partner.website_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block hover:opacity-80 transition-opacity"
                        title={isRTL && partner.name_ar ? partner.name_ar : partner.name}
                      >
                        <img
                          src={partner.logo_url}
                          alt={isRTL && partner.name_ar ? partner.name_ar : partner.name}
                          className="h-12 w-auto max-w-[120px] object-contain filter brightness-0 invert opacity-70 hover:opacity-90 transition-opacity"
                          onError={(e) => {
                            console.error('Failed to load partner logo:', partner.logo_url);
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                      </a>
                    ) : (
                      <img
                        src={partner.logo_url}
                        alt={isRTL && partner.name_ar ? partner.name_ar : partner.name}
                        className="h-12 w-auto max-w-[120px] object-contain filter brightness-0 invert opacity-70"
                        onError={(e) => {
                          console.error('Failed to load partner logo:', partner.logo_url);
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Bar */}
      <div className="border-t border-primary-foreground/10">
        <div className="container-premium py-6">
          <div className={`flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-primary-foreground ${isRTL ? 'md:flex-row-reverse' : ''}`}>
            <p>&copy; {new Date().getFullYear()} Green Life Expo. {t("footer_rights", "All rights reserved")}</p>
            <div className={`flex gap-6 ${isRTL ? 'flex-row-reverse' : ''}`}>
              {policy('privacy.body').trim() && (<Link to="/privacy" className="hover:text-primary-foreground transition-colors">
                {t("footer_privacy", isRTL ? "سياسة الخصوصية" : "Privacy Policy")}
              </Link>)}
              {policy('terms.body').trim() && (<Link to="/terms" className="hover:text-primary-foreground transition-colors">
                {t("footer_terms", isRTL ? "شروط الاستخدام" : "Terms of Service")}
              </Link>)}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default PremiumFooter;
