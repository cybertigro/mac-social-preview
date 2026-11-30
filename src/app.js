// The Social Previews editor. Started as the Claude artifact (context/archive/artifact-v120.html); edited directly now.
{
const F=[
  {id:'instagram-post',net:'Instagram',label:'Post',w:1080,h:1080},
  {id:'instagram-portrait',net:'Instagram',label:'Portrait',w:1080,h:1350},
  {id:'instagram-story',net:'Instagram',label:'Story / Reel',w:1080,h:1920},
  {id:'tiktok',net:'TikTok',label:'Video cover',w:1080,h:1920},
  {id:'facebook',net:'Facebook',label:'Link post',w:1200,h:630},
  {id:'linkedin',net:'LinkedIn',label:'Post',w:1200,h:627},
  {id:'x-twitter',net:'X',label:'Post',w:1600,h:900},
  {id:'youtube',net:'YouTube',label:'Thumbnail',w:1280,h:720},
  {id:'pinterest',net:'Pinterest',label:'Pin',w:1000,h:1500},
  {id:'telegram',net:'Telegram',label:'Post',w:1280,h:1024}
].map(f=>({...f,name:`${f.net} · ${f.label}`}));
const ALIAS={stories:'instagram-story','facebook-linkedin':'facebook'};
const DEF={title:'How we grew 3× in a year and what came of it',sub:'blog.example.com',font:'Inter',color:'#ffffff',size:1,subFont:'Inter',weight:'800',subWeight:'600',subSize:1,subColor:'#e6e6e6',colorO:1,subColorO:1,pos:'bottom',align:'left',subAlign:'left',gap:0.035,padT:0.07,padR:0.07,padB:0.07,padL:0.07,dim:0.65,dimColor:'#000000',shadow:true,subShadow:true,lh:1.1,ls:0,subLh:1.3,subLs:0};
const STYLE=['font','weight','subWeight','color','colorO','subColorO','size','subFont','subSize','subColor','pos','align','subAlign','gap','padT','padR','padB','padL','dim','dimColor','shadow','subShadow','lh','ls','subLh','subLs'];
const OVK=['title','size','subSize','pos','align','subAlign','gap','padT','padR','padB','padL','dim','dimColor','shadow','subShadow'];
const PADS=[['padT','Top','T'],['padR','Right','R'],['padB','Bottom','B'],['padL','Left','L']];
const XDEF={fmt:'jpg',q:0.92,folder:'',folderPicked:false,theme:'auto',scale:'1',sw:320,lw:220,aw:324,aiModel:'',aiShape:'square',left:false,gfonts:[],dfont:'Inter',dweight:'800',dsubFont:'Inter',dsubWeight:'600',dlh:1.1,dls:0,dsubLh:1.3,dsubLs:0,autoUpdate:true,hideHints:false,closedSecs:[],dsize:1,dsubSize:1,order:[...new Set(F.map(f=>f.net))]};
const $=s=>document.querySelector(s);
const side=$('#side'),vp=$('#vp'),world=$('#world');
// the Settings window loads this page with ?settings: it shows only the Settings panel, never saves the editor's
// state, and sends every settings change to the editor window, which applies and saves it (decision 0007)
const SETWIN=!!window.__native&&new URLSearchParams(location.search).has('settings');
if(SETWIN)document.documentElement.classList.add('setwin');
const SETK=['theme','hideHints','autoUpdate','gfonts','dfont','dweight','dsubFont','dsubWeight','dsize','dsubSize','dlh','dls','dsubLh','dsubLs'];
const toMain=extra=>{if(SETWIN)__TAURI__.event.emitTo('main','settings',{x:Object.fromEntries(SETK.map(k=>[k,X[k]])),...extra}).catch(()=>{})};
let G={...DEF,own:[]},X={...XDEF},img=null,imgURL='',imgSig='',anim=null,sel=null,sels=[],downloads=null,desk=null;
const V={z:1,px:0,py:0,touched:false};
const cards=F.map(f=>({...f,z:1,x:0,y:0,ov:{},exp:{}}));
const DMAP={font:'dfont',weight:'dweight',subFont:'dsubFont',subWeight:'dsubWeight',size:'dsize',subSize:'dsubSize',lh:'dlh',ls:'dls',subLh:'dsubLh',subLs:'dsubLs'};
// a default from Settings wins when set (a number counts even when it is 0)
const defOf=k=>DMAP[k]&&(typeof X[DMAP[k]]==='number'||X[DMAP[k]])?X[DMAP[k]]:DEF[k];
// three levels: Settings defaults > global style > frame overrides. A global text style key follows its default
// until it is changed in the global style; G.own lists the keys changed there
const GDK=Object.keys(DMAP),DKS=new Set(Object.values(DMAP));
const ownG=k=>G.own.includes(k);
// copies the defaults into every global key that still follows them; true when a font or weight changed
// back to the defaults: the keys follow them again
function resetGlobal(keys){keys.forEach(k=>G[k]=defOf(k));G.own=G.own.filter(k=>!keys.includes(k));if(keys.some(k=>/font|eight/i.test(k)))loadFont();drawAll();syncUI();saveSoon()}
function followDefaults(){let f=false;GDK.forEach(k=>{if(!ownG(k)&&G[k]!==defOf(k)){G[k]=defOf(k);if(/ont|eight/.test(k))f=true}});return f}
const EXK=['fmt','scale','q'];
const exOf=(c,k)=>c&&c.exp&&c.exp[k]!==undefined?c.exp[k]:X[k];
const exLabel=c=>{const f=exOf(c,'fmt');return `${f.toUpperCase()} · ${exOf(c,'scale')}x${f==='jpg'?` · ${Math.round(exOf(c,'q')*100)}%`:''}`};
const eff=(c,k)=>c.ov[k]!==undefined?c.ov[k]:G[k];
// line height and letter spacing as % of the font size (Figma's convention; typed values are % too)
const fmtLh=v=>Math.round(v*100)+'%',fmtLs=v=>(Math.round(v*1000)/10)+'%';
const fmtV={lh:fmtLh,subLh:fmtLh,dlh:fmtLh,dsubLh:fmtLh,ls:fmtLs,subLs:fmtLs,dls:fmtLs,dsubLs:fmtLs,gap:v=>(Math.round(v*1000)/10)+'%',size:v=>v<=0?'Off':Math.round(v*100)+'%',subSize:v=>v<=0?'Off':Math.round(v*100)+'%',dsize:v=>v<=0?'Off':Math.round(v*100)+'%',dsubSize:v=>v<=0?'Off':Math.round(v*100)+'%',dim:v=>Math.round(v*100)+'%',q:v=>Math.round(v*100)+'%'};

// layout: one row per network, in X.order
const ROWS=[];
// a network's visible frames; clicking its label (sidebar or canvas) selects them all, Shift/Cmd adds to the selection
const netCards=net=>cards.filter(c=>c.net===net&&!c.hidden);
const netSel=net=>{const fs=netCards(net);return fs.length>0&&fs.every(c=>sels.includes(c))};
function selectNet(net,add){const fs=netCards(net);if(!add)select(null);fs.forEach(c=>{if(!sels.includes(c))select(c,true)})}
const rowLabels=()=>ROWS.map(r=>`<div class="rlbl${netSel(r.net)?' sel':''}" data-net="${r.net}" tabindex="0" role="button" aria-label="Select all ${r.net} previews" title="Select all ${r.net} previews" style="top:${r.y}px"><span>${r.net}</span></div>`).join('');
function layout(){
  const nets=[...new Set(cards.map(c=>c.net))];X.order=[...X.order.filter(n=>nets.includes(n)),...nets.filter(n=>!X.order.includes(n))];
  ROWS.length=0;const GAP=160,RGAP=440;let y=0;X.order.forEach(net=>{let x=0,h=0;const vis=cards.filter(c=>c.net===net&&!c.hidden);if(!vis.length)return;vis.forEach(c=>{c.fx=x;c.fy=y;x+=c.w+GAP;h=Math.max(h,c.h)});ROWS.push({net,y,h});y+=h+RGAP});
  if(!cards[0].el)return;
  cards.forEach(c=>{c.el.hidden=!!c.hidden;c.el.style.left=c.fx+'px';c.el.style.top=c.fy+'px'});
  if(dirty.size&&!raf)raf=requestAnimationFrame(flushDraw);
  world.querySelectorAll('.rlbl').forEach(e=>e.remove());
  world.insertAdjacentHTML('afterbegin',rowLabels());
  applyEmpty();
}
layout();

// shared style controls for override (o) and global (g) scopes
const shared=s=>{
  const tip=s==='o'?' title="Double-click to restore the global value"':'';
  // alignment sits with its text: here for a frame's overrides, in Title style / Subtitle style for the global ones
  const alignRow=(k,l)=>`<div class="prow wide" data-f="${k}"><span class="pl"${tip}>${l}</span><div class="seg" data-s="${s}" data-k="${k}"><button data-v="left" aria-label="Align left" title="Left"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M2 4h12M2 8h8M2 12h10"/></svg></button><button data-v="center" aria-label="Align center" title="Center"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M2 4h12M4 8h8M3 12h10"/></svg></button><button data-v="right" aria-label="Align right" title="Right"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M2 4h12M6 8h8M4 12h10"/></svg></button></div></div>`;
  // shadow sits with its text, like alignment: here for a frame's overrides, in Title style / Subtitle style for the global ones
  const togRow=(k,l)=>`<div class="prow tog" data-f="${k}"><span class="pl"${tip}>${l}</span><label class="switch"><input type="checkbox" data-s="${s}" data-k="${k}" aria-label="${l}"><span aria-hidden="true"></span></label></div>`;
  const range=(k,l,a,b,st)=>`<div class="prow" data-f="${k}"><span class="pl"${tip}>${l}</span><input type="range" data-s="${s}" data-k="${k}" min="${a}" max="${b}" step="${st}" aria-label="${l}"><input class="v num" inputmode="decimal" aria-label="${l} value"></div>`;
  return (s==='o'?`<div class="prow full" data-f="title"><span class="pl"${tip}>Title text</span><textarea data-s="o" data-k="title" aria-label="Title text for this frame"></textarea></div>`+range('size','Title size',0,1.6,0.05)+alignRow('align','Title align')+togRow('shadow','Title shadow')+range('subSize','Subtitle size',0,2,0.05)+alignRow('subAlign','Subtitle align')+togRow('subShadow','Subtitle shadow'):'')+`
  <div class="prow wide" data-f="pos"><span class="pl"${tip}>Position</span><div class="seg" data-s="${s}" data-k="pos"><button data-v="top" aria-label="Position top" title="Top"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><rect x="2" y="1.75" width="12" height="12.5" rx="2" stroke-width="1.2" opacity=".3"/><path d="M5 5h6"/></svg></button><button data-v="center" aria-label="Position center" title="Center"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><rect x="2" y="1.75" width="12" height="12.5" rx="2" stroke-width="1.2" opacity=".3"/><path d="M5 8h6"/></svg></button><button data-v="bottom" aria-label="Position bottom" title="Bottom"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><rect x="2" y="1.75" width="12" height="12.5" rx="2" stroke-width="1.2" opacity=".3"/><path d="M5 11h6"/></svg></button></div></div>`+range('gap','Gap',0,0.15,0.005)+
  `<div class="prow wide" data-g="pad"><span class="pl"${tip}>Padding</span><div class="pads">${PADS.map(([k,n,a])=>`<label class="pcell" data-f="${k}" title="${n} padding, % of the short side${s==='o'?' · double-click the letter to restore':''}"><span>${a}</span><input class="pin" inputmode="decimal" data-s="${s}" data-pk="${k}" aria-label="${n} padding"></label>`).join('')}</div></div>`;
};
// the Overlay section: opacity and color, global and per frame
const overlay=s=>{
  const tip=s==='o'?' title="Double-click to restore the global value"':'';
  return `<div class="prow" data-f="dim"><span class="pl"${tip}>Opacity</span><input type="range" data-s="${s}" data-k="dim" min="0" max="1" step="0.05" aria-label="Overlay opacity"><input class="v num" inputmode="decimal" aria-label="Overlay opacity value"></div>`+
  `<div class="prow wide" data-f="dimColor"><span class="pl"${tip}>Color</span><div class="cp"><label class="sw" title="Pick color"><input type="color" data-s="${s}" data-k="dimColor" aria-label="Overlay color"><i></i></label><input class="hex" data-s="${s}" data-hk="dimColor" maxlength="7" spellcheck="false" aria-label="Overlay hex"></div></div>`;
};
$('#gShared').innerHTML=shared('g');$('#oShared').innerHTML=shared('o');$('#gOverlay').innerHTML=overlay('g');$('#oOverlay').innerHTML=overlay('o');

// frames + layers
world.innerHTML=rowLabels()+cards.map((c,i)=>`<div class="frame" data-card="${i}" tabindex="0" role="button" aria-label="${c.name}, ${c.w} by ${c.h}" style="left:${c.fx}px;top:${c.fy}px;width:${c.w}px;height:${c.h}px"><div class="lbl"><b>${c.label}</b><u class="own" hidden title="Has overrides">●</u></div><button class="fexp" data-open="${i}" title="Open editor" aria-label="Open editor for ${c.name}"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 2.5h4v4M13.5 2.5 9 7M6.5 13.5h-4v-4M2.5 13.5 7 9"/></svg></button><span class="fdim">${c.w} × ${c.h}</span><canvas width="${c.w}" height="${c.h}"></canvas></div>`).join('');
cards.forEach((c,i)=>{c.el=world.querySelector(`[data-card="${i}"]`);c.cv=c.el.querySelector('canvas');c.own=c.el.querySelector('.own')});
// frames that intersect the canvas viewport (any part); the GIF animation does nothing while this is empty
const seen=new Set();

// the built-in sample background; `restore` puts back frame positions saved on it
function sample(restore){
  const c=document.createElement('canvas');c.width=1600;c.height=1200;const g=c.getContext('2d');
  const lg=g.createLinearGradient(0,0,1600,1200);lg.addColorStop(0,'#1d3b53');lg.addColorStop(.55,'#3f6f6a');lg.addColorStop(1,'#e0a458');
  g.fillStyle=lg;g.fillRect(0,0,1600,1200);
  for(let i=0;i<9;i++){g.fillStyle=`rgba(255,255,255,${.04+i*.012})`;g.beginPath();g.arc(1150-i*40,380+i*20,320-i*30,0,7);g.fill()}
  g.fillStyle='rgba(10,20,30,.55)';g.beginPath();g.moveTo(0,1200);g.lineTo(0,820);g.lineTo(380,600);g.lineTo(700,860);g.lineTo(1050,640);g.lineTo(1600,900);g.lineTo(1600,1200);g.fill();
  const im=new Image();im.onload=()=>{if(!img){img=im;imgURL=im.src;imgSig='sample';$('#thumb').src=imgURL;if(restore)restore();cards.forEach(c=>clamp(c));drawAll();clearTimeout(H.t);H.last=snap()}};im.src=c.toDataURL();
}

// a photo larger than 2560 px is drawn on screen from a copy at that size (exports use the original)
let imgPrev=null,imgPrevOf=null;
function makePreview(){imgPrev=null;imgPrevOf=null;if(!img||anim)return;const w=img.naturalWidth||img.width,h=img.naturalHeight||img.height,k=2560/Math.max(w,h);if(k>=1)return;const c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(img,0,0,c.width,c.height);imgPrev=c;imgPrevOf=img}
function geom(c){const s=Math.max(c.w/img.width,c.h/img.height)*c.z;const dw=img.width*s,dh=img.height*s;return{dw,dh,mx:(dw-c.w)/2,my:(dh-c.h)/2}}
function clamp(c){if(!img)return;const g=geom(c);c.x=Math.max(-g.mx,Math.min(g.mx,c.x));c.y=Math.max(-g.my,Math.min(g.my,c.y))}
function wrap(ctx,text,maxW){
  const out=[];
  for(const para of text.split('\n')){
    let line='';
    for(const w of para.split(/\s+/).filter(Boolean)){const t=line?line+' '+w:w;if(ctx.measureText(t).width>maxW&&line){out.push(line);line=w}else line=t}
    if(line)out.push(line);
  }
  return out;
}
const dirty=new Set();let raf=0;
function draw(c){dirty.add(c);if(!raf)raf=requestAnimationFrame(flushDraw)}
// a frame is drawn only when it can be seen: inside the canvas viewport, not under the frame editor or the
// opaque AI window. The rest stay in `dirty` and are drawn when they come into view (applyView, closing)
// or when an export needs them (blobOf). Nothing is drawn while the app starts (booting).
let booting=true;
const guideEls=[document.getElementsByClassName('pg'),document.getElementsByClassName('gg')];
const seenIO=new IntersectionObserver(es=>{es.forEach(e=>e.isIntersecting?seen.add(e.target):seen.delete(e.target));flushSoon()},{root:vp});
cards.forEach(c=>seenIO.observe(c.el));
function onScreen(c){
  if(c===ed)return true;
  if(ed||!$('#ai').hidden)return false;
  const v=vp.getBoundingClientRect(),r=c.el.getBoundingClientRect();
  return r.right>v.left&&r.left<v.right&&r.bottom>v.top&&r.top<v.bottom;
}
function flushDraw(){
  cancelAnimationFrame(raf);raf=0;if(booting)return;let any=false;
  for(const c of dirty){if(c.hidden&&c!==ed)continue;if(!onScreen(c))continue;dirty.delete(c);try{drawNow(c)}catch(e){console.error(e)}any=true}
  if(any&&(guideHold||guideEls[0].length||guideEls[1].length))updateGuides();
}
const flushSoon=()=>{if(dirty.size&&!raf)raf=requestAnimationFrame(flushDraw)};
function drawNow(c,cv,k){
  if(!(cv instanceof HTMLCanvasElement)){cv=c.cv;k=1}k=k||1;
  const ctx=cv.getContext('2d'),W=c.w,H=c.h,m=Math.min(W,H);ctx.setTransform(k,0,0,k,0,0);
  ctx.shadowColor='transparent';ctx.fillStyle='#222';ctx.fillRect(0,0,W,H);
  if(img){const g=geom(c);ctx.drawImage(cv===c.cv&&imgPrev&&imgPrevOf===img?imgPrev:img,(W-g.dw)/2+c.x,(H-g.dh)/2+c.y,g.dw,g.dh)}
  const dim=+eff(c,'dim'),pos=eff(c,'pos'),align=eff(c,'align'),subAlign=eff(c,'subAlign');
  if(dim>0){
    const dc=eff(c,'dimColor');
    if(pos==='center'){ctx.fillStyle=rgba(dc,dim*.55);ctx.fillRect(0,0,W,H)}
    else{const top=pos==='top';const gr=ctx.createLinearGradient(0,top?0:H,0,top?H*.7:H*.3);gr.addColorStop(0,rgba(dc,dim));gr.addColorStop(1,rgba(dc,0));ctx.fillStyle=gr;ctx.fillRect(0,0,W,H)}
  }
  const title=+eff(c,'size')>0?String(eff(c,'title')).trim():'',sub=+eff(c,'subSize')>0?G.sub.trim():'',font=G.font;
  const pT=m*+eff(c,'padT'),pR=m*+eff(c,'padR'),pB=m*+eff(c,'padB'),pL=m*+eff(c,'padL'),maxW=Math.max(40,W-pL-pR);
  const weight=G.weight;
  // subtitle wraps to the same text width as the title; a single word wider than that is squeezed by fillText's maxWidth
  const ss=m*.032*+eff(c,'subSize'),slh=ss*+G.subLh,subLsPx=ss*+G.subLs,subFontStr=`${G.subWeight} ${ss}px "${G.subFont}"`;let subLines=[];
  // letter spacing goes through the canvas itself, so measuring and wrapping include it
  if(sub){ctx.font=subFontStr;ctx.letterSpacing=subLsPx+'px';subLines=wrap(ctx,sub,maxW)}
  // text layout is cached per frame; it only changes when text, fonts or spacing change
  const lk=[W,H,title,sub,font,weight,G.subFont,G.subWeight,eff(c,'size'),eff(c,'subSize'),eff(c,'gap'),G.lh,G.ls,G.subLh,G.subLs,maxW,document.fonts.status].join('|');
  let size,lines,lh;
  if(c._lk===lk){({size,lines,lh}=c._lay)}else{
    size=m*.085*+eff(c,'size');lines=[];lh=0;
    const room=H*.55-(subLines.length?subLines.length*slh+m*+eff(c,'gap'):0);
    for(let k=0;k<40;k++){
      ctx.font=`${weight} ${size}px "${font}"`;ctx.letterSpacing=(size*+G.ls)+'px';lines=title?wrap(ctx,title,maxW):[];lh=size*+G.lh;
      if(lines.length*lh<=room&&lines.every(l=>ctx.measureText(l).width<=maxW))break;size*=.93;
    }
    c._lk=lk;c._lay={size,lines,lh};
  }
  const gap=subLines.length&&lines.length?m*+eff(c,'gap'):0;
  const block=lines.length*lh+subLines.length*slh+gap;
  let y=pos==='top'?pT:pos==='center'?pT+(H-pT-pB-block)/2:H-pB-block;
  // title and subtitle are aligned each on its own (Title align, Subtitle align) within the same text width
  const xOf=a=>a==='center'?pL+maxW/2:a==='right'?W-pR:pL,taOf=a=>a==='center'||a==='right'?a:'left';
  const ax=xOf(align),sax=xOf(subAlign);ctx.textAlign=taOf(align);ctx.textBaseline='top';
  // title and subtitle each have their own shadow switch
  const shade=on=>{if(on){ctx.shadowColor='rgba(0,0,0,.45)';ctx.shadowBlur=m*.02*k;ctx.shadowOffsetY=m*.004*k}else{ctx.shadowColor='transparent';ctx.shadowBlur=0;ctx.shadowOffsetY=0}};
  shade(eff(c,'shadow'));
  // the canvas adds the spacing after the last letter too; shift right- and center-aligned lines back by it
  const lsx=(px,a=align)=>a==='right'?px:a==='center'?px/2:0;
  const tls=size*+G.ls;ctx.fillStyle=rgba(G.color,G.colorO);ctx.font=`${weight} ${size}px "${font}"`;ctx.letterSpacing=tls+'px';
  for(const l of lines){ctx.fillText(l,ax+lsx(tls),y+(lh-size)/2);y+=lh}
  if(cv===c.cv&&c===ed)updEdBg();
  if(cv===c.cv)c.gapBox=gap>0?{t:y,h:gap,l:pL,r:pR}:null;
  if(subLines.length){y+=gap;shade(eff(c,'subShadow'));ctx.fillStyle=rgba(G.subColor,G.subColorO);ctx.font=subFontStr;ctx.letterSpacing=subLsPx+'px';ctx.textAlign=taOf(subAlign);for(const l of subLines){ctx.fillText(l,sax+lsx(subLsPx,subAlign),y+(slh-ss)/2,maxW);y+=slh}}
  ctx.letterSpacing='0px';
}
function drawAll(){cards.forEach(c=>draw(c));saveSoon()}

// networks panel: reorder rows by dragging, click to select
const EYE='<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M1.5 8s2.4-4.5 6.5-4.5S14.5 8 14.5 8 12.1 12.5 8 12.5 1.5 8 1.5 8z"/><circle cx="8" cy="8" r="2"/></svg>',EYEOFF='<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M2.5 5.5C1.8 6.6 1.5 8 1.5 8s2.4 4.5 6.5 4.5c1.3 0 2.4-.4 3.3-1M6 3.8c.6-.2 1.3-.3 2-.3 4.1 0 6.5 4.5 6.5 4.5s-.5.9-1.4 2"/><path d="M2 2l12 12"/></svg>';
const eyeBtn=(on,attr,label)=>`<button class="eye${on?'':' off'}" ${attr} title="${on?'Hide':'Show'} ${label}" aria-label="${on?'Hide':'Show'} ${label}">${on?EYE:EYEOFF}</button>`;
const grip='<svg width="10" height="14" viewBox="0 0 10 14" fill="currentColor"><circle cx="3" cy="3" r="1.2"/><circle cx="7" cy="3" r="1.2"/><circle cx="3" cy="7" r="1.2"/><circle cx="7" cy="7" r="1.2"/><circle cx="3" cy="11" r="1.2"/><circle cx="7" cy="11" r="1.2"/></svg>';
function renderNets(){
  $('#nets').innerHTML=X.order.map(net=>{const fs=cards.filter(c=>c.net===net);return `<div class="netg" data-net="${net}"><div class="net"><span class="grip">${grip}</span><span class="nn">${net}</span><small>${fs.length}</small>${eyeBtn(fs.some(c=>!c.hidden),`data-eyen="${net}"`,net)}</div>${fs.map(c=>`<div class="fitem${c.hidden?' hid':''}" data-fi="${cards.indexOf(c)}" role="button" tabindex="0"><span>${c.label}</span><i hidden></i><small>${c.w}×${c.h}</small>${eyeBtn(!c.hidden,`data-eyef="${cards.indexOf(c)}"`,c.name)}</div>`).join('')}</div>`}).join('');
  syncNets();
}
function syncNets(){
  $('#nets').querySelectorAll('.fitem').forEach(b=>{const c=cards[+b.dataset.fi];b.classList.toggle('sel',sels.includes(c));b.querySelector('i').hidden=!Object.keys(c.ov).length});
  $('#nets').querySelectorAll('.netg').forEach(g=>{const fs=cards.filter(c=>c.net===g.dataset.net);g.classList.toggle('hid',fs.every(c=>c.hidden));g.querySelector('.net').classList.toggle('sel',fs.length>1&&fs.every(c=>sels.includes(c)))});
}
function applyLeft(){menuSync();document.body.classList.toggle('lc',!X.left);$('#lt').setAttribute('aria-pressed',String(!!X.left));applyEmpty()}
// canvas empty state: when every frame is hidden, point to the eye buttons in the Networks panel (and to the panel toggle while it is closed)
function applyEmpty(){const none=!cards.some(c=>!c.hidden);$('#vpEmpty').hidden=!none;if(none)$('#vpEmptyT').textContent=X.left?'Show them with the eye buttons in the Networks panel on the left.':'Open the Networks panel with the button at the top left, then show frames with the eye buttons.'}
$('#lt').onclick=()=>{X.left=!X.left;applyLeft();saveSoon()};
{
  const box=$('#nets');let d=null;
  box.addEventListener('pointerdown',e=>{
    if(e.target.closest('.eye'))return;
    const h=e.target.closest('.net');if(!h||e.button!==0)return;
    d={g:h.parentNode,y:e.clientY,moved:false,add:e.shiftKey||e.metaKey||e.ctrlKey};h.setPointerCapture(e.pointerId);e.preventDefault();
  });
  box.addEventListener('pointermove',e=>{
    if(!d)return;
    if(!d.moved&&Math.abs(e.clientY-d.y)<4)return;
    d.moved=true;d.g.classList.add('drag');
    const others=[...box.querySelectorAll('.netg')].filter(g=>g!==d.g);
    const next=others.find(g=>{const r=g.getBoundingClientRect();return e.clientY<r.top+r.height/2});
    if(next){if(d.g.nextElementSibling!==next)box.insertBefore(d.g,next)}else if(box.lastElementChild!==d.g)box.appendChild(d.g);
  });
  const end=()=>{
    if(!d)return;const g=d.g;g.classList.remove('drag');
    if(d.moved){X.order=[...box.querySelectorAll('.netg')].map(x=>x.dataset.net);layout();saveSoon()}
    else{selectNet(g.dataset.net,d.add);if(sels.length)zoomToSel()}
    d=null;
  };
  box.addEventListener('keydown',e=>{const b=e.target.closest('.fitem');if(b&&(e.key==='Enter'||e.key===' ')&&e.target===b){e.preventDefault();b.click()}});
  box.addEventListener('pointerup',end);box.addEventListener('pointercancel',end);
  box.addEventListener('click',e=>{
    const ef=e.target.closest('[data-eyef]'),en=e.target.closest('[data-eyen]');
    if(ef||en){
      const list=ef?[cards[+ef.dataset.eyef]]:cards.filter(c=>c.net===en.dataset.eyen);
      const hide=ef?!list[0].hidden:list.some(c=>!c.hidden);
      list.forEach(c=>{c.hidden=hide});
      if(hide){const keep=sels.filter(c=>!c.hidden);if(keep.length!==sels.length){sels=keep;sel=sels[sels.length-1]||null}}
      layout();renderNets();syncUI();saveSoon();if(!V.touched)fitAll();return;
    }
    const b=e.target.closest('.fitem');if(!b)return;const c=cards[+b.dataset.fi];if(c.hidden)return;if(ed){openEd(c);return}select(c,e.shiftKey||e.metaKey||e.ctrlKey);if(sels.length)revealSel()});
}
// slider fill
function paint(el){const a=+el.min||0,b=+el.max||100,v=+el.value;el.style.setProperty('--pf',String(Math.max(0,Math.min(1,(v-a)/(b-a)))))}
document.addEventListener('input',e=>{if(e.target.type==='range'){paint(e.target);if(e.target.dataset.k==='gap')setTimeout(updateGuides,0)}});
const rgba=(h,o)=>{const n=parseInt(h.slice(1),16);return `rgba(${n>>16&255},${n>>8&255},${n&255},${o})`};
function syncColors(){
  document.querySelectorAll('[data-hk]').forEach(el=>{const k=el.dataset.hk,o=el.dataset.s==='o'&&sel,v=o?eff(sel,k):G[k],mixed=o&&sels.some(x=>eff(x,k)!==v);
    if(el!==document.activeElement){el.value=mixed?'':v.slice(1).toUpperCase();el.placeholder=mixed?'Mixed':''}
    const sw=el.parentNode.querySelector('.sw i');sw.style.setProperty('--swc',rgba(v,G[k+'O']??1))});
  document.querySelectorAll('[data-ok]').forEach(el=>{if(el!==document.activeElement)el.value=Math.round(G[el.dataset.ok]*100)});
}
document.addEventListener('change',e=>{
  const n=e.target;
  if(n.dataset&&n.dataset.hk){let h=String(n.value).trim().replace(/^#/,'');if(/^[0-9a-f]{3}$/i.test(h))h=h.split('').map(c=>c+c).join('');if(/^[0-9a-f]{6}$/i.test(h))set(n.dataset.s||'g',n.dataset.hk,'#'+h.toLowerCase());else syncUI();return}
  if(n.dataset&&n.dataset.ok){const v=parseFloat(String(n.value).replace(',','.'));if(isNaN(v))syncUI();else set('g',n.dataset.ok,Math.max(0,Math.min(100,v))/100)}
});
document.addEventListener('keydown',e=>{const n=e.target;if(n.dataset&&(n.dataset.hk||n.dataset.ok)){if(e.key==='Enter')n.blur();if(e.key==='Escape'){syncUI();n.blur()}if(n.dataset.ok&&(e.key==='ArrowUp'||e.key==='ArrowDown')){e.preventDefault();n.value=Math.max(0,Math.min(100,(parseFloat(n.value)||0)+(e.key==='ArrowUp'?1:-1)*(e.shiftKey?10:1)));n.dispatchEvent(new Event('change',{bubbles:true}))}}});
// inspector sync
// a sidebar label too long for its column is cut with … and shows its full text on hover
// (in front of any hint the label already had, such as "Double-click to restore the global value")
// the label column is 30% of the sidebar but never wider than its widest visible label + 4px (--lcMax)
function fitLabels(){
  const side=$('#side'),pls=[...side.querySelectorAll('.prow:not(.full):not(.tog)>.pl')].filter(l=>l.offsetParent);
  // a label's own text width (a Range around its text), not its box, which fills the column
  const textW=l=>{const r=document.createRange();r.selectNodeContents(l);return r.getBoundingClientRect().width};
  // plus 4px of air between the widest label and its control
  if(pls.length)side.style.setProperty('--lcMax',Math.ceil(Math.max(...pls.map(textW)))+4+'px');
  document.querySelectorAll('#side .pl').forEach(l=>{
    const tip=l.dataset.tip!==undefined?l.dataset.tip:(l.dataset.tip=l.getAttribute('title')||'');
    if(!l.offsetParent)return;
    const full=l.textContent.trim(),cut=l.scrollWidth>l.clientWidth+1,v=cut?(tip?full+' · '+tip:full):tip;
    if(v)l.setAttribute('title',v);else l.removeAttribute('title');
  });
}
function syncUI(){menuSync();
  document.querySelectorAll('[data-k]').forEach(el=>{
    const s=el.dataset.s,k=el.dataset.k;
    const v=s==='g'?G[k]:s==='o'?(sel?eff(sel,k):G[k]):s==='e'?(sel?exOf(sel,k):X[k]):X[k];
    const mixed=(s==='o'&&sels.some(x=>eff(x,k)!==v))||(s==='e'&&sels.some(x=>exOf(x,k)!==v));
    const row=el.closest('[data-f]');if(row)row.classList.toggle('mixed',mixed);
    if(mixed&&(el.classList.contains('seg'))){el.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed','false'));return}
    if(el.classList.contains('seg'))el.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===v)));
    else if(el.type==='checkbox')el.checked=!!v;
    else if(el.tagName==='TEXTAREA'&&s==='o'){if(el!==document.activeElement){el.value=mixed?'':v;el.placeholder=mixed?'Mixed':''}}
    else if((el.type==='range'||el.type==='color'||el!==document.activeElement)&&el.value!==String(v))el.value=v;
    const out=el.parentNode.querySelector('.v');if(out&&fmtV[k]&&out!==document.activeElement)out.value=mixed?'Mixed':fmtV[k](+v);
    if(mixed&&el.type==='checkbox')el.indeterminate=true;else if(el.type==='checkbox')el.indeterminate=false;
  });
  document.querySelectorAll('[data-pk]').forEach(el=>{
    const s=el.dataset.s,k=el.dataset.pk,v=s==='o'?(sel?eff(sel,k):G[k]):G[k];
    const mixed=s==='o'&&sels.some(x=>eff(x,k)!==v);
    if(el!==document.activeElement){el.value=mixed?'':String(Math.round(v*1000)/10);el.placeholder=mixed?'Mixed':''}
  });
  document.querySelectorAll('.oscope [data-g]').forEach(g=>g.classList.toggle('ovr',sels.some(x=>PADS.some(([k])=>x.ov[k]!==undefined))));
  document.querySelectorAll('.oscope [data-f]').forEach(f=>f.classList.toggle('ovr',sels.some(x=>x.ov[f.dataset.f]!==undefined)));
  // a global text style row is blue while it no longer follows its Settings default
  $('#pGlobal').querySelectorAll('[data-s="g"][data-k]').forEach(el=>{if(DMAP[el.dataset.k])el.closest('.prow').classList.toggle('ovr',ownG(el.dataset.k))});
  $('#eShared').querySelectorAll('[data-f]').forEach(f=>f.classList.toggle('ovr',sels.some(x=>x.exp[f.dataset.f]!==undefined)));
  cards.forEach(c=>{c.own.hidden=!Object.keys(c.ov).length&&!Object.keys(c.exp).length;c.el.classList.toggle('sel',sels.includes(c))});
  world.querySelectorAll('.rlbl').forEach(l=>l.classList.toggle('sel',netSel(l.dataset.net)));
  fcSync();
  document.querySelectorAll('input[type=range]').forEach(paint);syncColors();markImg();updateGuides();if($('#nets').firstChild)syncNets();
  $('#pGlobal').hidden=!!sel;$('#pFrame').hidden=!sel;
  const multi=sels.length>1;$('#imgSec').hidden=multi;
  {const labs=[...new Set(sels.map(exLabel))],t=labs.length===1?labs[0]:'mixed';$('#dlSel').textContent=(multi?`Export selected (${sels.length})`:(desk&&desk.fs?'Save frame':'Export frame'))+(sel?` · ${t}`:'')}
  $('#oNote').hidden=!sels.some(x=>Object.keys(x.ov).length);
  $('#oNote').textContent=multi?`Editing ${sels.length} frames at once. "Mixed" means the values differ.`:'Affects this frame only. Blue values are overridden. Double-click a blue label to restore the global value.';
  if(multi){$('#selName').textContent=`Selected: ${sels.length}`;$('#selSize').textContent=''}
  else if(sel){$('#selName').textContent=sel.name;$('#selSize').textContent=`${sel.w}×${sel.h}`;$('#imgZoom').value=sel.z;$('#imgZoomV').value=Math.round(sel.z*100)+'%';}
  $('#docName').textContent=G.title.trim()?'/ '+G.title.trim().slice(0,40):'';
  // labels are measured again only when the visible panel or its sections change
  const lk=$('#pFrame').hidden+'|'+(sels.length>1)+'|'+X.closedSecs.join();if(lk!==fitKey){fitKey=lk;fitLabels()}
}
let fitKey='',fitRaf=0;
function fitSoon(){if(!fitRaf)fitRaf=requestAnimationFrame(()=>{fitRaf=0;fitLabels()})}
function set(s,k,v){
  if(s==='g'){G[k]=v;if(DMAP[k]&&!ownG(k))G.own=[...G.own,k];if(k==='font'||k==='subFont'||k==='weight'||k==='subWeight')loadFont();drawAll()}
  else if(s==='o'){if(!sels.length)return;sels.forEach(x=>{x.ov[k]=v;draw(x)})}
  else if(s==='e'){if(!sels.length)return;sels.forEach(x=>{x.exp[k]=v})}
  else{X[k]=v;if(k==='theme')applyTheme();if(k==='hideHints')applyHints();if(DKS.has(k)){if(followDefaults())loadFont();else drawAll()}if(SETK.includes(k))toMain()}
  syncSoon();saveSoon();
}
// many inputs per frame (a slider drag) sync the controls once
let syncRaf=0;function syncSoon(){if(!syncRaf)syncRaf=requestAnimationFrame(()=>{syncRaf=0;syncUI()})}
document.addEventListener('input',e=>{
  const el=e.target,k=el.dataset&&el.dataset.k;if(!k)return;
  set(el.dataset.s,k,el.type==='checkbox'?el.checked:el.type==='range'?+el.value:el.value);
});
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-k] > button');
  if(b){const g=b.parentNode;set(g.dataset.s,g.dataset.k,b.dataset.v);return}
});
document.addEventListener('change',e=>{
  const n=e.target;if(!n.classList||!n.classList.contains('num'))return;
  const r=n.parentNode.querySelector('input[type=range]');if(!r)return;
  let v=parseFloat(String(n.value).replace(',','.'));
  if(isNaN(v)){syncUI();return}
  v=Math.max(+r.min,Math.min(+r.max,v/100));
  if(n.id==='imgZoomV'){if(sel)setZoom(sel,v);syncUI();return}
  set(r.dataset.s,r.dataset.k,v);
});
document.addEventListener('change',e=>{
  const n=e.target;if(!n.dataset||!n.dataset.pk)return;
  let v=parseFloat(String(n.value).replace(',','.'));
  if(isNaN(v)){syncUI();return}
  set(n.dataset.s,n.dataset.pk,Math.max(0,Math.min(30,v))/100);
});
document.addEventListener('keydown',e=>{const n=e.target;if(n.dataset&&n.dataset.pk&&(e.key==='ArrowUp'||e.key==='ArrowDown')){e.preventDefault();const cur=parseFloat(n.value)||0;n.value=Math.max(0,Math.min(30,cur+(e.key==='ArrowUp'?1:-1)*(e.shiftKey?10:1)));n.dispatchEvent(new Event('change',{bubbles:true}))}});
document.addEventListener('keydown',e=>{const n=e.target;if(!n.classList||!n.classList.contains('num')||(e.key!=='ArrowUp'&&e.key!=='ArrowDown'))return;
  const r=n.parentNode.querySelector('input[type=range]');if(!r)return;e.preventDefault();
  const d=(e.key==='ArrowUp'?1:-1)*(e.shiftKey?0.1:0.01);let v=+(+r.value+d).toFixed(4);v=Math.max(+r.min,Math.min(+r.max,v));
  r.value=v;r.dispatchEvent(new Event('input',{bubbles:true}));n.value=fmtV[r.dataset.k]?fmtV[r.dataset.k](v):Math.round(v*100)+'%';
});
document.addEventListener('keydown',e=>{const n=e.target;if(n.classList&&(n.classList.contains('num')||n.classList.contains('pin'))){if(e.key==='Enter')n.blur();if(e.key==='Escape'){syncUI();n.blur()}}});
document.addEventListener('dblclick',e=>{
  if(e.target.closest('#imgRow.ovr .pl')){if(sel){sel.x=0;sel.y=0;setZoom(sel,1)}return}
  const cell=e.target.closest('.oscope .pcell.ovr span');
  if(cell){const k=cell.parentNode.dataset.f;sels.forEach(x=>{delete x.ov[k];draw(x)});syncUI();saveSoon();return}
  // a blue global text style label goes back to its Settings default
  const gp=e.target.closest('#pGlobal .prow.ovr>.pl');
  if(gp){const keys=[...gp.parentNode.querySelectorAll('[data-s="g"][data-k]')].map(el=>el.dataset.k).filter(k=>DMAP[k]);if(keys.length){resetGlobal(keys);return}}
  const ep=e.target.closest('#eShared .ovr>.pl');
  if(ep){const k=ep.parentNode.dataset.f;sels.forEach(x=>delete x.exp[k]);syncUI();saveSoon();return}
  const pl=e.target.closest('.oscope .ovr>.pl');if(!pl)return;
  const row=pl.parentNode,keys=row.dataset.g==='pad'?PADS.map(p=>p[0]):[row.dataset.f];
  sels.forEach(x=>{keys.forEach(k=>delete x.ov[k]);draw(x)});syncUI();saveSoon();
});
$('#resetG').onclick=async()=>{if(!await ask('Reset to defaults?','Fonts, sizes, colours, layout, title and subtitle go back to their defaults, and the image to the sample picture. Frame overrides stay. Undo brings back the settings and texts, not the image.','Reset'))return;
  if(exporting)return toast('Wait for the export to finish');
  // the state before the reset goes onto the undo stack, so Undo brings the settings and texts back
  histCommit();const before=H.last;STYLE.forEach(k=>G[k]=defOf(k));G.own=[];G.title=DEF.title;G.sub=DEF.sub;
  // the image: the stored one is forgotten, positions reset, the sample comes back (sample() draws once it loads)
  if(anim){anim.frames.forEach(f=>f.bm.close&&f.bm.close());anim=null}
  if(imgURL&&imgURL.startsWith('blob:'))URL.revokeObjectURL(imgURL);
  img=null;imgPrev=null;imgPrevOf=null;imgURL='';imgSig='';cards.forEach(c=>{c.z=1;c.x=0;c.y=0});animUI();
  idb('readwrite',s=>s.delete('img')).catch(()=>{});sample();
  loadFont();drawAll();syncUI();clearTimeout(H.t);if(before!==null){H.undo.push(before);if(H.undo.length>40)H.undo.shift();H.redo=[]}H.last=snap();histUI();toast('Reset to defaults')};
