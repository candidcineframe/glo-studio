/* Candid Cine Frame — free photo sorting for vendor links.
   Runs on the studio computer in the browser (no paid service, photos never leave Supabase).
   Uses the free CLIP model from Hugging Face via transformers.js (downloaded once, ~90 MB, then cached).
   VAI.tag(url) → 'deco' | 'hall' | 'makeup' | 'aari' | 'cake' | 'people' */
window.VAI=(()=>{
const CATS=[
  ['deco','Decoration','🌸'],['hall','Hall & setup','🏛'],['makeup','Makeup (bride close-ups)','💄'],
  ['aari','Aari work (blouse)','🧵'],['cake','Cake & food','🎂'],['people','People','👪']];
const P={
  deco:['a decorated wedding stage with flowers and lights','a flower decoration arrangement','a decorated entrance with flowers','a traditional Hindu wedding mandap with decorations','a decorated table setting with flowers','an empty decorated stage with chairs'],
  hall:['a wide view of a crowded wedding hall','a large hall full of seated guests'],
  makeup:["a close-up portrait of a bride's face with makeup and jewellery","a close-up of a woman's face with bridal makeup"],
  aari:["the back of a woman's blouse with embroidery","a close-up of an embroidered blouse sleeve with beadwork"],
  cake:['a wedding cake','plates of food at a buffet','sweets and desserts on a table'],
  people:['a group of people posing for a photo','a bride and groom posing together','people doing a ritual at a ceremony','a portrait of a man','children at a party','guests talking at a party','a family photo']};
const LABELS=[],OF=[];for(const k in P)for(const s of P[k]){LABELS.push(s);OF.push(k)}
let clf=null,loading=null;
async function load(onp){
  if(window.VAI_MOCK)return true;
  if(clf)return true;if(loading)return loading;
  loading=(async()=>{
    const T=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3');
    T.env.allowLocalModels=false;
    clf=await T.pipeline('zero-shot-image-classification','Xenova/clip-vit-base-patch32',{
      progress_callback:p=>{if(onp&&p&&p.status==='progress'&&p.total)onp(Math.round(p.loaded/p.total*100))}});
    return true})();
  try{return await loading}catch(e){loading=null;throw e}
}
async function tag(url){
  if(window.VAI_MOCK)return window.VAI_MOCK(url);
  await load();
  const out=await clf(url,LABELS);
  const sc={};for(const o of out){const k=OF[LABELS.indexOf(o.label)];sc[k]=(sc[k]||0)+o.score}
  let best='people',b=0;for(const k in sc)if(sc[k]>b){b=sc[k];best=k}
  // not sure → keep it with the people photos (staff can move it)
  if(best!=='people'&&b<0.4)best='people';
  return best;
}
return{CATS,load,tag,label:k=>(CATS.find(c=>c[0]===k)||[k,k])[1],icon:k=>(CATS.find(c=>c[0]===k)||['','',''])[2]};
})();
