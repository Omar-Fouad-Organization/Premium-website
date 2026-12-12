import {useState} from 'react';
import {configuredBrandImage, publicLogoSources} from '@/lib/brandAssets';

const BrandLogo = ({ src, className = "" }: { src: string; className?: string }) => {
  const [failedSource,setFailedSource] = useState('');
  const [failedRendition,setFailedRendition] = useState('');
  const [loaded,setLoaded] = useState('');
  const source = configuredBrandImage(src);
  const sources = source && failedRendition !== source ? publicLogoSources(source) : undefined;

  return (
    <span className={`relative inline-block shrink-0 max-w-[40vw] lg:max-w-none ${className}`}
      style={loaded === source && source ? undefined : {aspectRatio: '2.06'}}>
      {source && failedSource !== source && <img
        key={source}
        src={source}
        srcSet={sources}
        sizes={sources ? "(min-width: 768px) 240px, 40vw" : undefined}
        decoding="async"
        onLoad={() => setLoaded(source)}
        onError={() => {
          if (sources) setFailedRendition(source);
          else setFailedSource(source);
        }}
        alt="Green Life Expo"
        style={{visibility: loaded === source ? undefined : 'hidden'}}
        className="h-full w-auto max-w-full object-contain"
      />}
    </span>
  );
};

export default BrandLogo;
