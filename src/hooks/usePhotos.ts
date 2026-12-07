import {responsivePhoto,type PhotoSource} from '@/lib/responsivePhotos';
import { useState, useEffect } from 'react';
import { api } from '@/integrations/api/client';

interface Photo {
  id: string;
  photo_name: string;
  photo_url: string;
  photo_alt: string;
  responsive_sources?: PhotoSource[];
  page_location: string;
  section_name: string;
  display_order: number;
  is_active: boolean;
}

export const usePhotos = (pageLocation?: string, sectionName?: string) => {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadPhotos();
  }, [pageLocation, sectionName]);

  const loadPhotos = async () => {
    try {
      setLoading(true);
      setError(null);


      let query = api
        .from('photos')
        .select('*')
        .eq('is_active', true)
        .order('display_order', { ascending: true });

      if (pageLocation) {
        query = query.eq('page_location', pageLocation);
      }

      if (sectionName) {
        query = query.eq('section_name', sectionName);
      }

      const { data, error: fetchError } = await query;

      if (fetchError) {
        console.error('❌ Error loading photos:', fetchError);
        setError(fetchError.message);
      } else {
        setPhotos(data || []);
      }
    } catch (err) {
      console.error('Error in loadPhotos:', err);
      setError('Failed to load photos');
    } finally {
      setLoading(false);
    }
  };

  const getPhotoBySection = (section: string) => {
    return photos.find(photo => photo.section_name === section);
  };

  const getPhotosBySection = (section: string) => {
    return photos.filter(photo => photo.section_name === section);
  };

  const getPhotoUrl = (section: string, fallbackUrl?: string) => {
    const photo = getPhotoBySection(section);
    const result = photo?.photo_url || fallbackUrl || '';
    return result;
  };

  const getPhotoProps = (section: string, fallbackUrl = '') => {
    const photo = getPhotoBySection(section);
    return responsivePhoto(photo?.photo_url || fallbackUrl, photo?.responsive_sources);
  };

  const getPhotoAlt = (section: string, fallbackAlt?: string) => {
    const photo = getPhotoBySection(section);
    return photo?.photo_alt || fallbackAlt || '';
  };

  return {
    photos,
    loading,
    error,
    getPhotoBySection,
    getPhotosBySection,
    getPhotoUrl,
    getPhotoProps,
    getPhotoAlt,
    refetch: loadPhotos
  };
};

export default usePhotos;
