import {RoomScan} from './room-scan.js';

// The GraffitiMR scanner owns geometry, poses, visibility and the sweep.
// This adapter changes only user-facing instructions and recovery controls.
export class SpiderScan extends RoomScan {
  report(state,t){
    const f=this.field;
    if(state?.label==='SURFACES'){
      const issue=f.accessError?'Room data unavailable':
        f.reported?'Waiting for tracked surfaces':'Waiting for room data';
      const help=f.accessError?'Check spatial access in Quest Browser.':
        f.reported?'Waiting for a usable surface pose.':'Check room access or Quest Space Setup.';
      state={...state,title:issue,detail:help+'\nA / X for details   •   B / Y to exit'};
    }else if(state?.label==='SURFACE CHECK'){
      const live=f.planes+f.meshes;
      state={...state,title:live+' of '+f.reported+' surfaces tracked',
        detail:live?'A / X to hide   •   Purple includes ceilings':
        'A / X to hide   •   B / Y to exit'};
    }else if(this.phase==='failed' && state){
      state={...state,detail:'Trigger to try the saved room   •   Grip to exit'};
    }else if(state?.timer!==undefined && !this.preview){
      state={...state,detail:f.planes+' planes   •   '+f.meshes+' meshes   •   Trigger to skip'};
    }
    super.report(state,t);
  }
  press(){
    if(this.phase==='failed' && this.tracking && !this.closed){
      this.restartSweep();return;
    }
    super.press();
  }
  handleButtons(){
    super.handleButtons();
    let back=false;
    for(const source of this.session?.inputSources||[]){
      if(source.gamepad?.buttons?.[5]?.pressed)back=true;
    }
    if(this.ready && !this.field.planes && !this.field.meshes && back && !this.wasBack){
      this.onLeave();
    }
    this.wasBack=back;
  }
}
