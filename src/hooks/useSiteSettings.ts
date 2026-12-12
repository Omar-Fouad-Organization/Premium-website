import { useEffect, useRef, useState } from "react";
import { api } from "@/integrations/api/client";
import { useLanguage } from "@/contexts/LanguageContext";

interface SiteSetting {
  id: string;
  setting_key: string;
  setting_value: string;
  setting_type: string;
  category: string;
  description: string;
}

export const useSiteSettings = (category?: string) => {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const requestVersion = useRef(0);
  const { language } = useLanguage();

  useEffect(() => {
    void loadSettings();
    return () => { requestVersion.current++; };
  }, [category, language]);

  const loadSettings = async () => {
    const version = ++requestVersion.current;
    let query = api
      .from("site_settings")
      .select("*");

    if (category) {
      query = query.eq("category", category);
    }

    const { data, error } = await query;

    if (version !== requestVersion.current) return;
    if (!error && data) {
      const settingsMap: Record<string, string> = {};
      data.forEach((item: SiteSetting) => {
        // For multilingual support, check if there's a language-specific version
        const langKey = language === "ar" ? `${item.setting_key}_ar` : item.setting_key;
        const langSetting = data.find(s => s.setting_key === langKey);

        settingsMap[item.setting_key] = langSetting?.setting_value || item.setting_value || '';
      });
      setSettings(settingsMap);
    } else {
      setSettings({});
    }
    setLoading(false);
  };

  const get = (key: string, fallback: string = "") => {
    return settings[key] || fallback;
  };

  const refresh = () => {
    setLoading(true);
    loadSettings();
  };

  return { settings, get, loading, refresh };
};
