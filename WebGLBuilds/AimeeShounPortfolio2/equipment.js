import * as T from './vendor/three.module.js'
import {V,pos} from './play-kit.js?v=11'
export function equipment(renderer,camera,turn,restoreView=()=>{}){
 const canvas=renderer.domElement
 let item=null,touch=false,drag=null,swallow=false,last=null
 const bar=document.createElement('div'),cross=document.createElement('div')
 bar.id='heldKit';cross.id='aimDot'
 bar.innerHTML='<span></span><button>Launch</button><button>Return</button>'
 const [label,action,back]=bar.children
 const style=document.createElement('style')
 style.textContent=`
 #heldKit,#diveKeys{position:fixed;z-index:10500;left:50%;transform:translateX(-50%);bottom:clamp(100px,17vh,155px);align-items:center;gap:6px;background:#e3f6ff;color:#123451;padding:5px 7px;border-radius:24px;font:800 14px Lato,Arial;white-space:nowrap;pointer-events:auto;box-shadow:0 2px 9px #12345140}
 #heldKit:not([hidden]),#diveKeys:not([hidden]){display:flex}
 #heldKit button,#diveKeys button{border:0;padding:11px 14px;background:white;color:#123451;border-radius:20px;font:inherit;cursor:pointer;touch-action:none}
 #heldKit button:first-of-type,#diveKeys button:last-child{background:#ffab45}
 #aimDot{position:fixed;left:50%;top:50%;width:14px;height:14px;border:2px solid white;transform:translate(-50%,-50%);box-shadow:0 0 3px #123451,inset 0 0 3px #123451;border-radius:50%;pointer-events:none;z-index:9998}
 #aimDot:after{content:'';position:absolute;inset:5px;border-radius:50%;background:#ff972e}
 @media(max-width:550px){#heldKit,#diveKeys{font-size:12px;bottom:118px}#heldKit button,#diveKeys button{padding:10px}}
 `
 bar.hidden=cross.hidden=true;document.head.append(style);document.body.append(bar,cross)
 function ray(){camera.updateMatrixWorld();return new T.Ray(pos(camera),camera.getWorldDirection(V()))}
 function put(silent=false){
 if(!item)return
 const old=item;item=null;drag=last=null;cross.hidden=bar.hidden=true
 old.restore?.();if(old.source){old.source.visible=true;old.source.userData.busy=false}
 if(!silent&&!renderer.xr.isPresenting)restoreView(old.view)
 if(!silent)old.w.sound(pos(camera),'grab',.72)
 }
 function take(w,spec){
 if(spec.source?.userData.busy)return false
 put(true);restoreView(null);item={w,view:Math.max(-.12,Math.min(.06,camera.rotation.x)),...spec};if(item.source){item.source.visible=false;item.source.userData.busy=true}
 label.textContent=item.label;action.textContent=item.button||'Launch'
 action.hidden=!touch&&!item.alwaysButton;cross.hidden=!item.aim;bar.hidden=false
 item.move?.(ray(),0);return true
 }
 function fire(){
 if(!item)return
 const before=item,r=ray();before.move?.(r,0)
 if(before.fire(r)!==false&&before.once&&item===before)put(true)
 }
 back.onclick=()=>put()
 action.onpointerdown=e=>{e.preventDefault();action.setPointerCapture(e.pointerId);item?.start?.()}
 action.onpointerup=()=>fire()
 action.onpointercancel=()=>item?.cancelCharge?.()
 action.onclick=e=>{if(e.detail===0)fire()}
 window.addEventListener('keydown',e=>{if(item&&e.code==='KeyR'&&!e.ctrlKey&&!e.metaKey){put();e.preventDefault()}},true)
 function intercept(e,r,h){
 touch=e.pointerType!=='mouse';swallow=false
 if(!item)return false
 if(h&&h.o===item.table){put();swallow=true;return true}
 if(h?.o.userData.equipment&&!item.aim)return false
 if(h?.o?.name?.startsWith('RackArrow')&&item.label==='Bow + arrow'){put(true);return false}
 if(!item.aim)return false
 drag={id:e.pointerId,x:e.clientX,y:e.clientY};last=drag
 if(!touch)item.start?.()
 canvas.setPointerCapture(e.pointerId);swallow=true;return true
 }
 window.addEventListener('pointermove',e=>{
 if(!item?.aim||e.target!==canvas||(e.pointerType!=='mouse'&&drag?.id!==e.pointerId))return
 if(last){const dx=e.clientX-last.x,dy=e.clientY-last.y
 turn(-dx*.006,-dy*.006)}
 last={x:e.clientX,y:e.clientY}
 },true)
 window.addEventListener('pointerup',e=>{
 if(drag?.id!==e.pointerId)return
 drag=null;if(e.pointerType==='mouse')fire()
 },true)
 window.addEventListener('pointercancel',()=>{drag=last=null;item?.cancelCharge?.()},true)
 window.addEventListener('click',e=>{if(swallow&&e.target===canvas){swallow=false;e.stopImmediatePropagation()}},true)
 function update(dt){
 if(!item)return
 if(item.home&&pos(camera).distanceTo(item.home)>(item.limit||12)){put();return}
 item.move?.(ray(),dt)
 }
 return {take,put,update,intercept,get current(){return item},get touch(){return touch},label}
}

