// One visual demonstration per tab visit, shared by every gallery on this origin.
// Uses the real launcher and collision path; never synthesises user input or analytics.
export const DEMO_KEY='galerie-trev:sling-demo:visit:v1';
const POINTER='sling-demonstration';
export class SlingDemo {
 constructor(storage){this.storage=storage;this.phase='idle';this.elapsed=0;this.session=null;}
 get active(){return ['waiting','pulling','holding','flight'].includes(this.phase);}
 start(session,{hidden=false,reduced=false}={}){
  if(this.phase!=='idle'||hidden||session.phase!=='ready')return false;
  this.session=session;
  let seen=false;try{seen=this.storage?.getItem(DEMO_KEY)==='1';this.storage?.setItem(DEMO_KEY,'1');}catch{/* Page-local fallback when browser storage is disabled. */}
  this.phase=seen||reduced||session.manual?'done':'waiting';this.elapsed=0;
  return this.active;
 }
 tick(dt){
  if(!this.active)return;
  const s=this.session;if(!s||s.disposed){this.cancel();return;}
  if(['pulling','holding'].includes(this.phase)&&s.pointer!==POINTER){this.cancel();return;}
  this.elapsed+=dt;
  if(this.phase==='waiting'&&this.elapsed>=.7){
   if(!s.begin(POINTER,0,0,s.geometry.maxPullY)){this.cancel();return;}
   this.phase='pulling';this.elapsed=0;
  }else if(this.phase==='pulling'){
   if(s.pointer!==POINTER){this.cancel();return;}
   const t=Math.min(1,this.elapsed/1.1),ease=t*t*(3-2*t);
   s.move(POINTER,0,s.geometry.maxPullY*.65*ease);
   if(t===1){this.phase='holding';this.elapsed=0;}
  }else if(this.phase==='holding'&&this.elapsed>=.35){
   const pull={...s.pull};s.cancel();
   s.fire(pull,true);this.phase='flight';this.elapsed=0;
  }else if(this.phase==='flight'&&!s.ball){this.phase='done';}
 }
 cancel(){
  if(this.session?.pointer===POINTER)this.session.cancel();
  this.phase='done';
 }
}

export function createSlingPrompt(grab){
 const style=document.createElement('style');style.textContent=`
 .sling-turn-prompt{position:fixed;z-index:13;margin:0;transform:translate(-50%,-100%);width:max-content;max-width:calc(100vw - 24px);padding:7px 11px;border:1px solid #bc965e88;border-radius:8px;background:#201913ed;color:#f5dfb9;box-shadow:0 3px 12px #0005;text-align:center;font:500 14px/1.3 Georgia,serif;pointer-events:none}
 .sling-turn-prompt[hidden]{display:none}
 `;
 const node=document.createElement('p');node.id='sling-turn-prompt';node.className='sling-turn-prompt';node.hidden=true;node.setAttribute('role','status');node.setAttribute('aria-live','polite');
 document.head.append(style);document.body.append(node);grab.setAttribute('aria-describedby',node.id);
 return {update(show,geometry){node.hidden=!show;if(show){if(!node.textContent)node.textContent='Your turn, pull down and release.';node.style.left=geometry.ready.x+'px';node.style.top=Math.max(52,geometry.ready.y-22)+'px';}},dispose(){node.remove();style.remove();}};
}
