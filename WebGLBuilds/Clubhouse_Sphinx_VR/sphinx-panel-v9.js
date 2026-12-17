// Canvas artwork and matching VR hit areas for the temple-style scoreboard.
// The drawing uses only browser Canvas 2D; no extra network or texture dependencies.
export const PANEL_W=1024, PANEL_H=544;
export const PANEL_BUTTONS=[
 {label:'Start Match',x:36,y:439,w:235,h:70},
 {label:'Restart Match',x:283,y:439,w:238,h:70},
 {label:'Practice Mode',x:533,y:439,w:258,h:70},
 {label:'Leave',x:803,y:439,w:185,h:70}
];
export function buttonAt(x,y){
 return PANEL_BUTTONS.findIndex(b=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h);
}
const GOLD='#d9aa53',LIGHT='#ffdfa0',INK='#1d2927',PAPER='#f1d5a1',TEAL='#123c3b';
function rect(ctx,x,y,w,h,fill,stroke,line=1,r=0){
 ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();
 if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=line;ctx.stroke()}
}
function grad(ctx,x,y,x2,y2,stops){
 const g=ctx.createLinearGradient(x,y,x2,y2);
 stops.forEach(([at,c])=>g.addColorStop(at,c));return g
}
function text(ctx,s,x,y,size,color,options={}){
 const {align='center',maxWidth=Infinity,serif=false,weight=700}=options;
 const family=serif?"Georgia, 'Times New Roman', serif":"system-ui, Arial, sans-serif";
 const font=n=>weight+' '+n+'px '+family;
 ctx.textAlign=align;ctx.textBaseline='middle';ctx.font=font(size);
 while(ctx.measureText(String(s)).width>maxWidth&&size>12)ctx.font=font(--size);
 ctx.fillStyle=color;ctx.fillText(String(s),x,y)
}
function line(ctx,x1,y1,x2,y2,color,w=1){
 ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()
}
function polygon(ctx,pts,fill,stroke,w=1){
 ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();
 ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.stroke()}
}
function diamond(ctx,x,y,r,fill,stroke){
 polygon(ctx,[[x,y-r],[x+r,y],[x,y+r],[x-r,y]],fill,stroke,1.5)
}
function sun(ctx,x,y,scale=1){
 ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
 // A compact, stylized winged sun disk in the tradition of Egyptian temple friezes.
 for(const sign of [-1,1]){
  ctx.save();ctx.scale(sign,1);
  polygon(ctx,[[21,-7],[49,-22],[92,-27],[81,-10],[56,8],[27,11]],'#b77e32',GOLD,1.2);
  polygon(ctx,[[24,-5],[48,-16],[84,-20],[71,-8],[52,3],[23,8]],'#d7a34c',LIGHT,.9);
  for(let i=0;i<5;i++){
   const x=37+i*9;
   line(ctx,x,-12-i*1.6,x-5,8-i*2.4,'#754b22',1.8);
  }
  ctx.restore()
 }
 ctx.beginPath();ctx.arc(0,0,19,0,Math.PI*2);ctx.fillStyle='#b17a2d';ctx.fill();ctx.strokeStyle=LIGHT;ctx.lineWidth=2;ctx.stroke();
 ctx.beginPath();ctx.arc(0,0,14.3,0,Math.PI*2);ctx.fillStyle='#edc366';ctx.fill();
 diamond(ctx,0,0,6.5,'#8d5828');
 ctx.restore()
}
function border(ctx){
 const stone=grad(ctx,0,0,1024,544,[[0,'#c49a64'],[.23,'#e4c08a'],[.65,'#b58952'],[1,'#dfbd85']]);
 rect(ctx,0,0,PANEL_W,PANEL_H,'#65472e');
 rect(ctx,4,4,1016,536,stone,'#f3d9a0',2,5);
 let seed=818;
 const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
 for(let i=0;i<650;i++){
  const x=rand()*1024,y=rand()*544;
  if(x>25&&x<999&&y>25&&y<519)continue;
  ctx.fillStyle=i%2?'rgba(90,56,28,.13)':'rgba(255,233,181,.22)';
  ctx.fillRect(x,y,1+rand()*5,1+rand()*2)
 }
 rect(ctx,11,11,1002,522,'#6b4b2e','#8c6039',2,2);
 rect(ctx,19,19,986,506,grad(ctx,0,19,0,525,[[0,'#173e3c'],[.6,'#102a29'],[1,'#172c27']]),GOLD,2,2);
 // Alternating small pigment panels along the stone frame are inspired by temple cornices.
 for(let x=30;x<994;x+=20){
  rect(ctx,x,11,10,6,x%40===30?'#34635f':'#b77c39');
  rect(ctx,x,527,10,6,x%40===30?'#34635f':'#b77c39')
 }
 for(const x of [25,999])for(const y of [25,519])diamond(ctx,x,y,8,'#ebc16f','#6d4627');
}
export function renderPanel(ctx,{playing=false,practice=false,score=[0,0],server=1,done=false,rally=0,best=0,info='Choose a mode',hovered=[],pressed=-1,active=-1}={}){
 ctx.clearRect(0,0,PANEL_W,PANEL_H);
 border(ctx);
 // Header: temple emblem and wordmark.
 text(ctx,'SPHINX',43,52,42,LIGHT,{serif:true,align:'left'});
 text(ctx,practice?'TABLE TENNIS  /  PRACTICE':'TABLE TENNIS  /  SINGLES',45,89,21,'#e1bc7d',{align:'left',maxWidth:367});
 sun(ctx,512,63,.81);
 rect(ctx,639,34,343,61,'#102826','#a67f40',2,5);
 text(ctx,info,810.5,65,30,'#ffe2a1',{maxWidth:318});
 line(ctx,37,113,987,113,GOLD,2);
 // Recessed sandstone score tablets, with intentionally restrained decoration.
 for(let i=0;i<2;i++){
  const x=i?548:36,w=440,mid=x+w/2;
  rect(ctx,x+1,129,w,198,'#0a201e','#9e773e',2,5);
  const tablet=grad(ctx,x,135,x+w,322,[[0,'#e3bb7b'],[.43,'#f1d5a1'],[1,'#d2a36a']]);
  rect(ctx,x+6,135,w-12,186,tablet,'#eac789',2,3);
  rect(ctx,x+12,141,w-24,174,'rgba(17,35,31,0)','#ad7f45',1.4,1);
  text(ctx,i?'SPHINX':'YOU',mid,164,30,INK);
  line(ctx,x+28,185,x+w-28,185,'#a57a44',1.4);
  text(ctx,practice?'–':score[i],mid,233,104,INK,{serif:true,maxWidth:300});
  if(playing&&server===i&&!done){
   diamond(ctx,mid-54,299,5,TEAL);
   text(ctx,'SERVE',mid,299,20,TEAL);
   diamond(ctx,mid+54,299,5,TEAL)
  }else{
   line(ctx,mid-66,299,mid-13,299,'#a57a44',1.4);
   diamond(ctx,mid,299,5,'#977140');
   line(ctx,mid+13,299,mid+66,299,'#a57a44',1.4)
  }
 }
 // Decorative center divider, a turquoise/gold inlay.
 line(ctx,512,140,512,315,'#a97d3b',1.6);
 diamond(ctx,512,234,17,'#d6a75e','#704d2a');
 diamond(ctx,512,234,10,'#4c7b75','#f2d28a');
 // Context and control hints remain the most prominent supporting text.
 rect(ctx,36,347,952,70,'#101f1e','#967039',1.6,3);
 if(playing){
  text(ctx,'RALLY',65,382,22,'#e0c18b',{align:'left'});
  text(ctx,rally,185,382,35,'#fff1d2',{align:'left'});
  line(ctx,512,362,512,402,'#806238',1.5);
  text(ctx,'LONGEST RALLY',560,382,22,'#e0c18b',{align:'left'});
  text(ctx,best,843,382,35,'#fff1d2',{align:'left'})
 }else{
  text(ctx,'Trigger to select',268,382,27,'#fff1d2',{maxWidth:430});
  line(ctx,512,361,512,403,'#806238',1.5);
  text(ctx,'Hold grip for paddle',756,382,27,'#fff1d2',{maxWidth:430})
 }
 // The exact same hit areas are used for normal, hovered and pressed states.
 PANEL_BUTTONS.forEach((b,i)=>{
  const selected=i===active,primary=i===0&&active<0,down=i===pressed,hot=!down&&!selected&&hovered.includes(i);
  const fill=down?grad(ctx,0,b.y,0,b.y+b.h,[[0,'#b9fae2'],[1,'#65cabb']])
   :selected?grad(ctx,0,b.y,0,b.y+b.h,[[0,'#b9fae2'],[1,'#65cabb']])
   :hot?grad(ctx,0,b.y,0,b.y+b.h,[[0,'#fff0bb'],[1,'#dbad60']])
   :primary?grad(ctx,0,b.y,0,b.y+b.h,[[0,'#ffdb8e'],[.53,'#d8a452'],[1,'#c18c45']])
   :grad(ctx,0,b.y,0,b.y+b.h,[[0,'#35625d'],[.55,'#214945'],[1,'#193e3a']]);
  if(hot||down||selected){
   ctx.save();ctx.shadowColor=down||selected?'#82ffe0':'#ffcd70';ctx.shadowBlur=down?15:8;
   rect(ctx,b.x,b.y,b.w,b.h,fill,down||selected?'#ddfff0':'#ffeec0',3,5);
   ctx.restore();
   rect(ctx,b.x+4,b.y+4,b.w-8,b.h-8,'rgba(0,0,0,0)',down||selected?'#38756b':'#8d632e',1.4,3);
  }else rect(ctx,b.x,b.y,b.w,b.h,fill,primary?'#ffe4a7':'#c69b58',2,5);
  line(ctx,b.x+10,b.y+7,b.x+b.w-10,b.y+7,down||selected?'#38756b':primary||hot?'#fff0bc':'#60928a',1.3);
  text(ctx,b.label,b.x+b.w/2,b.y+b.h/2+(down?2:0),28,primary||hot||down||selected?'#292b21':'#fff0d3',{maxWidth:b.w-22});
 });
}
