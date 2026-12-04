import {useState} from 'react';
import {bundledBrandLogo, isBundledLogoSheet, publicBrandImage} from '@/lib/brandAssets';

const BrandLogo = ({ src, className = "" }: { src: string; className?: string }) => {
  const [failedSource,setFailedSource] = useState('');
  const source = failedSource === src ? bundledBrandLogo : publicBrandImage(src);
  const isVariationSheet = isBundledLogoSheet(source);

  return (
    <span className={`relative inline-block shrink-0 ${isVariationSheet ? "aspect-square overflow-hidden bg-white" : "max-w-[40vw] lg:max-w-none"} ${className}`}>
      <img
        src={source}
        onError={() => { if (source !== bundledBrandLogo) setFailedSource(src); }}
        alt="Green Life Expo"
        className={isVariationSheet
          ? "absolute top-0 left-0 w-[200%] max-w-none h-[200%]"
          : "h-full w-auto max-w-full object-contain"}
      />
    </span>
  );
};

export default BrandLogo;
