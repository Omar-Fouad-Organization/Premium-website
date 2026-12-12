import { useEffect } from "react";
import { api } from "@/integrations/api/client";
import {faviconMime, configuredBrandImage} from '@/lib/brandAssets';

const FaviconLoader = () => {
  useEffect(() => {
    loadFavicon();
  }, []);

  const loadFavicon = async () => {
    try {
      const { data } = await api
        .from("site_settings")
        .select("setting_value")
      .eq("setting_key", "favicon_url")
        .limit(1)
        .single();

      if (data?.setting_value) {
        updateFavicon(data.setting_value);
      }
    } catch (error) {
      console.error("Error loading favicon:", error);
    }
  };

  const updateFavicon = (url: string) => {
    const source = configuredBrandImage(url);
    if (!source) return;
    let link: HTMLLinkElement | null = document.querySelector("link[rel='icon']");
    if (!link) {
      link = document.createElement("link");
      link.rel = "icon";
      document.head.appendChild(link);
    }
    const type = faviconMime(source);
    if (type) link.type = type; else link.removeAttribute('type');
    link.href = source;
  };

  return null;
};

export default FaviconLoader;
