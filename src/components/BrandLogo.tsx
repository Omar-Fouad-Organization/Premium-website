import {useState} from 'react';
import {bundledBrandLogo, isBundledLogoSheet, publicBrandImage, publicLogoSources} from '@/lib/brandAssets';

const BrandLogo = ({ src, className = "" }: { src: string; className?: string }) => {
  const [failedSource,setFailedSource] = useState('');
  const [failedRendition,setFailedRendition] = useState('');
  const source = failedSource === src ? bundledBrandLogo : publicBrandImage(src);
  const isVariationSheet = isBundledLogoSheet(source);

  return (
    <span className={`relative inline-block shrink-0 ${isVariationSheet ? "aspect-square overflow-hidden bg-white" : "max-w-[40vw] lg:max-w-none"} ${className}`}>
      <img
        src={source}
        srcSet={failedRendition === source ? undefined : isVariationSheet ? "/images/green-life-logo-sheet-384.webp 384w, /images/green-life-logo-sheet-512.webp 512w, "+source+" 1024w" : publicLogoSources(source)}
        sizes={isVariationSheet ? "(min-width: 768px) 320px, 256px" : publicLogoSources(source) ? "(min-width: 768px) 620px, 80vw" : undefined}
        width={isVariationSheet ? 1024 : undefined}
        height={isVariationSheet ? 1024 : undefined}
        decoding="async"
        onError={() => {
          if ((isVariationSheet || publicLogoSources(source)) && failedRendition !== source) setFailedRendition(source);
          else if (source !== bundledBrandLogo) setFailedSource(src);
        }}
        alt="Green Life Expo"
        className={isVariationSheet
          ? "absolute top-0 left-0 w-[200%] max-w-none h-[200%]"
          : "h-full w-auto max-w-full object-contain"}
      />
    </span>
  );
};

export default BrandLogo;