$('#resetO').onclick=()=>{if(!sels.length)return;sels.forEach(x=>{x.ov={};draw(x)});syncUI();saveSoon();toast(sels.length>1?'Selected frames use the global style':'Frame uses the global style')};
$('#resetAll').onclick=async()=>{if(!cards.some(c=>Object.keys(c.ov).length||Object.keys(c.exp).length))return toast('No frame has overrides');if(!await ask('Reset all overrides?','Every frame goes back to the global settings. You can undo this.','Reset'))return;cards.forEach(c=>{c.ov={};c.exp={}});drawAll();syncUI();toast('Overrides cleared on all frames')};
$('#imgZoom').addEventListener('input',()=>sel&&setZoom(sel,+$('#imgZoom').value));

$('#z100').onclick=()=>zoomToSel(1);
$('#zSel').onclick=()=>zoomToSel();
function applySw(){X.sw=Math.max(320,Math.min(600,Math.round(+X.sw||320)));X.lw=Math.max(180,Math.min(420,Math.round(+X.lw||220)));X.aw=Math.max(224,Math.min(1300,Math.round(+X.aw||324)));const r=document.documentElement.style;r.setProperty('--sw',X.sw+'px');r.setProperty('--lw',X.lw+'px');r.setProperty('--aw',X.aw+'px');
  [['#rsz',X.sw,320,600],['#rszL',X.lw,180,420],['#rszA',X.aw,224,1300]].forEach(([q,v,a,b])=>{const h=$(q);if(h){h.setAttribute('aria-valuenow',v);h.setAttribute('aria-valuemin',a);h.setAttribute('aria-valuemax',b)}})}
{
  [['#rsz','sw',-1,320],['#rszL','lw',1,220],['#rszA','aw',-1,324]].forEach(([id,key,dir,def])=>{
    const h=$(id);let d=null;
    h.addEventListener('pointerdown',e=>{d={x:e.clientX,w:X[key]};h.setPointerCapture(e.pointerId);h.classList.add('on');document.body.classList.add('resizing');e.preventDefault()});
    let rq=0;h.addEventListener('pointermove',e=>{if(!d)return;X[key]=d.w+dir*(e.clientX-d.x);if(!rq)rq=requestAnimationFrame(()=>{rq=0;applySw()})});
    const end=()=>{if(!d)return;d=null;h.classList.remove('on');document.body.classList.remove('resizing');saveSoon()};
    h.addEventListener('pointerup',end);h.addEventListener('pointercancel',end);
    h.addEventListener('dblclick',()=>{X[key]=def;applySw();saveSoon()});
    // ←/→ move the handle 16 px (Shift: 48)
    h.addEventListener('keydown',e=>{if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;e.preventDefault();X[key]+=(e.key==='ArrowRight'?1:-1)*dir*(e.shiftKey?48:16);applySw();saveSoon()});
  });
}
// theme: own choice wins; "auto" follows the host's data-theme, then the system
const mq=matchMedia('(prefers-color-scheme: dark)');
// the hint line at the bottom of the canvas (.hud) can be turned off in Settings → General
function applyHints(){menuSync();$('#hud').hidden=!!X.hideHints}
function applyTheme(){menuSync();
  const r=document.documentElement,host=r.getAttribute('data-theme');
  const t=X.theme!=='auto'?X.theme:(host==='dark'||host==='light'?host:(mq.matches?'dark':'light'));
  r.style.colorScheme=t;r.toggleAttribute('data-dark',t==='dark');
  // the window behind the page takes the page's background colour (the --canvas token) and the theme's title bar
  if(window.__native){const rgb=(getComputedStyle(document.body).backgroundColor.match(/\d+/g)||[]).slice(0,3).map(Number);
    __native.invoke('set_window_theme',{theme:X.theme==='auto'?null:t,rgb:rgb.length===3?rgb:null}).catch(()=>{})}
}
mq.addEventListener('change',applyTheme);
new MutationObserver(applyTheme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
function select(c,add){
  const before=sels.map(c=>c.id).join();
  if(add&&c){sels=sels.includes(c)?sels.filter(x=>x!==c):[...sels,c]}else sels=c?[c]:[];
  sel=sels[sels.length-1]||null;
  if(sels.map(c=>c.id).join()!==before){syncUI();saveSoon()}
}


// viewport: pan / zoom
function applyView(){world.style.transform=`translate(${V.px}px,${V.py}px) scale(${V.z})`;world.style.setProperty('--z',V.z);$('#zTxt').textContent=Math.round(V.z*100)+'%';flushSoon()}
let viewRaf=0;const viewSoon=()=>{if(!viewRaf)viewRaf=requestAnimationFrame(()=>{viewRaf=0;applyView()})};
function zoomAt(nz,mx,my){nz=Math.max(.02,Math.min(4,nz));V.px=mx-(mx-V.px)*nz/V.z;V.py=my-(my-V.py)*nz/V.z;V.z=nz;V.touched=true;viewSoon()}
function fitBox(x,y,w,h,maxZ,padL){padL=padL||0;const r=vp.getBoundingClientRect(),m=60;const z=Math.min((r.width-m*2-padL)/w,(r.height-m*2)/h,maxZ||4);V.z=Math.max(.02,z);V.px=padL/2+r.width/2-(x+w/2)*V.z;V.py=r.height/2-(y+h/2)*V.z;applyView()}
function fitAll(){let x1=1e9,y1=1e9,x2=-1e9,y2=-1e9;const vc=cards.filter(c=>!c.hidden);if(!vc.length)return;vc.forEach(c=>{x1=Math.min(x1,c.fx);y1=Math.min(y1,c.fy-40);x2=Math.max(x2,c.fx+c.w);y2=Math.max(y2,c.fy+c.h)});fitBox(x1,y1,x2-x1,y2-y1,1,130)}
function selBox(){let x1=1e9,y1=1e9,x2=-1e9,y2=-1e9;sels.forEach(c=>{x1=Math.min(x1,c.fx);y1=Math.min(y1,c.fy);x2=Math.max(x2,c.fx+c.w);y2=Math.max(y2,c.fy+c.h)});return{x:x1,y:y1,w:x2-x1,h:y2-y1}}
function zoomToSel(z){if(!sels.length)return;if(sels.length>1){V.touched=true;const b=selBox();if(z){const r=vp.getBoundingClientRect();V.z=z;V.px=r.width/2-(b.x+b.w/2)*z;V.py=r.height/2-(b.y+b.h/2)*z;applyView()}else fitBox(b.x,b.y-40,b.w,b.h+40,4);return}V.touched=true;if(z){const r=vp.getBoundingClientRect();V.z=z;V.px=r.width/2-(sel.fx+sel.w/2)*z;V.py=r.height/2-(sel.fy+sel.h/2)*z;applyView()}else fitBox(sel.fx,sel.fy-40,sel.w,sel.h+40,4)}
function revealSel(){const r=vp.getBoundingClientRect();const x=V.px+sel.fx*V.z,y=V.py+sel.fy*V.z,w=sel.w*V.z,h=sel.h*V.z;if(x<0||y<0||x+w>r.width||y+h>r.height)zoomToSel()}
$('#zIn').onclick=()=>{const r=vp.getBoundingClientRect();zoomAt(V.z*1.25,r.width/2,r.height/2)};
$('#zOut').onclick=()=>{const r=vp.getBoundingClientRect();zoomAt(V.z/1.25,r.width/2,r.height/2)};
const ZL=[10,25,50,75,100,125,150,200];
function zCenter(z){const r=vp.getBoundingClientRect();zoomAt(z,r.width/2,r.height/2)}
function openZMenu(){
  const m=$('#zMenu'),cur=Math.round(V.z*100);
  m.innerHTML=ZL.map(v=>`<button role="menuitemradio" aria-checked="${v===cur}" data-zl="${v}">${v}%${v===100?'<small>Shift+0</small>':''}</button>`).join('')+
  '<hr><button role="menuitem" data-za="in">Zoom in<small>+</small></button><button role="menuitem" data-za="out">Zoom out<small>−</small></button><hr><button role="menuitem" data-za="fit">Zoom to fit<small>Shift+1</small></button><button role="menuitem" data-za="sel">Zoom to selection<small>Shift+2</small></button>';
  m.hidden=false;$('#zVal').setAttribute('aria-expanded','true');(m.querySelector('[aria-checked=true]')||m.querySelector('button')).focus();
}
function closeZMenu(){$('#zMenu').hidden=true;$('#zVal').setAttribute('aria-expanded','false')}
$('#zVal').onclick=e=>{e.stopPropagation();$('#zMenu').hidden?openZMenu():closeZMenu()};
$('#zMenu').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;e.stopPropagation();
  if(b.dataset.zl)zCenter(+b.dataset.zl/100);
  else if(b.dataset.za==='in')zCenter(V.z*1.25);
  else if(b.dataset.za==='out')zCenter(V.z/1.25);
  else if(b.dataset.za==='fit'){V.touched=true;fitAll()}
  else if(b.dataset.za==='sel')zoomToSel();
  closeZMenu();
});
$('#zMenu').addEventListener('keydown',e=>{
  const items=[...$('#zMenu').querySelectorAll('button')],i=items.indexOf(document.activeElement);
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();e.stopPropagation();items[(i+(e.key==='ArrowDown'?1:-1)+items.length)%items.length].focus()}
  else if(e.key==='Escape'){closeZMenu();$('#zVal').focus()}
});
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.zwrap'))closeZMenu()});
new ResizeObserver(()=>{if(!V.touched)fitAll();flushSoon()}).observe(vp);

