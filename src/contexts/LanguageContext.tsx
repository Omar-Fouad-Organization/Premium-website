import {translations as defaults} from '@/lib/edition.json';
import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { api } from "@/integrations/api/client";

type Language = "en" | "ar";

interface Translation {
  translation_key: string;
  english_text: string;
  arabic_text: string;
  category: string;
}

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string, fallback?: string) => string;
  isRTL: boolean;
  translations: Translation[];
  loading: boolean;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  const [language, setLanguageState] = useState<Language>(()=>{try{return localStorage.getItem('preferred_language')==='ar'?'ar':'en'}catch{return 'en'}});
  const [translations, setTranslations] = useState<Translation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    initializeLanguage();
  }, []);

  const savedLanguage = () => {
    try { return localStorage.getItem('preferred_language'); }
    catch { return null; }
  };

  const initializeLanguage = async () => {
    // Fetch independent translations while the default language is resolved.
    const translationsReady = loadTranslations();
    // Check localStorage first for user preference
    const savedLang = savedLanguage();

    if (savedLang && (savedLang === "en" || savedLang === "ar")) {
      setLanguageState(savedLang);
      applyLanguage(savedLang);
    } else {
      // Load default from database
      const { data } = await api
        .from("site_settings")
        .select("setting_value")
        .eq("setting_key", "site_language")
        .single();

      if ((data?.setting_value === 'ar' || data?.setting_value === 'en') && !savedLanguage()) {
        const dbLang = data.setting_value as Language;
        setLanguageState(dbLang);
        applyLanguage(dbLang);
      }
    }

    // Load translations
    await translationsReady;
    setLoading(false);
  };

  const loadTranslations = async () => {
    const { data } = await api
      .from("translations")
      .select("*");

    if (data) {
      setTranslations(data);
    }
  };

  const applyLanguage = (lang: Language) => {
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.documentElement.lang = lang;
  };

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    applyLanguage(lang);
    try { localStorage.setItem("preferred_language", lang); }
    catch { /* The active page still switches in privacy-restricted browsers. */ }
  };

  const t = (key: string, fallback?: string): string => {
    const translation = translations.find((t) => t.translation_key === key);
    const copy = (defaults as Record<string,string[]>)[key];
    return (language === "ar" ? translation?.arabic_text : translation?.english_text) || copy?.[language==='ar'?1:0] || fallback || key;
  };

  const isRTL = language === "ar";

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, isRTL, translations, loading }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within LanguageProvider");
  }
  return context;
};
