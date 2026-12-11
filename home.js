const C=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const M=(a,b,t)=>a+(b-a)*t;
const E=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
const S=t=>1-Math.pow(1-C(t),3);
const mix=(a,b,t)=>Math.round(M(a,b,t));

const sceneWrap=document.querySelector('.scene-wrap');
const scene=document.querySelector('.scene');
const nameEl=document.querySelector('.hero-name');
const tEl=document.querySelector('.hero-name .t');
const role=document.querySelector('.role');
const loc=document.querySelector('.location');
const nav=document.querySelector('.home-nav');
const question=document.querySelector('.question');
const letters=[...document.querySelectorAll('.question span')];
const answer=document.querySelector('.answer');
const answerText=document.querySelector('.answer-text');
const commit=document.querySelector('#commit');
const rewriteGroup=document.querySelector('#rewrites');
const navMarks=[...document.querySelectorAll('.home-nav path')];
const navLinks=[...document.querySelectorAll('.home-nav a')];

const variants=[
  {start:.10,cover:.52,cross:5,amp:34,bias:-.02,tail:.08},
  {start:.15,cover:.60,cross:6,amp:48,bias:.03,tail:.12},
  {start:.08,cover:.74,cross:7,amp:62,bias:-.01,tail:.16}
];

function rand(seed){let s=seed>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}}
function buildRewrite(v,index){
  const r=rand(9187+index*733),x0=18,x1=682,w=x1-x0,base=108;
  const start=x0+w*C(v.start+(r()-.5)*.04),span=w*C(v.cover+(r()-.5)*.05,.4,.82),end=Math.min(x1,start+span),pts=[];
  pts.push([Math.max(x0,start-w*.03),base+(r()-.5)*8],[start,base+(r()-.5)*4]);
  for(let i=1;i<=v.cross;i++){
    const q=i/v.cross,x=M(start,end,q)+((r()-.5)*w*.018)+(v.bias*w*q),central=Math.sin(Math.PI*q),pressure=v.amp*(.5+.55*central)*(1+(r()-.5)*.22),side=i%2?-1:1;
    pts.push([x,base+side*pressure+(r()-.5)*12]);
    if(index>0&&i===Math.ceil(v.cross*.55))pts.push([x-w*(.035+.03*r()),base-side*pressure*(.25+.18*r())],[x+w*(.022+.022*r()),base+side*pressure*(.52+.18*r())]);
  }
  pts.push([end,base+(r()-.5)*6]);
  const tail=Math.min(x1,end+w*v.tail);
  if(tail>end+4)pts.push([M(end,tail,.5),base+(index%2?1:-1)*(8+16*r())],[tail,base+(r()-.5)*4]);
  return 'M'+pts.map((p,i)=>`${i?'L':''}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ')
}

variants.forEach((v,i)=>{const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',buildRewrite(v,i));p.setAttribute('class','rewrite-path r'+(i+1));rewriteGroup.appendChild(p)});
const rewritePaths=[...document.querySelectorAll('.rewrite-path')];
let prepared=false,sequencePlayed=false,sequenceRunning=false,interactionLocked=false,snapAnimating=false;

function prep(){[commit,...rewritePaths,...navMarks].forEach(p=>{const len=p.getTotalLength();p.dataset.len=len;p.style.strokeDasharray=len;p.style.strokeDashoffset=len});prepared=true}
function draw(path,t){if(!prepared)prep();const len=+path.dataset.len;path.style.opacity=t>0?1:0;path.style.strokeDashoffset=len*(1-C(t))}
function wait(ms){return new Promise(r=>setTimeout(r,ms))}
function animateDraw(path,duration=700){return new Promise(resolve=>{const start=performance.now();function frame(now){const t=S((now-start)/duration);draw(path,t);if(t<.999)requestAnimationFrame(frame);else{draw(path,1);resolve()}}requestAnimationFrame(frame)})}
function fadeTo(el,to,duration=500){return new Promise(resolve=>{const from=parseFloat(getComputedStyle(el).opacity)||0;const start=performance.now();function frame(now){const t=E(C((now-start)/duration));el.style.opacity=M(from,to,t);if(t<1)requestAnimationFrame(frame);else{el.style.opacity=to;resolve()}}requestAnimationFrame(frame)})}
function fadeIn(el,duration=1200){return fadeTo(el,1,duration)}
function revealQuestion(duration=2200,stagger=135,letterDuration=1100){return new Promise(resolve=>{const start=performance.now();function frame(now){let finished=0;letters.forEach((el,i)=>{const local=C((now-start-i*stagger)/letterDuration);const t=E(local);el.style.opacity=t;if(local>=1)finished++});if(finished===letters.length||now-start>=duration){letters.forEach(el=>{el.style.opacity=1});resolve()}else requestAnimationFrame(frame)}requestAnimationFrame(frame)})}
function setSecondSceneLinksEnabled(enabled){
  nameEl.style.pointerEvents=enabled?'auto':'none';
  navLinks.forEach(a=>a.style.pointerEvents=enabled?'auto':'none');
}
function resetSequence(){sequencePlayed=false;sequenceRunning=false;question.style.opacity=1;letters.forEach(el=>{el.style.opacity=0});answer.style.opacity=0;answer.style.transform=innerWidth<=760?'rotate(90deg)':'translateY(0)';[commit,...rewritePaths,...navMarks].forEach(p=>draw(p,0));setSecondSceneLinksEnabled(true)}

function alignAnswerToQuestion(mobile){
  if(mobile){
    const viewportH=window.visualViewport?window.visualViewport.height:window.innerHeight;
    const topGap=132;
    const bottomGap=24;
    let fs=parseFloat(getComputedStyle(answerText).fontSize)||58;
    let phraseWidth=answerText.scrollWidth;
    const available=Math.max(360,viewportH-topGap-bottomGap);
    if(phraseWidth>available){
      fs=Math.max(44,fs*(available/phraseWidth));
      answerText.style.fontSize=fs+'px';
      phraseWidth=answerText.scrollWidth;
    }
    answer.style.left=(fs*.92)+'px';
    answer.style.right='auto';
    answer.style.top=topGap+'px';
    answer.style.transformOrigin='left top';
    answer.style.transform='rotate(90deg)';
    return;
  }
  const q=question.getBoundingClientRect();
  const s=scene.getBoundingClientRect();
  const answerSize=parseFloat(getComputedStyle(answerText).fontSize)||24;
  const gap=Math.max(10,answerSize*.45);
  answer.style.left=(q.left-s.left)+'px';
  answer.style.right='auto';
  answer.style.top=(q.bottom-s.top+gap)+'px';
  answer.style.transform='translateY(0)';
}

function alignOpeningMeta(mobile){
  if(mobile){
    role.style.left='auto';
    role.style.right='22px';
    role.style.top='76svh';
    loc.style.left='auto';
    loc.style.right='22px';
    loc.style.top='80svh';
    return;
  }
  const t=tEl.getBoundingClientRect();
  const s=scene.getBoundingClientRect();
  const gap=Math.min(74,Math.max(42,innerWidth*.0292));
  const stemInset=t.width*.29;
  const y=t.bottom-s.top+gap;
  role.style.left=(t.left-s.left+stemInset)+'px';
  role.style.right='auto';
  role.style.top=y+'px';
  loc.style.top=y+'px';
}

function stopUserScroll(e){if(interactionLocked)e.preventDefault()}
function stopKeys(e){if(!interactionLocked)return;if(['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' ','Spacebar'].includes(e.key))e.preventDefault()}
addEventListener('wheel',stopUserScroll,{passive:false});
addEventListener('touchmove',stopUserScroll,{passive:false});
addEventListener('keydown',stopKeys,{passive:false});

function snapToSecondScene(duration=520){if(snapAnimating)return Promise.resolve();snapAnimating=true;const max=Math.max(1,sceneWrap.offsetHeight-innerHeight);const target=sceneWrap.offsetTop+max*.56;const startY=scrollY,delta=target-startY,start=performance.now();return new Promise(resolve=>{function frame(now){const t=E(C((now-start)/duration));scrollTo(0,startY+delta*t);if(t<1)requestAnimationFrame(frame);else{snapAnimating=false;resolve()}}requestAnimationFrame(frame)})}

async function playSequence(){
  if(sequencePlayed||sequenceRunning)return;
  sequenceRunning=true;
  interactionLocked=true;
  setSecondSceneLinksEnabled(false);
  await snapToSecondScene(400);
  const mobile=innerWidth<=760;
  alignAnswerToQuestion(mobile);
  await wait(100);
  await revealQuestion(1000, 55, 550);
  await wait(100);
  await fadeTo(question,.60,200);
  await wait(100);
  await fadeIn(answer,500);
  await wait(100);
  await animateDraw(commit,400);
  await wait(100);
  const rewriteDurations=[450,600,800];
  for(let i=0;i<rewritePaths.length;i++){
    await animateDraw(rewritePaths[i],rewriteDurations[i]);
    await wait(i===rewritePaths.length-1?90:80);
  }
  await Promise.all([fadeTo(question,1,300),fadeTo(answer,.72,300)]);
  await wait(40);
  await animateDraw(navMarks[0],150);
  await wait(60);
  await animateDraw(navMarks[1],150);
  sequencePlayed=true;
  sequenceRunning=false;
  interactionLocked=false;
  setSecondSceneLinksEnabled(true);
}

function update(){
  const max=Math.max(1,sceneWrap.offsetHeight-innerHeight),r=sceneWrap.getBoundingClientRect(),p=C(-r.top/max),mobile=innerWidth<=760;
  const tr=E(C((p-.02)/.46));
  if(mobile){
    const ss=Math.min(118,Math.max(94,innerWidth*.28));
    answerText.style.fontSize='clamp(52px,12.5vw,64px)';
    alignAnswerToQuestion(true);
    const qLeft=question.getBoundingClientRect().left;
    const answerEdge=parseFloat(answer.style.left)||62;
    const gapMid=(answerEdge+qLeft)/2;
    const ex=C(gapMid-25,52,92);
    const sx=ss+18,sy=innerHeight*.14,ey=35,es=15;
    nameEl.style.left=M(sx,ex,tr)+'px';
    nameEl.style.top=M(sy,ey,tr)+'px';
    nameEl.style.fontSize=M(ss,es,tr)+'px';
    nameEl.style.letterSpacing=M(-.06,0,tr)+'em';
    nameEl.style.lineHeight='1';
    nameEl.style.transformOrigin='left top';
    nameEl.style.transform=`rotate(${M(90,0,tr)}deg)`;
  }else{
    const headerInset=Math.min(72,Math.max(48,innerWidth*.033));
    const headerSize=Math.min(22,Math.max(15,innerWidth*.0105));
    const sx=innerWidth*.033,sy=innerHeight*.545,ex=headerInset,ey=headerInset,ss=Math.min(340,Math.max(82,innerWidth*.126)),es=headerSize;
    nameEl.style.left=M(sx,ex,tr)+'px';nameEl.style.top=M(sy,ey,tr)+'px';nameEl.style.fontSize=M(ss,es,tr)+'px';nameEl.style.letterSpacing=M(-.055,0,tr)+'em';
    nameEl.style.lineHeight='';
    nameEl.style.transform='none';
    answerText.style.fontSize='';
  }
  alignOpeningMeta(mobile);
  if(!mobile)alignAnswerToQuestion(false);
  const fade=C((p-.08)/.24);role.style.opacity=1-fade;loc.style.opacity=1-fade;
  const dark=E(C((p-.10)/.38));
  document.body.style.backgroundColor=`rgb(${mix(241,16,dark)},${mix(240,16,dark)},${mix(236,16,dark)})`;
  document.body.style.color=`rgb(${mix(10,244,dark)},${mix(10,243,dark)},${mix(10,239,dark)})`;
  const nin=E(C((p-.44)/.10));nav.style.opacity=nin;nav.style.transform=`translateY(${M(-7,0,nin)}px)`;
  if(p>.40&&!sequencePlayed)setSecondSceneLinksEnabled(false);
  if(p>.52&&!sequencePlayed&&!sequenceRunning)playSequence();
  if(p<.40&&sequencePlayed&&!sequenceRunning)resetSequence();
  if(p<.40&&!sequenceRunning&&!sequencePlayed)setSecondSceneLinksEnabled(true);
}

addEventListener('scroll',update,{passive:true});
addEventListener('resize',()=>{prepared=false;const mobile=innerWidth<=760;alignOpeningMeta(mobile);alignAnswerToQuestion(mobile);update()});
if(window.visualViewport)window.visualViewport.addEventListener('resize',()=>{if(innerWidth<=760){answerText.style.fontSize='clamp(52px,12.5vw,64px)';alignAnswerToQuestion(true)}});
prep();resetSequence();update();