let act=null,lastDown=null;
// two-finger pinch on touch screens: zoom around the midpoint and pan with it
const pts=new Map();let pinch=null;
const pinchStart=()=>{const [a,b]=[...pts.values()],r=vp.getBoundingClientRect();pinch={d:Math.hypot(a.x-b.x,a.y-b.y)||1,z:V.z,px:V.px,py:V.py,cx:(a.x+b.x)/2-r.left,cy:(a.y+b.y)/2-r.top}};
vp.addEventListener('pointerdown',e=>{
  if(e.target.closest('.fv,.hud,.fbtn'))return;
  if(e.target.closest('[data-open]'))return;
  if(e.pointerType==='touch'){pts.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pts.size===2){pinchStart();act=null;try{vp.setPointerCapture(e.pointerId)}catch(_){}e.preventDefault();return}}
  // a click on the canvas takes focus off any control, canvas ones (sidebar toggle, frames, row labels) included
  const ae=document.activeElement;if(ae&&ae!==document.body&&!ae.contains(e.target)&&ae.blur)ae.blur();
  const fr=e.target.closest('.frame');lastDown=fr;
  if(fr){const c=cards[+fr.dataset.card],add=e.shiftKey||e.metaKey||e.ctrlKey;if(add||!sels.includes(c)||sels.length===1)select(c,add)}
  if(e.button!==0&&e.button!==1)return;
  const rl=e.target.closest('.rlbl');
  if(e.button===0&&!fr&&!rl&&!spaceHeld&&e.pointerType!=='touch'){
    const add=e.shiftKey||e.metaKey||e.ctrlKey,el=document.createElement('div');el.className='marq';el.hidden=true;vp.appendChild(el);
    act={t:'marq',x:e.clientX,y:e.clientY,moved:false,add,base:add?[...sels]:[],el};
    vp.setPointerCapture(e.pointerId);e.preventDefault();return;
  }
  act={t:'pan',x:e.clientX,y:e.clientY,px:V.px,py:V.py,moved:false,bg:!fr&&!rl,net:rl?rl.dataset.net:null};vp.classList.add('panning');
  vp.setPointerCapture(e.pointerId);e.preventDefault();
});
vp.addEventListener('pointermove',e=>{
  if(pts.has(e.pointerId))pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pinch&&pts.size>=2){
    const [a,b]=[...pts.values()],r=vp.getBoundingClientRect(),cx=(a.x+b.x)/2-r.left,cy=(a.y+b.y)/2-r.top;
    const nz=Math.max(.02,Math.min(4,pinch.z*Math.hypot(a.x-b.x,a.y-b.y)/pinch.d));
    V.px=cx-(pinch.cx-pinch.px)*nz/pinch.z;V.py=cy-(pinch.cy-pinch.py)*nz/pinch.z;V.z=nz;V.touched=true;applyView();return;
  }
  if(!act)return;
  if(Math.abs(e.clientX-act.x)+Math.abs(e.clientY-act.y)>3)act.moved=true;
  if(act.t==='marq'){if(act.moved)marqMove(e);return}
  V.px=act.px+e.clientX-act.x;V.py=act.py+e.clientY-act.y;V.touched=true;applyView()
});
// marquee: every visible frame the rectangle touches is selected; Shift/Cmd adds to what was selected before
function setSels(list){const before=sels.map(c=>c.id).join();sels=list;sel=sels[sels.length-1]||null;if(sels.map(c=>c.id).join()!==before){syncUI();saveSoon()}}
function marqMove(e){
  const r=vp.getBoundingClientRect(),l=Math.min(act.x,e.clientX),t=Math.min(act.y,e.clientY),rr=Math.max(act.x,e.clientX),b=Math.max(act.y,e.clientY);
  const el=act.el;el.hidden=false;el.style.left=(l-r.left)+'px';el.style.top=(t-r.top)+'px';el.style.width=(rr-l)+'px';el.style.height=(b-t)+'px';
  const hit=cards.filter(c=>{if(c.hidden)return false;const q=c.el.getBoundingClientRect();return q.left<rr&&q.right>l&&q.top<b&&q.bottom>t});
  setSels([...act.base,...hit.filter(c=>!act.base.includes(c))]);
}
// hold Space to pan with the left button, as in Figma
let spaceHeld=false;
document.addEventListener('keydown',e=>{if(e.code!=='Space'||e.repeat||spaceHeld||ed||modalOpen()||typing()||inControl()||frameOf(document.activeElement)||(document.activeElement&&document.activeElement.closest&&document.activeElement.closest('.rlbl')))return;spaceHeld=true;vp.classList.add('pan');e.preventDefault()});
const spaceUp=()=>{spaceHeld=false;vp.classList.remove('pan')};
document.addEventListener('keyup',e=>{if(e.code==='Space')spaceUp()});window.addEventListener('blur',spaceUp);
const endAct=e=>{pts.delete(e.pointerId);if(pinch){if(pts.size<2)pinch=null;if(act&&act.el)act.el.remove();act=null;vp.classList.remove('panning');return}
  if(act&&act.t==='marq'){act.el.remove();if(!act.moved&&e.type==='pointerup'&&!act.add)select(null);act=null;return}
  if(act&&!act.moved&&e.type==='pointerup'){if(act.net)selectNet(act.net,e.shiftKey||e.metaKey||e.ctrlKey);else if(act.bg)select(null);else if(lastDown&&!(e.shiftKey||e.metaKey||e.ctrlKey)&&sels.length>1)select(cards[+lastDown.dataset.card])}act=null;vp.classList.remove('panning')};
vp.addEventListener('pointerup',endAct);vp.addEventListener('pointercancel',endAct);
vp.addEventListener('wheel',e=>{
  if(e.target.closest('.fv'))return;
  e.preventDefault();const r=vp.getBoundingClientRect();
  if(e.ctrlKey||e.metaKey){zoomAt(V.z*Math.exp(-e.deltaY*.01),e.clientX-r.left,e.clientY-r.top);return}
  const fr=e.target.closest('.frame');
  if(e.altKey&&fr){const c=cards[+fr.dataset.card];select(c);setZoom(c,c.z*(e.deltaY<0?1.06:1/1.06));return}
  V.px-=e.shiftKey&&!e.deltaX?e.deltaY:e.deltaX;V.py-=e.shiftKey&&!e.deltaX?0:e.deltaY;V.touched=true;viewSoon();
},{passive:false});
vp.addEventListener('click',e=>{const o=e.target.closest('[data-open]');if(o)openEd(cards[+o.dataset.open])});
// keyboard: Tab to a frame selects it, Enter or Space opens the editor; focus must never scroll the clipped viewport
const frameOf=t=>t&&t.classList&&t.classList.contains('frame')?t:null;
vp.addEventListener('focusin',e=>{const fr=frameOf(e.target);if(!fr)return;const c=cards[+fr.dataset.card];if(!sels.includes(c)){select(c);revealSel()}});
vp.addEventListener('keydown',e=>{const rl=e.target.closest&&e.target.closest('.rlbl');if(rl&&(e.key==='Enter'||e.key===' ')){e.preventDefault();selectNet(rl.dataset.net,e.shiftKey||e.metaKey||e.ctrlKey);return}const fr=frameOf(e.target);if(fr&&(e.key==='Enter'||e.key===' ')){e.preventDefault();openEd(cards[+fr.dataset.card])}});
vp.addEventListener('scroll',()=>{vp.scrollTop=0;vp.scrollLeft=0});
vp.addEventListener('dblclick',e=>{if(e.target.closest('.fv'))return;const fr=e.target.closest('.frame')||lastDown;if(fr)openEd(cards[+fr.dataset.card])});

// positioning popup: the frame's own canvas moves in, sized to real size when it fits
let ed=null;
// popup host: an outer box at display size, an inner box at frame size scaled down, so guides use frame pixels
const edOuter=document.createElement('div');edOuter.className='edo';
const edHost=document.createElement('div');edHost.className='edf';edOuter.appendChild(edHost);
const edBg=document.createElement('canvas');edBg.className='edbg';edBg.setAttribute('aria-hidden','true');edHost.appendChild(edBg);let edBgKey='';
let bgT=0,bgHold=false;
function showBg(){edBg.classList.add('show');$('#ed').classList.add('act');clearTimeout(bgT);if(!bgHold)bgT=setTimeout(()=>{edBg.classList.remove('show');$('#ed').classList.remove('act')},700)}
function updEdBg(){if(!ed||!img)return;
  const key=imgURL+'#'+animIdx;
  if(key!==edBgKey){edBgKey=key;const iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height,k=Math.min(1,2048/Math.max(iw,ih)),w=Math.round(iw*k),h=Math.round(ih*k);
    if(edBg.width!==w||edBg.height!==h){edBg.width=w;edBg.height=h}const g=edBg.getContext('2d');g.clearRect(0,0,w,h);g.drawImage(img,0,0,w,h)}const g=geom(ed);edBg.style.left=((ed.w-g.dw)/2+ed.x)+'px';edBg.style.top=((ed.h-g.dh)/2+ed.y)+'px';edBg.style.width=g.dw+'px';edBg.style.height=g.dh+'px'}
function fitEd(){if(!ed)return;const st=$('#edStage'),r=st.getBoundingClientRect();const k=Math.min((r.width-48)/ed.w,(r.height-48)/ed.h,1);
  edOuter.style.width=ed.w*k+'px';edOuter.style.height=ed.h*k+'px';edHost.style.width=ed.w+'px';edHost.style.height=ed.h+'px';edHost.style.transform=`scale(${k})`;edHost.style.setProperty('--z',k);
  $('#edView').textContent='· '+Math.round(k*100)+'%';updEdBg()}
new ResizeObserver(fitEd).observe($('#edStage'));
function openEd(c){menuSync();
  if(ed)closeEd();remember();
  select(c);ed=c;edHost.appendChild(c.cv);$('#edStage').appendChild(edOuter);
  $('#edName').textContent=c.name;$('#edSize').textContent=`${c.w}×${c.h}`;
  $('#ed').classList.add('on');['#z100','#zSel'].forEach(q=>$(q).hidden=true);fitEd();$('#edClose').focus();
}
function closeEd(){menuSync();if(!ed)return;edHost.querySelectorAll('.pg,.gg').forEach(e=>e.remove());clearTimeout(bgT);edBg.classList.remove('show');$('#ed').classList.remove('act');ed.el.appendChild(ed.cv);edOuter.remove();ed=null;$('#ed').classList.remove('on');['#z100','#zSel'].forEach(q=>$(q).hidden=false);flushSoon();refocus()}
{
  const st=$('#edStage');let p=null;
  let bg=false;
  st.addEventListener('pointerdown',e=>{bg=e.target===st;if(!ed||e.button!==0||(bg&&(e.metaKey||e.ctrlKey)))return;p={x:e.clientX,y:e.clientY,ox:ed.x,oy:ed.y};bgHold=true;showBg();st.setPointerCapture(e.pointerId);e.preventDefault()});
  st.addEventListener('pointermove',e=>{if(!p||!ed)return;const k=ed.w/ed.cv.getBoundingClientRect().width;ed.x=p.ox+(e.clientX-p.x)*k;ed.y=p.oy+(e.clientY-p.y)*k;clamp(ed);draw(ed)});
  const end=()=>{if(p){saveSoon();markImg();bgHold=false;showBg()}p=null};st.addEventListener('pointerup',end);st.addEventListener('pointercancel',end);
  st.addEventListener('wheel',e=>{if(!ed)return;e.preventDefault();setZoom(ed,ed.z*Math.exp(-e.deltaY*.004))},{passive:false});
  st.addEventListener('dblclick',e=>{if(ed&&e.target===ed.cv){ed.x=0;ed.y=0;setZoom(ed,1)}});
  st.addEventListener('click',e=>{if(bg&&e.target===st&&(e.metaKey||e.ctrlKey))closeEd();bg=false});
}
$('#edClose').onclick=closeEd;

const typing=()=>{const a=document.activeElement;return a&&(a.tagName==='TEXTAREA'||a.tagName==='SELECT'||(a.tagName==='INPUT'&&(a.type==='text'||!a.type)))};
const inControl=()=>{const a=document.activeElement;return !!a&&a!==document.body&&!vp.contains(a)&&(a.tagName==='INPUT'||a.tagName==='SELECT'||a.tagName==='TEXTAREA'||a.tagName==='BUTTON'||a.getAttribute('role')==='button')};
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!$('#ask').hidden)return;
  // during an export the selection stays as it is
  if(exporting&&(e.key==='Escape'||e.key==='ArrowDown'||e.key==='ArrowUp'))return;
  if(e.key==='Escape'&&!$('#ai').hidden){closeAI();return}
  if(e.key==='Escape'&&!$('#settings').hidden){closeSet();return}
  if(e.key==='Escape'&&!$('#bug').hidden){closeBug();return}
  if(e.key==='Escape'){if($('#ov').classList.contains('on'))$('#ov').classList.remove('on');else if(ed)closeEd();else if(sels.length&&!typing())select(null)}
  if(typing()||inControl()||e.metaKey||e.ctrlKey||e.altKey)return;
  const r=vp.getBoundingClientRect();
  if(e.shiftKey&&e.code==='Digit0'){if(sels.length)zoomToSel(1);else zCenter(1);e.preventDefault()}
  else if(e.shiftKey&&e.code==='Digit1'){V.touched=true;fitAll();e.preventDefault()}
  else if(e.shiftKey&&e.code==='Digit2'){zoomToSel();e.preventDefault()}
  else if(e.key==='+'||e.key==='='){zoomAt(V.z*1.25,r.width/2,r.height/2)}
  else if(e.key==='-'){zoomAt(V.z/1.25,r.width/2,r.height/2)}
  else if(e.key==='ArrowDown'||e.key==='ArrowUp'){const vc=cards.filter(c=>!c.hidden),i=sel?vc.indexOf(sel)+(e.key==='ArrowDown'?1:-1):0;if(vc[i]){select(vc[i]);revealSel();const a=document.activeElement;if(a&&a.classList&&a.classList.contains('frame'))vc[i].el.focus({preventScroll:true})}e.preventDefault()}
});

function markImg(){const r=$('#imgRow');if(r)r.classList.toggle('ovr',!!sel&&(Math.abs(sel.z-1)>0.001||Math.abs(sel.x)>0.5||Math.abs(sel.y)>0.5))}
function setZoom(c,z){const nz=Math.max(1,Math.min(3,z)),r=nz/c.z;c.x*=r;c.y*=r;c.z=nz;clamp(c);draw(c);if(c===sel){markImg();$('#imgZoom').value=nz;paint($('#imgZoom'));$('#imgZoomV').value=Math.round(nz*100)+'%'}if(c===ed){showBg()}saveSoon()}

