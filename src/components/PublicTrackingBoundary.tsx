import {useEffect,type ReactNode} from 'react';
import {useLocation} from 'react-router-dom';

/** Full navigation discards public-container listeners before private controls mount. */
export default function PublicTrackingBoundary({children}:{children:ReactNode}) {
  const location=useLocation();
  const policy=(window as Window & {spacePublicTracking?:{enabled:boolean;isPublic:(path:string,search:string,hash:string)=>boolean}}).spacePublicTracking;
  const publicPage=policy?.isPublic(window.location.pathname,location.search,location.hash)??false;
  const tagged=policy?.enabled??false;
  const replaceDocument=!!policy&&publicPage!==tagged;
  useEffect(()=>{if(replaceDocument)window.location.replace(location.pathname+location.search+location.hash);},[replaceDocument,location.pathname,location.search,location.hash]);
  return replaceDocument?null:children;
}
