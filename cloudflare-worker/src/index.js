const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type,X-Admin-Token",
  "Access-Control-Max-Age": "86400"
};
const json = (data, status=200) => new Response(JSON.stringify(data), {status,headers:{...cors,"Content-Type":"application/json; charset=utf-8"}});
function bytesFromBase64(value){const raw=atob(value);return Uint8Array.from(raw,c=>c.charCodeAt(0));}
function safeId(v){return typeof v==='string' && /^nubira-\d{3}$/.test(v)}
function promptFor(p){
 const cat={tshirts:'oversized cotton t-shirt',hoodies:'premium streetwear hoodie',shirts:'modern casual button-up shirt',jackets:'contemporary fashion jacket',pants:'fashion trousers or cargo pants',shoes:'premium contemporary sneakers',accessories:'minimal premium fashion accessory'}[p.category]||'premium contemporary fashion garment';
 const colors=Array.isArray(p.colors)?p.colors.slice(0,3).join(', '):'';
 return `High-end photorealistic e-commerce product photography of one ${cat}, product name ${String(p.name||'NUBIRA fashion item').slice(0,90)}, ${colors?`color palette ${colors},`:''} centered full product, front view, isolated on a clean warm light-gray seamless studio background, soft professional studio shadows, accurate garment construction and fabric texture, no person, no mannequin, no text, no logos, no watermark, square composition. Distinct design details, premium fashion brand catalog.`;
}
export default {
 async fetch(request,env){
  const url=new URL(request.url);
  if(request.method==='OPTIONS') return new Response(null,{headers:cors});
  if(request.method==='GET' && url.pathname.startsWith('/catalog/')){
   const id=url.pathname.split('/').pop().replace(/\.jpg$/,''); if(!safeId(id)) return new Response('Not found',{status:404,headers:cors});
   const obj=await env.NUBIRA_IMAGES.get(`${id}.jpg`); if(!obj) return new Response('Image not generated yet',{status:404,headers:cors});
   const h=new Headers(cors); obj.writeHttpMetadata(h); h.set('Cache-Control','public, max-age=86400'); h.set('ETag',obj.httpEtag); return new Response(obj.body,{headers:h});
  }
  if(request.method==='POST' && url.pathname==='/api/generate-product'){
   if(!env.NUBIRA_ADMIN_TOKEN || request.headers.get('X-Admin-Token')!==env.NUBIRA_ADMIN_TOKEN) return json({error:'Unauthorized'},401);
   if(!env.AI || !env.NUBIRA_IMAGES) return json({error:'AI or R2 binding is missing'},500);
   let p; try{p=await request.json()}catch{return json({error:'Invalid JSON'},400)}
   if(!safeId(p.id)) return json({error:'Invalid product id'},400);
   const key=`${p.id}.jpg`,old=await env.NUBIRA_IMAGES.head(key); if(old) return json({ok:true,exists:true,id:p.id});
   try{
    const result=await env.AI.run('@cf/black-forest-labs/flux-1-schnell',{prompt:promptFor(p),steps:4});
    if(!result?.image) throw new Error('Image model returned no image');
    const data=bytesFromBase64(result.image);
    await env.NUBIRA_IMAGES.put(key,data,{httpMetadata:{contentType:'image/jpeg',cacheControl:'public, max-age=31536000'}});
    return json({ok:true,id:p.id,url:`${url.origin}/catalog/${key}`});
   }catch(e){return json({error:e.message||'Generation failed'},502)}
  }
  if(request.method==='POST' && url.pathname==='/api/tryon'){
   if(!env.RAPIDAPI_KEY) return json({error:'Set RAPIDAPI_KEY as a Worker secret first'},503);
   try{
    const incoming=await request.formData(),person=incoming.get('person'),garment=incoming.get('garment');
    if(!(person instanceof File) || !(garment instanceof File)) return json({error:'Missing person photo or product garment image'},400);
    if(person.size>8*1024*1024) return json({error:'Person photo must be 8MB or smaller'},413);
    if(garment.size>12*1024*1024) return json({error:'Garment image is too large'},413);
    const body=new FormData(); body.append('avatar_image',person,person.name||'person.jpg'); body.append('clothing_image',garment,'garment.jpg');
    const api=await fetch('https://try-on-diffusion.p.rapidapi.com/try-on-file',{method:'POST',headers:{'x-rapidapi-host':'try-on-diffusion.p.rapidapi.com','x-rapidapi-key':env.RAPIDAPI_KEY},body});
    if(!api.ok){const msg=await api.text();return json({error:`Try-on provider error (${api.status}): ${msg.slice(0,220)}`},api.status===429?429:502)}
    const image=await api.arrayBuffer(); return new Response(image,{headers:{...cors,'Content-Type':api.headers.get('Content-Type')||'image/jpeg','Cache-Control':'no-store'}});
   }catch(e){return json({error:e.message||'Try-on failed'},502)}
  }
  return json({service:'NUBIRA AI Worker',routes:['POST /api/generate-product','POST /api/tryon','GET /catalog/:id.jpg']});
 }
};