// persistence
const KEY='social-previews-v2';
function saveSettings(){if(SETWIN)return;try{localStorage.setItem(KEY,JSON.stringify({G,X,cards:cards.map(c=>({id:c.id,z:c.z,x:c.x,y:c.y,ov:c.ov,exp:c.exp,hidden:!!c.hidden})),sels:sels.map(c=>c.id)}))}catch(_){}}
let st;function saveSoon(){clearTimeout(st);st=setTimeout(saveSettings,300);histSoon()}
// history: last 40 steps of design state (styles, overrides, image position, order, visibility)
const H={undo:[],redo:[],last:null,t:0,busy:false};
const snap=()=>JSON.stringify({img:imgSig,G,order:X.order,cards:cards.map(c=>({z:c.z,x:c.x,y:c.y,ov:c.ov,exp:c.exp,hidden:!!c.hidden}))});
function histCommit(){clearTimeout(H.t);if(H.busy)return;const cur=snap();if(H.last===null){H.last=cur;return}if(cur===H.last)return;H.undo.push(H.last);if(H.undo.length>40)H.undo.shift();H.redo=[];H.last=cur;histUI()}
function histSoon(){if(H.busy)return;clearTimeout(H.t);H.t=setTimeout(histCommit,450)}
function histUI(){menuSync();$('#undoBtn').disabled=!H.undo.length;$('#redoBtn').disabled=!H.redo.length}
function restore(str){
  const o=JSON.parse(str);H.busy=true;
  Object.keys(G).forEach(k=>delete G[k]);Object.assign(G,DEF,o.G);X.order=o.order;
  // defaults are not part of the history: keys that follow them take today's defaults
  if(!Array.isArray(G.own))G.own=[];followDefaults();
  // a font removed since the snapshot falls back to Inter instead of a silent browser default
  ['font','subFont'].forEach(k=>{if(!allFonts().includes(G[k]))G[k]='Inter'});
  // image positions belong to the background they were made on; the background itself is not part of undo
  const sameImg=o.img===imgSig;
  o.cards.forEach((s2,i)=>{const c=cards[i];if(sameImg){c.z=s2.z;c.x=s2.x;c.y=s2.y;clamp(c)}c.ov=JSON.parse(JSON.stringify(s2.ov));c.exp=JSON.parse(JSON.stringify(s2.exp||{}));c.hidden=s2.hidden});
  sels=sels.filter(c=>!c.hidden);sel=sels[sels.length-1]||null;
  layout();renderNets();loadFont();drawAll();syncUI();if(ed)fitEd();
  H.last=snap();H.busy=false;saveSettings();histUI();
}
function undo(){if(exporting)return;fcClose();histCommit();if(!H.undo.length)return;H.redo.push(H.last);restore(H.undo.pop());toast('Undo')}
function redo(){if(exporting)return;fcClose();histCommit();if(!H.redo.length)return;H.undo.push(H.last);restore(H.redo.pop());toast('Redo')}
$('#undoBtn').onclick=undo;$('#redoBtn').onclick=redo;
// the app menu's events: see menuRun (after the Settings code)
// one rule for both paths: ⌘Z edits text in a text, password or search field and a textarea
// a font combo is a picker, not text: ⌘Z there undoes the editor (its search text is not worth an undo)
function editingText(){const a=document.activeElement;return !!a&&!a.classList.contains('fcin')&&(a.tagName==='TEXTAREA'||(a.tagName==='INPUT'&&['text','password','search'].includes(a.type)))}
document.addEventListener('keydown',e=>{
  if(!(e.metaKey||e.ctrlKey)||e.altKey)return;
  const k=e.key.toLowerCase();if(k!=='z'&&k!=='y')return;
  if(editingText())return;
  e.preventDefault();if(k==='y'||e.shiftKey)redo();else undo();
});
window.addEventListener('pagehide',saveSettings);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')saveSettings()});
function loadSettings(){
  let o=null;try{o=JSON.parse(localStorage.getItem(KEY)||'null')}catch(_){}
  if(!o)return null;
  if(o.G)for(const k in DEF)if(typeof o.G[k]===typeof DEF[k])G[k]=o.G[k];
  if(o.G&&typeof o.G.pad==='number'&&o.G.padT===undefined)PADS.forEach(([k])=>G[k]=o.G.pad);
  // one Align used to place both texts: settings saved before the split keep the subtitle where it was
  if(o.G&&o.G.subAlign===undefined&&typeof o.G.align==='string')G.subAlign=o.G.align;
  // one Text shadow used to cover both texts: older settings keep it on the subtitle too
  if(o.G&&o.G.subShadow===undefined&&typeof o.G.shadow==='boolean')G.subShadow=o.G.shadow;
  if(o.X)for(const k in XDEF)if(typeof o.X[k]===typeof XDEF[k])X[k]=o.X[k];
  // settings saved before the three levels: a global key that differs from its default counts as changed here
  G.own=o.G&&Array.isArray(o.G.own)?o.G.own.filter(k=>GDK.includes(k)):GDK.filter(k=>G[k]!==defOf(k));followDefaults();
  if(!Array.isArray(X.gfonts))X.gfonts=[];X.gfonts=X.gfonts.filter(n=>typeof n==='string'&&/^[A-Za-z0-9 ]{2,60}$/.test(n));
  if(!Array.isArray(X.closedSecs))X.closedSecs=[];X.closedSecs=X.closedSecs.filter(n=>typeof n==='string');
  if(!Array.isArray(X.order))X.order=[...XDEF.order];X.order=X.order.filter(n=>typeof n==='string');
  const byId=c=>Array.isArray(o.cards)?o.cards.find(s=>s&&(s.id===c.id||ALIAS[s.id]===c.id)):null;
  cards.forEach(c=>{const s=byId(c);if(s&&s.hidden===true)c.hidden=true;if(s&&s.exp&&typeof s.exp==='object')EXK.forEach(k=>{if(typeof s.exp[k]===typeof XDEF[k])c.exp[k]=s.exp[k]});if(s&&s.ov&&typeof s.ov==='object'){OVK.forEach(k=>{if(typeof s.ov[k]===typeof DEF[k])c.ov[k]=s.ov[k]});if(typeof s.ov.pad==='number')PADS.forEach(([k])=>{if(c.ov[k]===undefined)c.ov[k]=s.ov.pad});if(s.ov.subAlign===undefined&&typeof s.ov.align==='string')c.ov.subAlign=s.ov.align;if(s.ov.subShadow===undefined&&typeof s.ov.shadow==='boolean')c.ov.subShadow=s.ov.shadow}});
  sels=Array.isArray(o.sels)?cards.filter(c=>o.sels.some(id=>id===c.id||ALIAS[id]===c.id)):[];sel=sels[sels.length-1]||null;
  o.byId=byId;return o;
}
let dbP=null;
const dbOpen=()=>dbP||(dbP=new Promise((res,rej)=>{let r;try{r=indexedDB.open('social-previews',1)}catch(e){return rej(e)}r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onerror=()=>rej(r.error);r.onsuccess=()=>{const d=r.result;d.onclose=()=>{dbP=null};d.onversionchange=()=>{d.close();dbP=null};res(d)}})).catch(e=>{dbP=null;throw e});
function idb(mode,fn){
  return dbOpen().then(d=>new Promise((res,rej)=>{const tx=d.transaction('kv',mode),q=fn(tx.objectStore('kv'));tx.oncomplete=()=>res(q&&q.result);tx.onerror=()=>rej(tx.error);tx.onabort=()=>rej(tx.error)}));
}
const saveImage=blob=>idb('readwrite',s=>s.put(blob,'img')).catch(()=>{});
const loadImage=()=>idb('readonly',s=>s.get('img')).catch(()=>null);
function loadFont(){cards.forEach(c=>c._lk=null);Promise.all([document.fonts.load(`${G.weight} 40px "${G.font}"`,'AaАа'),document.fonts.load(`${G.subWeight} 40px "${G.subFont}"`,'AaАа')]).finally(()=>{cards.forEach(c=>c._lk=null);drawAll()})}
document.fonts.ready.then(()=>{cards.forEach(c=>{c._lk=null;draw(c)})});
document.fonts.addEventListener('loadingdone',()=>{cards.forEach(c=>{c._lk=null;draw(c)});fitSoon()});

// image input
// animated GIF: frames decoded to bitmaps, played into one canvas that the frames draw from
// decoded GIF frames are full bitmaps: at most 2560 px on a side and 120 Mpx for all frames (≈480 MB)
const gifScale=(w,h,n)=>Math.min(1,2560/Math.max(w,h),Math.sqrt(120e6/(Math.max(1,n)*w*h)));
async function decodeGif(blob){
  const buf=await blob.arrayBuffer();const out=[];
  if(window.ImageDecoder){
    try{
      const dec=new ImageDecoder({data:buf,type:'image/gif'});await dec.tracks.ready;
      const n=Math.min(dec.tracks.selectedTrack.frameCount,300);
      for(let i=0;i<n;i++){const {image}=await dec.decode({frameIndex:i});const k=gifScale(image.displayWidth,image.displayHeight,n);const bm=await createImageBitmap(image,k<1?{resizeWidth:Math.round(image.displayWidth*k),resizeHeight:Math.round(image.displayHeight*k),resizeQuality:'high'}:{});const d=Math.round((image.duration||0)/1000);out.push({bm,delay:d<=10?100:d});image.close()}
      dec.close();if(out.length)return out;
    }catch(_){out.length=0}
  }
  const {GifReader}=await import(new URL('vendor/omggif.esm.js',location.href).href);
  const r=new GifReader(new Uint8Array(buf)),W=r.width,H=r.height,n=Math.min(r.numFrames(),300);
  let px=new Uint8ClampedArray(W*H*4),saved=null,prev=null;
  for(let i=0;i<n;i++){
    const f=r.frameInfo(i);
    if(prev&&prev.disposal===2){for(let y=prev.y;y<prev.y+prev.height;y++)px.fill(0,(y*W+prev.x)*4,(y*W+prev.x+prev.width)*4)}
    else if(prev&&prev.disposal===3&&saved)px.set(saved);
    if(f.disposal===3)saved=px.slice();
    r.decodeAndBlitFrameRGBA(i,px);
    // browsers play a delay of 0 or 1 hundredths as 100 ms; frames are scaled to the memory budget (gifScale)
    const k=gifScale(W,H,n);out.push({bm:await createImageBitmap(new ImageData(px.slice(),W,H),k<1?{resizeWidth:Math.round(W*k),resizeHeight:Math.round(H*k),resizeQuality:'high'}:{}),delay:f.delay<=1?100:f.delay*10});prev=f;
  }
  return out;
}
const animCv=document.createElement('canvas');let animIdx=-1,animT0=0,animPlay=true,animHold=false;
function showAnimFrame(i){if(!anim||i===animIdx)return;animIdx=i;const g=animCv.getContext('2d');g.clearRect(0,0,animCv.width,animCv.height);g.drawImage(anim.frames[i].bm,0,0)}
function animTick(now){
  if(!anim){useBlob.looping=false;return}
  // nothing to show: no frame in view, or every frame covered by the AI window (the frame editor counts as visible)
  const visible=ed||($('#ai').hidden&&seen.size&&!document.hidden);
  if(animPlay&&!animHold&&visible){
    const t=(now-animT0)%anim.total;let acc=0,i=0;
    for(;i<anim.frames.length;i++){acc+=anim.frames[i].delay;if(t<acc)break}
    const before=animIdx;showAnimFrame(Math.min(i,anim.frames.length-1));
    if(animIdx!==before)cards.forEach(c=>draw(c));
  }
  requestAnimationFrame(animTick);
}
function animUI(){
  const el=$('#animInfo');if(!el)return;el.hidden=!anim;
  if(anim){$('#animTxt').textContent=`Animated GIF · ${anim.frames.length} frames · ${(anim.total/1000).toFixed(1)}s`;$('#animPlay').textContent=animPlay?'Pause':'Play'}
}
// a background is identified by its file name and size
async function sigOf(blob){return (blob.name||'image')+':'+blob.size}
async function useBlob(blob,opts){
  opts=opts||{};const sig=await sigOf(blob).catch(()=>'');
  const url=URL.createObjectURL(blob),old=imgURL;
  let frames=null;
  if(blob.type==='image/gif'){try{frames=await decodeGif(blob)}catch(_){frames=null}if(frames&&frames.length<2)frames=null}
  if(frames){
    if(anim)anim.frames.forEach(f=>f.bm.close&&f.bm.close());imgPrev=null;imgPrevOf=null;
    anim={frames,total:frames.reduce((a,f)=>a+f.delay,0)};animCv.width=frames[0].bm.width;animCv.height=frames[0].bm.height;animIdx=-1;showAnimFrame(0);img=animCv;animT0=performance.now();
  }else{
    const im=new Image();
    const ok=await new Promise(r=>{im.onload=()=>r(true);im.onerror=()=>r(false);im.src=url});
    // an image without intrinsic size (some SVGs) cannot be placed in the frames
    if(!ok||!im.naturalWidth||!im.naturalHeight){URL.revokeObjectURL(url);return false}
    if(anim)anim.frames.forEach(f=>f.bm.close&&f.bm.close());anim=null;img=im;makePreview();
  }
  imgURL=url;imgSig=sig;$('#thumb').src=url;if(old&&old.startsWith('blob:'))URL.revokeObjectURL(old);
  if(opts.reset)cards.forEach(c=>{c.z=1;c.x=0;c.y=0});
  if(opts.restore)opts.restore();
  cards.forEach(c=>clamp(c));animUI();
  if(anim&&!opts.noLoop&&!useBlob.looping){useBlob.looping=true;requestAnimationFrame(animTick)}
  return true;
}
async function setFile(file){
  if(SETWIN)return; // the background belongs to the editor window
  if(exporting){toast('Wait for the export to finish');return false}
  if(!file||!file.type.startsWith('image/')){toast('Not an image');return false}
  histCommit();
  if(!await useBlob(file,{reset:true})){toast('Could not open the file');return false}
  drawAll();syncUI();saveImage(file);
  // replacing the background is not undoable, so the position reset that comes with it is folded into the new baseline
  clearTimeout(H.t);H.last=snap();toast(anim?`Animated GIF loaded · ${anim.frames.length} frames`:'Image loaded');return true;
}
const drop=$('#drop'),file=$('#file');
drop.onclick=()=>file.click();drop.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();file.click()}};
file.onchange=()=>setFile(file.files[0]);
const modalOpen=()=>['#ai','#settings','#bug','#ask'].some(q=>!$(q).hidden);
let dragN=0;
document.addEventListener('dragenter',e=>{e.preventDefault();if(++dragN===1&&!modalOpen())drop.classList.add('on')});
document.addEventListener('dragover',e=>e.preventDefault());
document.addEventListener('dragleave',e=>{e.preventDefault();if(--dragN<=0){dragN=0;drop.classList.remove('on')}});
document.addEventListener('drop',e=>{e.preventDefault();dragN=0;drop.classList.remove('on');const f=e.dataTransfer&&e.dataTransfer.files[0];if(!f)return;if(modalOpen())return toast('Close the dialog to replace the image');setFile(f)});
document.addEventListener('paste',e=>{if(modalOpen())return;if(typing()&&e.clipboardData&&e.clipboardData.types.includes('text/plain'))return;const it=[...(e.clipboardData?e.clipboardData.items:[])].find(i=>i.type.startsWith('image/'));if(it)setFile(it.getAsFile())});

// export
const slug=()=>(G.title.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'').slice(0,40)||'preview');
const mime=c=>{const f=exOf(c,'fmt');return f==='png'?'image/png':f==='gif'?'image/gif':f==='mp4'?'video/mp4':'image/jpeg'};
const blobOf=c=>exOf(c,'fmt')==='gif'?gifBlob(c):exOf(c,'fmt')==='mp4'?mp4Blob(c):new Promise((r,j)=>{const k=+exOf(c,'scale')||1;let cv=c.cv;
  // the on-screen canvas may be drawn from the 2560 px copy (imgPrev); a file is always drawn from the original
  if(k!==1||(imgPrev&&imgPrevOf===img)){cv=document.createElement('canvas');cv.width=c.w*k;cv.height=c.h*k;drawNow(c,cv,k)}else if(dirty.has(c)||c.hidden){dirty.delete(c);drawNow(c)}cv.toBlob(b=>b?r(b):j(new Error('Could not encode '+c.name)),mime(c),+exOf(c,'q'))});
