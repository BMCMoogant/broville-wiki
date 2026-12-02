(()=>{
/** Minecraft positions share one display/copy format: ASCII signs and space-separated XYZ. */
const minus=/[\u2010-\u2014\u2212\ufe63\uff0d]/g;
const numeric='[-+\u2010-\u2014\u2212\ufe63\uff0d]?\\d{1,8}(?:\\.\\d+)?';
const delimiter='(?:\\s*[,;]\\s*|\\s+)';
const bareSource=`(${numeric})${delimiter}(${numeric})${delimiter}(${numeric})`;
const labelledSource=`([XYZ])\\s*[:=]?\\s*(${numeric})${delimiter}([XYZ])\\s*[:=]?\\s*(${numeric})${delimiter}([XYZ])\\s*[:=]?\\s*(${numeric})`;
const bare=new RegExp(`^${bareSource}$`,'i');
const labelled=new RegExp(`^${labelledSource}$`,'i');
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clean=value=>String(value).replace(minus,'-').replace(/^\+/,'');

/** @param {string|number[]} value @returns {string|null} */
function parseCoordinate(value){
  if(Array.isArray(value))return value.length===3&&value.every(Number.isFinite)?value.map(clean).join(' '):null;
  const text=String(value).trim().replace(/^\((.*)\)$/s,'$1').trim();
  const axes=labelled.exec(text);
  if(axes){const pairs=new Map([1,3,5].map(i=>[axes[i].toUpperCase(),clean(axes[i+1])]));if(pairs.size===3)return ['X','Y','Z'].map(axis=>pairs.get(axis)).join(' ');}
  const match=bare.exec(text);return match?match.slice(1,4).map(clean).join(' '):null;
}

/** @param {string|number[]} value @returns {string} */
function coordinateText(value){return parseCoordinate(value)??String(value);}

/** Locate positions without mistaking dates, prices, versions or ordinary small-number lists for XYZ. */
function coordinateMatches(text){
  const candidates=[];
  for(const match of text.matchAll(new RegExp(`(?<![\\w.])(?:${labelledSource}|${bareSource})(?![\\w]|\\.\\d)`,'gi'))){
    const value=parseCoordinate(match[0]);if(!value)continue;
    const xyz=value.split(' ').map(Number),prefix=text.slice(Math.max(0,match.index-55),match.index);
    if(xyz.some(v=>!Number.isFinite(v)||Math.abs(v)>30000000))continue;
    if(/[$€£¥]\s*$/.test(prefix))continue;
    const axes=/^[XYZ]/i.test(match[0]);
    if(!axes&&(xyz[1]<-64||xyz[1]>320))continue;
    if(!axes&&/^\d{1,3}(?:,\d{3}){2}$/.test(match[0]))continue;
    if(!axes&&!/[\u2010-\u2014\u2212\ufe63\uff0d-]/.test(match[0])&&Math.abs(xyz[0])<=320&&Math.abs(xyz[2])<=320&&!/\b(?:at|coordinates?|location|position|reference|spawn|overworld|end)\s*[:=]?\s*$/i.test(prefix))continue;
    candidates.push({start:match.index,end:match.index+match[0].length,value});
  }
  return candidates;
}

/** @param {string|number[]} value @param {boolean} interactive @param {string} attributes */
function coordinateHtml(value,interactive=true,attributes=''){
  const text=parseCoordinate(value);if(!text)return escape(value);
  const existing=/\bclass="([^"]*)"/i.exec(attributes)?.[1]??'';
  const rest=attributes.replace(/\s*(?:class|tabindex|role|title|data-coordinate|aria-label)="[^"]*"/gi,'');
  return '<code'+rest+' class="'+escape((existing+' wiki-coordinate').trim())+'" data-coordinate="'+escape(text)+'"'+(interactive?' role="button" tabindex="0" title="Copy coordinates" aria-label="Copy coordinates '+escape(text)+'"':'')+'>'+escape(text)+'</code>';
}

/** Format visible text only; attributes, links, source data, scripts and command blocks remain intact. */
function formatCoordinatesHtml(html){
  let interactive=0;
  return html.replace(/<(script|style|textarea|title|pre|svg)\b[^>]*>[\s\S]*?<\/\1\s*>|<code\b[^>]*>[\s\S]*?<\/code\s*>|<!--[\s\S]*?-->|<[^>]*>|[^<]+/gi,token=>{
    if(/^<(script|style|textarea|title|pre|svg)\b/i.test(token))return token;
    if(/^<code\b/i.test(token)){
      if(/\bwiki-coordinate\b/.test(token))return token;
      const m=/^<code\b([^>]*)>([\s\S]*)<\/code\s*>$/i.exec(token),value=m&&parseCoordinate(m[2]);
      return value?coordinateHtml(value,!interactive,m[1]):token;
    }
    if(token.startsWith('<')){
      if(/^<\/(?:a|button)\b/i.test(token))interactive=Math.max(0,interactive-1);
      else if(/^<(?:a|button)\b/i.test(token))interactive++;
      return token.replace(/\bdata-copy="([^"]*)"/g,(whole,value)=>{const normalized=parseCoordinate(value);return normalized?'data-copy="'+escape(normalized)+'"':whole;});
    }
    const matches=coordinateMatches(token);let out='',last=0;
    for(const match of matches){out+=token.slice(last,match.start)+coordinateHtml(match.value,!interactive);last=match.end;}
    return out+token.slice(last);
  });
}

window.BrovilleCoordinates={parseCoordinate,coordinateText,coordinateMatches,coordinateHtml,formatCoordinatesHtml};
})();