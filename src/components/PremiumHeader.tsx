import ContextualAction from '@/components/ContextualAction';
import BrandLogo from "@/components/BrandLogo";
import { useState, useEffect, useRef } from "react";
import { Link, useLocation, useNavigationType } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Menu, X, Languages } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { api } from "@/integrations/api/client";

const PremiumHeader = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [logoUrl, setLogoUrl] = useState("");
  const location = useLocation();
  const { language, t, isRTL } = useLanguage();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    loadLogo();
  }, []);

  const loadLogo = async () => {
    const { data } = await api
      .from("site_settings")
      .select("setting_value")
      .eq("setting_key", "logo_url")
      .limit(1)
      .single();

    if (data?.setting_value) {
      setLogoUrl(data.setting_value);
    }
  };

  const navItems = [
    { name: t("nav_home", "Home"), path: "/" },
    { name: t("nav_about", "About"), path: "/about" },
    { name: t("nav_sectors", "Sectors"), path: "/sectors" },
    { name: t("nav_exhibitors", "Exhibitors"), path: "/exhibitors" },
    { name: t("nav_sponsors", "Sponsors"), path: "/sponsors" },
    { name: t("nav_visitors", "Visitors"), path: "/visitors" },
    { name: t("nav_blog", "Blog"), path: "/blog" },
    { name: t("nav_contact", "Contact"), path: "/contact" },
  ];

  const trigger = useRef<HTMLButtonElement>(null);
  const header = useRef<HTMLElement>(null);
  const navigation = useNavigationType();
  const isActive = (path: string) => location.pathname === path ||
    (path === '/blog' && location.pathname.startsWith('/blog/'));

  useEffect(() => {
    setIsMenuOpen(false);
    if (navigation === 'PUSH' && !location.hash && !location.search) {
      window.scrollTo({top: 0, behavior: 'instant'});
    }
  }, [location.key, navigation]);

  useEffect(() => {
    if (!isMenuOpen) return;
    const closeOutside = (event: Event) => {
      if (!header.current?.contains(event.target as Node)) setIsMenuOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsMenuOpen(false);
        trigger.current?.focus();
      }
    };
    const desktop = matchMedia('(min-width: 1024px)');
    const close = () => setIsMenuOpen(false);
    desktop.addEventListener('change', close);
    document.addEventListener('keydown', escape);
    document.addEventListener('focusin', closeOutside);
    document.addEventListener('pointerdown', closeOutside);
    return () => {
      desktop.removeEventListener('change', close);
      document.removeEventListener('keydown', escape);
      document.removeEventListener('focusin', closeOutside);
      document.removeEventListener('pointerdown', closeOutside);
    };
  }, [isMenuOpen]);

  const alternate=(isRTL?'':'/ar')+location.pathname+location.search+location.hash;

  return (
    <header ref={header} data-expo-header=""
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled
          ? "bg-white/95 backdrop-blur-md shadow-md"
          : "bg-white/80 backdrop-blur-sm"
      }`}
    >
      <div className="container-premium">
        <div className={`flex items-center justify-between h-24 md:h-28 py-4`}>
          {/* Logo */}
          <Link to="/" onClick={() => setIsMenuOpen(false)} aria-label={isRTL?"جرين لايف إكسبو":"Green Life Expo"} className="flex items-center">
            <BrandLogo src={logoUrl} className="h-20 md:h-24" />
          </Link>

          {/* Desktop Navigation */}
          <nav className={`hidden 2xl:flex items-center gap-4`}>
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                aria-current={isActive(item.path) ? "page" : undefined}
                className={`text-sm font-medium transition-colors hover:text-primary ${
                  isActive(item.path)
                    ? "text-primary"
                    : "text-gray-700"
                }`}
              >
                {item.name}
              </Link>
            ))}
          </nav>

          {/* Language Switcher & Mobile Menu Button */}
          <div className={`flex items-center gap-4`}>
            <ContextualAction />
            {/* Language Switcher Button */}
            <Button
              variant="outline"
              size="sm"
              asChild
              className="flex items-center gap-2 hover:bg-primary hover:text-white transition-colors"
            >
              <a href={alternate} lang={isRTL?'en':'ar'} hrefLang={isRTL?'en':'ar'}><Languages className="h-4 w-4" />
              <span className="font-semibold">
                {language === "en" ? "العربية" : "English"}
              </span></a>
            </Button>

            {/* Mobile Menu Button */}
            <button
              className="2xl:hidden p-2 hover:bg-gray-100 rounded-lg transition-colors"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              ref={trigger}
              aria-expanded={isMenuOpen}
              aria-controls={isMenuOpen ? "expo-menu" : undefined}
              aria-label={isRTL ? "قائمة التنقل" : "Toggle menu"}
            >
              {isMenuOpen ? (
                <X className="h-6 w-6 text-gray-700" />
              ) : (
                <Menu className="h-6 w-6 text-gray-700" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {isMenuOpen && (
          <nav id="expo-menu" onClick={event => { if ((event.target as Element).closest("a")) setIsMenuOpen(false); }} className="2xl:hidden max-h-[75dvh] overflow-y-auto py-4 border-t border-gray-200">
            <div className="flex flex-col gap-4">
              <ContextualAction mobile />
              {navItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  aria-current={isActive(item.path) ? "page" : undefined}
                  className={`text-base font-medium transition-colors hover:text-primary px-4 py-2 rounded-lg ${
                    isActive(item.path)
                      ? "text-primary bg-primary/5"
                      : "text-gray-700"
                  } ${isRTL ? 'text-right' : 'text-left'}`}
                >
                  {item.name}
                </Link>
              ))}
            </div>
          </nav>
        )}
      </div>
    </header>
  );
};

export default PremiumHeader;