// copy = the same file Export would save (format, scale, quality); a browser clipboard takes PNG only, so there it is a PNG
const clipSize=c=>{const k=+exOf(c,'scale')||1;return `${c.w*k}×${c.h*k}`};
const pngOfFrame=c=>new Promise((r,j)=>{const k=+exOf(c,'scale')||1,cv=document.createElement('canvas');cv.width=c.w*k;cv.height=c.h*k;drawNow(c,cv,k);cv.toBlob(b=>b?r(b):j(new Error('Could not encode '+c.name)),'image/png')});
const nativeCopy=()=>!!(window.__native&&__native.copyFile);
async function copyFrame(c){
  if(exporting)return toast('Wait for the export to finish');
  if(UPD.installing)return toast('An update is installing');
  // the same lock as an export: a GIF or video copy steps through the animation, so nothing may change the
  // frames or start an export meanwhile
  exporting=true;exportLock(true);
  try{
    if(nativeCopy()){toast('Copying…');await __native.copyFile(await blobOf(c));toast(`Copied ${c.name} · ${exLabel(c)} · ${clipSize(c)}`);return}
    // the blob goes in as a promise, so the copy keeps the click that started it
    if(!(window.ClipboardItem&&navigator.clipboard&&navigator.clipboard.write))return toast('Copy is not available here. Use Export frame');
    await navigator.clipboard.write([new ClipboardItem({'image/png':pngOfFrame(c)})]);toast(`Copied ${c.name} · PNG · ${clipSize(c)}`);
  }catch(_){toast('Could not copy. Use Export frame')}
  finally{exporting=false;exportLock(false)}
}
const nameOf=c=>`${slug()}-${c.id}${+exOf(c,'scale')>1?'@'+exOf(c,'scale')+'x':''}.${exOf(c,'fmt')}`;
async function save(filename,data,fallbackCard){
  if(!downloads){if(fallbackCard&&exOf(fallbackCard,'fmt')==='mp4')return toast('Could not save the video');if(fallbackCard){if(data instanceof Blob)setURL($('#ovImg'),data);else $('#ovImg').src=fallbackCard.cv.toDataURL(mime(fallbackCard),+exOf(fallbackCard,'q'));$('#ov').classList.add('on')}else toast('Downloads are unavailable here. Open it in a browser');return}
  try{const p=await downloads.save({filename,data});const nm=typeof p==='string'&&p?p.split('/').pop():filename;if(exporting)dtShow('done','Saved '+nm,p||'');else toast('Saved: '+nm)}
  catch(e){const code=e&&e.code;toast(code==='declined'?'Cancelled':code==='rate_limited'?'Wait and try again':code==='host_unavailable'?'This app cannot save files. Open it in a browser':'Could not save')}
}
// export toast at the bottom: shows progress while an export runs (stays), then the result
// (with Show folder when files went to the folder); the result stays 3 s, never while hovered or focused
const absPath=async p=>{if(!p.startsWith('~'))return p;try{return (await desk.os.homedir())+p.slice(1)}catch(_){return p}};
let dtT=null,dtFiles=null,dtDir='';
function doneHide(){clearTimeout(dtT);$('#dtoast').classList.remove('on')}
function doneArm(){clearTimeout(dtT);const d=$('#dtoast');if(!d.matches(':hover')&&!d.contains(document.activeElement))dtT=setTimeout(doneHide,3000)}
// num: a running counter after the text, in a fixed-width box so the toast does not change width as it counts
function dtShow(mode,text,title,num){
  $('#toast').classList.remove('on');const d=$('#dtoast'),t=$('#dtoastT');
  t.textContent=text;if(num!==undefined){const n=document.createElement('span');n.className='dtnum';n.textContent=num;t.append(' ',n)}t.title=title||'';d.classList.toggle('busy',mode==='busy');d.classList.toggle('folder',mode==='folder');d.classList.add('on');
  if(mode==='busy')clearTimeout(dtT);else doneArm();
}
let xpre='';
// progress line during an export; outside an export it is an ordinary toast
function xprog(m){if(exporting)dtShow('busy',xpre+m);else toast(m)}
function doneToast(dir,files){dtDir=dir;dtFiles=files.map(f=>f.name);dtShow('folder',files.length>1?`Saved ${files.length} files`:`Saved ${files[0].name}`,dir)}
$('#dtoast').addEventListener('pointerenter',()=>clearTimeout(dtT));
$('#dtoast').addEventListener('pointerleave',doneArm);
$('#dtoast').addEventListener('focusin',()=>clearTimeout(dtT));
$('#dtoast').addEventListener('focusout',e=>{if(!$('#dtoast').contains(e.relatedTarget))doneArm()});
// Show the folder in Finder, in front, with `file` selected when given (src-tauri: reveal)
async function revealPath(dir,file){
  try{await __native.invoke('reveal',{path:dir,file:file||null});return true}
  catch(e){toast('Could not open folder: '+String(e).slice(0,80));return false}
}
$('#dtoastBtn').onclick=()=>{doneHide();revealPath(dtDir,dtFiles.length===1?dtFiles[0]:null)};
// a native command rejects with a plain string, a page error with an Error
const errText=e=>String(e&&e.message||e||'unknown error').replace(/^Error: /,'').slice(0,90);
// the folder for these files: picked if none yet, created, and files already there are replaced only on a yes;
// '' when the person cancels or the folder cannot be used
async function prepFolder(names){
  const dir=await folderOrAsk();if(!dir){toast('Not saved: no folder chosen');return ''}
  try{await desk.fs.mkdir(dir,{recursive:true})}catch(e){toast('Could not open the folder: '+errText(e));return ''}
  const ex=[];for(const n of names){try{if(await desk.fs.exists(`${dir}/${n}`))ex.push(n)}catch(_){}}
  if(ex.length&&!await ask('Replace existing files?',ex.length===1?`${ex[0]} is already in this folder.`:`${ex.length} of these files are already in this folder.`,'Replace')){toast('Not saved');return ''}
  return dir;
}
const writeOne=async(dir,name,blob)=>desk.fs.writeFile(`${dir}/${name}`,new Uint8Array(await blob.arrayBuffer()));
// saving to the folder never falls back to Downloads: a failure says why and how far it got
async function deskWrite(files){
  const dir=await prepFolder(files.map(f=>f.name));if(!dir)return true;
  let n=0;
  try{for(const f of files){await writeOne(dir,f.name,f.blob);n++}doneToast(dir,files)}
  catch(e){toast((n?`Saved ${n} of ${files.length}. `:'')+'Could not write to the folder: '+errText(e))}
  return true;
}
async function dlCard(c){
  if(!c)return;
  xprog(`Exporting ${c.name}`);
  let blob;try{blob=await blobOf(c)}catch(e){return toast(e&&e.message?e.message:'Export failed')}
  if(desk&&desk.fs){await deskWrite([{name:nameOf(c),blob}]);return}
  await save(nameOf(c),blob,c);
}
// one export at a time: GIF and MP4 encoders share the animation frame state
let exporting=false;
// for src/selftest.js only: the editor's state is block-scoped, these two reach it
window.__spTest=Object.freeze({setFile:f=>setFile(f),exporting:v=>{exporting=v},settings:()=>SP_SET,levels:()=>levelsCheck(),menu:{state:()=>menuState(),ids:()=>Object.keys(MENU_ACT),run:id=>menuRun(id),imgType:b=>imgType(b)}});
// self-test of the text style levels (Defaults > Global > Overrides); puts G, X and the frames' overrides back as they were
function levelsCheck(){
  const g0=JSON.stringify(G),x0=JSON.stringify(X),o0=JSON.stringify(cards.map(c=>c.ov)),fail=[],c=cards[0];
  try{
    resetGlobal(['lh','size']);c.ov.size=1.3;delete cards[1].ov.size;
    set('x','dlh',1.7);if(G.lh!==1.7)fail.push('a default does not reach a global value that follows it');
    set('g','lh',1.2);if(!ownG('lh'))fail.push('a changed global value is not marked');
    set('x','dlh',1.5);if(G.lh!==1.2)fail.push('a changed global value follows the default');
    set('x','dsize',0.6);if(eff(c,'size')!==1.3)fail.push('a frame override gives way to the default');
    if(eff(cards[1],'size')!==0.6)fail.push('a frame without an override does not follow');
    resetGlobal(['lh']);if(G.lh!==1.5||ownG('lh'))fail.push('reset does not bring the default back');
  }finally{
    Object.keys(G).forEach(k=>delete G[k]);Object.assign(G,JSON.parse(g0));Object.assign(X,JSON.parse(x0));
    JSON.parse(o0).forEach((ov,i)=>{cards[i].ov=ov});loadFont();drawAll();syncUI();saveSettings();
  }
  return fail.length?'FAIL: '+fail.join('; '):'defaults reach following keys, changed keys and overrides stay, reset follows again';
}
// while an export runs nothing that changes the frames can be touched: the sidebar, networks, canvas, undo
// and Settings are inert, so every file of one export has the same image, texts and style
const LOCK=['#side','#left','#vp','#undoBtn','#redoBtn','#setBtn'];
function exportLock(on){menuSync();LOCK.forEach(q=>{const e=$(q);if(e)e.inert=on});document.body.classList.toggle('exporting',on)}
async function exportJob(fn){
  if(exporting)return toast('An export is already running');
  if(UPD.installing)return toast('An update is installing');
  exporting=true;xpre='';const btns=[$('#dlAll'),$('#dlSel')],focus=document.activeElement;btns.forEach(b=>b.disabled=true);exportLock(true);
  const done=()=>{exporting=false;xpre='';btns.forEach(b=>b.disabled=false);exportLock(false);animHold=false;
    if(focus&&focus.isConnected&&focus!==document.body&&!focus.disabled&&(document.activeElement===document.body||!document.activeElement))focus.focus({preventScroll:true})};
  // ask for the folder before the frames are rendered, not after
  if(desk&&!(await folderOrAsk())){done();return toast('Not saved: no folder chosen')}
  // fonts that have not loaded (no network) would export in a fallback face: say so first
  // (document.fonts.check is true for a family that was never declared, e.g. when the stylesheet failed to load,
  // so a loaded face of that family is required)
  const vis=cards.filter(c=>!c.hidden);
  const need=[vis.some(c=>+eff(c,'size')>0&&String(eff(c,'title')).trim())&&[G.font,G.weight],G.sub.trim()&&vis.some(c=>+eff(c,'subSize')>0)&&[G.subFont,G.subWeight]].filter(Boolean);
  await Promise.all(need.map(([f,w])=>document.fonts.load(`${w} 40px "${f}"`).catch(()=>{})));
  const faceOk=f=>[...document.fonts].some(x=>x.family.replace(/^["']|["']$/g,'')===f&&x.status==='loaded');
  // a system family has no FontFace: it is on this Mac, so it is drawn
  const sys=new Set(sysOnly()),miss=need.map(([f])=>f).filter(f=>!sys.has(f)&&!faceOk(f));
  if(miss.length&&!await ask('Font not loaded',`${[...new Set(miss)].join(', ')} has not loaded (no network?). Export with a fallback font?`,'Export anyway')){done();return}
  animHold=true;xprog('Exporting…');
  try{await fn()}finally{done();if($('#dtoast').classList.contains('busy'))doneHide()}
}
const exportSel=()=>exportJob(()=>sels.length>1?dlMany(sels):dlCard(sel));
const dlAll=()=>{const v=cards.filter(c=>!c.hidden);if(!v.length)return toast('All frames are hidden');exportJob(()=>dlMany(v))};
async function dlMany(list){
  try{
    const n=list.length;
    // to the folder: each file is written as soon as it is made, so only one is held in memory
    if(desk&&desk.fs){
      const names=list.map(nameOf),dir=await prepFolder(names);if(!dir)return;
      let k=0;
      for(let i=0;i<n;i++){
        xpre=n>1?`${i+1} of ${n} · `:'';xprog(`Exporting ${list[i].name}`);
        const blob=await blobOf(list[i]);
        try{await writeOne(dir,names[i],blob);k++}catch(e){xpre='';return toast((k?`Saved ${k} of ${n}. `:'')+'Could not write '+names[i]+': '+errText(e))}
      }
      xpre='';doneToast(dir,names.map(name=>({name})));return;
    }
    const files=[];
    for(let i=0;i<n;i++){const c=list[i];xpre=n>1?`${i+1} of ${n} · `:'';xprog(`Exporting ${c.name}`);files.push({name:nameOf(c),blob:await blobOf(c)})}
    xpre='';if(n>1)xprog('Packing the ZIP…');
    await loadScript('vendor/jszip.min.js','JSZip');
    const zip=new JSZip();files.forEach(f=>zip.file(f.name,f.blob));
    await save(`${slug()}-previews.zip`,await zip.generateAsync({type:'blob'}));
  }catch(e){toast(e&&e.message&&!/zip/i.test(e.message)?e.message:'Could not build the ZIP')}
}
$('#dlAll').onclick=dlAll;$('#dlSel').onclick=exportSel;
function showFolder(){const v=X.folderPicked&&X.folder.trim();$('#folderPath').textContent=v||'Choose a folder…';$('#pickFolder').title=v?v+' · Click to choose another folder':'Exports are saved to a folder you choose'}
// the save folder is picked in the system folder dialog (src-tauri: pick_folder), never typed
async function pickFolder(){
  if(!desk)return;
  let v;try{v=await __native.invoke('pick_folder',{start:X.folder.trim()||'~/Downloads'})}catch(_){return toast('Could not open the folder picker')}
  if(!v)return;
  let home='';try{home=await desk.os.homedir()}catch(_){}
  if(home&&(v===home||v.startsWith(home+'/')))v='~'+v.slice(home.length);
  X.folder=v;X.folderPicked=true;saveSettings();showFolder();
}
// the chosen folder, or the picker when none was chosen yet; '' when the person cancels
async function folderOrAsk(){if(X.folderPicked&&X.folder.trim())return X.folder.trim();await pickFolder();return X.folderPicked?X.folder.trim():''}
$('#pickFolder').onclick=pickFolder;
$('#openFolder').onclick=async()=>{const dir=await folderOrAsk();if(!dir)return;try{await desk.fs.mkdir(dir,{recursive:true})}catch(_){}revealPath(dir)};
$('#ov').onclick=e=>{if(e.target.id!=='ovImg')$('#ov').classList.remove('on')};

// GIF export: every animation frame (or one frame for a still), 256-colour palette per frame.
// Frames are drawn here one by one (they share the animation state) and encoded in parallel workers;
// without workers the same encoding runs on this thread.
const GIFENC_URL=new URL('vendor/gifenc.esm.js',location.href).href;
let gifLib=null;
const loadGifenc=()=>gifLib||(gifLib=import(GIFENC_URL));
// the palette comes from a ~200k-pixel sample: 10x faster than the whole frame at 2x, same colours in practice
function gifPalette(quantize,d){const n=d.length>>2,step=Math.max(1,Math.floor(n/200000));if(step===1)return quantize(d,256);const s=new Uint8ClampedArray(Math.ceil(n/step)*4);for(let i=0,j=0;i<n;i+=step,j+=4){const k=i<<2;s[j]=d[k];s[j+1]=d[k+1];s[j+2]=d[k+2];s[j+3]=d[k+3]}return quantize(s,256)}
// one frame as GIF bytes without header or trailer; the first frame also carries the screen descriptor and loop flag
function gifFrame(lib,d,w,h,delay,first){const p=gifPalette(lib.quantize,d),enc=lib.GIFEncoder({auto:false});enc.writeFrame(lib.applyPalette(d,p),w,h,{palette:p,delay,first,repeat:0});return enc.bytes()}
const GIF_WORKER=`import * as lib from '${GIFENC_URL}';
${gifPalette}
${gifFrame}
self.onmessage=({data:m})=>{try{const b=gifFrame(lib,new Uint8ClampedArray(m.buf),m.w,m.h,m.delay,m.first);self.postMessage({ok:true,b},[b.buffer])}catch(e){self.postMessage({ok:false,e:String(e&&e.message||e)})}};
self.postMessage('ready');`;
let gifPool=null;
function gifWorkers(){
  return gifPool||(gifPool=(async()=>{
    if(!window.Worker)return [];
    const url=URL.createObjectURL(new Blob([GIF_WORKER],{type:'text/javascript'}));
    const n=Math.max(1,Math.min(4,(navigator.hardwareConcurrency||2)-1));
    const ws=await Promise.all(Array.from({length:n},()=>new Promise(res=>{
      let w;try{w=new Worker(url,{type:'module'})}catch(_){return res(null)}
      const t=setTimeout(()=>{w.terminate();res(null)},8000);
      w.onmessage=e=>{if(e.data==='ready'){clearTimeout(t);w.onmessage=null;res(w)}};
      w.onerror=e=>{e.preventDefault&&e.preventDefault();clearTimeout(t);w.terminate();res(null)};
    })));
    URL.revokeObjectURL(url);
    const ok=ws.filter(Boolean);if(!ok.length)gifPool=null;
    return ok;
  })());
}
// a worker that never answers (killed by the system) fails the frame after 2 minutes and the pool is rebuilt next time
function killPool(){const p=gifPool;gifPool=null;if(p)p.then(ws=>ws.forEach(x=>{x.dead=true;x.terminate()}))}
const gifJob=(w,m)=>new Promise((res,rej)=>{const t=setTimeout(()=>{if(!w.dead){w.terminate();killPool()}rej(new Error('GIF encoding stopped responding'))},120000);w.onmessage=e=>{clearTimeout(t);e.data&&e.data.ok?res(e.data.b):rej(new Error(e.data&&e.data.e||'GIF encoding failed'))};w.onerror=e=>{clearTimeout(t);e.preventDefault&&e.preventDefault();rej(new Error('GIF encoding failed'))};w.postMessage(m,[m.buf])});
async function gifBlob(c){
  const ws=await gifWorkers();
  const k=+exOf(c,'scale')||1,cv=document.createElement('canvas');cv.width=c.w*k;cv.height=c.h*k;
  const W=cv.width,Hh=cv.height,g=cv.getContext('2d',{willReadFrequently:true});
  const n=anim?anim.frames.length:1,keep=animIdx,parts=new Array(n),hold0=animHold;animHold=true;
  let lastToast=0;const progress=i=>{const t=performance.now();if(n>1&&t-lastToast>300){lastToast=t;xprog(`${c.name}: frame ${i+1} of ${n}`)}};
  const frameAt=i=>{if(anim){animIdx=-1;showAnimFrame(i)}drawNow(c,cv,k);return g.getImageData(0,0,W,Hh).data};
  try{
    if(ws.length){
      // a pool of free workers; at most one frame in flight per worker keeps memory flat
      const free=[...ws],wait=[];let fail=null;
      const take=()=>free.length?Promise.resolve(free.pop()):new Promise(r=>wait.push(r));
      const give=w=>{const r=wait.shift();r?r(w):free.push(w)};
      for(let i=0;i<n;i++){
        const w=await take();if(fail)throw fail;
        const d=frameAt(i);
        parts[i]=gifJob(w,{buf:d.buffer,w:W,h:Hh,delay:anim?anim.frames[i].delay:0,first:i===0}).catch(e=>{fail=fail||e;throw e}).finally(()=>give(w));
        parts[i].catch(()=>{});progress(i);
      }
      await Promise.all(parts);for(let i=0;i<n;i++)parts[i]=await parts[i];
    }else{
      const lib=await loadGifenc();
      for(let i=0;i<n;i++){parts[i]=gifFrame(lib,frameAt(i),W,Hh,anim?anim.frames[i].delay:0,i===0);progress(i);await new Promise(r=>setTimeout(r,0))}
    }
  }finally{if(anim){animIdx=-1;showAnimFrame(Math.max(0,keep))}animHold=hold0;cards.forEach(x=>draw(x))}
  return new Blob([new Uint8Array([71,73,70,56,57,97]),...parts,new Uint8Array([59])],{type:'image/gif'});
}
// MP4 export (H.264): animated GIF backgrounds loop to at least 3 s at 30 fps; a still image makes a 5 s clip
async function mp4Blob(c){
  if(!window.VideoEncoder||!window.VideoFrame)throw new Error('MP4 export needs a browser with WebCodecs, such as Chrome or the desktop app');
  await loadScript('vendor/mp4-muxer.js','Mp4Muxer');
  const k=+exOf(c,'scale')||1,FPS=30,ev=n=>Math.ceil(n/2)*2;
  const W=ev(c.w*k),Hh=ev(c.h*k);
  const base={width:W,height:Hh,bitrate:Math.round(Math.min(40e6,Math.max(4e6,W*Hh*FPS*0.12))),framerate:FPS};
  let config=null;
  for(const codec of ['avc1.640034','avc1.4d0034','avc1.42003e','avc1.640033','avc1.42002a']){try{const r=await VideoEncoder.isConfigSupported({...base,codec});if(r.supported){config=r.config;break}}catch(_){}}
  if(!config)throw new Error('This size is not supported for MP4 on this device');
  const muxer=new Mp4Muxer.Muxer({target:new Mp4Muxer.ArrayBufferTarget(),video:{codec:'avc',width:W,height:Hh},fastStart:'in-memory'});
  let fail=null;
  const enc=new VideoEncoder({output:(ch,meta)=>muxer.addVideoChunk(ch,meta),error:e=>{fail=e}});
  enc.configure(config);
  const src=document.createElement('canvas');src.width=c.w*k;src.height=c.h*k;
  const out=document.createElement('canvas');out.width=W;out.height=Hh;const og=out.getContext('2d');
  const dur=anim?Math.max(1,Math.ceil(3000/anim.total))*anim.total:5000,n=Math.round(dur/1000*FPS);
  const frameAt=t=>{t%=anim.total;let acc=0;for(let i=0;i<anim.frames.length;i++){acc+=anim.frames[i].delay;if(t<acc)return i}return anim.frames.length-1};
  const keep=animIdx,hold0=animHold;animHold=true;let last=-2;
  try{
    for(let i=0;i<n;i++){
      if(fail)throw fail;
      const fi=anim?frameAt(i*1000/FPS):-1;
      if(fi!==last){if(anim){animIdx=-1;showAnimFrame(fi)}drawNow(c,src,k);og.drawImage(src,0,0,W,Hh);last=fi}
      const vf=new VideoFrame(out,{timestamp:Math.round(i*1e6/FPS),duration:Math.round(1e6/FPS)});
      enc.encode(vf,{keyFrame:i%(FPS*2)===0});vf.close();
      while(enc.encodeQueueSize>6)await new Promise(r=>setTimeout(r,4));
      if(i%30===29){xprog(`${c.name}: ${Math.round((i+1)/n*100)}%`);await new Promise(r=>setTimeout(r,0))}
    }
    await enc.flush();if(fail)throw fail;
  }finally{try{enc.close()}catch(_){}if(anim){animIdx=-1;showAnimFrame(Math.max(0,keep))}animHold=hold0;cards.forEach(x=>draw(x))}
  muxer.finalize();
  return new Blob([muxer.target.buffer],{type:'video/mp4'});
}
// bug report: window snapshot + email template
const BUG_TO='support@ihar.pro';
const setURL=(el,blob)=>{if(el.src.startsWith('blob:')&&el.src!==imgURL)URL.revokeObjectURL(el.src);el.src=URL.createObjectURL(blob)};
let bugBlob=null,bugName='';
function loadScript(src,global){return window[global]?Promise.resolve():new Promise((res,rej)=>{const t=document.createElement('script');t.src=src;t.onload=res;t.onerror=rej;document.head.appendChild(t)})}
const loadH2I=()=>loadScript('vendor/html-to-image.js','htmlToImage');
function canvasSnapshot(){
  const W=innerWidth,H=innerHeight,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
  g.fillStyle=getComputedStyle(vp).backgroundColor;g.fillRect(0,0,W,H);
  cards.forEach(x=>{if(x.hidden)return;const r=x.cv.getBoundingClientRect();if(r.width>0)g.drawImage(x.cv,r.left,r.top,r.width,r.height)});
  return new Promise(r=>c.toBlob(r,'image/png'));
}
async function snapshot(){
  try{
    await loadH2I();
    const bg=getComputedStyle(document.body).backgroundColor;
    const job=htmlToImage.toBlob(document.body,{pixelRatio:Math.min(2,devicePixelRatio||1),skipFonts:true,backgroundColor:bg,width:innerWidth,height:innerHeight,
      imagePlaceholder:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
      filter:n=>!(n.id==='bug'||n.id==='toast'||n.id==='ctx')});
    const b=await Promise.race([job,new Promise((_,rej)=>setTimeout(()=>rej(0),6000))]);
    if(b&&b.size)return b;
  }catch(_){}
  return canvasSnapshot();
}
function bugBody(){
  const sel2=sels.map(c=>c.name).join(', ')||'none';
  return `Describe the problem:\n\n\nSteps to reproduce:\n1. \n2. \n3. \n\nExpected result:\n\n\nActual result:\n\n\n---\nApp: Social Previews (${desk&&desk.fs?'desktop app':'browser'})\nDate: ${new Date().toISOString()}\nPlatform: ${navigator.userAgent}\nWindow: ${innerWidth}×${innerHeight} @${devicePixelRatio}x\nTheme: ${X.theme}\nSelected: ${sel2}\nScreenshot: please attach ${bugName}`;
}
function mailUrl(){return `mailto:${BUG_TO}?subject=${encodeURIComponent('Bug report: Social Previews')}&body=${encodeURIComponent(bugBody())}`}
$('#bugBtn').onclick=async()=>{
  const btn=$('#bugBtn');btn.disabled=true;
  bugName=`social-previews-bug-${new Date().toISOString().slice(0,19).replace(/[:T]/g,'-')}.png`;
  bugBlob=await snapshot();btn.disabled=false;
  setURL($('#bugImg'),bugBlob);$('#bugMail').href=mailUrl();
  $('#bugClip').hidden=!(window.ClipboardItem&&navigator.clipboard&&navigator.clipboard.write);
  remember(btn);$('#bug').hidden=false;$('#bugMail').focus();
};
const closeBug=()=>{$('#bug').hidden=true;refocus()};
$('#bugX').onclick=closeBug;
$('#animPlay').onclick=()=>{animPlay=!animPlay;if(animPlay&&anim){let acc=0;for(let i=0;i<animIdx;i++)acc+=anim.frames[i].delay;animT0=performance.now()-acc}animUI()};
let bugDown=null;$('#bug').addEventListener('pointerdown',e=>{bugDown=e.target});
$('#bug').addEventListener('click',e=>{if(e.target.id==='bug'&&bugDown===e.target)closeBug()});
$('#bug').addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();closeBug()}});
$('#bugSave').onclick=async()=>{
  if(!bugBlob)return;
  if(desk&&desk.fs){
    const path=`~/Downloads/${bugName}`;
    try{await desk.fs.writeFile(path,new Uint8Array(await bugBlob.arrayBuffer()));toast('Saved to Downloads');desk.shell.showItemInFolder(path).catch(()=>{});return}catch(_){}
  }
  await save(bugName,bugBlob);
};
$('#bugClip').onclick=async()=>{try{await navigator.clipboard.write([new ClipboardItem({'image/png':bugBlob})]);toast('Screenshot copied. Paste it into the email')}catch(_){toast('Copy is not allowed here. Use Save screenshot')}};
$('#bugCopy').onclick=async()=>{try{await navigator.clipboard.writeText(BUG_TO);toast('Address copied')}catch(_){toast(BUG_TO)}};
$('#bugMail').onclick=e=>{
  $('#bugMail').href=mailUrl();
  if(window.__native){e.preventDefault();__native.invoke('open_mail',{url:mailUrl()}).catch(()=>toast('Could not open the mail app'))}
};
// fonts: built-in, Google Fonts by name, uploaded files (stored in IndexedDB), and the fonts installed on this Mac
// (System: names from font_families in lib.rs, drawn by family name, never stored; empty in a plain browser)
const BUILTIN=['Inter','Onest','Montserrat','Unbounded','Rubik','Oswald','Playfair Display'];
let upFonts=[],sysFonts=[];
const ownFonts=()=>[...BUILTIN,...X.gfonts,...upFonts.map(f=>f.name)];
// a system family with the name of one of the user's fonts is that font
const sysOnly=()=>{const own=new Set(ownFonts());return sysFonts.filter(f=>!own.has(f))};
const allFonts=()=>[...ownFonts(),...sysOnly()];
const loadSysFonts=async()=>{if(!window.__native)return;try{const v=await __native.invoke('font_families');if(Array.isArray(v))sysFonts=v.filter(n=>typeof n==='string')}catch(_){}};
const escH=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function renderFonts(){
  const sys=sysOnly(),opts=ownFonts().map(f=>`<option>${escH(f)}</option>`).join('')+(sys.length?`<optgroup label="System">${sys.map(f=>`<option>${escH(f)}</option>`).join('')}</optgroup>`:'');
  document.querySelectorAll('select[data-k="font"],select[data-k="subFont"],select[data-k="dfont"],select[data-k="dsubFont"]').forEach(el=>{el.innerHTML=opts;el.value=(el.dataset.s==='x'?X:G)[el.dataset.k]});
  $('#fontList').innerHTML=ownFonts().map(f=>{const src=BUILTIN.includes(f)?'Built-in':X.gfonts.includes(f)?'Google':'Uploaded';
    return `<div class="frow"><span style="font-family:'${escH(f)}',sans-serif">${escH(f)}</span><small>${src}</small>${src==='Built-in'?'':`<button class="ibtn" data-rmfont="${escH(f)}" title="Remove ${escH(f)}" aria-label="Remove ${escH(f)}"><svg width="12" height="12" viewBox="0 0 14 14" stroke="currentColor" stroke-width="1.5"><path d="M3 3l8 8M11 3l-8 8"/></svg></button>`}</div>`}).join('')
    +(sys.length?`<div class="frow"><span>System fonts</span><small>${sys.length}</small></div>`:'');
  fcSync();
}
// font combo: a search field over each font select (the select stays, hidden, and keeps the value for set/syncUI);
// typing filters the fonts (Russian layout keys read as English), ↑/↓ move, Enter applies, Esc puts the font back.
// One shared list (#fontMenu, fixed, so no panel clips it), styled as the dark menus.
const RUK='йцукенгшщзхъфывапролджэячсмитьбю',ENK="qwertyuiop[]asdfghjkl;'zxcvbnm,.";
const toEnKeys=t=>[...t].map(c=>{const i=RUK.indexOf(c);return i<0?c:ENK[i]}).join('');
const fmenu=document.createElement('div');fmenu.className='zmenu fmenu';fmenu.id='fontMenu';fmenu.setAttribute('role','listbox');fmenu.hidden=true;document.body.appendChild(fmenu);
let fc=null; // the open combo: {inp, sel, items, act}
function fcSync(){document.querySelectorAll('.fcin').forEach(i=>{if(!fc||fc.inp!==i)i.value=i._sel.value})}
function fcAct(i){
  if(!fc)return;fc.act=Math.max(0,Math.min(fc.items.length-1,i));
  fmenu.querySelectorAll('.act').forEach(b=>b.classList.remove('act'));
  const b=fmenu.querySelector(`[data-fo="${fc.act}"]`);
  if(b){b.classList.add('act');fc.inp.setAttribute('aria-activedescendant',b.id);
    // only when the row is out of sight, and only as far as needed (scrollIntoView put it at the top)
    const pad=6,top=b.offsetTop-pad,bot=b.offsetTop+b.offsetHeight+pad;
    if(top<fmenu.scrollTop)fmenu.scrollTop=top;else if(bot>fmenu.scrollTop+fmenu.clientHeight)fmenu.scrollTop=bot-fmenu.clientHeight}
  else fc.inp.removeAttribute('aria-activedescendant');
}
function fcRender(q){
  const t=q.trim().toLowerCase(),e=toEnKeys(t),hit=f=>{const n=f.toLowerCase();return !t||n.includes(t)||n.includes(e)};
  const own=ownFonts().filter(hit),sys=sysOnly().filter(hit),cur=fc.sel.value;fc.items=[...own,...sys];
  const b=(f,i)=>`<button type="button" role="option" id="fo${i}" tabindex="-1" data-fo="${i}" aria-selected="${f===cur}">${escH(f)}</button>`;
  fmenu.innerHTML=fc.items.length?own.map(b).join('')+(sys.length?'<div class="fmh" role="presentation">System</div>'+sys.map((f,j)=>b(f,own.length+j)).join(''):''):'<div class="fmh">No fonts found</div>';
  fcPlace();fcAct(t?0:Math.max(0,fc.items.indexOf(cur)));
}
// under the field, or above it when there is more room there; never past the window
function fcPlace(){
  if(!fc)return;const r=fc.inp.getBoundingClientRect(),below=innerHeight-r.bottom-8,above=r.top-8,up=below<200&&above>below;
  const w=Math.max(r.width,200);fmenu.style.width=w+'px';fmenu.style.left=Math.max(8,Math.min(r.left,innerWidth-w-8))+'px';
  fmenu.style.maxHeight=Math.max(120,Math.min(320,(up?above:below)-4))+'px';
  fmenu.style.top=(up?r.top-4-fmenu.offsetHeight:r.bottom+4)+'px';
}
function fcOpen(inp){
  if(fc&&fc.inp===inp)return;fcClose();
  fc={inp,sel:inp._sel,items:[],act:0};fmenu.hidden=false;fmenu.scrollTop=0;inp.setAttribute('aria-expanded','true');fcRender('');inp.select();
}
function fcClose(){
  if(!fc)return;const {inp}=fc;fc=null;fmenu.hidden=true;fmenu.innerHTML='';
  inp.setAttribute('aria-expanded','false');inp.removeAttribute('aria-activedescendant');inp.value=inp._sel.value;
}
function fcPick(i){
  if(!fc)return;const f=fc.items[i],sel=fc.sel;if(f===undefined)return;
  if(sel.value!==f){sel.value=f;sel.dispatchEvent(new Event('input',{bubbles:true}))}
  fcClose();sel.previousElementSibling.select();
}
document.querySelectorAll('select[data-k="font"],select[data-k="subFont"],select[data-k="dfont"],select[data-k="dsubFont"]').forEach(sel=>{
  const i=document.createElement('input');i.type='text';i.className='fcin';i._sel=sel;i.spellcheck=false;i.autocomplete='off';
  [['role','combobox'],['aria-autocomplete','list'],['aria-expanded','false'],['aria-controls','fontMenu'],['aria-label',sel.getAttribute('aria-label')]].forEach(([a,v])=>i.setAttribute(a,v));
  sel.before(i);sel.hidden=true;sel.tabIndex=-1;sel.setAttribute('aria-hidden','true');
  i.addEventListener('focus',()=>fcOpen(i));
  i.addEventListener('mousedown',()=>{if(document.activeElement===i&&!fc)setTimeout(()=>fcOpen(i))});
  i.addEventListener('blur',fcClose);
  i.addEventListener('input',()=>{if(!fc){fcOpen(i)}fcRender(i.value)});
  i.addEventListener('keydown',e=>{
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(!fc)return fcOpen(i);fcAct(fc.act+(e.key==='ArrowDown'?1:-1))}
    else if(e.key==='Enter'&&fc){e.preventDefault();fcPick(fc.act)}
    else if(e.key==='Escape'&&fc){e.preventDefault();e.stopPropagation();fcClose();i.select()}
  });
});
fmenu.addEventListener('mousedown',e=>e.preventDefault()); // the field keeps the focus
fmenu.addEventListener('click',e=>{const b=e.target.closest('[data-fo]');if(b)fcPick(+b.dataset.fo)});
fmenu.addEventListener('mousemove',e=>{const b=e.target.closest('[data-fo]');if(b&&fc&&+b.dataset.fo!==fc.act)fcAct(+b.dataset.fo)});
document.addEventListener('scroll',e=>{if(fc&&e.target!==fmenu)fcPlace()},true);
addEventListener('resize',()=>fcPlace());
function linkGoogle(name){
  const fam=name.trim().replace(/ +/g,'+');
  const tries=[`${fam}:wght@100..900`,`${fam}:wght@400;700`,fam];
  return new Promise(res=>{
    const next=i=>{
      if(i>=tries.length)return res(false);
      const l=document.createElement('link');l.rel='stylesheet';l.dataset.gf=name;
      l.href=`https://fonts.googleapis.com/css2?family=${tries[i]}&display=swap`;
      l.onload=()=>res(true);l.onerror=()=>{l.remove();next(i+1)};document.head.appendChild(l);
    };
    next(0);
  });
}
async function addGoogle(){
  const name=$('#gfName').value.trim().replace(/\s+/g,' ');
  if(!/^[A-Za-z0-9 ]{2,60}$/.test(name))return toast('Type a font name, e.g. Manrope');
  const proper=name.replace(/\b\w/g,c=>c.toUpperCase());
  if(ownFonts().some(f=>f.toLowerCase()===proper.toLowerCase()))return toast('Already added');
  $('#gfAdd').disabled=true;
  const ok=await linkGoogle(proper);
  let found=false;if(ok){try{found=(await document.fonts.load(`400 20px "${proper}"`,'AaАа')).length>0}catch(_){}}
  $('#gfAdd').disabled=false;
  if(!found){document.querySelectorAll('link[data-gf]').forEach(l=>{if(l.dataset.gf===proper)l.remove()});return toast(`"${proper}" was not found on Google Fonts`)}
  X.gfonts.push(proper);$('#gfName').value='';renderFonts();saveSoon();toMain();toast(`${proper} added`);
}
$('#gfAdd').onclick=addGoogle;
$('#gfName').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();addGoogle()}});
$('#fuBtn').onclick=()=>$('#fuFile').click();
async function registerUp(name,buf){const ff=new FontFace(name,buf,{weight:'100 900'});await ff.load();document.fonts.add(ff);return ff}
$('#fuFile').onchange=async()=>{
  const f=$('#fuFile').files[0];$('#fuFile').value='';if(!f)return;await fontsReady;
  if(!/\.(ttf|otf|woff2?)$/i.test(f.name))return toast('Unsupported font format. Use TTF, OTF, WOFF or WOFF2');
  if(f.size>10*1024*1024)return toast('Font file is too large. Maximum is 10 MB');
  let name=f.name.replace(/\.(ttf|otf|woff2?)$/i,'').replace(/[-_]+/g,' ').replace(/[^A-Za-z0-9 ]/g,'').trim().slice(0,60)||'Custom font';
  while(allFonts().includes(name))name+=' 2';
  try{
    const buf=await f.arrayBuffer();const ff=await registerUp(name,buf.slice(0));
    upFonts.push({name,buf,ff});await saveUpFonts();
    renderFonts();toMain({fonts:true});toast(`${name} added`);
  }catch(_){toast('Could not read this font. Use a valid TTF, OTF, WOFF or WOFF2 file')}
};
$('#fontList').addEventListener('click',async e=>{
  const b=e.target.closest('[data-rmfont]');if(!b)return;const name=b.dataset.rmfont;
  if(X.gfonts.includes(name)){X.gfonts=X.gfonts.filter(n=>n!==name);document.querySelectorAll('link[data-gf]').forEach(l=>{if(l.dataset.gf===name)l.remove()})}
  else{const u=upFonts.find(x=>x.name===name);if(u&&u.ff)document.fonts.delete(u.ff);upFonts=upFonts.filter(x=>x.name!==name);await saveUpFonts()}
  let changed=false;['font','subFont'].forEach(k=>{if(G[k]===name){G[k]='Inter';changed=true}});['dfont','dsubFont'].forEach(k=>{if(X[k]===name)X[k]='Inter'});renderFonts();if(changed){loadFont();syncUI()}saveSoon();toMain({fonts:true});toast(`${name} removed`);
});
// stored fonts that failed to load stay stored (upBroken), so saving the list never drops them
let upBroken=[],fontsReady=Promise.resolve();const saveUpFonts=()=>idb('readwrite',s=>s.put([...upFonts.map(({name,buf})=>({name,buf})),...upBroken],'fonts')).catch(()=>{});
// a font that is gone falls back to Inter, in the defaults and in the global style
function fontFallback(){['dfont','dsubFont','font','subFont'].forEach(k=>{const o=k[0]==='d'?X:G;if(!allFonts().includes(o[k]))o[k]='Inter'});followDefaults();loadFont();syncUI()}
// the Settings window uploaded or removed a font file: take the stored list again
async function reloadUpFonts(){
  const saved=await idb('readonly',s=>s.get('fonts')).catch(()=>null),list=Array.isArray(saved)?saved:[];
  // a face stays only when its file is the same: one removed and uploaded again under its name is replaced
  const same=(a,b)=>{if(!a||!b||a.byteLength!==b.byteLength)return false;const x=new Uint8Array(a),y=new Uint8Array(b);for(let i=0;i<x.length;i++)if(x[i]!==y[i])return false;return true};
  const keep=u=>list.some(f=>f.name===u.name&&same(f.buf,u.buf));
  upFonts.filter(u=>!keep(u)).forEach(u=>{if(u.ff)document.fonts.delete(u.ff)});
  upFonts=upFonts.filter(keep);upBroken=[];
  for(const f of list){if(upFonts.some(u=>u.name===f.name))continue;try{const ff=await registerUp(f.name,f.buf.slice(0));upFonts.push({name:f.name,buf:f.buf,ff})}catch(_){upBroken.push({name:f.name,buf:f.buf})}}
  fontFallback();renderFonts();saveSoon();
}
async function initFonts(){
  X.gfonts.forEach(n=>linkGoogle(n));await loadSysFonts();
  const saved=await idb('readonly',s=>s.get('fonts')).catch(()=>null);
  if(Array.isArray(saved))for(const f of saved){try{const ff=await registerUp(f.name,f.buf.slice(0));upFonts.push({name:f.name,buf:f.buf,ff})}catch(_){upBroken.push({name:f.name,buf:f.buf})}}
  ['dfont','dsubFont','font','subFont'].forEach(k=>{const o=k[0]==='d'?X:G;if(!allFonts().includes(o[k]))o[k]='Inter'});
  renderFonts();loadFont();syncUI();
}
// in-page confirm, styled like the rest of the app
function ask(title,text,ok){
  return new Promise(res=>{
    const d=$('#ask'),prev=document.activeElement;$('#askT').textContent=title;$('#askD').textContent=text;$('#askYes').textContent=ok||'OK';d.hidden=false;$('#askYes').focus();
    const done=v=>{d.hidden=true;d.onclick=null;d.onpointerdown=null;d.onkeydown=null;$('#askYes').onclick=null;$('#askNo').onclick=null;if(prev&&prev.focus)prev.focus();res(v)};
    $('#askYes').onclick=()=>done(true);$('#askNo').onclick=()=>done(false);
    let down=null;d.onpointerdown=e=>{down=e.target};
    d.onclick=e=>{if(e.target===d&&down===d)done(false)};
    d.onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();done(false)}};
  });
}
// ---------- AI image: OpenAI + Google Gemini (Nano Banana); requests and keys live in the Rust side ----------
const KEYS_K='social-previews-keys';
let KEYS={openai:'',google:''};try{Object.assign(KEYS,JSON.parse(localStorage.getItem(KEYS_K)||'{}'))}catch(_){}
const saveKeys=()=>{try{localStorage.setItem(KEYS_K,JSON.stringify(KEYS))}catch(_){}};
// API keys live in the macOS Keychain (src-tauri: key_set / key_status). The page never receives a key:
// a field shows KEY_MASK while a key is saved; typing a new one replaces it, clearing the field removes it.
const KEY_MASK='••••••••••••';
const okKey=v=>/^[A-Za-z0-9_\-.:]{8,300}$/.test(v);
function keysNote(){$('#keysNote').textContent='Keys are stored in the macOS Keychain. Requests go straight from the app to OpenAI or Google and are billed to your account.'}
async function keysInit(){
  keyFields();keysNote();let st={},kept=false;try{st=await __native.invoke('key_status')}catch(_){}
  // a key left in local storage by an older version moves into the Keychain once
  for(const p of ['openai','google']){
    if(KEYS[p]&&KEYS[p]!==KEY_MASK&&okKey(KEYS[p])){try{await __native.invoke('key_set',{provider:p,value:KEYS[p]});st[p]=true}catch(_){kept=true}}
    KEYS[p]=st[p]?KEY_MASK:'';
  }
  if(!kept)try{localStorage.removeItem(KEYS_K)}catch(_){}
  $('#keyOpenai').value=KEYS.openai;$('#keyGoogle').value=KEYS.google;aiUI();
}
// approximate per-image prices (medium quality ~1024 px, published list prices; portrait/landscape OpenAI ≈1.5×)
const AIM=[
  {id:'gpt-image-1.5',p:'openai',label:'OpenAI · GPT Image 1.5',price:0.034},
  {id:'gpt-image-1',p:'openai',label:'OpenAI · GPT Image 1',price:0.042},
  {id:'gpt-image-1-mini',p:'openai',label:'OpenAI · GPT Image 1 mini',price:0.011},
  {id:'gemini-2.5-flash-image',p:'google',label:'Google · Nano Banana',price:0.039},
  {id:'gemini-3-pro-image-preview',p:'google',label:'Google · Nano Banana Pro',price:0.134}
];
const AI={tab:'gen',hist:[],cur:null,src:null,busy:false};
const keysOn=()=>!!desk;
const hasKeys=()=>keysOn()&&!!(KEYS.openai||KEYS.google);
function keyFields(){const on=keysOn();['#keyOpenai','#keyGoogle'].forEach(q=>{$(q).disabled=!on})}
function aiUI(){menuSync();
  $('#aiOpenRow').hidden=!hasKeys();
  const avail=AIM.filter(m=>KEYS[m.p]);const cur=avail.some(m=>m.id===X.aiModel)?X.aiModel:$('#aiModel').value;
  $('#aiModel').innerHTML=avail.map(m=>`<option value="${m.id}">${m.label}</option>`).join('');
  if(avail.some(m=>m.id===cur))$('#aiModel').value=cur;
  if(['square','portrait','landscape'].includes(X.aiShape))$('#aiShape').value=X.aiShape;
  aiPrice();
}
function aiPrice(){
  const m=AIM.find(x=>x.id===$('#aiModel').value);if(!m){$('#aiPrice').textContent='';return}
  const k=m.p==='openai'&&$('#aiShape').value!=='square'?1.5:1;
  $('#aiPrice').textContent=`≈ $${(m.price*k).toFixed(3)} per image`;$('#aiPrice').title='Estimate from published list prices; check the provider for current pricing';
}
$('#keyOpenai').value=KEYS.openai;$('#keyGoogle').value=KEYS.google;
['keyOpenai','keyGoogle'].forEach(id=>$('#'+id).addEventListener('change',async e=>{
  if(!keysOn())return;
  const p=id==='keyOpenai'?'openai':'google',v=e.target.value.trim();
  if(v===KEY_MASK)return;
  if(v&&!okKey(v)){toast('That does not look like an API key');e.target.value=KEYS[p];return}
  try{await __native.invoke('key_set',{provider:p,value:v});KEYS[p]=v?KEY_MASK:'';toMain({keys:true});toast(v?'Key saved to the macOS Keychain':'Key removed')}
  catch(err){toast('Could not save the key: '+String(err).slice(0,80))}
  e.target.value=KEYS[p];aiUI();
}));
$('#aiModel').addEventListener('change',()=>{X.aiModel=$('#aiModel').value;saveSoon();aiPrice()});$('#aiShape').addEventListener('change',()=>{X.aiShape=$('#aiShape').value;saveSoon();aiPrice()});
const b64ToBlob=(b64,type)=>{const bin=atob(b64),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return new Blob([u],{type:type||'image/png'})};
const blobToB64=b=>new Promise(r=>{const fr=new FileReader();fr.onload=()=>r(String(fr.result).split(',')[1]);fr.readAsDataURL(b)});
async function pngOf(src,max){const iw=src.naturalWidth||src.width,ih=src.naturalHeight||src.height,k=Math.min(1,(max||1536)/Math.max(iw,ih));const c=document.createElement('canvas');c.width=Math.round(iw*k);c.height=Math.round(ih*k);c.getContext('2d').drawImage(src,0,0,c.width,c.height);return new Promise(r=>c.toBlob(r,'image/png'))}
// HTTP through the app (src-tauri: ai_request): Rust adds the provider's key from the Keychain
async function nativeReq(provider,url,{json,form}){
  let parts=null;
  if(form){parts=[];for(const [k,v] of form)parts.push(v instanceof Blob?{name:k,png:await blobToB64(v)}:{name:k,text:String(v)})}
  try{return await __native.invoke('ai_request',{provider,url,json:json||null,form:parts})}
  catch(e){throw new Error(String(e&&e.message||e))}
}
const SHAPE={square:{oa:'1024x1024',g:'1:1'},portrait:{oa:'1024x1536',g:'2:3'},landscape:{oa:'1536x1024',g:'3:2'}};
async function aiRun(){
  if(AI.busy)return;
  const prompt=$('#aiPrompt').value.trim();if(!prompt)return toast('Write a prompt first');
  const m=AIM.find(x=>x.id===$('#aiModel').value);if(!m)return toast('Add an API key in Settings');
  const shape=SHAPE[$('#aiShape').value],edit=AI.tab==='edit';
  $('#aiPrompt').value='';fitPrompt();
  AI.busy=true;$('#aiBusy').hidden=false;$('#aiBusyT').textContent=edit?'Editing…':'Generating…';$('#aiGo').disabled=true;$('#aiNote').hidden=true;
  try{
    let srcBlob=null;
    if(edit){if(!AI.cur)throw new Error('Select an image in History first');srcBlob=AI.cur.blob}
    let b64,mt;
    if(m.p==='openai'){
      const data=edit?await nativeReq('openai','https://api.openai.com/v1/images/edits',{form:[['model',m.id],['prompt',prompt],['size',shape.oa],['image',srcBlob]]})
                     :await nativeReq('openai','https://api.openai.com/v1/images/generations',{json:{model:m.id,prompt,size:shape.oa,n:1}});
      b64=data&&data.data&&data.data[0]&&data.data[0].b64_json;
    }else{
      const parts=[{text:prompt}];if(edit)parts.push({inline_data:{mime_type:'image/png',data:await blobToB64(srcBlob)}});
      const data=await nativeReq('google',`https://generativelanguage.googleapis.com/v1beta/models/${m.id}:generateContent`,{json:{contents:[{parts}],generationConfig:{responseModalities:['TEXT','IMAGE'],imageConfig:{aspectRatio:shape.g}}}});
      const ps=(data&&data.candidates&&data.candidates[0]&&data.candidates[0].content&&data.candidates[0].content.parts)||[];
      const ip=ps.find(p=>p.inlineData||p.inline_data),idt=ip&&(ip.inlineData||ip.inline_data);b64=idt&&idt.data;mt=idt&&(idt.mimeType||idt.mime_type);
      if(!b64){const t=ps.find(p=>p.text);throw new Error(t?t.text.slice(0,200):'The model returned no image')}
    }
    if(!b64)throw new Error('The model returned no image');
    const item={id:Date.now(),mode:edit?'edit':'gen',prompt,model:m.label,blob:b64ToBlob(b64,mt)};
    AI.hist.unshift(item);trimAIHist(item);saveAIHist();aiSelect(item);renderAIHist();
  }catch(e){if(!$('#aiPrompt').value){$('#aiPrompt').value=prompt;fitPrompt()}$('#aiNote').hidden=false;$('#aiNote').textContent='Error: '+(e&&e.message?e.message:'request failed')}
  finally{AI.busy=false;$('#aiBusy').hidden=true;$('#aiGo').disabled=false}
}
const urlOf=it=>it.url||(it.url=URL.createObjectURL(it.blob));
// History is capped at 60 images and 200 MB; the oldest go first, the current background and the selection stay
const AI_MAX_N=60,AI_MAX_B=200*1024*1024;
const histBytes=()=>AI.hist.reduce((a,x)=>a+(x.blob&&x.blob.size||0),0);
function trimAIHist(keep){
  while(AI.hist.length>AI_MAX_N||histBytes()>AI_MAX_B){
    const old=AI.hist.filter(x=>!(x.fp&&x.fp===AI.curFp)&&x!==keep&&x!==AI.cur).sort((a,b)=>a.id-b.id)[0];if(!old)break;
    AI.hist=AI.hist.filter(x=>x!==old);if(old.url)URL.revokeObjectURL(old.url);
  }
}
// cheap visual fingerprint, so the same background is listed once
function fpOf(src){try{const c=document.createElement('canvas');c.width=c.height=8;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(src,0,0,8,8);const d=g.getImageData(0,0,8,8).data;let h='';for(let i=0;i<d.length;i+=8)h+=(d[i]>>4).toString(16)+(d[i+1]>>4).toString(16)+(d[i+2]>>4).toString(16);return (src.naturalWidth||src.width)+'x'+(src.naturalHeight||src.height)+':'+h}catch(_){return ''}}
async function ensureBg(){
  if(!img)return aiEnsureSel();const fp=imgSig||fpOf(img);AI.curFp=fp;
  if(fp&&!AI.hist.some(x=>x.fp===fp)){const blob=await pngOf(img,2048);AI.hist.unshift({id:Date.now(),mode:'bg',prompt:'Background',model:'',blob,fp});trimAIHist();saveAIHist()}
  aiEnsureSel();
}
// masonry: each card spans as many 2 px rows as its height needs
// all heights are read first, then all spans written, once per frame: no layout per card
let masRaf=0;function masonry(){if(!masRaf)masRaf=requestAnimationFrame(()=>{masRaf=0;const g=$('#aiHist');if(!g||g.closest('[hidden]'))return;const ws=[...g.querySelectorAll('.aiw')],hs=ws.map(w=>w.firstElementChild.getBoundingClientRect().height);ws.forEach((w,i)=>{w.style.gridRowEnd='span '+Math.max(1,Math.ceil((hs[i]+10)/2))})})}
new ResizeObserver(()=>masonry()).observe($('#aiHist'));
function renderAIHist(){
  $('#aiHistEmpty').hidden=AI.hist.length>0;
  $('#aiHistSize').textContent=AI.hist.length?`${AI.hist.length} · ${(histBytes()/1048576).toFixed(1)} MB of ${AI_MAX_B/1048576} MB`:'';
  const order=[...AI.hist.filter(x=>x.mode!=='bg').sort((a,b)=>b.id-a.id),...AI.hist.filter(x=>x.mode==='bg').sort((a,b)=>b.id-a.id)];
  requestAnimationFrame(masonry);
  $('#aiHist').innerHTML=order.map(it=>{const cur=it.fp&&it.fp===AI.curFp,cap=it.mode==='bg'?'Background':(it.mode==='edit'?'Edit · ':'New · ')+escH(it.prompt);return `<div class="aiw"><button class="aih${AI.cur===it?' on':''}${cur?' cur':''}" data-aih="${it.id}" title="${escH(it.mode==='bg'?'Background':it.prompt)}"><img src="${urlOf(it)}" alt=""><span>${cur?'<b>Current</b> · ':''}${cap}</span></button>${cur?'':`<button class="aidel" data-aidel="${it.id}" title="Delete" aria-label="Delete this image"><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 4.5h11M6.5 4.5V3h3v1.5M4 4.5l.7 9h6.6l.7-9M6.8 7v4.5M9.2 7v4.5"/></svg></button>`}</div>`}).join('');
}
function aiEnsureSel(){
  if(AI.cur&&AI.hist.includes(AI.cur))return aiSelect(AI.cur);
  aiSelect(AI.hist.find(x=>x.fp&&x.fp===AI.curFp)||AI.hist.slice().sort((a,b)=>b.id-a.id)[0]||null);
}
function aiSelect(it){
  AI.cur=it;$('#aiPrev').hidden=!it;$('#aiEmpty').hidden=!!it;$('#aiUse').disabled=!it;
  if(it)$('#aiPrev').src=urlOf(it);
  AI.src=it;aiSrcUI();
  const none=!AI.hist.length,eb=document.querySelector('[data-ai="edit"]');eb.disabled=none;eb.title=none?'Generate or upload an image first':'';
  if(none&&AI.tab==='edit')aiTab('gen');
  renderAIHist();
}
function aiSrcUI(){
  const box=$('#aiSrcBox');box.hidden=AI.tab!=='edit';if(box.hidden)return;
  $('#aiSrcImg').src=AI.src?urlOf(AI.src):imgURL;$('#aiSrcBox').title='Editing the image selected in History';
}
function aiTab(t){AI.tab=t;document.querySelectorAll('[data-ai]').forEach(b=>{b.setAttribute('aria-selected',String(b.dataset.ai===t))});$('#aiGo').textContent=t==='edit'?'Edit':'Generate';$('#aiPrompt').placeholder=t==='edit'?'Describe the change, e.g. “make it sunset, add soft fog”':'Describe the image…';aiSrcUI()}
document.querySelectorAll('[data-ai]').forEach(b=>b.onclick=()=>aiTab(b.dataset.ai));
async function aiSave(it){
  if(!it)return;const base=(it.mode==='bg'?'background':(it.prompt||'ai').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'').slice(0,40)||'ai');
  const name=`${it.mode==='bg'?'':'ai-'}${base}-${it.id}.png`;
  if(desk&&desk.fs&&await deskWrite([{name,blob:it.blob}]))return;
  await save(name,it.blob);
}
async function aiDelete(id){
  const it=AI.hist.find(x=>x.id===id);if(!it)return;
  if(!await ask('Delete this image?','It is removed from History on this device. This cannot be undone.','Delete'))return;
  AI.hist=AI.hist.filter(x=>x!==it);if(it.url)URL.revokeObjectURL(it.url);
  if(AI.cur===it)AI.cur=null;aiEnsureSel();
  saveAIHist();toast('Image deleted');
}
$('#aiHist').addEventListener('load',e=>{if(e.target.tagName==='IMG')masonry()},true);
$('#aiHist').addEventListener('contextmenu',e=>{const b=e.target.closest('[data-aih]');if(!b)return;const id=+b.dataset.aih,it=AI.hist.find(x=>x.id===id);const cur=it&&it.fp&&it.fp===AI.curFp;
  openMenu(e,[{label:'Use this image',disabled:cur,fn:()=>useItem(it)},{label:'Edit this image',fn:()=>b.click()},{label:'Use this prompt',disabled:!it||it.mode==='bg',fn:()=>{$('#aiPrompt').value=it.prompt;fitPrompt();$('#aiPrompt').focus()}},{sep:true},{label:desk&&desk.fs?'Save to folder':'Download',fn:()=>aiSave(it)},{sep:true},{label:'Delete',disabled:cur,fn:()=>aiDelete(id)}])});
$('#aiHist').addEventListener('click',e=>{const d=e.target.closest('[data-aidel]');if(d){aiDelete(+d.dataset.aidel);return}const b=e.target.closest('[data-aih]');if(!b)return;const it=AI.hist.find(x=>x.id===+b.dataset.aih);aiSelect(it);aiTab('edit');$('#aiPrompt').focus()});
$('#aiGo').onclick=aiRun;
// prompt grows from 2 to 7 lines, then scrolls
function fitPrompt(){const t=$('#aiPrompt'),cs=getComputedStyle(t),lh=parseFloat(cs.lineHeight)||18,pad=parseFloat(cs.paddingTop)+parseFloat(cs.paddingBottom)+parseFloat(cs.borderTopWidth)+parseFloat(cs.borderBottomWidth);
  t.style.height='auto';const min=lh*2+pad,max=lh*7+pad,h=Math.max(min,Math.min(max,t.scrollHeight+parseFloat(cs.borderTopWidth)+parseFloat(cs.borderBottomWidth)));t.style.height=h+'px';t.style.overflowY=t.scrollHeight+parseFloat(cs.borderTopWidth)+parseFloat(cs.borderBottomWidth)>max+1?'auto':'hidden'}
$('#aiPrompt').addEventListener('input',fitPrompt);
$('#aiPrompt').addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.metaKey||e.ctrlKey)){e.preventDefault();aiRun()}});
async function useItem(it){if(!it)return;if(exporting)return toast('Wait for the export to finish');if(it.fp&&it.fp===imgSig){closeAI();return toast('This image is already the background')}const f=new File([it.blob],'ai.png',{type:'image/png'});closeAI();if(!await setFile(f))return;it.fp=imgSig;AI.curFp=it.fp;saveAIHist(it);renderAIHist()}
$('#aiUse').onclick=()=>useItem(AI.cur);
async function openAI(){remember();aiUI();$('#ai').hidden=false;aiTab(AI.tab);await loadAIHist();aiEnsureSel();ensureBg();
  $('#aiDesk').hidden=keysOn();
  fitPrompt();$('#aiPrompt').focus()}
