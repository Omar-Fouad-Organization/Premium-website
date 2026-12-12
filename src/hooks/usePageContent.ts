import {pages} from '@/lib/edition.json';
import { useEffect, useState } from "react";
import { api } from "@/integrations/api/client";
import { useLanguage } from "@/contexts/LanguageContext";

interface PageContent {
  page_name: string;
  section_name: string;
  content_key: string;
  content_value: string;
  content_value_ar: string;
  content_type: string;
}

export const usePageContent = (pageName: string) => {
  const [result, setResult] = useState<{page:string; rows:PageContent[]}>();
  const [loading, setLoading] = useState(true);
  const { language } = useLanguage();

  useEffect(() => {
    let current = true;
    void loadContent(() => current);
    return () => { current = false; };
  }, [pageName]);

  const loadContent = async (isCurrent: () => boolean) => {
    setLoading(true);
    const { data, error } = await api
      .from("page_content")
      .select("*")
      .eq("page_name", pageName);

    if (!isCurrent()) return;
    setResult({page:pageName,rows:error ? [] : data || []});
    setLoading(false);
  };

  // Derive both fallback and saved values in this render, including on a language switch.
  const content:Record<string,string> = {};
  const defaults:Record<string,Record<string,string[]>> = pages;
  for (const [key,pair] of Object.entries(defaults[pageName] || {})) {
    content[key] = pair[language === 'ar' ? 1 : 0];
  }
  const rows = result?.page === pageName ? result.rows : [];
  for (const item of rows) {
    const value = language === 'ar' ? item.content_value_ar : item.content_value;
    if (value?.trim()) content[item.section_name + '.' + item.content_key] = value;
  }
  const keys = Object.keys(content);
  for (const key of keys) {
    const bare = key.slice(key.indexOf('.')+1);
    content[key.replace('.', '_')] = content[key];
    if (keys.filter(other=>other.endsWith('.'+bare)).length === 1) content[bare] = content[key];
  }

  const get = (key: string, fallback: string = "") => {
    return content[key] || fallback;
  };

  return { content, get, loading };
};
