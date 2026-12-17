import * as THREE from 'three';
import {SurfaceField} from './surface-field.js';
import {ScanHUD} from './scan-hud.js';

export const GOAL = .85; // % of eligible visible surface samples, never % hardware scan
const HOLD_MS=1050;

export class RoomScan {
  constructor({scene,session=null,ref=null,sound,onReady,onLock,onLeave,notify}) {
    this.session=session; this.ref=ref; this.sound=sound;
    this.onReady=onReady; this.onLock=onLock; this.onLeave=onLeave; this.notify=notify;
    this.hud=new ScanHUD(scene); this.field=new SurfaceField(scene);
    this.head=new THREE.Vector3(); this.rot=new THREE.Quaternion();
    this.preview=!session;
    this.closed=false; this.requested=false;
    this.hold=null; this.debug=false; this.wasDebug=false;
    this.resetSpace=()=>{ if(this.confirmed) this.restartSweep(); };
    this.visibility=()=>{ this.hold=null; this.field.group.visible=false; this.hud.panel.visible=false; };
    ref?.addEventListener('reset',this.resetSpace);
    session?.addEventListener('visibilitychange',this.visibility);
    this.phase='opening'; this.confirmed=false; this.canFinish=false;
    this.onLock();
    if(this.preview) this.restartSweep();
  }
  get ready() { return this.phase==='ready' && !this.closed && this.tracking; }
  report(state,t) {
    this.hud.draw(state,t);
    if(state && this.lastMessage!==state.title) {
      this.lastMessage=state.title; this.notify(state.title);
    }
  }
  // A resolved WebXR request can be a no-op. It is never evidence of freshness.
  // Do not even read the scene collections here. Only a fresh, deliberate user
  // confirmation can open the gate, including after a manual Space Setup.
  async requestFreshRoom() {
    if(this.requested || this.closed || this.preview) return;
    this.requested=true; this.phase='requesting'; this.requestTime=performance.now();
    this.field.reset();
    this.notify('Complete a new room scan in Quest Space Setup.');
    try {
      if(typeof this.session.initiateRoomCapture!=='function') {
        this.phase='manual'; return;
      }
      const result=await this.session.initiateRoomCapture();
      if(this.closed) return;
      this.phase=result===false?'failed':'confirm';
    } catch(err) {
      if(this.closed) return;
      this.failure=err?.name || 'OperationError';
      this.phase=this.failure==='NotSupportedError'?'manual':'failed';
    }
  }
  restartSweep() {
    this.onLock(); this.field.reset();
    this.confirmed=true; this.phase='seeking'; this.canFinish=false;
    this.hold=null; this.debug=false; this.startTime=null;
    this.previousHint='Look around slowly'; this.hintTime=-Infinity;
  }
  press(input,now=performance.now()) {
    if(this.closed || !this.tracking || (this.session && this.session.visibilityState && this.session.visibilityState!=='visible')) return;
    if(this.phase==='confirm' || this.phase==='manual') {
      if(!this.hold) this.hold={input,start:now};
    } else if(this.phase==='sweep' && this.canFinish) {
      this.phase='fade'; this.fadeTime=now; this.sound.complete();
    }
  }
  release(input) { if(this.hold?.input===input) this.hold=null; }
  grip() {
    if(['failed','manual','confirm','requesting','seeking','lost'].includes(this.phase)) this.onLeave();
  }
  capturePanel(ms) {
    const t=ms*.001;
    if(this.phase==='failed') {
      this.report({label:'ROOM SETUP',title:'Capture did not finish',alert:true,
        detail:'No saved room will be shown. Grip to exit.\nCheck permissions and run Space Setup again.'},t);
    } else if(this.phase==='requesting' || this.phase==='opening') {
      this.report({label:'QUEST  /  ROOM SETUP',title:'Waiting for Quest Space Setup',
        detail:ms-this.requestTime>12000 ?
          'Still waiting? Grip to exit.\nRescan in Space Setup, then open MR again.' :
          'Complete a new scan in the Quest window.\nYour rack stays hidden during setup.'},t);
    } else {
      const f=this.hold?Math.min(1,Math.max(0,(ms-this.hold.start)/HOLD_MS)):0;
      if(f>=1) { this.restartSweep(); return; }
      const manual=this.phase==='manual';
      this.report({label:manual?'MANUAL SETUP  /  NO CAPTURE API':'ROOM SETUP  /  CONFIRM NEW SCAN',
        title:this.hold?'Confirming your new scan…':'Did you just rescan this room?',
        detail:this.hold?'Release to cancel if Quest reused a room.':
          'Yes — hold the trigger for one second.\nNo — grip to exit, then rescan in Space Setup.',
        alert:true,ratio:this.hold?f:-1},t);
    }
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
    const now=ms*.001;
    this.tracking=!!pose && (this.preview || !this.session.visibilityState || this.session.visibilityState==='visible');
    if(this.closed) return;
    if(!this.tracking) { this.visibility(); return; }
    this.head.copy(pose.transform.position); this.rot.copy(pose.transform.orientation);
    this.hud.place(this.head,this.rot,this.preview,aspect);
    this.handleButtons();
    if(!this.confirmed) { this.capturePanel(ms); return; }
    this.field.group.visible=true;
    if(this.startTime===null) this.startTime=ms;
    const live=this.field.sync(frame,this.ref);
    if(!live) {
      this.canFinish=false;
      if(this.phase!=='seeking' && this.phase!=='lost') {
        this.onLock(); this.phase='lost'; this.debug=false;
        this.field.reset(); this.startTime=ms;
      }
      const problem=ms-this.startTime>4500 || this.field.accessError;
      this.report({label:'ROOM SCAN  /  NO SURFACES',alert:problem,
        title:this.field.accessError?'Room data unavailable':this.field.reported?'Waiting for surface tracking':'Waiting for room surfaces',
        detail:problem?'Grip to exit. Check spatial data permissions.\nRescan in Space Setup, then re-enter MR.':
          'Look slowly around the room.\nThe rack will wait for tracked geometry.'},now);
      return;
    }
    if(['seeking','lost'].includes(this.phase)) this.phase='sweep';
    const counts=[...this.field.counts,this.field.meshes];
    if(this.phase==='ready') {
      this.report(this.debug?{label:'SURFACE CHECK',title:'Tracked room geometry',
        detail:'Press A or X to hide the overlays.',counts,ratio:1}:
        now-this.readyAt<3?{label:'GRAFFITI MR',title:'Your rack is ready',detail:'A or X toggles the surface check.'}:null,now);
      return;
    }
    if(this.phase==='fade') {
      if(this.field.dirty && !this.preview && this.field.tick(this.head,this.rot,now,pixels).ratio<GOAL) {
        this.phase='sweep'; this.canFinish=false; this.field.material.uniforms.uFade.value=1;
      } else {
        const k=Math.min(1, Math.max(0,(ms-this.fadeTime)/900));
        this.field.material.uniforms.uTime.value=now;
        this.field.material.uniforms.uFade.value=1-k*k*(3-2*k);
        this.hud.draw(null,now);
        if(k>=1) {
          this.phase='ready'; this.readyAt=now; this.field.show('play');
          this.onReady(this.head,this.rot);
        }
        return;
      }
    }
    const view=this.field.tick(this.head,this.rot,now,pixels);
    this.canFinish=view.total>0 && view.ratio>=GOAL;
    if(view.newDots>0) this.sound.progress(view.ratio,now);
    if(now-this.hintTime>.8) { this.hintTime=now; this.previousHint=view.hint; }
    const detail=this.preview?'Drag to look around   •   85% unlocks Finish':
      'Look over 85% of the dots, then pull the trigger.';
    this.report({label:this.preview?'PREVIEW  /  SAMPLE ROOM':'ROOM SCAN  /  DOTS VIEWED',
      title:this.canFinish?(this.preview?'Press Finish to return':'Dots line up? Pull the trigger'):
        !view.total?'Move back from the surface':view.ratio<.08?'Look around slowly':this.previousHint,
      metric:Math.floor(view.ratio*100)+'%', ratio:view.ratio,counts,
      detail:this.canFinish?'Keep looking to reveal more, or finish now.':detail},now);
  }
  dispose() {
    if(this.closed) return;
    this.closed=true; this.hold=null;
    this.ref?.removeEventListener('reset',this.resetSpace);
    this.session?.removeEventListener('visibilitychange',this.visibility);
    this.hud.dispose(); this.field.dispose();
  }
}