function closeAI(){$('#ai').hidden=true;flushSoon();refocus()}
$('#aiOpen').onclick=openAI;$('#aiClose').onclick=closeAI;
$('#ai').addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();closeAI()}});
// AI history in IndexedDB: the order in 'aiIds', each image in its own 'ai:<id>' record, so a change writes
// one image, not all of them; `changed` re-writes an item whose fields changed. Loaded on the first open.
const aiRec=({id,mode,prompt,model,blob,fp})=>({id,mode,prompt,model,blob,fp});
// Nothing is written until the stored history has been read (aiReady), so an early save never replaces it.
let aiStored=new Set(),aiReady=false;
function writeAIHist(changed){
  const ids=AI.hist.map(x=>x.id),now=new Set(ids);
  return idb('readwrite',s=>{s.put(ids,'aiIds');
    for(const x of AI.hist)if(!aiStored.has(x.id)||x===changed)s.put(aiRec(x),'ai:'+x.id);
    for(const id of aiStored)if(!now.has(id))s.delete('ai:'+id);
  }).then(()=>{aiStored=now});
}
const saveAIHist=changed=>loadAIHist().then(()=>aiReady&&writeAIHist(changed)).catch(()=>{});
let aiLoad=null;
function loadAIHist(){
  return aiLoad||(aiLoad=(async()=>{
    try{
      let ids=await idb('readonly',s=>s.get('aiIds'));
      if(!Array.isArray(ids)){
        // the old single-array form moves to one record per image once; it is deleted only after the new form is written
        const old=await idb('readonly',s=>s.get('aiHist'));aiReady=true;
        if(Array.isArray(old)){AI.hist=old.filter(x=>x&&x.blob).concat(AI.hist.filter(x=>!old.some(o=>o&&o.id===x.id)));await writeAIHist();await idb('readwrite',s=>s.delete('aiHist'))}
        else if(AI.hist.length)await writeAIHist();
        return;
      }
      const got=await Promise.all(ids.map(id=>idb('readonly',s=>s.get('ai:'+id))));
      const loaded=got.filter(x=>x&&x.blob);aiStored=new Set(loaded.map(x=>x.id));
      AI.hist=[...AI.hist.filter(x=>!aiStored.has(x.id)),...loaded];aiReady=true;
      // records left by an interrupted write (not in the order) are removed
      const keys=await idb('readonly',s=>s.getAllKeys());
      const stray=(keys||[]).filter(k=>typeof k==='string'&&k.startsWith('ai:')&&!aiStored.has(+k.slice(3)));
      if(stray.length)await idb('readwrite',s=>stray.forEach(k=>s.delete(k)));
      if(AI.hist.length!==loaded.length)await writeAIHist();
    }catch(_){}
  })());
}
keyFields();aiUI();keysNote();
// settings popup
// Settings tabs: General | Fonts | AI; the dialog reopens on the tab last used
let setTabNow='general';
function setTab(t){
  setTabNow=t;document.querySelectorAll('#settings [data-st]').forEach(b=>{const on=b.dataset.st===t;b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1});
  // inactive panels keep their size (visibility) and drop out of focus and the a11y tree (inert)
  document.querySelectorAll('#settings [data-sp]').forEach(p=>{const off=p.dataset.sp!==t;p.classList.toggle('off',off);p.inert=off});
}
$('#settings .settabs').addEventListener('click',e=>{const b=e.target.closest('[data-st]');if(b)setTab(b.dataset.st)});
$('#settings .settabs').addEventListener('keydown',e=>{
  if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;e.preventDefault();
  const tabs=[...document.querySelectorAll('#settings [data-st]')],i=tabs.findIndex(b=>b.dataset.st===setTabNow);
  const n=tabs[(i+(e.key==='ArrowRight'?1:tabs.length-1))%tabs.length];setTab(n.dataset.st);n.focus();
});
setTab('general');
// updates (src-tauri: update_check / update_install): checked after launch when Settings → General allows it;
// a found version shows the green header button and "Update to x" in General; installing restarts the app
const UPD={info:null,busy:false,installing:false,checking:false};
function updUI(msg){menuSync();
  const v=UPD.info&&UPD.info.version;
  $('#updBtn').hidden=!v||UPD.busy;$('#updBtn').textContent=v?`Update to ${v}`:'';
  // a found update takes the place of Check for updates, as a green Update to x
  $('#updGo').hidden=!v;$('#updGo').textContent=v?`Update to ${v}`:'';$('#updGo').disabled=UPD.busy;
  $('#updCheck').hidden=!!v||$('#devNote').hidden===false;$('#updCheck').disabled=UPD.busy;
  if(msg!==undefined){$('#updNote').textContent=msg;$('#updNote').title=msg}
  if(window.__native&&!SETWIN)__TAURI__.event.emitTo('settings','editor',{upd:UPD.info,busy:UPD.busy}).catch(()=>{});
}
// the editor side of the Settings window: apply what it changed, then save
if(window.__native&&!SETWIN)__native.listen('settings',e=>fromSettings(e.payload||{}));
if(SETWIN)__native.listen('editor',e=>{const p=e.payload||{};
  // Theme or Show Hints changed from the app menu
  if(p.x){Object.assign(X,p.x);applyTheme();applyHints();syncUI();return}
  UPD.info=p.upd||null;UPD.busy=UPD.checking||!!p.busy;updUI(UPD.info?`Version ${UPD.info.version} is available`:undefined)});
