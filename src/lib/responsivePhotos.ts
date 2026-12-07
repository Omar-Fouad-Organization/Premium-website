import type { ImgHTMLAttributes } from 'react';
export type PhotoSource = {url:string;width:number};
export function responsivePhoto(src:string,sources:PhotoSource[]=[],sizes='(min-width: 1024px) 50vw, 100vw'):ImgHTMLAttributes<HTMLImageElement> {
  let selected=sources.filter(s=>Number.isInteger(s.width)&&s.width>0&&s.width<=1600&&/^\/api\/public-images\//.test(s.url));
  if (!selected.length) {
    try {
      const url=new URL(src);
      if(url.protocol==='https:'&&url.hostname==='images.unsplash.com'&&!url.searchParams.has('h')) selected=[480,768,1200,1600].map(width=>{const candidate=new URL(url);candidate.searchParams.set('w',String(width));return {width,url:candidate.href};});
    } catch { /* Relative originals without supported renditions stay unchanged. */ }
  }
  if (!selected.length) return {src};
  return {src,srcSet:selected.map(s=>s.url+' '+s.width+'w').join(', '),sizes,onError:event=>{
    const image=event.currentTarget;
    if(image.dataset.renditionFallback===src)return;
    image.dataset.renditionFallback=src;
    image.removeAttribute('srcset');image.removeAttribute('sizes');image.src=src;
  }};
}
