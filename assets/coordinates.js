(()=>{
  const api=window.BrovilleCoordinates;if(!api)return;
  const excluded='script,style,textarea,input,select,pre,code,[contenteditable="true"],.ProseMirror,[aria-live]';
  const attributes=code=>{
    const value=api.parseCoordinate(code.textContent);if(!value)return;
    code.textContent=value;code.classList.add('wiki-coordinate');code.dataset.coordinate=value;
    if(!code.closest('a,button')){code.role='button';code.tabIndex=0;code.title='Copy coordinates';code.setAttribute('aria-label','Copy coordinates '+value);}
  };
  function enhance(root){
    if(root.nodeType!==Node.ELEMENT_NODE)return;
    if(root.matches('code:not(.wiki-coordinate)')&&!root.closest('pre,.ProseMirror,[contenteditable="true"]')){attributes(root);return;}
    if(root.closest(excluded))return;
    for(const code of root.querySelectorAll('code:not(.wiki-coordinate)'))if(!code.closest('pre,.ProseMirror,[contenteditable="true"]'))attributes(code);
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),texts=[];
    while(walker.nextNode())if(!walker.currentNode.parentElement.closest(excluded))texts.push(walker.currentNode);
    for(const text of texts){
      const matches=api.coordinateMatches(text.data);if(!matches.length)continue;
      const fragment=document.createDocumentFragment();let offset=0;
      for(const match of matches){fragment.append(document.createTextNode(text.data.slice(offset,match.start)));const code=document.createElement('code');code.textContent=match.value;fragment.append(code);attributes(code);offset=match.end;}
      fragment.append(document.createTextNode(text.data.slice(offset)));text.replaceWith(fragment);
    }
  }
  let status;
  const resetTimers=new WeakMap();
  async function copy(code){
    const value=code.dataset.coordinate;
    if(!status){status=document.createElement('span');status.className='sr-only';status.setAttribute('aria-live','polite');document.body.append(status);}
    try{await navigator.clipboard.writeText(value);code.dataset.copied='true';code.title='Copied';status.textContent='Copied coordinates '+value;clearTimeout(resetTimers.get(code));resetTimers.set(code,setTimeout(()=>{delete code.dataset.copied;code.title='Copy coordinates';},2200));}
    catch{const range=document.createRange();range.selectNodeContents(code);const selection=getSelection();selection.removeAllRanges();selection.addRange(range);status.textContent='Coordinates selected. Press Control C to copy.';}
  }
  document.addEventListener('click',event=>{const code=event.target.closest('.wiki-coordinate[role="button"]');if(code)void copy(code);});
  document.addEventListener('keydown',event=>{if(!['Enter',' '].includes(event.key))return;const code=event.target.closest('.wiki-coordinate[role="button"]');if(code){event.preventDefault();void copy(code);}});
  const pending=new Set();let scheduled=false;
  const observer=new MutationObserver(records=>{
    for(const record of records)for(const node of record.addedNodes){const element=node.nodeType===Node.ELEMENT_NODE?node:node.parentElement;if(element&&(!element.closest(excluded)||element.matches('code:not(.wiki-coordinate)')))pending.add(element);}
    if(scheduled||!pending.size)return;scheduled=true;queueMicrotask(()=>{scheduled=false;for(const element of pending)if(element.isConnected)enhance(element);pending.clear();});
  });
  enhance(document.body);observer.observe(document.body,{childList:true,subtree:true});
  api.enhance=enhance;
})();
