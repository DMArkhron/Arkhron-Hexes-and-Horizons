// Rich text helpers. Old pins hold plain text; the Foundry editor writes HTML.
import {isHtml,isBlank} from "./pin-model.mjs";

const FORBIDDEN="script,style,iframe,object,embed,link,meta,base,form,input,button,textarea,select,template";
const escapeHtml=text=>String(text).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const parse=html=>new DOMParser().parseFromString(html,"text/html").body;

export function toHtml(text){
  if(isBlank(text))return "";
  if(isHtml(text))return text;
  return text.split(/\n{2,}/).map(p=>"<p>"+escapeHtml(p).replace(/\n/g,"<br>")+"</p>").join("");
}

// Scene flags and imported backups are not cleaned by the server, unlike journal pages.
export function sanitize(html){
  const body=parse(html);
  for(const el of body.querySelectorAll(FORBIDDEN))el.remove();
  for(const el of body.querySelectorAll("*"))for(const {name,value} of [...el.attributes]){
    const url=value.replace(/[\s\x00-\x1f]/g,"").toLowerCase();
    if(/^on/i.test(name)||name==="srcdoc"||(/^(href|src|action|xlink:href)$/i.test(name)&&/^(javascript|vbscript|data:text)/.test(url)))el.removeAttribute(name);
  }
  return body.innerHTML;
}

export function excerpt(text,length=140,secrets=false){
  const body=parse(sanitize(toHtml(text)));
  if(!secrets)for(const el of body.querySelectorAll("section.secret"))el.remove();
  for(const el of body.querySelectorAll("p,li,tr,td,th,h1,h2,h3,h4,h5,h6,br"))el.append(" ");
  const plain=body.textContent.replace(/@\w+\[[^\]]*\]\{([^}]*)\}/g,"$1").replace(/\s+/g," ").trim();
  return plain.length>length?plain.slice(0,length).trimEnd()+"…":plain;
}

export async function enrich(text,secrets){
  const html=toHtml(text);if(!html)return "";
  const TextEditor=foundry.applications.ux.TextEditor;
  return (TextEditor.implementation??TextEditor).enrichHTML(sanitize(html),{secrets});
}
