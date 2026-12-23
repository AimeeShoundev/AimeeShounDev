import * as THREE from 'three';
import {SurfaceField} from './surface-field.js';
import {ScanHUD} from './scan-hud.js';

export const SCAN_MS=10000;

export class RoomScan {
  constructor({scene,session=null,ref=null,sound,dots=true,onReady,onLock,onLeave,notify,onReset}) {
    this.session=session; this.ref=ref; this.sound=sound; this.dots=dots;
    this.onReady=onReady; this.onLock=onLock; this.onLeave=onLeave; this.notify=notify;
    this.hud=new ScanHUD(scene); this.field=new SurfaceField(scene);
    this.head=new THREE.Vector3(); this.rot=new THREE.Quaternion();
    this.preview=!session; this.closed=false; this.requested=false;
    this.debug=false; this.wasDebug=false; this.tracking=false;
    this.resetSpace=()=>{
      // A reference-space reset can move the room origin. Never repeat the countdown.
      this.field.reset();
      if(this.phase==='ready') this.field.show(this.debug?'debug':'play');
      else if(!this.dots) this.field.show('play');
      onReset?.();
    };
    this.visibility=()=>{
      this.tracking=false;
      this.field.group.visible=this.hud.panel.visible=false;
    };
    ref?.addEventListener('reset',this.resetSpace);
    session?.addEventListener('visibilitychange',this.visibility);
    this.restartSweep();
  }
  get ready() { return this.phase==='ready' && !this.closed && this.tracking; }
  report(state,t) {
    this.hud.draw(state,t);
    if(state && this.lastMessage!==state.title) {
      this.lastMessage=state.title; this.notify(state.title);
    }
  }
  // Optional OS setup is separate from the game's one ten-second pass.
  async requestFreshRoom() {
    if(this.requested || this.closed || this.preview) return;
    this.requested=true; this.phase='requesting';
    this.field.reset(); this.notify('Waiting for Quest Space Setup.');
    try {
      if(typeof this.session.initiateRoomCapture!=='function') {
        this.phase='failed'; return;
      }
      const result=await this.session.initiateRoomCapture();
      if(!this.closed) this.phase=result===false?'failed':'confirm';
    } catch {
      if(!this.closed) this.phase='failed';
    }
  }
  restartSweep() {
    this.onLock(); this.field.reset();
    this.phase='sweep'; this.skip=false; this.debug=false; this.startTime=null;
    if(!this.dots) this.field.show('play');
  }
  press() {
    if(this.closed || !this.tracking) return;
    if(this.phase==='confirm') this.restartSweep();
    else if(this.phase==='sweep') this.skip=true;
  }
  grip() {
    if(['failed','confirm','requesting'].includes(this.phase)) this.onLeave();
  }
  handleButtons() {
    if(this.preview) return;
    let down=false;
    for(const source of this.session.inputSources || []) if(source.gamepad?.buttons[4]?.pressed) down=true;
    if(!this.wasDebug && down && this.ready) {
      this.debug=!this.debug;
      this.field.show(this.debug?'debug':'play');
    }
    this.wasDebug=down;
  }
  tick(ms,frame,pose,pixels,aspect=1) {
    if(this.closed) return;
    const now=ms*.001;
    this.tracking=!!pose && (this.preview || !this.session.visibilityState || this.session.visibilityState==='visible');
    if(!this.tracking) { this.visibility(); return; }
    this.head.copy(pose.transform.position); this.rot.copy(pose.transform.orientation);
    this.hud.place(this.head,this.rot,this.preview,aspect);
    this.handleButtons();
    if(this.phase==='requesting'||this.phase==='confirm'||this.phase==='failed') {
      const states={
        requesting:['Waiting for Quest','Complete Space Setup or grip to exit.'],
        confirm:['Did you just scan this room?','Trigger to confirm   •   Grip to exit'],
        failed:['Quest setup unavailable','Grip to exit and check Space Setup.']
      };
      const [title,detail]=states[this.phase];
      this.report({label:'OPTIONAL SPACE SETUP',title,detail,alert:this.phase==='failed'},now);
      return;
    }
    this.field.group.visible=true;
    const live=this.field.sync(frame,this.ref);
    if(this.phase==='sweep') {
      this.startTime ??= ms;
      const remaining=SCAN_MS-(ms-this.startTime);
      if(!this.skip && remaining>0) {
        if(live && this.dots) {
          this.field.tick(this.head,this.rot,now,pixels);
          this.field.material.uniforms.uFade.value=THREE.MathUtils.smoothstep(remaining,0,950);
        }
        this.report({timer:Math.ceil(remaining/1000),
          title:'Look wherever feels comfortable',
          detail:this.preview?'Sample room   •   You can stay still':'You can stay still   •   Trigger to skip'},now);
        return;
      }
      this.phase='ready'; this.readyAt=now;
      this.hud.draw(null,now); this.field.show('play');
      if(!this.skip) this.sound.complete();
      this.onReady(this.head,this.rot);
      return;
    }
    // Missing geometry disables painting only. Keep the rack available and
    // pick up any new planes or meshes immediately when tracking returns.
    if(this.debug) {
      this.report({label:'SURFACE CHECK',title:'Tracked surfaces',detail:'Press A or X to hide',
        counts:[...this.field.counts,this.field.meshes]},now);
    } else if(!live) {
      this.report({label:'SURFACES',alert:true,title:'Floor only • No room data',
        detail:'Check Space Setup for wall collisions.'},now);
    } else this.report(null,now);
  }
  dispose() {
    if(this.closed) return;
    this.closed=true;
    this.ref?.removeEventListener('reset',this.resetSpace);
    this.session?.removeEventListener('visibilitychange',this.visibility);
    this.hud.dispose(); this.field.dispose();
  }
}
