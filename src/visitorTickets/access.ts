// Consume email fragments before React/CMS/analytics mount. Never persist a key.
let initialKey='';
if(typeof window!=='undefined'){
 const match=window.location.hash.match(/^#\/visitor-ticket\/([a-f0-9]{64})$/);
 if(match){initialKey=match[1];window.history.replaceState(null,'',window.location.pathname+window.location.search+'#/visitor-ticket');}
}
export function ticketAccessKey(){return initialKey;}
export function forgetTicketAccessKey(){initialKey='';}
