import './portal/entryProof';
import './visitorTickets/access';
import './lib/legacyRoutes';
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './fonts.css'
import './index.css'
import './expo-public.css'
import setupNetworkErrorHandler from './utils/networkErrorHandler'

// Initialize network error handler to suppress external service errors
setupNetworkErrorHandler();

// Public documents are resolved by Laravel. Leave authentication and portal navigation to React.
const rendered=document.getElementById('public-document');
if(rendered && new URL(document.querySelector<HTMLLinkElement>('link[rel=canonical]')!.href).pathname!==location.pathname)location.replace(location.href);
document.addEventListener('click',event=>{
 const anchor=event.target instanceof Element?event.target.closest('a'):null;
 if(!anchor||anchor.origin!==location.origin||anchor.target||anchor.hasAttribute('download')||event.button!==0||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return;
 if(anchor.pathname===location.pathname&&anchor.search===location.search&&anchor.hash)return;
 if(rendered||/^\/(?:ar\/)?(?:about|exhibitors|sponsors|sectors|content|visitors|contact|blog)?$/.test(anchor.pathname)){
   event.preventDefault();
   location.assign(anchor.href);
 }
},true);

function revealHomeSection(){
 if(!document.getElementById('home-choices'))return;
 const target=document.getElementById(location.hash.slice(1));
 if(target instanceof HTMLDetailsElement){target.open=true;target.scrollIntoView()}
}
window.addEventListener('hashchange',revealHomeSection);
revealHomeSection();

createRoot(document.getElementById("root")!).render(<App />);
