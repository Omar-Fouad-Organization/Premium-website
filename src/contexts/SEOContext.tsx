import {excludedPages} from '@/lib/publicSeo';
import { publicSeo, shareLogo, origin } from '@/lib/publicSeo';
import { configuredBrandImage } from '@/lib/brandAssets';
import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { api } from '@/integrations/api/client';
import { useLocation } from 'react-router-dom';
import { useLanguage } from './LanguageContext';

interface SEOData {
  meta_title: string;
  meta_description: string;
  meta_keywords: string;
  og_title: string;
  og_description: string;
  og_image: string;
  twitter_title: string;
  twitter_description: string;
  twitter_image: string;
  canonical_url: string;
}

interface SEOContextType {
  seoData: SEOData;
  loading: boolean;
  updateMetaTags: (data: Partial<SEOData>) => void;
  refreshSEOData: () => void;
}

const defaultSEOData: SEOData = {
  meta_title: publicSeo('/')!.name,
  meta_description: publicSeo('/')!.description,
  meta_keywords: "green life expo, sustainable living, organic products, healthy lifestyle, egypt expo, green innovation",
  og_title: publicSeo('/')!.name,
  og_description: publicSeo('/')!.description,
  og_image: shareLogo,
  twitter_title: publicSeo('/')!.name,
  twitter_description: publicSeo('/')!.description,
  twitter_image: shareLogo,
  canonical_url: typeof window !== 'undefined' ? window.location.origin : '',
};

const SEOContext = createContext<SEOContextType | undefined>(undefined);