// self-test: what the Settings window reported, and each Hide hints value it sent
const SP_SET={probe:null,hints:[],on:false};
if(window.__native&&!SETWIN)__native.invoke('selftest_target').then(t=>{SP_SET.on=!!t}).catch(()=>{});
async function fromSettings(p){
  if(p.probe&&SP_SET.on)SP_SET.probe=p.probe;
  if(p.hello)return updUI();
  if(SP_SET.on&&p.x&&p.x.hideHints!==X.hideHints)SP_SET.hints.push(p.x.hideHints);
  if(p.x)for(const k of SETK){
    const v=p.x[k];if(v===undefined||JSON.stringify(v)===JSON.stringify(X[k]))continue;
    if(k==='gfonts'&&Array.isArray(v)){
      v.filter(n=>!X.gfonts.includes(n)).forEach(n=>linkGoogle(n));
      document.querySelectorAll('link[data-gf]').forEach(l=>{if(!v.includes(l.dataset.gf))l.remove()});
      X.gfonts=v.filter(n=>typeof n==='string');fontFallback();renderFonts();saveSoon();
    }else set('x',k,v);
  }
  if(p.fonts)await reloadUpFonts();
  if(p.keys)await keysInit();
  if(p.upd!==undefined){UPD.info=p.upd;updUI()}
  if(p.install)updInstall();
}
async function updCheck(quiet){
  if(!window.__native||UPD.busy)return;UPD.busy=true;UPD.checking=true;updUI(quiet?undefined:'Checking…');
  // checking: this window's own check, which the editor's busy flag (it reports false) must not end
  try{UPD.info=await __native.invoke('update_check');UPD.busy=false;UPD.checking=false;toMain({upd:UPD.info});updUI(UPD.info?`Version ${UPD.info.version} is available`:(quiet?'':'You have the latest version'))}
  catch(e){UPD.busy=false;UPD.checking=false;UPD.info=null;updUI(quiet?'':'Could not check: '+String(e).slice(0,80))}
}
async function updInstall(){
  if(SETWIN){toMain({install:true});return} // the editor installs: it knows about exports and AI requests
  if(!UPD.info||UPD.busy)return;
  if(exporting||AI.busy)return toast('Wait for the export or AI request to finish, then update');const v=UPD.info.version;UPD.busy=true;UPD.installing=true;updUI(`Updating to ${v}…`);dtShow('busy',`Updating to ${v}…`);
  try{await __native.invoke('update_install')}
  catch(e){UPD.busy=false;UPD.installing=false;doneHide();updUI('Update failed: '+String(e).slice(0,80));toast('Update failed')}
}
if(window.__native)__native.listen('update-progress',e=>{const [got,total]=e.payload;if(UPD.info&&total)dtShow('busy',`Updating to ${UPD.info.version}…`,'',`${Math.round(got/total*100)}%`)});
// sidebar sections fold: the header title is a button (no icon; it fades on hover) that hides the rest of its section; which ones are
// folded is kept in X.closedSecs by title, so both Export settings sections (global, frame) fold together
const foldSecs=[...document.querySelectorAll('#side .sec>.ph:first-child')].map(ph=>{
  const t=ph.firstChild,name=t.textContent.trim(),b=document.createElement('button');
  b.type='button';b.className='phb';b.append(name);t.replaceWith(b);
  const sec=ph.parentNode;sec.dataset.sec=name.toLowerCase();
  b.onclick=()=>{const k=sec.dataset.sec,on=X.closedSecs.includes(k);X.closedSecs=on?X.closedSecs.filter(x=>x!==k):[...X.closedSecs,k];applySecs();saveSoon();fitKey='';fitLabels()};
  return {sec,b};
});
function applySecs(){foldSecs.forEach(({sec,b})=>{const c=X.closedSecs.includes(sec.dataset.sec);sec.classList.toggle('closed',c);b.setAttribute('aria-expanded',String(!c));b.title=c?'Show section':'Hide section'})}
applySecs();
new ResizeObserver(fitSoon).observe($('#side'));document.fonts.ready.then(fitLabels);
$('#updCheck').onclick=()=>updCheck(false);$('#updGo').onclick=updInstall;$('#updBtn').onclick=updInstall;
// the dev build (Social Previews Dev) never updates: no update controls, no check
if(window.__native)__native.invoke('app_info').then(i=>{
  APP_CH=i.channel;menuSync();
  $('#appVersion').textContent=i.version;$('#appBuild').textContent=i.channel==='dev'?i.build+' · dev':i.build;
  if(i.channel==='dev'){$('#updRows').hidden=true;$('#updCheck').hidden=true;$('#devNote').hidden=false}else if(X.autoUpdate&&!SETWIN)setTimeout(()=>updCheck(true),3000);
}).catch(()=>{});
// in the app Settings is its own window; the in-page dialog serves a plain browser
const openSet=()=>{if(window.__native&&!SETWIN){saveSettings();__native.invoke('open_settings').catch(()=>toast('Could not open Settings'));return}
  $('#settings').hidden=false;syncUI();setTab(setTabNow);$('#settings [data-st][aria-selected=true]').focus()};
const closeSet=()=>{if(SETWIN){__native.invoke('close_window').catch(()=>{});return}$('#settings').hidden=true;$('#setBtn').focus()};
$('#setBtn').onclick=openSet;$('#setX').onclick=closeSet;
let setDown=null;$('#settings').addEventListener('pointerdown',e=>{setDown=e.target});
$('#settings').addEventListener('click',e=>{if(e.target.id==='settings'&&setDown===e.target)closeSet()});
$('#settings').addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();closeSet()}});
// App menu (src-tauri menu(), docs/features/app-menu.md). Rust sends each item's id as a `menu` event;
// MENU_ACT runs it, menuState() says which items make sense now, and menuSync() sends that to Rust
// (menu_state) once per frame when it changed. Every editor action has an item; a new one gets one too.
var APP_CH='',menuRaf=0,menuLast='';
function menuSync(){if(!window.__native||SETWIN||menuRaf)return;menuRaf=requestAnimationFrame(()=>{menuRaf=0;
  const st=menuState(),j=JSON.stringify(st);if(j===menuLast)return;menuLast=j;__native.invoke('menu_state',{state:st}).catch(()=>{})})}
const ovOf=c=>Object.keys(c.ov).length||Object.keys(c.exp).length;
// the picked file's type from its first bytes (setFile takes images only)
function imgType(b){const t=(o,str)=>[...str].every((ch,i)=>b[o+i]===ch.charCodeAt(0));
  if(b[0]===0x89&&t(1,'PNG'))return 'image/png';if(b[0]===0xff&&b[1]===0xd8)return 'image/jpeg';if(t(0,'GIF8'))return 'image/gif';
  if(t(0,'RIFF')&&t(8,'WEBP'))return 'image/webp';if(t(0,'BM'))return 'image/bmp';if(t(0,'II*')||t(0,'MM'))return 'image/tiff';
  if(t(4,'ftyp'))return t(8,'avif')||t(8,'avis')?'image/avif':'image/heic';return ''}
async function openImage(){if(!window.__native)return file.click();
  try{const b=new Uint8Array(await __native.invoke('pick_image'));if(!b.length)return;const ty=imgType(b);if(await setFile(new File([b],'image.'+(ty.split('/')[1]||'bin'),{type:ty}))!==false)toast('Image replaced')}
  catch(e){toast('Could not open the file')}}
