(function(){
  "use strict";
  var rm=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
  var W=384,H_=216,GY=138,WORLDW=6640,EXITX=6440;
  function SX(i){return 700+i*820;}
  function GX(i){return SX(i)+250;}
  var cv=document.getElementById("cv"),cx=cv.getContext("2d");
  var appEl=document.getElementById("app"),stageEl=document.getElementById("stage"),panelEl=document.getElementById("panel");
  var hudEl=document.getElementById("hud"),notesEl=document.getElementById("notes"),sndBtn=document.getElementById("snd");
  var signsEl=document.getElementById("signs"),padEl=document.getElementById("pad");
  var KEY="canglan-best",SKEY="canglan-sound",PEN=6;
  var BASE=[80,80,74,70,54,20,12,0];
  var NAMES={sp:"蒼瀾",me:"你",rat:"灰鬚",narr:"序章"};
  var timers=[],SPE=null,NEXTFN=null,MODE="title",T=0;
  var G={done:0,pen:0,wrong:0,missed:[],notes:[],i:0,asking:false,opts:[],expl:false};
  var A={sp:{mood:"sad",act:"",talk:false,until:0},me:{mood:"neutral",act:"",talk:false,until:0},rat:{mood:"smug",act:"",talk:false,until:0}};
  var HERO={x:40,z:0,vz:0,face:1,walk:false},SPI={x:14,y:GY-6,em:1,leap:null},RAT={show:false,x:0,pop:0,target:0,run:false,vx:0,dust:0};
  var CAM={x:0},PS=[],EMS=[];
  var keys={l:false,r:false},jumpReq=false,idle=0;

  function later(fn,ms){var t=setTimeout(fn,rm?Math.min(ms,60):ms);timers.push(t);return t;}
  function esc(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;");}
  function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t;}return a;}
  function pol(){return Math.min(100,BASE[G.done]+G.pen);}
  function setPol(){appEl.style.setProperty("--pol",pol());}
  function moodOf(p){return p>55?"sad":(p>25?"meh":"happy");}
  function stopSpeech(){if(SPE){SPE.stop();SPE=null;}NEXTFN=null;}
  function clearTimers(){timers.forEach(clearTimeout);timers=[];stopSpeech();}
  function setMode(m,cine){
    MODE=m;padEl.hidden=(m!=="roam");
    stageEl.classList.toggle("cine",!!cine);
    if(m!=="roam"){keys.l=false;keys.r=false;}
  }

  /* ================= sound ================= */
  var AC=null,soundOn=true;
  try{soundOn=localStorage.getItem(SKEY)!=="off";}catch(e){}
  function ac(){
    if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)();}catch(e){AC=null;}}
    if(AC&&AC.state==="suspended"){try{AC.resume();}catch(e){}}
    return AC;
  }
  function tone(f,t0,dur,type,vol){
    if(!soundOn)return;var a=ac();if(!a)return;
    try{
      var o=a.createOscillator(),g=a.createGain(),t=a.currentTime+t0;
      o.type=type;o.frequency.setValueAtTime(f,t);
      g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
      o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+dur+.03);
    }catch(e){}
  }
  var VOICE={sp:{f:560,r:170,t:"triangle",v:.05},me:{f:330,r:90,t:"sine",v:.06},rat:{f:880,r:240,t:"square",v:.022},narr:{f:420,r:30,t:"sine",v:.02}};
  function blip(who){var v=VOICE[who];if(v)tone(v.f+Math.random()*v.r,0,.07,v.t,v.v);}
  function sfx(n){
    if(n==="good"){tone(660,0,.14,"sine",.09);tone(880,.1,.14,"sine",.09);tone(1320,.2,.3,"sine",.08);}
    else if(n==="bad"){tone(190,0,.28,"sawtooth",.06);tone(130,.14,.34,"sawtooth",.06);}
    else if(n==="chime"){tone(523,0,.16,"triangle",.07);tone(784,.12,.3,"triangle",.07);}
    else if(n==="whoosh"){tone(900,0,.5,"sine",.03);tone(300,.1,.5,"sine",.03);}
    else if(n==="splash"){tone(240,0,.2,"sine",.09);tone(150,.08,.35,"sine",.08);}
    else if(n==="jump"){tone(420,0,.08,"square",.03);tone(640,.05,.1,"square",.03);}
    else if(n==="step"){tone(150,0,.04,"triangle",.03);}
    else if(n==="pass"){tone(392,0,.1,"triangle",.07);tone(523,.09,.1,"triangle",.07);tone(659,.18,.2,"triangle",.07);}
  }
  function paintSnd(){sndBtn.textContent="♪ 聲音："+(soundOn?"開":"關");sndBtn.setAttribute("aria-pressed",String(soundOn));}
  sndBtn.addEventListener("click",function(){
    soundOn=!soundOn;try{localStorage.setItem(SKEY,soundOn?"on":"off");}catch(e){}
    paintSnd();if(soundOn){ac();sfx("chime");}
  });
  paintSnd();

  /* ================= pixel sprites (drawn with fillRect) ================= */
  var OL="#14212a";
  function hx(h){return [parseInt(h.substr(1,2),16),parseInt(h.substr(3,2),16),parseInt(h.substr(5,2),16)];}
  function mixc(a,b,t){var A1=hx(a),B1=hx(b);return "rgb("+Math.round(A1[0]+(B1[0]-A1[0])*t)+","+Math.round(A1[1]+(B1[1]-A1[1])*t)+","+Math.round(A1[2]+(B1[2]-A1[2])*t)+")";}
  function r2(v){return Math.round(v*2)/2;}
  function P(x,y,w,h,c){cx.fillStyle=c;cx.fillRect(r2(x),r2(y),w,h);}
  function box(x,y,w,h,c){
    P(x-.5,y-.5,w+1,h+1,OL);P(x,y,w,h,c);
    if(w>=2&&h>=2){P(x,y,w,.5,"rgba(255,255,255,.28)");P(x,y,.5,h,"rgba(255,255,255,.14)");P(x,y+h-.5,w,.5,"rgba(0,0,0,.28)");P(x+w-.5,y,.5,h,"rgba(0,0,0,.16)");}
  }
  function spPal(p){var t=p/100;return {skin:mixc("#e8f7f7","#a9a276",t),hair:mixc("#2b8fcf","#3a3626",t),hairHi:mixc("#6cc0f0","#5a553d",t),hairLo:mixc("#1d6aa8","#2a2618",t),robe:mixc("#35b5d3","#585839",t),hi:mixc("#a6e8f0","#8c8c5f",t),sash:mixc("#f0c85a","#7d6f3a",t),glow:mixc("#fffbe0","#6f6648",t),iris:mixc("#1f9fc4","#5e6a3a",t),wood:mixc("#a07a4a","#5a4a30",t)};}
  var DIRT=[[-4,-12],[4,-8],[-3,-2],[5,-3],[-6,-6],[2,-14],[6,-12],[-2,-17],[0,-5],[-5,-15],[3,-1]];
  var MOUTH="#7a2f2f";

  /* organic pixel sprites: shapes are drawn as curves, snapped to hard pixels, then auto-outlined and edge-shaded */
  var SC={},OLC="#14212a";
  function q(x,y,w,h,c){cx.fillStyle=c;cx.fillRect(x,y,w,h);}
  function layer(key,bx,by,bw,bh,draw){
    var o=SC[key];if(o)return o;
    var w=bw+4,h=bh+4,c=document.createElement("canvas");c.width=w;c.height=h;
    var g=c.getContext("2d");g.translate(2-bx,2-by);draw(g);
    var id=g.getImageData(0,0,w,h),d=id.data,m=new Uint8Array(w*h),i,x,y;
    for(i=0;i<w*h;i++)m[i]=d[i*4+3]>=110?1:0;
    var out=g.createImageData(w,h),od=out.data;
    function M(a,b){return a>=0&&b>=0&&a<w&&b<h&&m[b*w+a]===1;}
    /* distance (1..3) to the nearest empty pixel looking up/left (lit side) or down/right (shade side) */
    function dist(x,y,dx,dy){for(var k=1;k<=3;k++)if(!M(x+dx*k,y+dy*k))return k;return 4;}
    function cl(v){return v<0?0:(v>255?255:v);}
    function pq(v){v=cl(v);return Math.round(Math.round(v/36)*36);}
    for(y=0;y<h;y++)for(x=0;x<w;x++){
      i=y*w+x;var j=i*4;
      if(m[i]){
        var r=d[j],gg=d[j+1],bb=d[j+2];
        var lum=(r*.3+gg*.59+bb*.11);
        var dl=Math.min(dist(x,y,0,-1),dist(x,y,-1,0)),ds=Math.min(dist(x,y,0,1),dist(x,y,1,0)),ck=(x+y)&1;
        var tone=0;
        if(dl===1)tone=.3;else if(dl===2&&ck===0)tone=.13;
        else if(ds===1)tone=-.34;else if(ds===2&&ck===0)tone=-.16;
        if(tone>0){r=r+(196-r)*tone;gg=gg+(238-gg)*tone;bb=bb+(255-bb)*tone;}
        else if(tone<0){var a2=-tone;r=r*(1-a2)+34*a2;gg=gg*(1-a2)+24*a2;bb=bb*(1-a2)+78*a2;}
        /* lift contrast & saturation a little so colours read as bold pixel-art tones */
        var mid=lum;r=mid+(r-mid)*1.18;gg=mid+(gg-mid)*1.18;bb=mid+(bb-mid)*1.18;
        var vv=Math.max(r,gg,bb,1),vq=Math.max(24,Math.round(vv/30)*30),kq=vq/vv;
        od[j]=cl(r*kq);od[j+1]=cl(gg*kq);od[j+2]=cl(bb*kq);od[j+3]=255;
      }else{
        /* selective outline: a dark, hue-shifted version of the neighbouring colour instead of flat black */
        var nj=-1;
        if(M(x,y+1))nj=((y+1)*w+x)*4;else if(M(x-1,y))nj=(y*w+x-1)*4;else if(M(x+1,y))nj=(y*w+x+1)*4;else if(M(x,y-1))nj=((y-1)*w+x)*4;
        if(nj>=0){
          var nr=d[nj],ng=d[nj+1],nb=d[nj+2];
          od[j]=cl(nr*.17+12);od[j+1]=cl(ng*.14+9);od[j+2]=cl(nb*.2+26);od[j+3]=255;
        }
      }
    }
    g.setTransform(1,0,0,1,0,0);g.putImageData(out,0,0);
    return (SC[key]={c:c,ox:2-bx,oy:2-by});
  }
  function D(o,x,y){cx.drawImage(o.c,Math.round(x-o.ox),Math.round(y-o.oy));}
  function rrp(g,x,y,w,h,r){g.beginPath();if(g.roundRect)g.roundRect(x,y,w,h,r);else{g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}}
  function RR(g,x,y,w,h,r,c){rrp(g,x,y,w,h,r);g.fillStyle=c;g.fill();}
  function EL(g,x,y,rx,ry,c,rot){g.beginPath();g.ellipse(x,y,rx,ry,rot||0,0,Math.PI*2);g.fillStyle=c;g.fill();}
  function PG(g,pts,c){g.beginPath();g.moveTo(pts[0][0],pts[0][1]);for(var i=1;i<pts.length;i++)g.lineTo(pts[i][0],pts[i][1]);g.closePath();g.fillStyle=c;g.fill();}
  function STK(g,pts,c,lw){g.beginPath();g.moveTo(pts[0][0],pts[0][1]);for(var i=1;i<pts.length;i++)g.lineTo(pts[i][0],pts[i][1]);g.strokeStyle=c;g.lineWidth=lw;g.lineCap="round";g.lineJoin="round";g.stroke();}
  function QS(g,x0,y0,cx1,cy1,x1,y1,c,lw){g.beginPath();g.moveTo(x0,y0);g.quadraticCurveTo(cx1,cy1,x1,y1);g.strokeStyle=c;g.lineWidth=lw;g.lineCap="round";g.stroke();}
  var DIRT2=[[-8,-24],[8,-16],[-6,-4],[10,-6],[-12,-12],[4,-28],[12,-24],[-4,-34],[0,-10],[-10,-30],[6,-2],[-14,-20],[14,-12],[-2,-18]];
  function DT(g,x,y,w,h,c){g.fillStyle=c;for(var j=0;j<h;j++)for(var i=0;i<w;i++){if(j===1||((i+j)&1)===0)g.fillRect(x+i,y+j,1,1);}}
  function glowE(x,y,rx,ry,c){cx.fillStyle=c;cx.beginPath();cx.ellipse(x,y,rx,ry,0,0,Math.PI*2);cx.fill();}
  function qa(a,s){return Math.round(a*s)/s;}

  /* ---------------- spirit ---------------- */
  function spHair(pb,sw){var c=spPal(pb);return layer("sh"+pb+"_"+sw,-28,-76,56,82,function(g){
    g.translate(0,-66);g.transform(1,0,sw*.05,1,0,0);g.translate(0,66);
    g.beginPath();g.moveTo(-13,-66);g.bezierCurveTo(-19,-50,-21,-22,-18,-8);
    g.lineTo(-14,-2);g.lineTo(-10,-9);g.lineTo(-6,-3);g.lineTo(-2,-10);g.lineTo(2,-3);g.lineTo(6,-10);g.lineTo(10,-3);g.lineTo(14,-9);g.lineTo(18,-6);
    g.bezierCurveTo(21,-22,19,-50,13,-66);g.closePath();g.fillStyle=c.hair;g.fill();
    QS(g,-8,-58,-11,-34,-9,-12,c.hairLo,1.6);QS(g,0,-60,-1,-34,0,-12,c.hairLo,1.4);QS(g,8,-58,11,-34,9,-12,c.hairLo,1.6);
    QS(g,-13,-56,-16,-34,-14,-18,c.hairHi,1.8);QS(g,10,-52,13,-36,12,-24,c.hairHi,1.4);
    var k,pos=[[-20,-50],[-17,-44],[-20,-38],[-17,-32],[-20,-26]];
    for(k=0;k<5;k++)EL(g,pos[k][0],pos[k][1],3.4,3.8,c.hair);
    EL(g,-19,-22,3.6,1.8,c.sash);
  });}
  function spRobe(pb){var c=spPal(pb);return layer("sr"+pb,-26,-40,52,46,function(g){
    var k,x=-21;
    g.beginPath();g.moveTo(-9,-36);g.bezierCurveTo(-10,-24,-17,-12,-21,-1);
    for(k=0;k<5;k++){g.quadraticCurveTo(x+4.2,4,x+8.4,-1);x+=8.4;}
    g.bezierCurveTo(17,-12,10,-24,9,-36);g.closePath();g.fillStyle=c.robe;g.fill();
    QS(g,-7,-30,-9,-14,-12,-3,"rgba(0,0,0,.22)",1.5);QS(g,7,-30,9,-14,12,-3,"rgba(0,0,0,.22)",1.5);
    QS(g,-1,-32,-2,-16,-3,-3,c.hi,2);QS(g,13,-24,15,-14,17,-4,"rgba(255,255,255,.16)",1.4);
    QS(g,-19,-7,0,-3,19,-7,c.sash,2);
    g.fillStyle=c.sash;for(k=0;k<6;k++)g.fillRect(-15+k*6,-4+(k%2),2,2);
    RR(g,-12,-22,24,4,2,c.sash);EL(g,0,-20,3,3.5,c.glow);
    RR(g,10,-20,8,8,2,c.wood);g.fillStyle="rgba(0,0,0,.25)";g.fillRect(10,-20,8,3);g.fillStyle=c.sash;g.fillRect(13,-15,2,2);
    if(pb>35){g.fillStyle="#5d4a82";g.fillRect(-10,-11,5,2);g.fillRect(-7,-9,4,1);g.fillStyle="#3f7f62";g.fillRect(3,-6,5,2);g.fillRect(6,-4,3,1);g.fillStyle="#a98a36";g.fillRect(-5,-27,4,2);}
    if(pb>30){RR(g,-14,-27,9,4,1.5,"#f4efe4");g.fillStyle="#cdbf9e";g.fillRect(-12,-25,5,1);}
    var n=Math.round(pb/100*DIRT2.length);g.fillStyle="#4a3b1c";
    for(k=0;k<n;k++){g.fillRect(DIRT2[k][0],DIRT2[k][1]+2,2+(k%2),1+(k%2));}
  });}
  function spMantle(pb){var c=spPal(pb);return layer("sm"+pb,-24,-48,48,26,function(g){
    var k,x=17;
    g.beginPath();g.moveTo(-17,-35);g.quadraticCurveTo(-18,-44,0,-44);g.quadraticCurveTo(18,-44,17,-35);
    for(k=0;k<4;k++){g.quadraticCurveTo(x-4.25,-30,x-8.5,-35);x-=8.5;}
    g.closePath();g.fillStyle=c.hi;g.fill();
    QS(g,-14,-40,0,-45,14,-40,"rgba(255,255,255,.4)",1.6);
    EL(g,0,-38,3,3,c.sash);EL(g,0,-38,1.4,1.4,c.glow);
  });}
  function spArm(side,a,pb){var c=spPal(pb);return layer("sa"+side+"_"+a+"_"+pb,-24,-24,48,50,function(g){
    g.rotate(a);PG(g,[[-3.5,-1],[3.5,-1],[5.5,13],[-5.5,13]],c.robe);EL(g,0,-.5,3.6,3.6,c.robe);
    g.fillStyle=c.hi;g.fillRect(-5,11,10,2);QS(g,-1,1,-1,7,-2,11,"rgba(255,255,255,.2)",1.4);
    EL(g,0,15.5,3,3,c.skin);
  });}
  function spStaff(tl,pb){var c=spPal(pb);return layer("ss"+tl+"_"+pb,-2,-100,50,116,function(g){
    STK(g,[[20,10],[20,-46],[20+tl*.6,-60],[20+tl,-70]],c.wood,3.4);
    g.strokeStyle="rgba(0,0,0,.25)";g.lineWidth=1;g.beginPath();g.moveTo(21.4,-30);g.lineTo(21.4,-22);g.stroke();
    EL(g,20+tl,-70,4.5,2,c.wood);
    var X=20+tl;
    PG(g,[[X,-93],[X+5.5,-82],[X,-71],[X-5.5,-82]],c.glow);
    PG(g,[[X,-93],[X,-71],[X-5.5,-82]],"rgba(255,255,255,.55)");
    if(pb>55){EL(g,X-9,-66,5,4,"#eceef4");PG(g,[[X-12,-70],[X-4,-68],[X-8,-63]],"#eceef4");g.fillStyle="#c9ccd8";g.fillRect(X-10,-67,5,1);}
    if(pb>45){RR(g,X+5,-56,5,11,2,"#7fc8a9");g.fillStyle="#d8efe5";g.fillRect(X+6,-60,3,4);g.fillStyle="rgba(255,255,255,.4)";g.fillRect(X+6,-54,1,6);}
  });}
  function spHead(mood,tf,pb){var c=spPal(pb);return layer("se"+mood+tf+"_"+pb,-26,-82,52,44,function(g){
    var mc="#2b3a3d";
    EL(g,0,-60,13.5,12,c.hair);
    PG(g,[[-9,-58],[-21,-65],[-9,-51]],c.skin);PG(g,[[9,-58],[21,-65],[9,-51]],c.skin);
    STK(g,[[-10,-57],[-17,-62]],"rgba(0,0,0,.18)",1);STK(g,[[10,-57],[17,-62]],"rgba(0,0,0,.18)",1);
    g.beginPath();g.moveTo(-10,-58);g.bezierCurveTo(-10,-46,-5,-43,0,-43);g.bezierCurveTo(5,-43,10,-46,10,-58);g.bezierCurveTo(10,-68,-10,-68,-10,-58);g.closePath();g.fillStyle=c.skin;g.fill();
    PG(g,[[-12,-62],[-8,-60],[-8,-42],[-12,-38],[-13,-50]],c.hair);PG(g,[[12,-62],[8,-60],[8,-46],[11,-42],[13,-50]],c.hair);
    PG(g,[[-12,-60],[-12,-68],[0,-73],[12,-68],[12,-60],[9,-61],[8,-54],[5,-60],[2,-55],[0,-61],[-3,-55],[-5,-61],[-8,-54],[-9,-61]],c.hair);
    QS(g,-8,-69,0,-73,8,-69,c.hairHi,1.8);QS(g,-10,-64,-9,-60,-9,-57,c.hairHi,1.2);
    QS(g,-11,-62,0,-66,11,-62,c.sash,2.2);
    PG(g,[[0,-70],[2.8,-66],[0,-62],[-2.8,-66]],c.glow);g.fillStyle="#fff";g.fillRect(-1,-68,1,2);
    function eye(x,y,side){
      if(mood==="happy"||mood==="cheer"){QS(g,x-3.4,y+1.6,x,y-4,x+3.4,y+1.6,OLC,2);return;}
      if(mood==="cry"){QS(g,x-3.4,y-1,x,y+3.6,x+3.4,y-1,OLC,2);return;}
      if(mood==="shock"){EL(g,x,y,3.8,4.8,"#fff");EL(g,x,y+.6,1.4,2,OLC);return;}
      EL(g,x,y,3,4.2,"#f4fbfb");EL(g,x,y+.5,2.5,3.7,c.iris);EL(g,x,y+1.2,1.4,2.3,"#14212a");
      g.fillStyle="#fff";g.fillRect(x-1.8,y-2.4,2,2);g.fillRect(x+.8,y+1.4,1,1);
      if(mood==="meh"){PG(g,[[x-3.6,y-5],[x+3.6,y-5],[x+3.6,y-.8],[x-3.6,y-.8]],c.skin);STK(g,[[x-3.3,y-.8],[x+3.3,y-.8]],OLC,1.8);}
      else{QS(g,x-3.3,y-1.2,x,y-5.6,x+3.3,y-1.2,OLC,1.9);}
      STK(g,[[x+side*3,y-1.6],[x+side*4.8,y-3.2]],OLC,1.4);
    }
    eye(-4.8,-54,-1);eye(4.8,-54,1);
    if(mood==="sad"||mood==="cry"){STK(g,[[-9,-60],[-3,-62.5]],mc,1.4);STK(g,[[9,-60],[3,-62.5]],mc,1.4);}
    else if(mood==="meh"){STK(g,[[-8,-61],[-2.5,-61.5]],mc,1.3);STK(g,[[8,-61],[2.5,-61.5]],mc,1.3);}
    else if(mood==="shock"){STK(g,[[-8,-63.5],[-2,-64.5]],mc,1.3);STK(g,[[8,-63.5],[2,-64.5]],mc,1.3);EL(g,12,-68,1.6,2.4,"#bfe6f5");}
    g.fillStyle="rgba(0,0,0,.2)";g.fillRect(0,-51,1,1);
    if(mood==="happy"||mood==="cheer"){EL(g,-7.5,-49.5,2.6,1.4,"rgba(243,161,168,.75)");EL(g,7.5,-49.5,2.6,1.4,"rgba(243,161,168,.75)");}
    if(pb>40)EL(g,-6.5,-48.5,2.6,1.4,"rgba(74,59,28,.55)");
    if(pb>65)EL(g,7,-52,2,1.2,"rgba(74,59,28,.5)");
    var my=-47;
    if(tf&&mood!=="shock"){EL(g,0,my,2.2,1.4+tf,MOUTH);}
    else if(mood==="cheer"){g.beginPath();g.moveTo(-3.5,my-1.5);g.quadraticCurveTo(0,my+6,3.5,my-1.5);g.closePath();g.fillStyle=MOUTH;g.fill();g.fillStyle="#fff";g.fillRect(-3,my-1.5,6,1.4);EL(g,0,my+2,1.6,1,"#f08a96");}
    else if(mood==="happy"){QS(g,-3.4,my-1.4,0,my+3,3.4,my-1.4,OLC,1.7);}
    else if(mood==="shock"){EL(g,0,my+.6,1.6,2.4,MOUTH);}
    else if(mood==="cry"){EL(g,0,my+.4,2.4,2.2,MOUTH);}
    else if(mood==="sad"){QS(g,-3,my+1,0,my-2.2,3,my+1,OLC,1.6);}
    else{STK(g,[[-2.2,my],[2.2,my]],OLC,1.6);}
  });}
  function drawSpirit(x,y,o){
    var p=o.p,pb=Math.round(p/5)*5,t=o.t||0,mood=o.mood,act=o.act,k;
    var fy=o.still?0:Math.round(Math.sin(t*1.8)*3)/2;
    var jump=(act==="cheer")?-Math.abs(Math.round(Math.sin(t*9)*6))/2:0;
    var shake=(act==="flinch")?Math.round(Math.sin(t*50)*2):0;
    cx.save();cx.translate(r2(x)+shake,r2(y)+fy+jump);cx.scale(.5,.5);
    if(p<35){cx.globalAlpha=.07*(1-p/35);for(k=0;k<4;k++)glowE(0,-40,36-k*6,52-k*9,"#bff1ff");cx.globalAlpha=1;}
    var sw=o.still?0:Math.round(Math.sin(t*1.4)*1);
    var tl=act==="point"?4:(act==="talk"?Math.round(Math.sin(t*3)*2):0);
    D(spHair(pb,sw),0,0);
    D(spStaff(tl,pb),0,0);
    D(spRobe(pb),0,0);
    D(spMantle(pb),0,0);
    var la,ra=-.4;
    if(act==="cheer"){la=qa(2.7+.3*Math.sin(t*9),4);ra=qa(-2.8+.3*Math.sin(t*9+1),4);}
    else if(act==="talk")la=qa(-.35-.5*Math.abs(Math.sin(t*4)),4);
    else if(act==="flinch")la=1.25;
    else la=.25;
    D(spArm(0,la,pb),-14,-37);
    var tf=(o.talk&&mood!=="shock")?(Math.floor(t*10)%2?1:2):0;
    D(spHead(mood,tf,pb),0,0);
    D(spArm(1,ra,pb),14,-37);
    /* dynamic overlays */
    var X=20+tl;
    if(p<50){cx.globalAlpha=.12*(1-p/50);for(k=0;k<3;k++)glowE(X,-82,16-k*4,18-k*4,"#bff1ff");cx.globalAlpha=1;}
    var pulse=.6+.4*Math.sin(t*3);
    if(p<30){cx.globalAlpha=.16*pulse;glowE(0,-66,9,8,"#fffbe0");glowE(0,-66,5,5,"#fffbe0");cx.globalAlpha=1;}
    if(mood==="sad"||mood==="cry"){var d1=Math.floor(t*6)%5;q(-8,-49+d1,2,3,"#bfe6f5");if(mood==="cry")q(6,-49+((d1+2)%5),2,3,"#bfe6f5");}
    if(p>50){var dr=Math.floor(t*10)%8*2;q(-18,2+dr,1,3,"#5b4a22");q(15,2+((dr+8)%16),1,3,"#5b4a22");}
    if(p>55){for(k=0;k<3;k++){cx.globalAlpha=.55;q(-10+k*10,-84-Math.floor((t*8+k*3)%6)*2,1,5,"#6e6034");}cx.globalAlpha=1;}
    if(o.pure){
      var pu=o.pure;
      cx.globalAlpha=.1*pu;for(k=0;k<4;k++)glowE(0,-42,34-k*6,54-k*10,"#e8fbff");cx.globalAlpha=1;
      for(k=0;k<28;k++){var ha=k/28*6.2832;q(Math.round(Math.cos(ha)*15),-92+Math.round(Math.sin(ha)*3.5),2,2,(k%4===0)?"#ffffff":"#bff6ff");}
      for(k=0;k<6;k++){var oa=t*1.6+k*1.0472,ox=Math.round(Math.cos(oa)*34),oy=-44+Math.round(Math.sin(oa)*10)-((k%2)*16);
        q(ox,oy,2,3,"#bff1ff");q(ox,oy+2,2,1,"#6fd6ea");q(ox,oy-1,1,1,"#ffffff");}
    }
    if(p<30){for(k=0;k<3;k++){var tw=Math.sin(t*4+k*2);if(tw>0){cx.globalAlpha=tw;var sxp=[-26,26,-28][k],syp=[-72,-52,-32][k];q(sxp,syp-3,1,7,"#fffbe0");q(sxp-3,syp,7,1,"#fffbe0");cx.globalAlpha=1;}}}
    cx.restore();
  }

  /* ---------------- hero ---------------- */
  var SKN="#f1c9a5",SKD="#e0ae88",JK="#e07a5f",JKD="#c4624a",PNT="#2f3e5c",PNL="#41547a",HRC="#2b2d42",HRH="#5a5d82";
  function hLeg(a){return layer("hl"+a,-14,-6,30,28,function(g){g.rotate(a);RR(g,-3.5,-3,7,13,3,PNT);RR(g,-3.5,-3,2,13,1,PNL);EL(g,1.5,11.5,6.5,3.5,"#f4f1de");g.fillStyle="#8a8a9a";g.fillRect(-4,14,11,1.5);});}
  function hBP(){return layer("hbp",-22,-40,16,30,function(g){RR(g,-17,-37,10,20,3.5,"#3d405b");RR(g,-17,-37,10,8,3.5,"#4a4e6e");g.fillStyle="#c9b458";g.fillRect(-14,-28,4,2);});}
  function hTorso(){return layer("hto",-14,-40,28,28,function(g){
    RR(g,-8,-36,17,22,7,JK);g.fillStyle=JKD;g.fillRect(-8,-17,17,3);
    EL(g,3,-35,5,2.4,"#f4f1de");g.fillStyle="#f4f1de";g.fillRect(7,-32,1,15);
    g.fillStyle=JKD;g.fillRect(2,-24,5,1);g.fillRect(2,-24,1,5);
    g.fillStyle="#2a2c42";g.fillRect(-7,-34,2,11);g.fillStyle="rgba(0,0,0,.14)";g.fillRect(-8,-33,3,17);});}
  function hArm(a,back,phone){return layer("ha"+a+"_"+back+"_"+phone,-24,-24,48,50,function(g){
    g.rotate(a);RR(g,-3,-2,6,13,3,back?JKD:JK);g.fillStyle=JKD;g.fillRect(-3,8,6,2);EL(g,0,12.5,3,3,SKN);
    if(phone){RR(g,2,5,5,9,1,"#1b1b24");g.fillStyle="#8fd3ff";g.fillRect(3,6,3,6);}
  });}
  function hHead(m,tf){return layer("hh"+m+tf,-18,-66,38,42,function(g){
    EL(g,-1,-46,12.5,11,HRC);
    EL(g,1.5,-41,9.5,9,SKN);
    EL(g,-6.5,-40,2,2.6,SKD);
    EL(g,-7,-44.5,5,6.5,HRC);
    EL(g,3.5,-35.5,7.6,3.4,SKN);EL(g,-3,-37,3,2.2,SKN);
    PG(g,[[-12,-45],[-12,-52],[-7,-57],[3,-58.5],[10,-55],[12,-48],[11,-43],[8,-45],[6,-42.5],[3,-45],[0,-42],[-2,-45.5],[-5,-43],[-8,-45.5]],HRC);
    QS(g,-8,-53,-1,-57,8,-53,HRH,1.8);QS(g,-9,-48,-8,-44,-8.5,-40,HRH,1.2);QS(g,4,-56,7,-55,9.5,-52,HRH,1.1);QS(g,-1,-58,2,-62,5,-59.5,HRC,2.2);
    var k,ex=[3.6,9];
    for(k=0;k<2;k++){
      var x=ex[k],y=-39.5;
      if(m==="happy"){QS(g,x-2.4,y+1.4,x,y-3,x+2.4,y+1.4,OLC,1.6);}
      else if(m==="shock"||m==="worry"){EL(g,x,y,2.8,3.8,"#fff");EL(g,x+.2,y+.4,1.5,2.3,"#e08a2a");EL(g,x+.2,y+.5,.9,1.5,OLC);g.fillStyle="#fff";g.fillRect(x-.8,y-1.6,1.2,1.2);}
      else{EL(g,x,y,2.5,3.5,"#fff");EL(g,x+.3,y+.4,1.9,3,"#e08a2a");EL(g,x+.3,y+.6,1.05,1.9,OLC);
        g.fillStyle="#fff";g.fillRect(x-.6,y-1.8,1.4,1.4);g.fillStyle="#ffe0a8";g.fillRect(x+.5,y+1.4,1,1);
        QS(g,x-2.6,y-1.8,x,y-4.8,x+2.6,y-1.8,OLC,1.4);}
    }
    if(m==="worry"){STK(g,[[2,-45],[6,-47]],HRC,1.4);STK(g,[[12,-45],[8,-47]],HRC,1.4);}
    else if(m!=="shock"&&m!=="happy"){STK(g,[[2.5,-45],[6,-45.5]],HRC,1.4);STK(g,[[8,-45.5],[11.5,-45]],HRC,1.4);}
    EL(g,11,-37.5,1.6,1.6,SKN);
    var my=-33;
    if(tf){EL(g,8,my,2.2,1+tf,MOUTH);}
    else if(m==="happy"){g.beginPath();g.moveTo(5,my-1);g.quadraticCurveTo(8,my+5,11,my-1);g.closePath();g.fillStyle=MOUTH;g.fill();g.fillStyle="#fff";g.fillRect(6,my-1,4,1.3);EL(g,3.5,my-1,2.4,1.2,"rgba(243,161,168,.7)");}
    else if(m==="shock"){EL(g,8,my,1.8,2.3,MOUTH);}
    else if(m==="worry"){QS(g,5,my+1,6.5,my-1.5,8,my+.5,OLC,1.4);QS(g,8,my+.5,9.5,my+2.5,11,my,OLC,1.4);}
    else{STK(g,[[5.5,my],[10,my]],OLC,1.5);}
    if(m==="shock"||m==="worry"){g.fillStyle="#ffd23f";g.fillRect(13,-58,3,8);g.fillRect(13,-48,3,3);}
  });}
  function drawHero(x,y,o){
    var t=o.t||0,act=o.act||"",m=o.mood||"neutral";
    cx.save();cx.translate(r2(x),r2(y-(o.z||0)));cx.scale(o.face<0?-.5:.5,.5);
    var by=0;if(act==="cheer")by=-Math.abs(Math.round(Math.sin(t*9)*6));
    var shx=act==="shiver"?Math.round(Math.sin(t*50)*2):0;cx.translate(shx,by);
    var sw=o.walk?qa(Math.sin(t*9),4)*.45:0,a1=sw,a2=-sw;
    var up=(act==="cheer"||act==="flail"),fa,ba,hdy=0,low=0,jm=null;
    if(o.land>0&&!o.air){ /* landing: knees bend, arms swing down */
      var lk=o.land/.2;a1=-.55*lk;a2=.55*lk;low=Math.round(3*lk);jm=[qa(-.6*lk+Math.sin(t*18)*.15,4),qa(.6*lk-Math.sin(t*18)*.15,4)];
    }else if(o.air){
      var sc=Math.sin(t*12),aw=sc;m=(m==="neutral")?"happy":m;
      if(o.jt<.07){a1=-1.0;a2=.8;low=2;jm=[qa(.5,4),qa(-.5,4)];}               /* take-off crouch */
      else if(o.vz>45){a1=-.8+sc*.28;a2=.5-sc*.28;hdy=-1;jm=[qa(-aw*.675,4)-.08,qa(aw*.675,4)+.08];}   /* rising: arms thrown up, legs scissor */
      else if(o.vz>-45){a1=-1.05+sc*.3;a2=-.3-sc*.3;jm=[qa(-aw*.675,4)-.08,qa(aw*.675,4)+.08];}      /* apex: knees tucked, arms wide */
      else{a1=-.35+sc*.4;a2=.4-sc*.4;hdy=1;jm=[qa(-aw*.675,4)-.08,qa(aw*.675,4)+.08];}               /* falling: legs kick, arms flap overhead */
    }
    if(up){var w2=act==="flail"?Math.sin(t*20)*.35:Math.sin(t*9)*.15;fa=qa(-2.8+w2,4);ba=qa(2.8-w2,4);}
    else if(act==="talk"){fa=qa(-.9-.5*Math.abs(Math.sin(t*5)),4);ba=-.12;}
    else if(o.phone){fa=-.9;ba=-.12;}
    else if(o.walk&&!o.air){fa=qa(-a1*1.5,4)+.08;ba=qa(-a2*1.5,4)-.08;}
    else{fa=.12;ba=-.12;}
    if(jm){fa=jm[0];ba=jm[1];}
    D(hLeg(qa(a2,100)),-2,-15);D(hLeg(qa(a1,100)),3,-15);
    if(low)cx.translate(0,low);
    D(hBP(),0,0);
    D(hArm(ba,1,false),-3,-31);
    D(hTorso(),0,0);
    var dy=(act==="nod"?Math.round(Math.abs(Math.sin(t*8))*3):0)+hdy;
    D(hHead(m,o.talk?(Math.floor(t*10)%2?1:2):0),0,dy);
    D(hArm(fa,0,!!(o.phone&&!up)),2,-31);
    cx.restore();
  }

  /* ---------------- rat ---------------- */
  var RGR="#8e8fa3",RPK="#d98f9a",RGL="#f2d479";
  function rBody(){return layer("rb",-14,-28,50,32,function(g){
    STK(g,[[17,-8],[26,-8],[29,-16],[26,-24],[31,-28]],RPK,2.4);
    EL(g,4,-11,15,9.5,RGR);EL(g,10,-10,6,6.5,"#80819a");EL(g,-1,-8,8,5,"#b6b7c6");
    QS(g,-4,-18,2,-21,12,-19,"rgba(255,255,255,.22)",1.4);
    EL(g,-5,-1.5,4,2,RPK);EL(g,9,-1.5,4,2,RPK);
  });}
  function rClip(){return layer("rc",0,-42,26,30,function(g){
    RR(g,7,-38,12,16,1.5,"#f4f1de");RR(g,10,-40,6,4,1,"#8a7a5a");g.fillStyle="#8a7a5a";g.fillRect(9,-32,8,1);g.fillRect(9,-29,8,1);g.fillRect(9,-26,6,1);
    EL(g,7,-24,3.2,2.6,RGR);
  });}
  function rHead(m,tf){return layer("rh"+m+tf,-46,-42,48,36,function(g){
    EL(g,-8,-30,4.5,5,RGR);EL(g,-8,-30,2.4,2.8,RPK);
    EL(g,-14,-22,9,8,"#9a9bb0");EL(g,-14,-31,3.6,4,RGR);
    PG(g,[[-19,-26],[-32,-21],[-31,-17],[-19,-15]],"#9a9bb0");EL(g,-32,-21,2.2,1.9,RPK);
    STK(g,[[-30,-19],[-40,-21]],"#cfcfdc",1.2);STK(g,[[-30,-17],[-39,-16]],"#cfcfdc",1.2);
    g.beginPath();g.arc(-16,-22,5.2,0,Math.PI*2);g.fillStyle="rgba(255,255,255,.22)";g.fill();g.strokeStyle=RGL;g.lineWidth=1.8;g.stroke();
    STK(g,[[-21,-23],[-24,-24]],RGL,1.6);
    if(m==="laugh"){QS(g,-19,-21,-16,-26,-13,-21,OLC,1.8);}
    else{EL(g,-15.5,-22,1.8,2.1,"#14161c");g.fillStyle="#fff";g.fillRect(-16.5,-24,1,1);
      if(m==="smug"){PG(g,[[-20,-26],[-11,-26],[-11,-22.6],[-20,-22.6]],"#9a9bb0");STK(g,[[-20,-22.6],[-11,-22.6]],OLC,1.5);}
      if(m==="grump"){STK(g,[[-21,-28],[-11,-25]],OLC,1.8);}}
    var my=-15;
    if(tf){EL(g,-26,my,2.6,.8+tf,MOUTH);}
    else if(m==="laugh"){g.beginPath();g.moveTo(-31,my-1);g.quadraticCurveTo(-26,my+7,-21,my-1);g.closePath();g.fillStyle=MOUTH;g.fill();g.fillStyle="#fff";g.fillRect(-30,my-1,8,1.4);}
    else if(m==="grump"){QS(g,-29,my+1,-26,my-2,-23,my+1,OLC,1.5);}
    else{QS(g,-29,my,-26,my+2,-23,my-1,OLC,1.4);}
  });}
  function drawRat(x,y,o){
    var t=o.t||0,mood=o.mood||"smug";
    cx.save();cx.beginPath();cx.rect(x-40,-200,100,200+GY);cx.clip();
    var sink=Math.round((1-o.pop)*18),bounce=(o.act==="laugh")?-Math.abs(Math.round(Math.sin(t*14)*3)):0;
    if(o.run)bounce=-Math.abs(Math.round(Math.sin(t*26)*2));
    cx.translate(r2(x),r2(y+sink+bounce));cx.scale(o.run?-.5:.5,.5);
    var hy=o.act==="grump"?2:0;
    D(rBody(),0,0);D(rClip(),0,0);
    D(rHead(mood,o.talk?(Math.floor(t*10)%2?1:2):0),0,hy);
    cx.restore();
  }

  /* emotes: 5x5-ish bitmaps drawn at 2x with an outline */
  var EBM={
    excl:{c:"#ffd23f",r:["##","##","##","##","..","##","##"]},
    ques:{c:"#ffd23f",r:[".###.","#...#","....#","...#.","..#..",".....","..#.."]},
    heart:{c:"#ff7a93",r:[".#.#.","#####","#####",".###.","..#.."]},
    sweat:{c:"#9fe0ff",r:["..#..","..#..",".###.","#####",".###."]},
    anger:{c:"#e8453b",r:["#...#",".#.#.","..#..",".#.#.","#...#"]},
    note:{c:"#c9c4e6",r:["..###","..#..","..#..","##...","##..."]},
    spark:{c:"#fff6a8",r:["..#..","..#..","#####","..#..","..#.."]}
  };
  function drawBM(bm,x,y,s){
    var r=bm.r,i,j;
    for(i=0;i<r.length;i++)for(j=0;j<r[i].length;j++)if(r[i].charAt(j)==="#")P(x+j*s-.5,y+i*s-.5,s+1,s+1,OL);
    for(i=0;i<r.length;i++)for(j=0;j<r[i].length;j++)if(r[i].charAt(j)==="#")P(x+j*s,y+i*s,s,s,bm.c);
  }
  function actorPos(who){
    if(who==="sp")return [SPI.x+12,SPI.y-52];
    if(who==="me")return [HERO.x+6,GY-HERO.z-34];
    return [RAT.x-10,GY-30];
  }
  function emote(who,type){EMS.push({who:who,type:type,t:0});}
  function burst(x,y,n,cols,spd,up){
    for(var i=0;i<n;i++){PS.push({x:x,y:y,vx:(Math.random()-.5)*spd*2,vy:up*(.3+Math.random())*spd-Math.random()*10,g:up<0?-4:60,life:.8+Math.random()*.6,age:0,c:cols[i%cols.length]});}
  }

  /* ================= world: background, stations, scenes ================= */
  var bgC=document.createElement("canvas");bgC.width=WORLDW*2;bgC.height=H_*2;
  var OBS=[],ENDTIER="";
  (function(){
    function brick(x,w,h){OBS.push({x:x,w:w,h:h,t:"b"});}
    function pipe(x,w,h){OBS.push({x:x,w:w,h:h,t:"d"});}
    function trash(x,w,h,t){OBS.push({x:x,w:w,h:h,t:t});}
    function up(x,n){for(var k=0;k<n;k++)brick(x+k*12,12,12*(k+1));}
    function down(x,n){for(var k=0;k<n;k++)brick(x+k*12,12,12*(n-k));}
    var PAT=[
      {len:18,f:function(x){trash(x,18,12,"c");}},
      {len:96,f:function(x){up(x,3);brick(x+36,24,36);down(x+60,3);}},
      {len:30,f:function(x){brick(x,12,12);pipe(x+12,18,24);}},
      {len:36,f:function(x){trash(x,36,12,"g");}},
      {len:48,f:function(x){up(x,2);down(x+24,2);}},
      {len:36,f:function(x){brick(x,12,12);trash(x+12,24,24,"c");}},
      {len:42,f:function(x){brick(x,12,12);pipe(x+12,18,24);brick(x+30,12,12);}}
    ];
    function fill(x,limit,seq){
      for(var k=0;k<seq.length;k++){var p=PAT[seq[k]];if(x+p.len>limit)break;p.f(x);x+=p.len+46+((k*13)%22);}
    }
    fill(430,SX(0)-70,[0,3,4]);
    var seqs=[[0,2,1],[3,5,0,4],[4,6,3],[1,0,5],[2,4,3,0],[6,1,3],[5,3,4,0]];
    for(var i=0;i<7;i++)fill(GX(i)+170,(i<6?SX(i+1):EXITX)-60,seqs[i]);
  })();
  function supportAt(x,z){var s=0,i,o;for(i=0;i<OBS.length;i++){o=OBS[i];if(x+4>o.x&&x-4<o.x+o.w&&o.h<=z+.6&&o.h>s)s=o.h;}return s;}
  var STN=["抽水站","攔污格柵","沉砂池","初級沉澱池","生物處理池","二次沉澱池","消毒與放流"];
  function buildBG(){
    var keep=cx;cx=bgC.getContext("2d");cx.setTransform(2,0,0,2,0,0);
    var BR=["#14282f","#16303a","#12262d","#183440","#13272e"],x,y,r;
    P(0,0,WORLDW,H_,"#0d1c22");
    for(r=0,y=14;y<GY;y+=8,r++){for(x=-8+(r%2)*8;x<WORLDW;x+=16){P(x,y,15,7,BR[(x*7+r*13+(x>>4)*3)%5<0?0:Math.abs((x>>4)*7+r*13)%5]);}}
    for(r=0,y=14;y<GY;y+=8,r++){for(x=-8+(r%2)*8;x<WORLDW;x+=16){if(((x>>4)*5+r*11)%7===0){P(x+2,y+1,5,.5,"rgba(255,255,255,.07)");P(x+9,y+5,3,.5,"rgba(0,0,0,.3)");}P(x,y+6.5,15,.5,"rgba(0,0,0,.25)");}}
    for(x=60;x<WORLDW;x+=96){P(x,14,.5,22+((x*7)%20),"rgba(120,200,220,.25)");P(x-3,14,7,2,"#1a2a30");}
    for(x=100;x<WORLDW;x+=170){P(x,14,5,GY-14,"#1d3a44");P(x+1,14,1,GY-14,"#2f5560");P(x-1,GY-30,7,3,"#2a4a54");P(x-1,40,7,3,"#2a4a54");}
    for(x=70;x<WORLDW;x+=130){cx.globalAlpha=.1;P(x-12,12,26,40,"#ffe9a8");cx.globalAlpha=1;box(x-3,10,7,4,"#f2c14e");P(x-1,13,3,1,"#fff3b0");}
    for(x=150;x<WORLDW;x+=230){P(x,GY-14,14,14,"#0a1519");for(r=0;r<14;r+=3)P(x,GY-14+r,14,.5,"#2a3a40");P(x-1,GY-15,16,1,"#3a4a50");}
    cx.globalAlpha=.5;P(0,14,WORLDW,16,"#000");P(0,30,WORLDW,16,"#000");cx.globalAlpha=1;
    cx.globalAlpha=.3;P(0,14,WORLDW,34,"#000");cx.globalAlpha=1;
    P(0,0,WORLDW,14,"#2a4a54");P(0,11,WORLDW,3,"#3d6874");P(0,0,WORLDW,2,"#1f3840");
    for(x=30;x<WORLDW;x+=120){P(x,0,8,14,"#1f3840");P(x+1,0,2,14,"#2f5560");}
    P(46,6,26,8,"#05090c");for(x=48;x<72;x+=4)P(x,6,1,8,"#1a2a30");
    P(0,GY,EXITX+8,2,"#5b7078");P(0,GY+2,EXITX+8,4,"#3a4a50");
    for(x=0;x<EXITX+8;x+=20)P(x,GY+3,1,3,"#2a373c");
    P(EXITX+8,GY,WORLDW-EXITX-8,5,"#6fb77a");P(EXITX+8,GY+5,WORLDW-EXITX-8,1,"#4c9a5e");
    /* daylight arch */
    var ax=EXITX-8,aw=88;
    P(ax-3,20,aw+6,GY-20,"#3a4a50");
    for(y=23;y<GY;y+=3){P(ax,y,aw,3,mixc("#8fd3f4","#eaf8ff",(y-23)/80));}
    P(ax+60,30,14,14,"#fff3b0");P(ax+58,32,18,10,"#fff3b0");
    for(x=0;x<aw;x++){P(ax+x,GY-18-Math.round(Math.sin(x/14)*5),1,18+Math.round(Math.sin(x/14)*5),"#6fb77a");}
    P(ax+14,GY-30,12,12,"#4c9a5e");P(ax+10,GY-26,20,8,"#4c9a5e");P(ax+19,GY-18,3,12,"#6d4c2f");
    P(ax-3,20,aw+6,3,"#3a4a50");
    cx=keep;
  }
  function tank(x,y,w,h,col){
    cx.globalAlpha=.6;P(x,y,w,h,col||"#2a6a82");cx.globalAlpha=1;
    P(x-3,y,3,h,"#8fb4be");P(x+w,y,3,h,"#8fb4be");P(x-3,y+h,w+6,3,"#8fb4be");
  }
  var PROP=[
    function(x0,t){var k;box(x0+50,GY-34,40,34,"#35505a");P(x0+54,GY-30,32,26,"#243d46");
      var wx=x0+70,wy=GY-17;box(wx-8,wy-8,16,16,"#1e3a44");
      if(Math.floor(t*6)%2){P(wx-6,wy,12,1,"#cfe6ea");P(wx,wy-6,1,12,"#cfe6ea");}else{for(k=-5;k<=5;k++){P(wx+k,wy+k,1,1,"#cfe6ea");P(wx+k,wy-k,1,1,"#cfe6ea");}}
      P(x0+86,GY-70,5,40,"#6f949f");P(x0+86,GY-70,70,5,"#6f949f");
      for(k=0;k<4;k++)P(x0+92+((t*30+k*16)%60),GY-69,3,3,"#9fdcf0");},
    function(x0,t){var k;for(k=0;k<9;k++)P(x0+60+k*7,GY-60,3,60,"#a9c0c7");
      P(x0+56,GY-64,70,4,"#6f949f");P(x0+56,GY-5,70,4,"#6f949f");
      var ry=GY-58+((t*18)%46);P(x0+58,ry,66,3,"#d9a441");for(k=0;k<9;k++)P(x0+60+k*7,ry+3,2,5,"#d9a441");
      P(x0+48,GY-14,8,5,"#e9e9ee");P(x0+50,GY-26,3,7,"#7fc8a9");P(x0+44,GY-8,6,3,"#8a7a58");},
    function(x0,t){var k;tank(x0+40,GY-70,110,70);
      for(k=0;k<12;k++){P(x0+46+(k*9)%98,GY-66+((t*40+k*17)%60),2,2,"#d9b877");}
      P(x0+40,GY-6,110,6,"#c9a665");P(x0+60,GY-8,20,2,"#c9a665");},
    function(x0,t){var k;tank(x0+30,GY-76,130,76);
      for(k=0;k<14;k++){P(x0+36+(k*9)%118,GY-72+((t*14+k*13)%64),1+(k%2),1+(k%2),"#8a7a58");}
      P(x0+30,GY-8,130,8,"#5f5238");P(x0+30,GY-72,130,1,"#d8b44a");
      P(x0+34+((t*14)%90),GY-12,20,3,"#d9a441");},
    function(x0,t){var k;tank(x0+30,GY-76,130,76,"#2d7a6a");
      for(k=0;k<16;k++){var by=GY-4-((t*26+k*19)%70);P(x0+36+(k*13)%118,by,2,2,"#d8f4ff");}
      for(k=0;k<9;k++){P(x0+40+(k*23)%110+Math.round(Math.sin(t*2+k)*2),GY-60+(k*13)%50,4,2,"#7bd88f");}
      P(x0+32,GY-3,126,1,"#a9c0c7");},
    function(x0,t){var k;tank(x0+30,GY-76,130,76);
      cx.globalAlpha=.3;P(x0+31,GY-74,128,28,"#9fe6f6");cx.globalAlpha=1;
      for(k=0;k<10;k++){P(x0+36+(k*13)%118,GY-44+((t*18+k*11)%38),3,2,"#7a6540");}
      P(x0+30,GY-6,130,6,"#6a5a38");},
    function(x0,t){var k;tank(x0+30,GY-60,110,60);
      for(k=0;k<3;k++){var g=.25+.2*Math.sin(t*4+k);cx.globalAlpha=g;P(x0+46+k*30,GY-58,12,52,"#b78cff");cx.globalAlpha=1;P(x0+50+k*30,GY-54,4,46,"#e7d4ff");}
      for(k=0;k<8;k++){var life=(t*.9+k*.31)%1;if(life<.7)P(x0+38+(k*13)%96,GY-50+(k*7)%38,3,3,"#d6594c");}
      P(x0+140,GY-24,70,6,"#6f949f");P(x0+196,GY-30,3,18,"#9fdcf0");P(x0+199,GY-27,3,12,"#9fdcf0");P(x0+202,GY-24,3,6,"#9fdcf0");}
  ];
  function drawObs(o){
    var x=o.x,w=o.w,h=o.h,r,xx,yy,sd=(o.x*7)|0,t=o.t,k;
    if(t==="c"){ /* cardboard box */
      var rows=Math.round(h/12);
      for(r=0;r<rows;r++){
        yy=GY-h+r*12;var bw=w-(r%2?1:0),bx=x+(r%2?1:0);
        box(bx,yy,bw,12,r%2?"#a9783f":"#b98a55");
        P(bx+bw/2-1.5,yy,3,12,"#d9c08a");P(bx+1,yy+3,bw-2,.5,"rgba(0,0,0,.18)");
        P(bx+2,yy+7,4,2,"#e8e2d0");P(bx+3,yy+7.5,2,.5,"#555");
        P(bx+bw-5,yy+2,3,1,"#7a5328");
      }
      P(x+2,GY-h-1,w/2-3,1,"#d6a96c");P(x+w/2+2,GY-h-.5,w/2-3,.5,"#d6a96c");
      var dp=(T*1.2+x*.05)%2;if(dp<1)P(x+w-3,GY-h+2+dp*7,1,1.5,"#7fa04a");
      return;
    }
    if(t==="d"){ /* oil drum */
      box(x,GY-h,w,h,"#2f6f8f");
      P(x+2,GY-h+2,2,h-4,"rgba(255,255,255,.3)");P(x+w-4,GY-h+2,1.5,h-4,"rgba(0,0,0,.3)");
      for(yy=GY-h+4;yy<GY-2;yy+=8)P(x,yy,w,1.5,"#1f4d66");
      box(x+1,GY-h-1,w-2,2,"#5f9fbf");P(x+w/2-2,GY-h+9,4,4,"#e8d44a");P(x+w/2-.5,GY-h+9.5,1,2,"#222");P(x+w/2-.5,GY-h+12,1,.8,"#222");
      P(x+3,GY-h+15,5,3,"#8e4a1d");P(x+w-8,GY-h+3,4,2,"#8e4a1d");
      P(x+w/2,GY-2,3,2,"#4f6b2c");
      return;
    }
    if(t==="g"){ /* heap of garbage bags */
      box(x,GY-h+2,w,h-2,"#1f2a24");
      var n=Math.max(2,Math.round(w/12));
      for(k=0;k<n;k++){
        var bx2=x+k*(w/n),bw2=w/n;
        P(bx2+1,GY-h+2,bw2-2,h-3,k%2?"#2e3d33":"#26332b");
        P(bx2+2,GY-h+3.5,2,4,"rgba(255,255,255,.22)");P(bx2+bw2-3,GY-h+5,1.5,h-8,"rgba(0,0,0,.35)");
        box(bx2+bw2/2-1.5,GY-h-1,3,3,k%2?"#2e3d33":"#26332b");
        P(bx2+bw2/2-2.5,GY-h-1.5,1.5,1.5,"#26332b");P(bx2+bw2/2+1,GY-h-1.5,1.5,1.5,"#26332b");
      }
      P(x+w*.35,GY-4,3,1,"#7a6a3a");P(x+w*.7,GY-6,2,2,"#b24a3a");P(x+w*.15,GY-7,3,1,"#8aa0a8");
      return;
    }
    /* t==="b": pipe stubs sticking out of the sewer wall, stacked per 12 */
    var rw=Math.round(h/12);
    for(r=0;r<rw;r++){
      yy=GY-h+r*12;
      box(x,yy,w,12,"#6d7378");
      P(x,yy,Math.min(3,w),12,"#3f4448");P(x+.5,yy+1,1,10,"#586066");
      P(x+3,yy+1.5,w-6,2,"rgba(255,255,255,.28)");P(x+3,yy+8.5,w-6,2,"rgba(0,0,0,.25)");
      for(xx=x+12;xx<x+w-4;xx+=12)P(xx,yy,2,12,"#4a5156");
      box(x+w-3,yy-(r===0?1:0),3,12+(r===0?1:0),"#868c91");
      P(x+w-2,yy+2,1,1,"#2b3033");P(x+w-2,yy+9,1,1,"#2b3033");
      if(((sd+r*5)%3)===0)P(x+4,yy+5,3,2,"#a85a24");
      P(x+3,yy+11,w-6,1,"#4f6b2c");
    }
    P(x+3,GY-h-.5,w-6,.5,"rgba(200,255,160,.35)");
    var dl=(T*1.3+x*.05)%1.8;if(dl<1)P(x+w-1.5,GY-h+12+dl*9,1,1.5,"#7fa04a");
  }
  function waterCol(){return mixc("#3b9ac9","#5e5232",pol()/100);}
  function drawWater(){
    var x0=Math.round(CAM.x),xs=EXITX+8,wl=Math.max(0,Math.min(W,xs-x0)),k,r,xx;
    P(x0,GY+6,wl,H_-GY-6,waterCol());P(x0+wl,GY+6,W-wl,H_-GY-6,"#5cb3e0");
    cx.globalAlpha=.25;
    for(r=0;GY+9+r*8<H_-1;r++)for(xx=-8;xx<W+8;xx+=8){P(x0+xx+((T*(8+(r%4)*4)+r*3)%8)+(r>>2)*3,GY+9+r*8,4,1,"#fff");}
    cx.globalAlpha=1;
    /* floating trash drifting with the current, only in the sewer before the exit */
    var dr=T*5,ks=Math.floor((x0-dr)/46)-1,ke=Math.ceil((x0+W-dr)/46)+1,depth=H_-GY-16;
    for(k=ks;k<=ke;k++){
      var ak=Math.abs(k);if((ak*7)%5<2)continue;
      var tx=Math.round(k*46+(ak*37)%24+dr),ty=GY+9+(ak*13)%depth+Math.round(Math.sin(T*2+ak)*1);
      if(tx>xs-12)continue;
      var ty2=ak%4;
      if(ty2===0){box(tx,ty,7,3,"#a9d8e6");P(tx+7,ty+1,2,1,"#3a7fd0");}
      else if(ty2===1){box(tx,ty,6,4,"#e8e6dc");P(tx+1,ty-1,1,1,"#e8e6dc");P(tx+4,ty-1,1,1,"#e8e6dc");}
      else if(ty2===2){box(tx,ty,5,3,"#c0453b");P(tx+1,ty+1,3,1,"#e6e6e6");}
      else{box(tx,ty,8,3,"#f4f1de");P(tx+1,ty+1,6,1,"#cdbf9e");}
    }
    P(x0,GY+6,W,1,"rgba(255,255,255,.35)");
    if(ENDTIER){var nf=ENDTIER==="A"?3:(ENDTIER==="B"?2:0);for(k=0;k<nf;k++){var fx=EXITX+40+k*34+Math.round(Math.sin(T*.8+k)*8),fy=GY+16+k*7;P(fx,fy,6,3,"#f6b26b");P(fx+6,fy-1,2,5,"#f6b26b");P(fx+1,fy,1,1,OL);}}
  }
  function drawWorld(){
    var cxr=Math.round(CAM.x),i,k,t=T;
    cx.save();cx.translate(-cxr,0);
    cx.drawImage(bgC,cxr*2,0,W*2,H_*2,cxr,0,W,H_);
    if(cxr<220){cx.globalAlpha=.09;for(k=14;k<GY;k+=2)P(46-(k-14)*.15,k,26+(k-14)*.4,2,"#fff3c2");cx.globalAlpha=1;}
    for(i=0;i<7;i++){var x0=SX(i);if(x0+240>cxr&&x0<cxr+W)PROP[i](x0,t);}
    for(k=0;k<OBS.length;k++){if(OBS[k].x+OBS[k].w>cxr&&OBS[k].x<cxr+W)drawObs(OBS[k]);}
    var sp=spiritArgs();
    if(RAT.show){P(RAT.x-8,GY,18,1,"rgba(0,0,0,.35)");drawRat(RAT.x,GY,{run:RAT.run,t:t,pop:RAT.pop,mood:A.rat.mood,act:A.rat.act,talk:A.rat.talk});}
    if(SPI.y<GY+20&&!(MODE==="evo"&&EVO)){drawSpirit(SPI.x,SPI.y,sp);}
    var sup0=supportAt(HERO.x,HERO.z),sh=Math.max(4,10-Math.round((HERO.z-sup0)/3));P(HERO.x-sh/2,GY-sup0,sh,1,"rgba(0,0,0,.4)");
    drawHero(HERO.x,GY,{t:t,face:HERO.face,mood:A.me.mood,act:A.me.act,talk:A.me.talk,walk:HERO.walk,z:HERO.z,air:HERO.air,vz:HERO.vz,jt:HERO.jt||0,land:HERO.land||0});
    drawWater();
    drawParts();drawEmotes();
    if(MODE==="roam"&&idle>2.5){var bx=HERO.x+18+Math.round(Math.abs(Math.sin(T*4))*3);for(k=0;k<5;k++)P(bx+(k<3?k:4-k),GY-36+k*2,1+(k<3?k:4-k)*0,2,"#ffd23f");P(bx,GY-37,1,1,OL);}
    cx.restore();
  }
  function spiritArgs(){return {p:pol(),mood:A.sp.mood,act:A.sp.act,talk:A.sp.talk,t:T,pure:SPI.pure||0};}

  /* ---- particles + emotes ---- */
  function updParts(dt){
    var i,p;for(i=PS.length-1;i>=0;i--){p=PS[i];p.age+=dt;if(p.age>p.life){PS.splice(i,1);continue;}p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;}
    for(i=EMS.length-1;i>=0;i--){EMS[i].t+=dt;if(EMS[i].t>1.5)EMS.splice(i,1);}
  }
  function drawParts(){var i,p;for(i=0;i<PS.length;i++){p=PS[i];cx.globalAlpha=Math.max(0,1-p.age/p.life);P(p.x,p.y,1.5,1.5,p.c);}cx.globalAlpha=1;}
  function drawEmotes(){
    for(var i=0;i<EMS.length;i++){
      var e=EMS[i],b=EBM[e.type],pos=e.pos||actorPos(e.who);if(!b)continue;
      var s=e.t<.15?1:2,w=b.r[0].length*s;
      cx.globalAlpha=e.t>1.2?Math.max(0,(1.5-e.t)/.3):1;
      drawBM(b,Math.round(pos[0]-w/2),Math.round(pos[1]-Math.min(e.t,.5)*10),s);
    }
    cx.globalAlpha=1;
  }

  /* ---- intro scenes ---- */
  var INTRO={t:0,f:{}};
  var FH=[26,40,22,46,30,36,24,42,34,28,40,32];
  function drawCity(t){
    var k,r,c;
    for(k=0;k<26;k++)P(0,k*4,W,4,mixc("#2a2f55","#f2a65a",Math.min(1,k/24)));
    P(174,56,22,26,"#ffd9a0");P(170,60,30,18,"#ffd9a0");
    for(k=0;k<12;k++){var bx=((k*34-t*8)%408);if(bx<0)bx+=408;bx-=40;P(bx,100-FH[k],28,FH[k],"#5a5688");}
    for(k=0;k<9;k++){var nx=((k*52-t*20)%468);if(nx<0)nx+=468;nx-=60;var nh=34+((k*37)%40);P(nx,100-nh,42,nh,"#33355c");
      for(r=0;r<Math.floor((nh-8)/10);r++)for(c=0;c<3;c++)if((k*7+r*3+c*5)%4)P(nx+6+c*12,100-nh+6+r*10,6,5,"#ffd98a");}
    P(0,100,W,44,"#2b2c45");P(0,100,W,4,"#4a4c6e");
    for(k=0;k<8;k++)P(k*40+6,136,22,2,"#6d6f93");
    [40,230].forEach(function(lx){P(lx,70,2,32,"#20213a");P(lx-1,68,4,3,"#ffe9a8");cx.globalAlpha=.25+.1*Math.sin(t*20);P(lx-8,64,18,12,"#ffe9a8");cx.globalAlpha=1;});
    P(158,119,26,6,"#05060a");P(157,118,28,1,"#6b6e82");P(157,125,28,1,"#6b6e82");P(188,122,14,4,"#6b6e82");
    P(206,112,10,12,"#f08a3c");P(208,116,6,2,"#fff");
    var sink=t>3?Math.round((t-3)*44):0;
    cx.save();cx.beginPath();cx.rect(0,0,W,124);cx.clip();
    drawHero(HERO.x,122+sink,{t:T,face:1,mood:A.me.mood,act:A.me.act,talk:false,walk:t<3,z:0,phone:t<2.2});
    cx.restore();
    drawEmotes();
  }
  function drawFall(t){
    var k,y;P(0,0,W,H_,"#070d12");
    for(y=0;y<H_;y+=8){P(0,y,44,1,"#0a161b");P(212,y,44,1,"#0a161b");}
    P(0,0,44,H_,"rgba(16,34,42,.6)");P(212,0,44,H_,"rgba(16,34,42,.6)");
    for(k=0;k<16;k++){cx.globalAlpha=.5;P(50+(k*37)%156,H_-((t*220+k*31)%(H_+50)),1,12,"#9fb6bd");}cx.globalAlpha=1;
    var f=Math.min(t,2.2)/2.2,hy=70+f*f*24+(t>2.2?(t-2.2)*55:0);
    cx.save();cx.beginPath();cx.rect(0,0,W,119);cx.clip();
    cx.translate(128,hy);cx.rotate(Math.sin(t*5)*.3*(t>2.2?Math.max(0,1-(t-2.2)*2):1));cx.scale(2,2);
    drawHero(0,12,{t:T,face:1,mood:"shock",act:"flail",talk:false,walk:false,z:0});
    cx.restore();
    var wc=waterCol(),wl=mixc("#9fdcf0","#bdb48a",pol()/100);
    P(0,118,W,H_-118,wc);P(0,118,W,1,"rgba(255,255,255,.35)");
    cx.globalAlpha=.3;for(k=0;k<16;k++)P(k*16+((T*20)%16)-8,122+(k%2)*3,6,1,"#fff");cx.globalAlpha=1;
    if(t>2.2){
      var u=t-2.2,ru=Math.min(1,u/.9);
      cx.globalAlpha=Math.max(0,1-ru*.8);for(k=0;k<3;k++){var w=12+ru*(30+k*22);P(128-w,119+k*2,w*2,1,wl);}cx.globalAlpha=1;
      if(u<1.4){
        var cols=["#ffffff",wl,wc,wl];
        for(k=0;k<56;k++){
          var vx=(k/55-.5)*2*(40+(k*13%34)),vy=-(70+(k*29)%80),px=128+vx*u,py=118+vy*u+170*u*u;
          if(py<=119){cx.globalAlpha=Math.min(1,(1.4-u)*1.4);P(px,py,k%3?2:3,k%3?2:3,cols[k%4]);}
        }
        cx.globalAlpha=Math.max(0,1-u*2.2);
        P(125,118-u*50,6,Math.min(24,u*60),wl);P(122,118-u*34,3,Math.min(16,u*44),wc);P(131,118-u*34,3,Math.min(16,u*44),wc);
        cx.globalAlpha=1;
      }
    }
  }
  var signEls=[];
  function buildSigns(){
    var i,h="";for(i=0;i<7;i++)h+='<span class="sign" data-x="'+(SX(i)+95)+'">'+(i+1)+' '+STN[i]+'</span>';
    h+='<span class="sign exit" data-x="'+(EXITX+35)+'">出口・河川</span>';
    signsEl.innerHTML=h;signEls=[].slice.call(signsEl.children);
  }
  function updSigns(){
    var vis=MODE!=="intro"&&MODE!=="evo";
    signEls.forEach(function(el){
      var x=+el.getAttribute("data-x")-CAM.x,on=vis&&x>-30&&x<W+30;
      if(on){el.style.left=(x/W*100).toFixed(2)+"%";}
      if(el._on!==on){el.style.display=on?"":"none";el._on=on;}
    });
  }
  function render(){
    cx.setTransform(2,0,0,2,0,0);cx.imageSmoothingEnabled=false;
    if(MODE==="intro"){cx.save();cx.scale(1.5,1.5);if(INTRO.t<3.6)drawCity(INTRO.t);else drawFall(INTRO.t-3.6);cx.restore();}
    else drawWorld();
    /* cut-scenes were drawn for a 256x144 view: scale them up to the larger one */
    if(MODE==="evo"&&EVO){cx.save();cx.scale(1.5,1.5);drawEvo();cx.restore();}
    updSigns();
  }

  var ST=[
    {name:"抽水站",short:"管線",title:"下水道與抽水站",
     lines:["這裡是下水道。你家的洗澡水、廚房水、馬桶水，都會流進街道下方的汙水管，順著坡度往處理廠的方向流。","可是地勢低的地方，水自己流不過去。這時候就要靠「抽水站」，用馬達把汙水抽高，再送往處理廠。","還有一件事：汙水管只收汙水，雨水走的是另一套雨水溝。要是家裡的髒水沒有接上汙水管，就會偷偷流進雨水溝，直接排進河裡，完全沒經過處理。"],
     fx:[{sp:["","point"]},{sp:["","talk"],me:["neutral","nod"]},{sp:["sad","talk"],me:["worry",""]}],
     note:["汙水順著汙水管往處理廠流","低處的水要靠「抽水站」抽高","髒水沒接上汙水管，會從雨水溝直接流進河川"],
     rat:"吱！這條路是我的地盤，想過去，先答對我的題目！",
     q:{ask:"地勢低、汙水自己流不過去的時候，要靠什麼把汙水送往處理廠？",ok:"抽水站",bad:["攔污格柵","消毒池"],hint:"水流不動的時候，需要有東西把水「抬高」。",exp:"抽水站用馬達把汙水抽高，送往處理廠。"}},
    {name:"攔污格柵",short:"格柵",title:"攔污格柵",
     lines:["第一關到了！這是處理廠的入口，叫「攔污格柵」，像一把超大的梳子。","它的任務是攔下大塊的垃圾，像是塑膠袋、寶特瓶、濕紙巾和樹枝。你看，我身上纏的這些，就是被它攔下來的同類。","這些東西如果跑進後面的設備，會纏住、卡住機器，所以撈起來的垃圾會被清走，另外處理。"],
     fx:[{sp:["happy","cheer"],me:["happy",""]},{sp:["sad","point"]},{sp:["","talk"]}],
     note:["攔污格柵像大梳子，攔下大塊垃圾","塑膠袋、瓶子、濕紙巾都會被擋下","避免垃圾卡住後面的機器"],
     rat:"吱吱～你們居然撐到這裡了？再來一題！",
     q:{ask:"攔污格柵主要攔下的是什麼？",ok:"塑膠袋、濕紙巾等大塊垃圾",bad:["溶在水裡的有機物","水裡的細菌"],hint:"格柵像一把梳子，縫隙很寬，只攔得住看得見的大東西。",exp:"格柵的縫隙很大，只能攔下大塊垃圾；溶在水裡的東西會直接穿過去。"}},
    {name:"沉砂池",short:"沉砂",title:"沉砂池",
     lines:["接下來是「沉砂池」。這裡的水流會慢下來。","砂子和小石頭比水重，水流一慢，它們就會沉到池底。","把砂挑出來，才不會磨壞後面的泵浦和管線。"],
     fx:[{sp:["","point"]},{sp:["","talk"],me:["neutral","nod"]},{sp:["happy","talk"]}],
     note:["沉砂池讓水流變慢","砂石比水重，會沉到池底","保護後面的泵浦與管線不被磨損"],
     rat:"吱！我可是下水道裡最有學問的老鼠，這題你們答得出來嗎？",
     q:{ask:"沉砂池為什麼要讓水流變慢？",ok:"讓比較重的砂石沉到池底",bad:["讓微生物睡著","把水加熱殺菌"],hint:"比水重的東西，在水變慢的時候會怎麼樣？",exp:"水流變慢，重的砂石就會沉到池底。"}},
    {name:"初級沉澱池",short:"初沉",title:"初級沉澱池",
     lines:["再來是「初級沉澱池」，這裡的水幾乎是靜止的。","比砂輕的小顆粒，會慢慢沉下去，變成池底的汙泥，再用刮泥機刮走。浮在水面的油脂，也會被撇掉。","不過，溶在水裡的髒東西，是沉不下來的。那要交給下一站。"],
     fx:[{sp:["","point"]},{sp:["","talk"]},{sp:["meh","talk"],me:["worry",""]}],
     note:["初級沉澱池：水幾乎靜止","細小顆粒慢慢沉成汙泥，油脂浮在水面被撇掉","溶在水裡的髒東西沉不下來"],
     rat:"吱，前面有點難走，先考考你有沒有認真聽。",
     q:{ask:"沉砂池和初級沉澱池，都是利用什麼原理把髒東西拿掉？",ok:"重力：比水重的東西會往下沉",bad:["磁力：把髒東西吸走","紫外線：把髒東西照掉"],hint:"兩個池子都是讓水慢下來，然後呢？",exp:"兩個池子都靠重力，讓固體慢慢沉到池底。"}},
    {name:"生物處理池",short:"生物池",title:"生物處理池",
     lines:["這是最重要的一站：「生物處理池」。池子裡住著數不清的微生物，大家叫它們「活性汙泥」。","溶在水裡的有機物，是微生物最愛的食物。它們吃掉有機物，水就變乾淨、不那麼臭了。","而且池底會一直打進空氣，這叫「曝氣」，讓微生物有足夠的氧氣可以呼吸。"],
     fx:[{sp:["happy","point"],me:["happy",""]},{sp:["happy","talk"],me:["neutral","nod"]},{sp:["","point"]}],
     note:["生物處理池住著微生物（活性汙泥）","微生物吃掉溶在水裡的有機物","池底打入空氣（曝氣），提供氧氣"],
     rat:"吱吱吱！這題是重點，要看清楚喔。",
     q:{ask:"生物處理池為什麼要一直打進空氣？",ok:"讓微生物有氧氣，才能分解有機物",bad:["把砂石吹到池邊","把水吹乾"],hint:"微生物也要呼吸，才有力氣吃東西。",exp:"曝氣提供氧氣，微生物才有力氣分解有機物。"}},
    {name:"二次沉澱池",short:"二沉",title:"二次沉澱池",
     lines:["微生物吃飽以後，會黏成一團一團的泥團。","「二次沉澱池」就是讓這些泥團沉到池底，水面上就變成清澈的水了。","沉下去的泥，一部分會送回生物池，讓微生物繼續工作；多出來的就送去脫水處理。"],
     fx:[{sp:["","talk"]},{sp:["happy","point"]},{sp:["","talk"],me:["neutral","nod"]}],
     note:["微生物吃飽後黏成泥團","二次沉澱池讓泥團沉下，上層變清","部分汙泥回流生物池，其餘脫水處理"],
     rat:"吱！快到終點了，別大意。",
     q:{ask:"生物處理池裡的微生物，是靠吃什麼來幫水變乾淨？",ok:"溶在水裡的有機物",bad:["砂石","塑膠袋"],hint:"想想蒼瀾剛剛說過的：微生物最愛的食物。",exp:"微生物吃掉溶在水裡的有機物，水才會變乾淨。"}},
    {name:"消毒與放流",short:"消毒",title:"消毒與放流",
     lines:["最後一站：消毒池！水看起來清了，但裡面可能還有看不見的病原菌。","所以要用氯，或是紫外線（UV）把它們殺掉。","處理好的水叫「放流水」，要符合法規標準，才可以排進河川。出口就在前面了！"],
     fx:[{sp:["happy","point"]},{sp:["","talk"]},{sp:["cheer","cheer"],me:["happy","cheer"]}],
     note:["消毒：用氯或紫外線殺死病原菌","處理好的水叫「放流水」","放流水要符合法規標準才能排入河川"],
     rat:"吱……最後一題。答對，就放你們出去。",
     q:{ask:"下面哪一個，是處理廠正確的順序？",ok:"格柵 → 沉砂池 → 初級沉澱池 → 生物處理池 → 二次沉澱池 → 消毒",bad:["格柵 → 生物處理池 → 沉砂池 → 初級沉澱池 → 消毒 → 二次沉澱池","沉砂池 → 格柵 → 初級沉澱池 → 二次沉澱池 → 生物處理池 → 消毒"],hint:"先拿大垃圾，再拿砂，再沉小顆粒，然後交給微生物，再沉泥團，最後殺菌。",exp:"先拿大的、再拿重的、再沉小的，微生物處理後再沉澱，最後消毒。"}}
  ];
  var MEET=[
    {w:"sp",t:"咳、咳咳……有人掉下來了嗎？",fx:{sp:["cry","talk"],me:["shock",""]}},
    {w:"me",t:"（那是……一位精靈？她拿著法杖，頭上還戴著水晶……）",fx:{sp:["cry",""],me:["shock","talk"]}},
    {w:"sp",t:"別怕，我叫蒼瀾，是山中溪流的水精靈。我的長髮、斗篷，還有這根法杖，原本都像溪水一樣清亮。",fx:{sp:["meh","talk"],me:["neutral","nod"]}},
    {w:"sp",t:"後來我順著水流來到城市，跟著洗碗水、洗澡水、馬桶水一起被沖進這條下水道。你看，現在法杖上纏滿了垃圾，身上還滴著髒水。額頭的水晶，也暗得不會發光了。",fx:{sp:["sad","talk"],me:["worry",""]}},
    {w:"me",t:"要怎麼樣你才能出去？",fx:{sp:["sad",""],me:["worry","talk"]}},
    {w:"sp",t:"水只有一路跟著管線走，經過每一個淨化的步驟，變回乾淨的水，才能回到河川。我一個人走不到終點……你願意陪我嗎？",fx:{sp:["sad","point"],me:["worry",""]}},
    {w:"me",t:"好！我陪你走！",fx:{sp:["happy",""],me:["happy","cheer"]}},
    {w:"sp",t:"太好了！每到一站，我會告訴你這裡在哪裡、會發生什麼事。不過這條路上住著一群愛考人的老鼠，他們會出題考我剛剛講過的內容。",fx:{sp:["happy","talk"],me:["happy","nod"]}},
    {w:"sp",t:"答對了，老鼠就會讓路；答錯了，我身上的髒汙就會變多一點點……所以要專心聽喔！我們出發吧！",fx:{sp:["cheer","cheer"],me:["happy","cheer"]}}
  ];
  var ENDLINES={
A:[{w:"sp",t:"出口！我看見光了——是河川！",fx:{sp:["cheer","cheer"],me:["happy","cheer"]}},{w:"sp",t:"你看，我的法杖又像溪水一樣清亮了，額頭的水晶也亮起來了！謝謝你，一路上都專心聽我說。",fx:{sp:["happy","talk"],me:["happy","nod"]}},{w:"me",t:"不客氣！你也要好好回到河裡去。",fx:{sp:["happy",""],me:["happy","talk"]}},{w:"sp",t:"嗯！我會告訴河裡的朋友，是你陪我走完全程的。",fx:{sp:["cheer","cheer"],me:["happy","cheer"]}}],
B:[{w:"sp",t:"出口！我們到了……是河川！",fx:{sp:["happy","cheer"],me:["happy",""]}},{w:"sp",t:"我變乾淨了很多，只是還有一點點混濁，那是之前答錯留下的髒汙。",fx:{sp:["meh","talk"]}},{w:"sp",t:"沒關係，河川會慢慢幫我稀釋、分解。不過下次，我想要乾乾淨淨地回家。",fx:{sp:["happy","talk"],me:["happy","nod"]}}],
C:[{w:"sp",t:"咳咳……我們到出口了。可是，我身上還是濁濁的，水晶也沒有亮。",fx:{sp:["sad","talk"],me:["worry",""]}},{w:"sp",t:"水沒有淨化完全就排進河裡，魚和水草會很不舒服。",fx:{sp:["cry","talk"],me:["worry",""]}},{w:"sp",t:"我們再走一次吧，這次你要仔細聽喔。",fx:{sp:["meh","point"],me:["neutral","nod"]}}]
  };
  function impact(text,cls,x,y){
    stageEl.insertAdjacentHTML("beforeend",'<div class="impact '+cls+'" style="left:'+x+'%;top:'+y+'%">'+text+'</div>');
    later(function(){var e=stageEl.querySelector(".impact");if(e)e.remove();},1200);
  }
  function flashShake(){
    stageEl.insertAdjacentHTML("beforeend",'<div class="flash"></div>');stageEl.classList.remove("shake");void stageEl.offsetWidth;stageEl.classList.add("shake");
    later(function(){var f=stageEl.querySelector(".flash");if(f)f.remove();stageEl.classList.remove("shake");},520);
  }
  function splitS(t){
    var out=[],cur="",i,ch;
    for(i=0;i<t.length;i++){
      ch=t.charAt(i);cur+=ch;
      if("。！？".indexOf(ch)>=0){while(i+1<t.length&&"」）』".indexOf(t.charAt(i+1))>=0){i++;cur+=t.charAt(i);}out.push(cur);cur="";}
    }
    if(cur)out.push(cur);
    var res=[];
    out.forEach(function(s){
      if(s.length<=38){res.push(s);return;}
      var cs=[],j;for(j=0;j<s.length;j++){if(s.charAt(j)==="，"&&j>8&&j<s.length-8)cs.push(j);}
      if(!cs.length){res.push(s);return;}
      var half=s.length/2,best=cs[0];cs.forEach(function(c){if(Math.abs(c-half)<Math.abs(best-half))best=c;});
      res.push(s.slice(0,best+1));res.push(s.slice(best+1));
    });
    return res;
  }
  var MQP=window.matchMedia("(max-width:600px)");
  function Speech(who,text,box,onDone,delay,onSent){
    var self=this,ss=splitS(text),si=-1,txt="",ci=0,timer=null,typedEl=null,prefix="";
    self.state="wait";
    box.innerHTML='<span class="s"><span class="ghost">'+esc(text)+'</span><span class="typed" aria-hidden="true"></span></span>';
    typedEl=box.querySelector(".typed");
    function setTalk(on){if(who!=="narr")talk(who,on);}
    function follow(){
      if(!MQP.matches||!box.classList||!box.classList.contains("speech"))return;
      var lh=parseFloat(getComputedStyle(box).lineHeight)||28,rg=document.createRange();rg.selectNodeContents(typedEl);
      box.scrollTop=Math.max(0,Math.round(rg.getBoundingClientRect().height/lh)-1)*lh;
    }
    function begin(){
      if(self.state==="stopped")return;
      si++;
      if(si>=ss.length){self.state="done";setTalk(false);if(onDone)onDone();return;}
      if(si>0)prefix+=ss[si-1];
      txt=ss[si];ci=0;self.state="typing";
      setTalk(true);if(onSent)onSent(si);
      if(rm){typedEl.textContent=prefix+txt;ci=txt.length;follow();endSentence(false);}else{tick();}
    }
    function tick(){
      if(self.state!=="typing")return;
      ci++;typedEl.textContent=prefix+txt.slice(0,ci);follow();
      var ch=txt.charAt(ci-1);
      if(ci%2===0&&"，。！？、…（）「」：".indexOf(ch)<0)blip(who);
      if(ci>=txt.length){endSentence(false);return;}
      timer=setTimeout(tick,"，、：".indexOf(ch)>=0?170:(ch==="…"?90:42));
    }
    function endSentence(fast){
      self.state="pause";setTalk(false);
      timer=setTimeout(begin,si>=ss.length-1?0:(fast?100:(rm?200:380)));
    }
    self.skip=function(){
      if(self.state==="wait"){clearTimeout(timer);begin();}
      else if(self.state==="typing"){clearTimeout(timer);typedEl.textContent=prefix+txt;ci=txt.length;follow();endSentence(true);}
      else if(self.state==="pause"){clearTimeout(timer);begin();}
    };
    self.stop=function(){clearTimeout(timer);self.state="stopped";setTalk(false);};
    self.isDone=function(){return self.state==="done";};
    timer=setTimeout(begin,rm?0:(delay||0));
  }
  function runLines(lines,i,kicker,done,lastBtn,delay){
    if(i>=lines.length){done();return;}
    var l=lines[i],last=i===lines.length-1;
    say({who:l.w,text:l.t,kicker:kicker,fx:l.fx,delay:i===0?delay:0,btn:(last&&lastBtn)?lastBtn:"繼續 ▶",skip:last?null:function(){stopSpeech();done();},next:function(){runLines(lines,i+1,kicker,done,lastBtn);}});
  }
  function narrate(t,skip){
    stopSpeech();
    panelEl.className="panel";
    dock(true);panelEl.innerHTML='<div class="kicker mono">序章</div><p class="speech narr" id="speech"></p><div class="acts"><button class="btn ghost" id="skip" type="button">略過動畫</button></div>';
    SPE=new Speech("narr",t,document.getElementById("speech"),null,0);
    document.getElementById("skip").onclick=skip;
  }
  var shown=80;
  function buildTrack(){document.getElementById("track").innerHTML=ST.map(function(s,i){return '<li><span class="n">'+(i+1)+'</span><span>'+s.short+'</span></li>';}).join("");}
  function setTrack(cur){var lis=document.querySelectorAll("#track li"),i;for(i=0;i<lis.length;i++){lis[i].classList.toggle("done",i<cur);lis[i].classList.toggle("cur",i===cur);}}
  function animNum(to){
    var el=document.getElementById("hud-num"),from=shown,t0=null;shown=to;
    if(rm||from===to){el.textContent=to+"%";return;}
    function f(ts){if(t0===null)t0=ts;var k=Math.min(1,(ts-t0)/700);el.textContent=Math.round(from+(to-from)*k)+"%";if(k<1)requestAnimationFrame(f);}
    requestAnimationFrame(f);
  }
  function showDelta(d){
    if(!d)return;var el=document.getElementById("hud-delta");
    el.className="delta "+(d>0?"up":"down");el.textContent=(d>0?"+":"−")+Math.abs(d)+"%";
    void el.offsetWidth;el.classList.add("show");
  }
  function updateNotes(){
    if(!G.notes.length){notesEl.hidden=true;return;}
    notesEl.hidden=false;
    document.getElementById("notes-sum").textContent="蒼瀾的筆記（"+G.notes.length+"）";
    document.getElementById("notes-body").innerHTML=G.notes.map(function(i){
      return '<div><h4>第 '+(i+1)+' 站・'+ST[i].title+'</h4><ul>'+ST[i].note.map(function(n){return '<li>'+esc(n)+'</li>';}).join("")+'</ul></div>';
    }).join("");
  }

  /* ================= actors ================= */
  function setAct(who,name,dur){var s=A[who];if(!s)return;s.act=name;s.until=dur?T+dur:(name==="nod"?T+.9:(name==="flinch"?T+.5:0));}
  function cast(who,mood,a){var s=A[who];if(!s)return;if(mood)s.mood=mood;if(a!==null&&a!==undefined)setAct(who,a);}
  function act(who,name){setAct(who,name);}
  function talk(who,on){if(A[who])A[who].talk=!!on;}
  var DEFMOOD={sp:function(){return moodOf(pol());},me:function(){return "neutral";},rat:function(){return "smug";}};
  function resetCast(){["sp","me","rat"].forEach(function(w){cast(w,DEFMOOD[w](),"");talk(w,false);});}
  function applyFx(who,fx){
    resetCast();var k;
    if(fx){for(k in fx){cast(k,fx[k][0]||DEFMOOD[k](),fx[k][1]||"");}}
    if(who!=="narr"&&A[who]&&!A[who].act)cast(who,null,"talk");
  }

  /* ================= speech panel ================= */
  function tailPct(who){var wx=who==="sp"?SPI.x:(who==="me"?HERO.x:RAT.x);return Math.max(8,Math.min(92,(wx-CAM.x)/W*100));}
  function setTailY(who){
    var st=stageEl.getBoundingClientRect(),pn=panelEl.getBoundingClientRect();
    var y=who==="sp"?SPI.y-36:(who==="me"?GY-HERO.z-30:GY-20);
    panelEl.style.setProperty("--tail-y",Math.max(30,Math.round(st.top+3+(y/H_)*(st.height-6)-pn.top))+"px");
  }
  function say(o){
    stopSpeech();
    var tail=o.who==="narr"?undefined:tailPct(o.who);
    panelEl.className="panel"+(tail!==undefined?" tail":"");dock(true);
    if(tail!==undefined){panelEl.style.setProperty("--tail",tail+"%");setTailY(o.who);}
    panelEl.innerHTML='<div class="kicker mono">'+esc(o.kicker||"")+'</div><span class="tag t-'+o.who+'">'+NAMES[o.who]+'</span>'+
      '<p class="speech'+(o.who==="narr"?" narr":"")+'" id="speech"></p>'+
      '<div class="acts"><button class="btn primary" id="next" type="button">加快 ⏩</button>'+(o.skip?'<button class="btn ghost" id="skipd" type="button">略過對話</button>':'')+(o.extra||"")+'</div>';
    applyFx(o.who,o.fx);
    var nb=document.getElementById("next"),sp=document.getElementById("speech");
    SPE=new Speech(o.who,o.text,sp,function(){nb.textContent=o.btn||"繼續 ▶";act(o.who,"");},o.delay,function(i){if(o.who!=="me"&&i%2===0)act("me","nod");});
    var go=function(){if(SPE&&!SPE.isDone()){SPE.skip();}else if(o.next){o.next();}};
    nb.onclick=go;sp.onclick=go;NEXTFN=go;
    var sb=document.getElementById("skipd");if(sb)sb.onclick=function(){o.skip();};
  }

  /* ================= HUD ================= */
  function drawHUDFace(p){
    var hc=document.getElementById("hf"),keep=cx;cx=hc.getContext("2d");cx.setTransform(2,0,0,2,0,0);cx.imageSmoothingEnabled=false;
    P(0,0,36,36,"#12262d");drawSpirit(18,36,{p:p,mood:moodOf(p),act:"",talk:false,t:0,still:true});cx=keep;
  }
  function updateHUD(){var p=pol();setPol();document.getElementById("hud-bar").style.width=p+"%";drawHUDFace(p);animNum(p);}

  /* ================= flow ================= */
  function newG(){G={done:0,pen:0,wrong:0,missed:[],notes:[],i:0,asking:false,opts:[],expl:false};}
  /* dialogue, narration and roaming hints sit over the water strip of the stage; title, quiz and result stay outside */
  function dock(on){
    var inS=panelEl.parentNode===stageEl;
    if(on!==inS){if(on)stageEl.appendChild(panelEl);else appEl.insertBefore(panelEl,padEl);fitStage();}
    panelEl.classList.toggle("onwater",on);
  }
  function plainPanel(){panelEl.className="panel";panelEl.style.removeProperty("--tail");dock(MODE!=="title"&&MODE!=="result");}
  function placeWorld(hx,sx){
    HERO.x=hx;HERO.z=0;HERO.vz=0;HERO.face=1;HERO.walk=false;SPI.x=sx;SPI.y=GY-6;SPI.em=1;SPI.leap=null;SPI.fixed=true;SPI.pure=0;
    RAT.show=false;RAT.run=false;RAT.pop=0;RAT.target=0;PS=[];EMS=[];CAM.x=0;ENDTIER="";idle=0;
  }
  function card(n,name){
    stageEl.insertAdjacentHTML("beforeend",'<div class="tcard"><span class="mono">STATION 0'+n+'</span><b>'+esc(name)+'</b></div>');
    later(function(){var c=stageEl.querySelector(".tcard");if(c)c.remove();},2100);
  }
  function showTitle(){
    clearTimers();newG();setPol();hudEl.hidden=true;notesEl.hidden=true;setMode("title");
    placeWorld(114,176);RAT.show=true;RAT.run=false;RAT.x=254;RAT.pop=1;RAT.target=1;
    resetCast();cast("me","worry","");cast("sp","sad","");
    var best=null;try{best=localStorage.getItem(KEY);}catch(e){}
    plainPanel();
    panelEl.innerHTML='<div class="kicker mono">互動教學・河川汙染</div><h1 class="title-h title-one">蒼瀾的淨水之旅</h1>'+
      '<p class="lead">你不小心掉進了下水道，遇見一位被汙染困住的水精靈。用方向鍵（手機用按鈕）帶著主角走過汙水處理廠的每一站，答對老鼠的問題，帶她回到河川。</p>'+
      '<div class="acts"><button class="btn primary" id="go" type="button">開始冒險 ▶</button>'+(best!==null?'<span class="best">最低汙染紀錄 <b class="mono">'+best+'%</b></span>':'')+'</div>';
    document.getElementById("go").onclick=function(){ac();startIntro();};
  }
  function startIntro(){
    clearTimers();newG();setPol();hudEl.hidden=true;notesEl.hidden=true;
    placeWorld(-14,0);setMode("intro",true);INTRO={t:0,f:{}};resetCast();cast("me","neutral","");
  }
  function updateIntro(dt){
    INTRO.t+=dt;var t=INTRO.t,f=INTRO.f;
    if(!f.a){f.a=1;narrate("放學後的傍晚，你低頭滑著手機，沿著街道一直往前走……",meetScene);}
    if(t<3.0){HERO.x=-14+t*62;HERO.walk=true;}else{HERO.x=-14+3.0*62;HERO.walk=false;}
    if(t>=2.2&&!f.b){f.b=1;narrate("……咦？前面的孔蓋怎麼歪了一邊——",meetScene);cast("me","shock","");sfx("chime");}
    if(t>=3.6&&!f.c){f.c=1;sfx("whoosh");narrate("你一腳踩空，整個人往下掉……",meetScene);}
    if(t>=5.8&&!f.d){f.d=1;sfx("splash");narrate("撲通！",meetScene);impact("撲通！","water",50,52);}
    if(t>=7.2&&!f.e){f.e=1;meetScene();}
  }
  function meetScene(){
    clearTimers();placeWorld(150,208);SPI.em=0;setMode("dialog",true);
    resetCast();cast("me","shock","");cast("sp","cry","");sfx("splash");
    later(function(){emote("me","excl");},900);
    runLines(MEET,0,"序章",startGame,"出發！ ▶",1500);
  }
  function startGame(){
    var fresh=(MODE!=="dialog");
    clearTimers();newG();hudEl.hidden=false;buildTrack();shown=80;setPol();updateHUD();updateNotes();
    if(fresh)placeWorld(40,12);
    SPI.fixed=false;setTrack(0);resetCast();setMode("roam");sfx("chime");roamHint();
  }
  function roamHint(){
    stopSpeech();plainPanel();var i=G.done,msg;
    if(i>=7)msg="出口就在右邊，一路走到底吧！";
    else if(!G.expl)msg=(i===0&&HERO.x<SX(0)-40)?"路上有紙箱、垃圾和牆上凸出的水管，可以跳過去，也可以跳上去。往右走到第 1 站「抽水站」。":"往右走，到第 "+(i+1)+" 站「"+STN[i]+"」，蒼瀾會為你講解。路上的方塊和水管，可以跳上去再走過去。";
    else msg="前面有老鼠擋路，走過去接受挑戰。";
    panelEl.innerHTML='<div class="kicker mono">冒險中・第 '+(Math.min(i,6)+1)+' 站／7</div><p class="speech" data-auto="1" style="cursor:default;min-height:0">'+msg+'</p>'+
      '<div class="keys"><span><span class="kbd">←</span> <span class="kbd">→</span> 或 <span class="kbd">A</span> <span class="kbd">D</span> 移動</span><span><span class="kbd">空白鍵</span> 跳</span><span>手機：按畫面上的按鈕</span></div>';
    /* the roaming hint disappears once the dialogue is over so it never covers the game */
    panelEl.classList.add("gone");
  }
  function startExplain(i){
    stopSpeech();G.i=i;G.asking=false;setMode("dialog");HERO.walk=false;HERO.face=1;
    resetCast();setTrack(i);updateHUD();sfx("chime");card(i+1,ST[i].title);
    var kick="第 "+(i+1)+" 站／7・"+ST[i].title;
    runLines(ST[i].lines.map(function(t,k){return {w:"sp",t:t,fx:(ST[i].fx||[])[k]};}),0,kick,function(){
      if(G.notes.indexOf(i)<0){G.notes.push(i);updateNotes();}
      G.expl=true;RAT.x=GX(i);RAT.show=true;RAT.run=false;RAT.target=1;RAT.pop=0;
      resetCast();setMode("roam");roamHint();
    },"記下來了 ▶",900);
  }
  function startQuiz(i){
    stopSpeech();setMode("quiz");HERO.walk=false;HERO.face=1;G.asking=false;
    var st=ST[i],q=st.q;
    G.opts=shuffle([{t:q.ok,ok:true}].concat(q.bad.map(function(b){return {t:b,ok:false};})));
    sfx("chime");emote("sp","excl");emote("me","ques");
    panelEl.className="panel tail";dock(false);panelEl.style.setProperty("--tail",tailPct("rat")+"%");setTailY("rat");
    panelEl.innerHTML='<div class="kicker mono">第 '+(i+1)+' 站・關卡守衛</div><span class="tag t-rat">灰鬚</span>'+
      '<p class="speech" id="speech"></p>'+
      '<div id="qa" hidden><div class="q"><b>'+esc(q.ask)+'</b></div>'+
      '<div class="opts">'+G.opts.map(function(o,k){return '<button type="button" class="opt" data-k="'+k+'"><span class="mono">'+"ABC".charAt(k)+'</span><span>'+esc(o.t)+'</span></button>';}).join("")+'</div></div>'+
      '<div id="fb" role="status"></div><div class="acts" id="acts"></div>';
    resetCast();cast("rat","smug","talk");
    var sp=document.getElementById("speech");
    SPE=new Speech("rat",st.rat,sp,function(){act("rat","");document.getElementById("qa").hidden=false;G.asking=true;var ac=document.getElementById("acts");if(ac)ac.innerHTML="";},700);
    document.getElementById("acts").innerHTML='<button class="btn ghost" id="skipq" type="button">略過對話</button>';
    document.getElementById("skipq").onclick=function(){if(SPE&&!SPE.isDone())SPE.skip();};
    sp.onclick=function(){if(SPE&&!SPE.isDone())SPE.skip();};
    NEXTFN=function(){if(SPE&&!SPE.isDone())SPE.skip();};
  }
  function applyFxQuick(it){
    var k;if(it.fx){for(k in it.fx){cast(k,it.fx[k][0]||null,it.fx[k][1]);}}
    if(it.w!=="narr"&&A[it.w]&&!A[it.w].act)cast(it.w,null,"talk");
  }
  function fbSay(items,done){
    var fb=document.getElementById("fb"),i=0;
    function nextItem(){
      if(i>=items.length){if(done)done();return;}
      var it=items[i++];
      var line=fb.querySelector(".fbline");if(!line)return;
      line.innerHTML='<span class="nm w-'+it.w+'">'+NAMES[it.w]+'：</span><span class="ft"></span>';
      applyFxQuick(it);stopSpeech();
      SPE=new Speech(it.w,it.t,line.querySelector(".ft"),function(){act(it.w,"");nextItem();},0);
    }
    nextItem();
  }
  function answer(k,btn){
    var st=ST[G.i],q=st.q,o=G.opts[k],fb=document.getElementById("fb");
    stopSpeech();
    if(o.ok){
      G.asking=false;
      Array.prototype.forEach.call(panelEl.querySelectorAll(".opt"),function(b){b.disabled=true;});
      btn.classList.add("right");
      sfx("good");impact("叮咚！","good",50,30);
      cast("sp","cheer","cheer");cast("me","happy","cheer");cast("rat","grump","grump");
      emote("sp","heart");emote("me","note");burst(SPI.x,SPI.y-18,16,["#fffbe0","#bff1ff"],30,-1);
      fb.innerHTML='<div class="fb good"><b>✓ 答對了！</b><p class="fbline"></p></div>';
      var last=G.i===ST.length-1;
      var showAdv=function(){
        document.getElementById("acts").innerHTML='<button class="btn primary reveal" id="adv" type="button">'+(last?"衝向出口 ▶":"繼續前進 ▶")+'</button>';
        document.getElementById("adv").onclick=advance;NEXTFN=advance;
      };
      document.getElementById("acts").innerHTML='<button class="btn ghost" id="skipfb" type="button">略過對話</button>';
      document.getElementById("skipfb").onclick=function(){stopSpeech();act("rat","");act("sp","");var fl=fb.querySelector(".fbline");if(fl)fl.innerHTML='<span class="nm w-sp">'+NAMES.sp+'：</span><span class="ft">'+esc(q.exp)+'</span>';showAdv();};
      fbSay([{w:"rat",t:"吱……好吧，讓你們過。",fx:{rat:["grump","talk"]}},{w:"sp",t:q.exp,fx:{sp:["happy","talk"],me:["happy","nod"],rat:["grump","grump"]}}],showAdv);
    }else{
      btn.disabled=true;btn.classList.add("wrong");
      G.pen+=PEN;G.wrong++;if(G.missed.indexOf(G.i)<0)G.missed.push(G.i);
      updateHUD();showDelta(PEN);
      sfx("bad");impact("咚！","bad",50,30);flashShake();
      cast("sp","cry","flinch");cast("me","worry","");cast("rat","laugh","laugh");
      emote("me","sweat");emote("sp","anger");emote("rat","note");
      burst(SPI.x,SPI.y-14,14,["#4a3b1c","#5b4a22","#6e6034"],30,0);
      later(function(){cast("sp",moodOf(pol()),"");cast("rat","smug","");},1600);
      fb.innerHTML='<div class="fb bad"><b>✕ 答錯了，蒼瀾又變髒了一點（+'+PEN+'%）</b><p class="fbline"></p></div>';
      fbSay([{w:"rat",t:"嘻嘻嘻，答錯囉！",fx:{rat:["laugh","laugh"]}},{w:"sp",t:q.hint,fx:{sp:["sad","talk"],me:["worry",""],rat:["smug",""]}}]);
    }
  }
  function advance(){
    var a=document.getElementById("adv");if(a)a.disabled=true;
    stopSpeech();
    var old=pol();G.done++;var nw=pol();
    sfx("pass");burst(SPI.x,SPI.y-18,32,["#fffbe0","#bff1ff","#7fe0ee","#fff"],38,-1);
    resetCast();cast("sp","happy","");setAct("sp","cheer",1.3);cast("me","happy","");setAct("me","cheer",1);
    if(RAT.show&&RAT.pop>.5){RAT.run=true;RAT.vx=0;RAT.dust=0;}else RAT.target=0;G.expl=false;G.asking=false;
    setTrack(Math.min(G.done,7));
    if(nw===0&&old>0){startEvo(old,function(){setMode("roam");roamHint();later(function(){if(MODE==="roam")resetCast();},1500);});return;}
    updateHUD();showDelta(nw-old);
    setMode("roam");roamHint();
    later(function(){if(MODE==="roam")resetCast();},1500);
  }
  function tierOf(p){return p<=6?"A":(p<=30?"B":"C");}
  function startEnding(){
    stopSpeech();setMode("ending",true);HERO.walk=false;HERO.face=1;
    var p=pol(),tier=tierOf(p);ENDTIER=tier;
    try{var b=localStorage.getItem(KEY);if(b===null||p<+b){localStorage.setItem(KEY,String(p));}}catch(e){}
    setTrack(7);updateHUD();plainPanel();
    panelEl.innerHTML='<div class="kicker mono">終點</div><p class="speech narr" style="cursor:default">出口外面，是明亮的河川……</p>';
    sfx("whoosh");resetCast();cast("sp","cheer","cheer");cast("me","happy","cheer");
    SPI.fixed=true;SPI.leap={t:0,x0:SPI.x,y0:SPI.y,x1:EXITX+52,y1:GY+14,tier:tier};
  }
  function endDialog(tier){
    var L=ENDLINES[tier];
    runLines(L,0,"終點",showResult,"看成績 ▶",600);
  }
  function tierOf(p){return p<=6?"A":(p<=30?"B":"C");}
  function showResult(){
    clearTimers();setMode("result");plainPanel();
    var p=pol(),tier=tierOf(p),best=null;
    try{best=localStorage.getItem(KEY);}catch(e){}
    var title={A:"完全淨化！",B:"大致淨化",C:"還需要再努力"}[tier];
    var verdict={A:"河裡的水質幾乎不受影響，每一站你都守住了。",B:"放流水大致合格，但還有一點混濁，對河裡的生物還是有些負擔。",C:"沒淨化完全的水排進河裡，會讓溶氧下降，魚蝦不舒服。回頭看看筆記，再挑戰一次吧。"}[tier];
    var miss=G.missed.length?'<div class="know"><span class="k">需要複習</span><ul>'+G.missed.map(function(i){return '<li><b>'+ST[i].title+'</b>：'+esc(ST[i].q.exp)+'</li>';}).join("")+'</ul></div>':'<div class="know"><span class="k">全部答對</span><p class="lead">七個關卡沒有任何失誤，太厲害了。</p></div>';
    panelEl.innerHTML='<div class="kicker mono">旅程結束</div><h2 class="title-h" style="font-size:2rem">'+title+'</h2>'+
      '<div class="stat"><div><span class="mono">'+p+'%</span><span>最終汙染程度</span></div><div><span class="mono">'+G.wrong+'</span><span>答錯次數</span></div>'+(best!==null?'<div><span class="mono">'+best+'%</span><span>最低紀錄</span></div>':'')+'</div>'+
      '<p>'+verdict+'</p>'+miss+
      '<div class="know"><span class="k">帶走的三件事</span><ol><li>油、濕紙巾、咖啡渣、過期藥品，不要倒進水孔或馬桶。</li><li>確認家裡的汙水有接上汙水下水道，雨水溝只能排雨水。</li><li>少用清潔劑、省一點水，處理廠的負擔就會小一點。</li></ol></div>'+
      '<div class="acts"><button class="btn primary" id="again" type="button">再玩一次</button><button class="btn ghost" id="replay" type="button">重看開場</button></div>';
    document.getElementById("again").onclick=startGame;
    document.getElementById("replay").onclick=startIntro;
  }
  panelEl.addEventListener("click",function(ev){
    var b=ev.target.closest(".opt");
    if(!b||b.disabled||!G.asking)return;
    answer(+b.dataset.k,b);
  });

  /* ================= input ================= */
  document.addEventListener("keydown",function(e){
    var k=e.code;
    if(MODE==="roam"){
      if(k==="ArrowLeft"||k==="KeyA"){keys.l=true;e.preventDefault();}
      else if(k==="ArrowRight"||k==="KeyD"){keys.r=true;e.preventDefault();}
      else if(k==="Space"||k==="ArrowUp"||k==="KeyW"){jumpReq=true;e.preventDefault();}
      return;
    }
    if((k==="Space"||k==="Enter")&&NEXTFN&&!(e.target&&e.target.tagName==="BUTTON")&&!e.repeat){e.preventDefault();NEXTFN();return;}
    if(MODE==="quiz"&&G.asking&&/^Digit[1-3]$/.test(k)){var b=panelEl.querySelectorAll(".opt")[+k.slice(5)-1];if(b&&!b.disabled)b.click();}
  });
  document.addEventListener("keyup",function(e){
    var k=e.code;
    if(k==="ArrowLeft"||k==="KeyA")keys.l=false;
    if(k==="ArrowRight"||k==="KeyD")keys.r=false;
  });
  window.addEventListener("blur",function(){keys.l=false;keys.r=false;});
  function hold(id,key){
    var b=document.getElementById(id);
    function on(e){e.preventDefault();keys[key]=true;b.classList.add("on");try{b.setPointerCapture(e.pointerId);}catch(x){}}
    function off(){keys[key]=false;b.classList.remove("on");}
    b.addEventListener("pointerdown",on);
    ["pointerup","pointercancel","lostpointercapture"].forEach(function(n){b.addEventListener(n,off);});
  }
  hold("bl","l");hold("br","r");
  (function(){
    var b=document.getElementById("bj");
    b.addEventListener("pointerdown",function(e){e.preventDefault();jumpReq=true;b.classList.add("on");});
    ["pointerup","pointercancel","pointerleave"].forEach(function(n){b.addEventListener(n,function(){b.classList.remove("on");});});
  })();
  sndBtn.addEventListener("click",function(){sndBtn.blur();});

  /* ================= update loop ================= */
  var stepT=0;
  function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
  /* ================= purification evolution (pollution reaches 0%) ================= */
  var EVO=null,SIL=document.createElement("canvas");SIL.width=768;SIL.height=432;
  function evoArgs(p,pure,act,mood){return {p:p,mood:mood||"happy",act:act||"",talk:false,t:T,pure:pure};}
  function drawSpiritAt(x,y,sc,args){cx.save();cx.translate(x,y);cx.scale(sc,sc);drawSpirit(0,0,args);cx.restore();}
  function silhouette(x,y,sc,args){
    var keep=cx,sg=SIL.getContext("2d");
    sg.setTransform(1,0,0,1,0,0);sg.globalCompositeOperation="source-over";sg.clearRect(0,0,768,432);
    cx=sg;cx.setTransform(3,0,0,3,0,0);cx.imageSmoothingEnabled=false;
    drawSpiritAt(x,y,sc,args);
    sg.setTransform(1,0,0,1,0,0);sg.globalCompositeOperation="source-in";sg.fillStyle="#fff";sg.fillRect(0,0,768,432);sg.globalCompositeOperation="source-over";
    cx=keep;cx.drawImage(SIL,0,0,256,144);
  }
  function startEvo(old,cb){
    clearTimers();setMode("evo",true);HERO.walk=false;HERO.face=1;plainPanel();
    panelEl.innerHTML='<div class="kicker mono">？？？</div><p class="speech narr" id="evt" style="cursor:default">咦……蒼瀾的身體在發光！</p>';
    EVO={t:0,k:rm?2.5:1,old:old,cb:cb,sx:(SPI.x-CAM.x)/1.5,sy:SPI.y/1.5,f:{}};
    SPI.fixed=true;resetCast();cast("me","shock","");cast("sp","shock","");
    sfx("whoosh");
    for(var i=0;i<15;i++)tone(330*Math.pow(1.0595,i),(.9+i*.2)/EVO.k,.16,"square",.028);
    tone(523,3.9/EVO.k,.5,"triangle",.05);tone(659,4.0/EVO.k,.5,"triangle",.05);tone(784,4.1/EVO.k,.5,"triangle",.05);
  }
  function updEvo(dt){
    var e=EVO;e.t+=dt*e.k;var t=e.t;
    if(t>=4.8&&!e.f.rev){
      e.f.rev=1;SPI.pure=1;updateHUD();showDelta(-e.old);flashShake();
      impact("淨化完成！","good",50,24);
      var seq=[523,659,784,1047,784,1047,1319],i;for(i=0;i<seq.length;i++)tone(seq[i],(i*.12)/e.k,.4,"triangle",.07);
      tone(262,0,1.2,"sine",.06);tone(392,0,1.2,"sine",.05);
      burst(SPI.x,SPI.y-24,30,["#ffffff","#bff1ff","#7fe0ee","#fffbe0"],60,-1);
      var el=document.getElementById("evt");
      if(el){el.textContent="蒼瀾完全淨化了！淨化程度 100%";panelEl.querySelector(".kicker").textContent="進化";}
    }
    if(t>=6.4&&!e.f.back){e.f.back=1;sfx("chime");}
    if(t>=7.8){var cb=e.cb;EVO=null;cast("sp","happy","");setAct("sp","cheer",1.2);cb();}
  }
  function drawEvo(){
    var e=EVO,t=e.t,k,i,cxp=128;
    var dark=t<1?t:1;if(t>=6.4)dark=Math.max(0,1-(t-6.4)/1.4);
    cx.save();
    cx.globalAlpha=.9*dark;P(0,0,256,144,"#060a1c");cx.globalAlpha=1;
    var u=Math.min(1,t/1),ue=u*u*(3-2*u),px,py,sc=4/3;
    if(t<1){px=e.sx+(128-e.sx)*ue;py=e.sy+(118-e.sy)*ue;sc=2/3;}
    else if(t<6.4){px=128;py=118;}
    else{var b=Math.min(1,(t-6.4)/1.2),be=b*b*(3-2*b);px=128+(e.sx-128)*be;py=118+(e.sy-118)*be;sc=2/3;}
    var rayA=t<1?0:(t<6.4?Math.min(1,(t-1)*.8):Math.max(0,1-(t-6.4)/.8));
    if(rayA>0&&!rm){
      cx.globalAlpha=.13*rayA;cx.fillStyle=t<4.8?"#bff1ff":"#fffbe0";
      for(i=0;i<12;i++){var an=i*0.5236+t*.45;cx.beginPath();cx.moveTo(cxp,76);cx.lineTo(cxp+Math.cos(an-.07)*260,76+Math.sin(an-.07)*260);cx.lineTo(cxp+Math.cos(an+.07)*260,76+Math.sin(an+.07)*260);cx.closePath();cx.fill();}
      cx.globalAlpha=1;
    }
    if(t>=1&&t<6.4){cx.globalAlpha=(t<4.8?.12+.1*Math.min(1,(t-1)/3.3):.2);for(k=0;k<4;k++)glowE(128,80,60-k*11,70-k*13,t<4.8?"#bff1ff":"#fffbe0");cx.globalAlpha=1;}
    if(t>=1.2&&t<6.4&&!rm){
      for(i=0;i<30;i++){
        var ph=((t*.7+i/30)%1),ang=i*2.39996,rr=(t<4.8?(1-ph):ph)*(t<4.8?105:95);
        P(128+Math.cos(ang)*rr,78+Math.sin(ang)*rr*.72,(i%3===0)?2:1,(i%3===0)?2:1,i%2?"#ffffff":(t<4.8?"#7fe0ee":"#fff2a8"));
      }
    }
    if(t>=4.8&&t<6.4&&!rm){
      for(var j=0;j<3;j++){
        var rd=((t-4.8)*70+j*22)%100+6,ra=1-rd/110;if(ra<=0)continue;
        cx.globalAlpha=Math.max(0,ra);var n=Math.round(rd*1.6);
        for(i=0;i<n;i++){var a2=i/n*6.2832;P(128+Math.cos(a2)*rd,78+Math.sin(a2)*rd*.6,1,1,"#e8fbff");}
      }
      cx.globalAlpha=1;
    }
    var pulse=sc>1?Math.round(Math.sin(t*5)*1)/2:0;
    if(t<1.2){drawSpiritAt(px,py,sc,evoArgs(e.old,0,"","shock"));}
    else if(t<4.3){
      var iv=.5-.33*Math.min(1,(t-1.2)/3.1),white=Math.floor(t/iv)%2===1;
      if(rm)white=false;
      if(white){silhouette(px,py+pulse,sc,evoArgs(t<3.2?e.old:0,t<3.2?0:1,"","shock"));}
      else drawSpiritAt(px,py+pulse,sc,evoArgs(e.old,0,"","shock"));
    }else if(t<4.8){silhouette(px,py,sc,evoArgs(0,1,"","happy"));}
    else{drawSpiritAt(px,py,sc,evoArgs(0,1,t<6.4?"cheer":"","happy"));}
    var wa=0;
    if(t>=4.2&&t<4.5)wa=(t-4.2)/.3;else if(t>=4.5&&t<4.9)wa=1;else if(t>=4.9&&t<5.8)wa=1-(t-4.9)/.9;
    if(t>=6.4&&t<6.75)wa=Math.max(wa,.55*(1-(t-6.4)/.35));
    if(wa>0){cx.globalAlpha=Math.min(1,wa)*(rm?.5:1);P(0,0,256,144,"#ffffff");cx.globalAlpha=1;}
    cx.restore();
  }
  function update(dt){
    if(MODE==="evo"&&EVO)updEvo(dt);
    var i,s;
    ["sp","me","rat"].forEach(function(w){s=A[w];if(s.until&&T>s.until){s.act="";s.until=0;}});
    if(RAT.show&&RAT.run){
      RAT.vx=Math.min(170,RAT.vx+300*dt);RAT.x+=RAT.vx*dt;RAT.dust-=dt;
      if(RAT.dust<=0){RAT.dust=.05;burst(RAT.x-8,GY-1,2,["#9aa096","#6f756b"],14,1);}
      if(RAT.x>CAM.x+W+40){RAT.show=false;RAT.run=false;RAT.target=0;RAT.pop=0;}
    }else if(RAT.show){
      if(RAT.pop<RAT.target)RAT.pop=Math.min(RAT.target,RAT.pop+dt*2.5);
      else if(RAT.pop>RAT.target)RAT.pop=Math.max(RAT.target,RAT.pop-dt*1.8);
      if(RAT.target===0&&RAT.pop<=0)RAT.show=false;
    }
    updParts(dt);
    var sup=supportAt(HERO.x,HERO.z);
    if(HERO.z>sup+.01||HERO.vz>0){
      HERO.vz-=420*dt;var nz=HERO.z+HERO.vz*dt;
      if(HERO.vz<=0&&nz<=sup){nz=sup;HERO.vz=0;}
      HERO.z=nz;
    }else{HERO.z=sup;HERO.vz=0;}
    var wasAir=HERO.air;HERO.air=(HERO.z>sup+.6)||HERO.vz>0;
    if(HERO.air){HERO.jt=(HERO.jt||0)+dt;HERO.land=0;}
    else{if(wasAir)HERO.land=.2;HERO.jt=0;HERO.land=Math.max(0,(HERO.land||0)-dt);}
    if(MODE==="intro"){updateIntro(dt);return;}
    if(MODE==="roam"){
      var mv=(keys.r?1:0)-(keys.l?1:0);
      if(jumpReq&&HERO.z<=sup+.01&&HERO.vz===0){HERO.vz=118;HERO.z=sup+.01;sfx("jump");}
      jumpReq=false;
      HERO.walk=(mv!==0&&HERO.z<=sup+.05);
      if(mv){HERO.face=mv;idle=0;}else{idle+=dt;}
      var nx=HERO.x+mv*68*dt,maxX=G.done<7?GX(G.done)-30:EXITX;
      nx=clamp(nx,12,maxX);
      for(var pass=0;pass<3;pass++)for(i=0;i<OBS.length;i++){var ob=OBS[i];if(HERO.z<ob.h-.6&&nx+4>ob.x&&nx-4<ob.x+ob.w){nx=(nx<ob.x+ob.w/2)?ob.x-4:ob.x+ob.w+4;}}
      HERO.x=clamp(nx,12,maxX);
      if(HERO.walk){stepT+=dt;if(stepT>.28){stepT=0;sfx("step");}}
      var d=G.done;
      if(d<7){
        if(!G.expl&&HERO.x>=SX(d))startExplain(d);
        else if(G.expl&&HERO.x>=GX(d)-48&&HERO.z<=.05)startQuiz(d);
      }else if(HERO.x>=EXITX-6){startEnding();}
    }else{HERO.walk=false;}
    /* spirit */
    if(SPI.leap){
      var L=SPI.leap;L.t+=dt/1.7;var u=Math.min(1,L.t);
      SPI.x=L.x0+(L.x1-L.x0)*u;SPI.y=L.y0+(L.y1-L.y0)*u-Math.sin(Math.PI*u)*62;
      if(u>=1){
        SPI.leap=null;SPI.x=L.x1;SPI.y=L.y1;sfx("splash");burst(SPI.x,GY+8,26,["#ffffff","#bff1ff","#9fdcf0"],46,0);
        later(function(){endDialog(L.tier);},500);
      }
    }else if(SPI.em<1){
      SPI.em=Math.min(1,SPI.em+dt/1.4);var e2=1-Math.pow(1-SPI.em,2);SPI.y=GY-6+(1-e2)*40;
    }else if(!SPI.fixed){
      SPI.x+=(HERO.x-26-SPI.x)*Math.min(1,dt*2.5);SPI.y+=((GY-6-supportAt(SPI.x,999))-SPI.y)*Math.min(1,dt*6);
    }
    var tgt=(MODE==="title"||(MODE==="dialog"&&SPI.fixed))?0:((MODE==="ending"||MODE==="result")?EXITX-150:HERO.x-130);
    tgt=clamp(tgt,0,WORLDW-W);
    CAM.x+=(tgt-CAM.x)*Math.min(1,dt*5);
  }
  var lastTs=0;
  function frame(ts){
    var dt=Math.min(.05,(ts-lastTs)/1000);if(!(dt>=0))dt=0;lastTs=ts;T+=dt;
    update(dt);render();requestAnimationFrame(frame);
  }
  /* integer scaling keeps every pixel the same size on screen */
  function fitStage(){
    var st=document.getElementById("stage");if(!st)return;
    st.style.width="";st.style.marginLeft=st.style.marginRight="";
    var outer=st.getBoundingClientRect().width,inner=outer-6,dpr=window.devicePixelRatio||1,k=Math.floor(inner*dpr/512+1e-6);
    if(k>=1){var w=k*512/dpr;if(w/inner>=.8&&w<inner){st.style.width=(w+6)+"px";st.style.marginLeft=st.style.marginRight="auto";}}
    var wide3=false;
    panelEl.style.minHeight="";
  }
  window.addEventListener("resize",fitStage);fitStage();
  /* the HUD column appears and disappears with the game, so refit the stage when it does */
  new MutationObserver(function(){fitStage();}).observe(hudEl,{attributes:true,attributeFilter:["hidden"]});
  /* on wide screens the notes live in the left column under the HUD; on narrow ones they stay below the controls */
  var sideEl=document.getElementById("side"),footEl=document.querySelector(".foot"),MQW=window.matchMedia("(min-width:900px)");
  function placeNotes(){sideEl.appendChild(notesEl);fitStage();}
  if(MQW.addEventListener)MQW.addEventListener("change",placeNotes);else MQW.addListener(placeNotes);
  placeNotes();
  /* phones: on the first touch ask for fullscreen and landscape; where the browser refuses, the rotate notice does the job */
  if(window.matchMedia&&matchMedia("(pointer:coarse)").matches){
    var fsTried=false;
    document.addEventListener("pointerup",function(){
      if(fsTried)return;fsTried=true;
      try{
        var de=document.documentElement,rq=de.requestFullscreen||de.webkitRequestFullscreen;
        var lock=function(){try{if(screen.orientation&&screen.orientation.lock)screen.orientation.lock("landscape").catch(function(){});}catch(e){}};
        if(rq){var pr=rq.call(de);if(pr&&pr.then)pr.then(lock,function(){});else lock();}
      }catch(e){}
    });
  }

  setInterval(function(){
    if(!MQP.matches)return;var el=panelEl.querySelector(".speech[data-auto]");if(!el)return;
    var lh=parseFloat(getComputedStyle(el).lineHeight)||28,mx=el.scrollHeight-el.clientHeight;if(mx<=2)return;
    el.scrollTop=(el.scrollTop+lh>mx+2)?0:el.scrollTop+lh;
  },2200);
  buildBG();buildSigns();showTitle();requestAnimationFrame(frame);
})();