export const SEOProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [seoData, setSeoData] = useState<SEOData>(defaultSEOData);
  const { pathname } = useLocation();
  const [loading, setLoading] = useState(true);
  const { language } = useLanguage();

  const version = useRef(0);
  const loadSEOData = async () => {
    const request = ++version.current;
    try {
      const { data, error } = await api
        .from('site_settings')
        .select('setting_key, setting_value');
      if (request !== version.current) return;

      if (error) {
        console.error('Error loading SEO data:', error);
        return;
      }

      const seoSettings: { [key: string]: string } = {};
      data?.forEach((item) => {
        seoSettings[item.setting_key] = item.setting_value || '';
      });

      // Prefer Arabic values when present, preserving English fallback.
      if (language === 'ar') {
        for (const key of Object.keys(defaultSEOData)) {
          if (seoSettings[key + '_ar']) seoSettings[key] = seoSettings[key + '_ar'];
        }
      }
      const logo = configuredBrandImage(seoSettings.logo_url) || shareLogo;
      const preview = (value:string) => {
        const asset = new URL(configuredBrandImage(value) || logo, origin);
        return asset.protocol === 'https:' && !asset.username && !asset.password ? asset.href : shareLogo;
      };
      const home = publicSeo('/', language === 'ar')!;
      const localize = (key:string, fallback:string) =>
        language === 'ar' ? seoSettings[key+'_ar'] || fallback : seoSettings[key] || fallback;
      // Map database settings to SEO data
      const newSeoData: SEOData = {
        meta_title: localize('meta_title', home.name),
        meta_description: localize('meta_description', home.description),
        meta_keywords: seoSettings.meta_keywords || defaultSEOData.meta_keywords,
        og_title: seoSettings.og_title || seoSettings.meta_title || defaultSEOData.og_title,
        og_description: seoSettings.og_description || seoSettings.meta_description || defaultSEOData.og_description,
        og_image: preview(seoSettings.og_image),
        twitter_title: seoSettings.twitter_title || seoSettings.meta_title || defaultSEOData.twitter_title,
        twitter_description: seoSettings.twitter_description || seoSettings.meta_description || defaultSEOData.twitter_description,
        twitter_image: preview(seoSettings.twitter_image || seoSettings.og_image),
        canonical_url: seoSettings.canonical_url || defaultSEOData.canonical_url,
      };

      setSeoData(newSeoData);
    } catch (error) {
      console.error('Error in loadSEOData:', error);
    } finally {
      if (request === version.current) setLoading(false);
    }
  };

  const baseSEO = useRef(seoData);
  baseSEO.current = seoData;
  const updateMetaTags = useCallback((data: Partial<SEOData>) => {
    applyMetaTags({ ...baseSEO.current, ...data });
  }, []);

  const applyMetaTags = (data: SEOData) => {
    // Update document title
    document.title = data.meta_title;

    // Update or create meta tags
    updateMetaTag('description', data.meta_description);
    updateMetaTag('keywords', data.meta_keywords);

    // Open Graph tags
    updateMetaTag('og:title', data.og_title, 'property');
    updateMetaTag('og:description', data.og_description, 'property');
    updateMetaTag('og:image', data.og_image, 'property');
    updateMetaTag('og:type', 'website', 'property');

    // Twitter Card tags
    updateMetaTag('twitter:card', 'summary_large_image', 'name');
    updateMetaTag('twitter:title', data.twitter_title, 'name');
    updateMetaTag('twitter:description', data.twitter_description, 'name');
    updateMetaTag('twitter:image', data.twitter_image, 'name');

  };

  const updateMetaTag = (name: string, content: string, attribute: string = 'name') => {
    let element = document.querySelector(`meta[${attribute}="${name}"]`) as HTMLMetaElement;

    if (element) {
      element.content = content;
    } else {
      element = document.createElement('meta');
      element.setAttribute(attribute, name);
      element.content = content;
      document.head.appendChild(element);
    }
  };

  const updateLinkTag = (rel: string, href: string) => {
    let element = document.querySelector(`link[rel="${rel}"]`) as HTMLLinkElement;

    if (element) {
      element.href = href;
    } else {
      element = document.createElement('link');
      element.rel = rel;
      element.href = href;
      document.head.appendChild(element);
    }
  };

  const refreshSEOData = () => {
    setLoading(true);
    loadSEOData();
  };

  useEffect(() => {
    loadSEOData();
    return () => { version.current++; };
  }, [language]);

  useEffect(() => {
    const page = pathname.replace(/\/+$/, '') || '/';
    const data = publicSeo(page, language === 'ar', seoData.og_image);
    let schema = document.getElementById('public-schema');
    if (/^\/blog\/[^/]+$/.test(page)) {
      let current=true;
      schema?.remove();
      document.querySelector('link[rel="canonical"]')?.remove();
      document.querySelector('meta[property="og:url"]')?.remove();
      updateMetaTag('robots','noindex, follow');
      const listing=publicSeo('/blog',language==='ar')!;
      const setArticle=(title:string,description:string)=>applyMetaTags({...seoData,meta_title:title,meta_description:description,og_title:title,og_description:description,twitter_title:title,twitter_description:description});
      setArticle(listing.name,listing.description);
      api.from('blogs').select('*').eq('slug',page.slice(6)).eq('is_published',true).single().then(({data:post})=>{
        if(!current||!post)return;
        const ar=language==='ar';
        setArticle(ar?post.title_ar+' | جرين لايف إكسبو':post.title+' | Green Life Expo',ar?post.excerpt_ar:post.excerpt);
      });
      return ()=>{current=false};
    }
    const excluded = excludedPages[page];
    if (!data) updateMetaTag('robots','noindex, nofollow');
    else if (data) document.querySelector('meta[name="robots"]')?.remove();
    if (!data) {
      schema?.remove();
      document.querySelector('link[rel="canonical"]')?.remove();
      document.querySelector('meta[property="og:url"]')?.remove();
      applyMetaTags(defaultSEOData);
      if (excluded) {
        document.title = excluded[language==='ar'?2:0];
        updateMetaTag('description', excluded[language==='ar'?3:1]);
        document.querySelectorAll('meta[property^="og:"],meta[name^="twitter:"]').forEach(node=>node.remove());
      }
      return;
    }
    if (page === '/' && !loading) {
      data.name = seoData.meta_title;
      data.description = seoData.meta_description;
      Object.assign(data.graph['@graph'][2], {name:data.name, description:data.description});
    }
    const home = page === '/' && language === 'en';
    applyMetaTags({...seoData, meta_title:data.name, meta_description:data.description,
      og_title:home ? seoData.og_title : data.name, og_description:home ? seoData.og_description : data.description,
      twitter_title:home ? seoData.twitter_title : data.name, twitter_description:home ? seoData.twitter_description : data.description});
    updateLinkTag('canonical', data.url);
    updateMetaTag('og:url', data.url, 'property');
    updateMetaTag('og:locale', data.locale, 'property');
    updateMetaTag('og:site_name', 'Green Life Expo', 'property');
    updateMetaTag('twitter:card', 'summary');
    if (!schema) {
      schema = document.createElement('script');
      schema.id = 'public-schema';
      schema.setAttribute('type','application/ld+json');
      document.head.appendChild(schema);
    }
    schema.textContent = JSON.stringify(data.graph).replace(/</g, '\\u003c');
  }, [pathname, language, seoData, loading]);

  return (
    <SEOContext.Provider value={{ seoData, loading, updateMetaTags, refreshSEOData }}>
      {children}
    </SEOContext.Provider>
  );
};

export const useSEO = () => {
  const context = useContext(SEOContext);
  if (context === undefined) {
    throw new Error('useSEO must be used within a SEOProvider');
  }
  return context;
};

export default SEOContext;