async function menuUpdate(){if(UPD.info)return updInstall();await updCheck(false);toast($('#updNote').textContent||'Checked for updates')}
function setFromMenu(k,v){set('x',k,v);if(window.__native)__TAURI__.event.emitTo('settings','editor',{x:{theme:X.theme,hideHints:X.hideHints}}).catch(()=>{})}
const vpMid=f=>{const r=vp.getBoundingClientRect();f(r.width/2,r.height/2)};
const MENU_ACT={
  settings:()=>openSet(),
  update:menuUpdate,
  'open-image':openImage,
  ai:()=>openAI(),
  export:exportSel,
  'export-all':dlAll,
  'copy-frame':()=>copyFrame(sel),
  'pick-folder':()=>pickFolder(),
  'open-folder':()=>$('#openFolder').click(),
  'position-image':()=>openEd(sel),
  'reset-frame':()=>{sels.forEach(x=>{x.ov={};x.exp={};draw(x)});syncUI();saveSoon();toast(sels.length>1?'Overrides cleared on selected frames':'Overrides cleared')},
  'reset-all':()=>$('#resetAll').click(),
  'reset-defaults':()=>$('#resetG').click(),
  nets:()=>$('#lt').click(),
  hints:()=>setFromMenu('hideHints',!X.hideHints),
  'theme-auto':()=>setFromMenu('theme','auto'),'theme-light':()=>setFromMenu('theme','light'),'theme-dark':()=>setFromMenu('theme','dark'),
  'zoom-in':()=>vpMid((x,y)=>zoomAt(V.z*1.25,x,y)),
  'zoom-out':()=>vpMid((x,y)=>zoomAt(V.z/1.25,x,y)),
  'zoom-100':()=>{if(sels.length)zoomToSel(1);else zCenter(1)},
  'zoom-fit':()=>{V.touched=true;fitAll()},
  'zoom-sel':()=>zoomToSel(),
  bug:()=>$('#bugBtn').click(),
};
function menuState(){
  const busy=exporting||modalOpen()||UPD.installing,free=!busy&&!ed,n=sels.length,vis=cards.some(c=>!c.hidden),o=(on,more)=>({on:!!on,...more});
  const v=UPD.info&&UPD.info.version;
  return {
    update:o(APP_CH==='release'&&!UPD.busy&&!busy,{text:v?`Update to ${v}…`:'Check for Updates…'}),
    settings:o(!exporting),
    'open-image':o(!busy),ai:o(!busy&&hasKeys()),
    export:o(!busy&&n>0,{text:n>1?`Export ${n} Frames`:'Export Frame'}),'export-all':o(!busy&&vis),'copy-frame':o(!busy&&n===1),
    'pick-folder':o(!busy&&!!desk),'open-folder':o(!busy&&!!desk),
    'position-image':o(free&&n===1),'reset-frame':o(!busy&&sels.some(ovOf)),'reset-all':o(!busy&&cards.some(ovOf)),'reset-defaults':o(!busy),
    nets:o(!busy,{check:!!X.left}),hints:o(!modalOpen(),{check:!X.hideHints}),
    'theme-auto':o(true,{check:X.theme==='auto'}),'theme-light':o(true,{check:X.theme==='light'}),'theme-dark':o(true,{check:X.theme==='dark'}),
    'zoom-in':o(free),'zoom-out':o(free),'zoom-100':o(free),'zoom-fit':o(free&&vis),'zoom-sel':o(free&&n>0),
    bug:o(!busy),
  };
}
// undo / redo: in a text field they edit the text, elsewhere the canvas history; any other item runs only
// while menuState() allows it, so a click on an item that went stale does nothing (a ticked item gets its tick back)
function menuRun(id){
  if(id==='undo'||id==='redo'){if(editingText())document.execCommand(id);else if(!SETWIN){if(id==='undo')undo();else redo()}return}
  if(SETWIN)return;const s=menuState()[id],f=MENU_ACT[id];
  if(!f||!s||!s.on){menuLast='';menuSync();return}
  fcClose();closeCtx();f();menuLast='';menuSync();
}
if(window.__native)__native.listen('menu',e=>menuRun(e.payload));
// dialogs open and close outside syncUI: their `hidden` changes the menu too
['#ai','#settings','#bug','#ask'].forEach(q=>new MutationObserver(menuSync).observe($(q),{attributes:true,attributeFilter:['hidden']}));
// generic dark menu at the pointer
let menuFns=[];
function openMenu(e,items){
  e.preventDefault();menuFns=items.map(i=>i.fn);
  const m=$('#ctx');
  m.innerHTML=items.map((it,i)=>it.sep?'<hr>':`<button role="menuitem" data-mi="${i}"${it.disabled?' disabled':''}>${it.label}${it.key?`<small>${it.key}</small>`:''}</button>`).join('');
  m.hidden=false;const r=m.getBoundingClientRect();
  m.style.left=Math.min(e.clientX,innerWidth-r.width-8)+'px';m.style.top=Math.min(e.clientY,innerHeight-r.height-8)+'px';
  m.tabIndex=-1;m.focus();
}
// label context menus in the sidebar
side.addEventListener('contextmenu',e=>{
  const lab=e.target.closest('.pl,.pcell span');if(!lab)return;
  if(lab.closest('#imgRow')){
    const on=lab.closest('#imgRow').classList.contains('ovr');
    return openMenu(e,[{label:'Reset scale and position',disabled:!on,fn:()=>{if(sel){sel.x=0;sel.y=0;setZoom(sel,1)}}}]);
  }
  if(lab.closest('#eShared')){
    const k=lab.closest('[data-f]').dataset.f,on=sels.some(x=>x.exp[k]!==undefined);
    return openMenu(e,[{label:'Reset to global',disabled:!on,fn:()=>{sels.forEach(x=>delete x.exp[k]);syncUI();saveSoon()}}]);
  }
  if(lab.closest('.oscope')){
    const cell=lab.closest('.pcell'),row=lab.closest('[data-g],[data-f]');
    const keys=cell?[cell.dataset.f]:row.dataset.g==='pad'?PADS.map(p=>p[0]):[row.dataset.f];
    const on=sels.some(x=>keys.some(k=>x.ov[k]!==undefined));
    return openMenu(e,[{label:'Reset to global',disabled:!on,fn:()=>{sels.forEach(x=>{keys.forEach(k=>delete x.ov[k]);draw(x)});syncUI();saveSoon()}}]);
  }
  if(lab.closest('#pGlobal')){
    const row=lab.closest('.prow');if(!row)return;
    const cell=lab.closest('.pcell');
    let keys=cell?[cell.dataset.f]:row.dataset.g==='pad'?PADS.map(p=>p[0]):[...row.querySelectorAll('[data-k],[data-hk],[data-ok]')].map(el=>el.dataset.k||el.dataset.hk||el.dataset.ok);
    keys=[...new Set(keys)].filter(k=>k in DEF);if(!keys.length)return;
    const on=keys.some(k=>G[k]!==defOf(k)||ownG(k));
    return openMenu(e,[{label:'Reset to default',disabled:!on,fn:()=>resetGlobal(keys)}]);
  }
});
// scrubbing: drag left/right on a value field or a padding letter to change it like a slider (labels do not scrub)
{
  let sc=null;
  const pick=t=>{
    const row=t.closest('.prow');
    if(row&&t.classList.contains('num')){const r=row.querySelector('input[type=range]');if(r)return{kind:'range',el:r}}
    const pc=t.closest('.pcell');if(pc&&t.closest('.pcell span'))return{kind:'pin',el:pc.querySelector('.pin')};
    const ow=t.closest('.opw');if(ow)return{kind:'op',el:ow.querySelector('.op')};
    return null;
  };
  document.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;const t=e.target;const k=pick(t);if(!k)return;
    if(t.tagName==='INPUT'&&document.activeElement===t)return;
    e.preventDefault();
    const start=k.kind==='range'?+k.el.value:(parseFloat(k.el.value)||parseFloat(k.el.placeholder)||0);
    sc={...k,t,x:e.clientX,start,moved:false};if(k.kind==='pin'){guideHold={row:t.closest('[data-g]'),key:k.el.dataset.pk};updateGuides()}else if(k.kind==='range'&&k.el.dataset.k==='gap'){guideHold={gap:true,row:t.closest('[data-f]')};updateGuides()}try{t.setPointerCapture(e.pointerId)}catch(_){}
  },true);
  document.addEventListener('pointermove',e=>{
    if(!sc)return;const dx=e.clientX-sc.x;
    if(!sc.moved){if(Math.abs(dx)<3)return;sc.moved=true;document.body.classList.add('scrubbing');document.activeElement&&document.activeElement.blur&&document.activeElement.blur()}
    if(sc.kind==='range'){
      const r=sc.el,a=+r.min,b=+r.max,st=e.shiftKey?0.1:(+r.step||0.01);
      let v=sc.start+dx/200*(b-a);v=Math.round(v/st)*st;v=+Math.max(a,Math.min(b,v)).toFixed(4);
      if(+r.value!==v){r.value=v;r.dispatchEvent(new Event('input',{bubbles:true}))}
    }else{
      const max=sc.kind==='pin'?30:100,per=sc.kind==='pin'?4:2;
      const q=e.shiftKey?10:1,v=Math.max(0,Math.min(max,Math.round((sc.start+dx/per)/q)*q));
      if(String(v)!==sc.el.value){sc.el.value=v;sc.el.dispatchEvent(new Event('change',{bubbles:true}))}
    }
  });
  const end=()=>{
    if(!sc)return;
    if(!sc.moved&&sc.t.tagName==='INPUT'){sc.t.focus();sc.t.select&&sc.t.select()}
    if(sc.moved){saveSoon();const kill=ev=>{ev.preventDefault();ev.stopPropagation()};document.addEventListener('click',kill,{capture:true,once:true});setTimeout(()=>document.removeEventListener('click',kill,true),0)}
    document.body.classList.remove('scrubbing');sc=null;if(guideHold){guideHold=null;setTimeout(updateGuides,0)}
  };
  document.addEventListener('pointerup',end);document.addEventListener('pointercancel',end);
}
// padding guides: red box on the canvas while padding is being edited
let guideHold=null;
function gapGuides(){
  const a=document.activeElement;
  let row=guideHold&&guideHold.gap?guideHold.row:null;
  if(!row){const f=a&&a.closest&&a.closest('[data-f="gap"]');if(f)row=f}
  if(!row)row=document.querySelector('[data-f="gap"]:hover');
  const targets=!row?[]:row.closest('.oscope')?sels:cards.filter(c=>!c.hidden);
  cards.forEach(c=>{
    const host=c===ed?edHost:c.el,other=c===ed?c.el:null;if(other){const o=other.querySelector('.gg');if(o)o.remove()}
    let g=host.querySelector('.gg');
    if(!targets.includes(c)||!c.gapBox){if(g)g.remove();return}
    if(!g){g=document.createElement('div');g.className='gg';host.appendChild(g)}
    const b=c.gapBox;g.style.top=b.t+'px';g.style.height=b.h+'px';g.style.left=b.l+'px';g.style.right=b.r+'px';
  });
}
function updateGuides(){
  gapGuides();guidesShown=!!document.querySelector('.pg,.gg');
  const a=document.activeElement;
  let row=guideHold&&!guideHold.gap?guideHold.row:null,key=guideHold&&!guideHold.gap?guideHold.key:null;
  if(!row){const f=a&&a.closest&&a.closest('[data-g="pad"]');if(f){row=f;key=a.dataset.pk}}
  if(!row){const h=document.querySelector('[data-g="pad"]:hover');if(h){row=h;const c=h.querySelector('.pcell:hover');key=c?c.dataset.f:null}}
  const scope=row?(row.closest('.oscope')?'o':'g'):null;
  const targets=!row?[]:scope==='o'?sels:cards.filter(c=>!c.hidden);
  cards.forEach(c=>{
    const host=c===ed?edHost:c.el,other=c===ed?c.el:null;if(other){const o=other.querySelector('.pg');if(o)o.remove()}
    let g=host.querySelector('.pg');
    if(!targets.includes(c)){if(g)g.remove();return}
    if(!g){g=document.createElement('div');g.className='pg';host.appendChild(g)}
    const m=Math.min(c.w,c.h);
    g.style.top=m*eff(c,'padT')+'px';g.style.right=m*eff(c,'padR')+'px';g.style.bottom=m*eff(c,'padB')+'px';g.style.left=m*eff(c,'padL')+'px';
    g.className='pg'+(key?' act a'+key.slice(3):'');
  });
  guidesShown=!!document.querySelector('.pg,.gg');
}
let guidesShown=false;
document.addEventListener('pointerover',e=>{const rel=e.target.closest&&e.target.closest('[data-g="pad"],[data-f="gap"]');if(rel||guidesShown||guideHold)updateGuides()});
document.addEventListener('focusin',updateGuides);
document.addEventListener('focusout',()=>setTimeout(updateGuides,0));
// contextual usage hint
const HINT_DEF=$('#hud').textContent;
const HINTS=[
  ['#updBtn','Install the new version and restart'],
  ['#zIn','Zoom in · +'],
  ['.fcin','Type to search fonts · ↑/↓ to choose · Enter to apply · Esc to keep the current font'],
  ['#zOut','Zoom out · −'],
  ['.phb','Click to fold or unfold this section'],
  ['#resetG','Reset style, title, subtitle and image to the defaults'],
  ['#resetAll','Remove the overrides of every frame'],
  ['#pickFolder','Choose the folder exports are saved to'],
  ['#openFolder','Open the save folder in Finder'],
  ['#z100','Show the frame at 100% · Shift+0'],
  ['#zSel','Fit the selected frames · Shift+2'],
  ['#animPlay','Play or pause the animated GIF'],
  ['#imgRow.ovr .pl','Image is moved or scaled · Double-click or right-click to reset scale and position'],
  ['#imgRow .pl','Image scale · Double-click a frame to position the image'],
  ['.oscope .pcell.ovr span','Overridden · Double-click or right-click to restore the global value'],
  ['.oscope .pcell span','Padding side · Drag sideways to change · Overrides only the selected frame(s)'],
  ['.oscope .ovr>.pl','Overridden · Double-click or right-click to restore the global value'],
  ['.oscope .pl','Change this to override only the selected frame(s)'],
  ['#pGlobal .pcell span','Padding side · Drag sideways to change · Shift for steps of 10 · Right-click to reset to default'],
  ['#pGlobal .ovr>.pl','Changed here, no longer follows the Settings default · Double-click or right-click to restore it'],
  ['#pGlobal .pl','Applies to every frame · Right-click to reset to default'],
  ['.pin','Padding in % of the short side · ↑/↓ to nudge · Shift for steps of 10'],
  ['.num','Drag sideways or ↑/↓ to change · Shift for steps of 10 · Click to type'],
  ['input[type=range]','Drag to change · Or type the value on the right'],
  ['.hex','Hex color · Enter to apply'],
  ['.op','Opacity · ↑/↓ to nudge · Shift for steps of 10'],
  ['.sw','Pick a color'],
  ['.fexp','Open the image editor for this frame'],
  ['.frame canvas,.frame','Click to select · Shift+click to add · Double-click to position image · Right-click for menu'],
  ['.fbtn','Show or hide the networks panel'],
  ['.eye','Show or hide on the canvas and in Export all'],
  ['.net','Drag to reorder rows · Click to select all frames of this network'],
  ['.fitem','Click to select · Shift+click to add to selection'],
  ['.rsz','Drag or use ←/→ to resize · Double-click to reset width'],
  ['#zVal','Zoom presets · Shift+1 fit all · Shift+2 fit selection · Shift+0 100%'],
  ['#bugBtn','Report a bug with a screenshot'],
  ['#setBtn','Settings · theme, hints, fonts, AI keys, updates'],
  ['#undoBtn','Undo · ⌘/Ctrl+Z · up to 40 steps'],
  ['#redoBtn','Redo · ⌘/Ctrl+Shift+Z'],
  ['#dlAll','Export all visible frames'],
  ['#dlSel','Export the selected frame(s)'],
  ['#drop','Click, drop or paste an image or an animated GIF'],
  ['#aiOpen','Generate or edit the background with OpenAI or Google (Nano Banana)'],
  ['[data-k="fmt"] [data-v="gif"]','GIF export · animated when the image is an animated GIF'],
  ['[data-k="fmt"] [data-v="mp4"]','MP4 video · animated GIFs loop to at least 3 s, still images make a 5 s clip'],
  ['.rlbl','Click to select all frames of this network · Shift+click to add'],
  ['.vp','Drag to select frames · Space+drag or wheel to pan · Click empty space for global settings · Ctrl/⌘ + wheel to zoom']
];
let hintT=null;
document.addEventListener('pointerover',e=>{
  const t=e.target;if(t===hintT)return;hintT=t;let h=HINT_DEF;
  if(t.closest){for(const [q,txt] of HINTS){if(t.closest(q)){h=txt;break}}}
  const el=$('#hud');if(el.textContent!==h)el.textContent=h;
});
// frame context menu
function closeCtx(){$('#ctx').hidden=true}
vp.addEventListener('contextmenu',e=>{
  const fr=e.target.closest('.frame');if(!fr||e.target.closest('.fv'))return;
  const c=cards[+fr.dataset.card];if(!sels.includes(c))select(c);
  const n=sels.length,hasOv=sels.some(x=>Object.keys(x.ov).length||Object.keys(x.exp).length);
  const labs=[...new Set(sels.map(exLabel))],expTxt=labs.length===1?labs[0]:'mixed settings';
  openMenu(e,[
    {label:(n>1?`Export ${n} frames`:'Export')+`<small>${expTxt}</small>`,fn:exportSel},
    {label:'Copy to clipboard'+`<small>${n>1?'one frame at a time':nativeCopy()?exLabel(c):'PNG · '+clipSize(c)}</small>`,disabled:n>1,fn:()=>copyFrame(c)},
    {sep:true},
    {label:'Actual size',key:'Shift+0',fn:()=>zoomToSel(1)},
    {label:'Focus',key:'Shift+2',fn:()=>zoomToSel()},
    {sep:true},
    {label:'Reset overrides',disabled:!hasOv,fn:()=>{sels.forEach(x=>{x.ov={};x.exp={};draw(x)});syncUI();saveSoon();toast(sels.length>1?'Overrides cleared on selected frames':'Overrides cleared')}}
  ]);
});
$('#ctx').addEventListener('click',e=>{
  const b=e.target.closest('[data-mi]');if(!b||b.disabled)return;
  closeCtx();const f=menuFns[+b.dataset.mi];if(f)f();
});
$('#ctx').addEventListener('keydown',e=>{
  const items=[...$('#ctx').querySelectorAll('button:not(:disabled)')],i=items.indexOf(document.activeElement);
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();e.stopPropagation();if(items.length)items[(i+(e.key==='ArrowDown'?1:-1)+items.length)%items.length].focus()}
  else if(e.key==='Escape'){e.stopPropagation();closeCtx()}
});
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#ctx'))closeCtx()},true);
vp.addEventListener('wheel',closeCtx,{passive:true});
// block the native context menu; text fields keep it for copy/paste. Custom menus hook in here later.
document.addEventListener('contextmenu',e=>{const t=e.target;if(t.closest&&t.closest('textarea,input[type=text],.num'))return;e.preventDefault()});
const topDialog=()=>{for(const q of ['#ctx','#ask','#bug','#settings','#ai'])if(!$(q).hidden)return $(q);return null};
document.addEventListener('keydown',e=>{
  if(e.key!=='Tab')return;const d=topDialog();if(!d)return;
  if(d.id==='ctx'){e.preventDefault();return}
  const f=[...d.querySelectorAll('button,input,select,textarea,a[href],[tabindex]:not([tabindex="-1"])')].filter(x=>!x.disabled&&x.offsetParent!==null&&!x.closest('[inert]'));
  if(!f.length)return;const i=f.indexOf(document.activeElement);
  if(e.shiftKey&&i<=0){e.preventDefault();f[f.length-1].focus()}
  else if(!e.shiftKey&&(i===-1||i===f.length-1)){e.preventDefault();f[0].focus()}
});
// a message never removes the export result: it shows above it (.lift) while the result is up
// the control that opened a window gets the focus back when it closes
const backStack=[],remember=el=>backStack.push(el||document.activeElement);function refocus(){const b=backStack.pop();if(b&&b.isConnected&&!b.closest('[inert],[hidden]'))b.focus({preventScroll:true})}
let tt;function toast(m){const t=$('#toast');t.classList.toggle('lift',$('#dtoast').classList.contains('on'));t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),2400)}
function appIcon(){
  const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');
  g.fillStyle='#0d99ff';g.beginPath();g.roundRect(8,8,240,240,56);g.fill();
  g.fillStyle='#fff';[[56,56,84,84,1],[156,56,44,144,.7],[56,156,84,44,.7]].forEach(([x,y,w,h,a])=>{g.globalAlpha=a;g.beginPath();g.roundRect(x,y,w,h,14);g.fill()});
  return c.toDataURL('image/png');
}

// start
const saved=loadSettings();
layout();renderNets();applyLeft();renderFonts();fontsReady=initFonts();setTimeout(()=>{H.last=snap();histUI()},0);
applyTheme();applyHints();applySw();applyView();syncUI();
// the window starts transparent; it is shown once the interface has painted in its theme, at its restored size
const winReady=()=>requestAnimationFrame(()=>requestAnimationFrame(()=>__native.invoke('window_ready').catch(()=>{})));
if(window.__native&&!SETWIN)winReady();
// the Settings window: the panel fills it; the window takes the panel's height (the tallest tab) once the
// font list is in, centres on the editor the first time, then follows the panel when the list grows
if(SETWIN){
  $('#settings').hidden=false;setTab('general');syncUI();toMain({hello:true});
  let fitted=false,fitT=0;const dlg=$('#settings .bugdlg');
  // the size asked for can come back short by the title bar; one more call adds what is missing
  let asked=0;const frame=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  const fit=async()=>{asked=Math.min(Math.ceil(dlg.scrollHeight),screen.availHeight-80);
    try{await __native.invoke('fit_window',{width:560,height:asked,center:!fitted});await frame();
      if(Math.abs(innerHeight-asked)>1)await __native.invoke('fit_window',{width:560,height:asked+(asked-innerHeight),center:!fitted})}catch(_){}
    fitted=true};
  Promise.race([fontsReady,new Promise(r=>setTimeout(r,1000))]).then(fit).then(()=>{winReady()}) // no focus until Tab: the first Tab lands on the open tab
    // self-test: report the size, flip Hide hints there and back through the editor, close
    .then(()=>__native.invoke('selftest_target')).then(async t=>{if(!t)return;const w=ms=>new Promise(r=>setTimeout(r,ms));await w(300);
      toMain({probe:{inner:innerHeight,dlg:Math.ceil(dlg.scrollHeight),max:screen.availHeight-80,asked}});
      set('x','hideHints',!X.hideHints);await w(400);set('x','hideHints',!X.hideHints);await w(400);closeSet()}).catch(()=>{});
  new ResizeObserver(()=>{if(!fitted)return;clearTimeout(fitT);fitT=setTimeout(fit,50)}).observe($('#settings .setpanes'));
}
// the frames are first drawn once, when the image and the fonts are ready (or after 2.5 s), not per step
let bootImg;const imgReady=new Promise(r=>bootImg=r);
const sheetReady=new Promise(r=>{const l=document.querySelector('link[data-fonts]');if(!l||l.sheet)return r();l.addEventListener('load',r);l.addEventListener('error',r)});
const bootFonts=sheetReady.then(()=>fontsReady).then(()=>Promise.all([document.fonts.load(`${G.weight} 40px "${G.font}"`,'AaАа'),document.fonts.load(`${G.subWeight} 40px "${G.subFont}"`,'AaАа')])).catch(()=>{});
Promise.race([Promise.all([imgReady,bootFonts]),new Promise(r=>setTimeout(r,2500))]).then(()=>{booting=false;cards.forEach(c=>dirty.add(c));flushSoon()});
if(SETWIN)bootImg();else loadImage().then(blob=>{
  if(!blob){sample(()=>{if(saved)cards.forEach(c=>{const s=saved.byId(c);if(s){c.z=+s.z||1;c.x=+s.x||0;c.y=+s.y||0}});bootImg()});return}
  useBlob(blob,{restore:()=>{if(saved)cards.forEach(c=>{const s=saved.byId(c);if(s){c.z=+s.z||1;c.x=+s.x||0;c.y=+s.y||0}})}}).then(ok=>{
    if(!ok)return sample(bootImg);
    drawAll();syncUI();clearTimeout(H.t);H.last=snap();bootImg();
  });
}).catch(()=>{sample(bootImg)});
cards.forEach(draw);loadFont();
if(window.claude&&claude.use){
  claude.use('downloads').then(d=>{downloads=d}).catch(()=>{});
  claude.use('desktop').then(d=>{
    if(!d||!d.fs)return;
    desk=d;$('#folderRow').hidden=false;showFolder();keysInit();$('#dlAll').textContent='Save all to folder';syncUI();
    d.app.dock.setIcon(appIcon()).catch(()=>{});
  }).catch(()=>{});
}
}
