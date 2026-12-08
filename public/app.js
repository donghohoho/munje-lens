import {STABLE_MS,changed,crop,fingerprint} from './vision.js';
import {remember,recall,retryDelay} from './history.js';
const el=id=>document.getElementById(id);
const video=document.querySelector('video'), guide=el('guide'), start=el('start'), stop=el('stop'), retry=el('retry');
const labels={answer:'답',summary:'요약',guide:'촬영 안내'};
const sample=document.createElement('canvas');
sample.width=120;sample.height=90;
const ctx=sample.getContext('2d',{willReadFrequently:true});
ctx.imageSmoothingQuality='high';
let missedFrame=false,history=[];
let session=0,stream,timer,anchor,stableSince,last,pending,starting=false,action;
function status(text){if(el('status').textContent!==text)el('status').textContent=text;}
function card(label,title,detail='',again=null){
  el('label').textContent=label;el('answer').textContent=title;el('detail').textContent=detail;
  action=again;retry.hidden=!again;
}
function waiting(){card('분석 결과','문제를 기다리고 있어요','문제 전체와 선택지를 가이드 안에 맞춰 주세요.');}
function shutdown(){
  session++;clearInterval(timer);
  stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;
  starting=false;start.hidden=false;stop.hidden=true;el('cross').hidden=false;
  anchor=last=null;status('카메라 대기');waiting();
}
function cameraError(e){
  shutdown();
  const denied=e.name==='NotAllowedError';
  status(denied?'권한 필요':'카메라 사용 불가');
  card('카메라 안내',denied?'카메라 접근을 허용해 주세요':'카메라를 열 수 없어요',
    denied?'브라우저의 사이트 설정에서 카메라를 허용한 뒤 다시 시도해 주세요.':
    'HTTPS 링크를 Safari 또는 Chrome에서 열고, 카메라를 사용하는 다른 앱을 닫아 주세요.',openCamera);
}
async function openCamera(){
  if(stream||starting)return;
  const id=++session;starting=true;start.hidden=true;stop.hidden=false;waiting();status('카메라 연결 중');
  try{
    const media=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1440}}});
    if(session!==id){media.getTracks().forEach(t=>t.stop());return;}
    stream=media;video.srcObject=media;
    media.getVideoTracks()[0].onended=()=>{if(id===session)cameraError(new Error());};
    await video.play();if(id!==session)return;
    el('cross').hidden=true;starting=false;status('문제를 맞춰 주세요');
    timer=setInterval(tick,150);
  }catch(e){if(id===session)cameraError(e);}
}
function region(){return crop(video.videoWidth,video.videoHeight,video.getBoundingClientRect(),guide.getBoundingClientRect());}
function signature(box){
  ctx.drawImage(video,...box,0,0,sample.width,sample.height);
  return fingerprint(ctx.getImageData(0,0,sample.width,sample.height).data);
}
function tick(){
  if(pending||video.readyState<2||!video.videoWidth)return;
  const box=region(),current=signature(box),now=performance.now();
  if(last?.retryAt&&now>=last.retryAt)last=null;
  if(changed(anchor,current)){
    if(anchor && !missedFrame){missedFrame=true;return;}
    missedFrame=false;
    anchor=current;stableSince=now;
    if(last&&!changed(last.frame,current))restore();
    else{status('화면 안정 대기');}
    return;
  }
  missedFrame=false;
  if(last&&!changed(last.frame,current)){if(last.data&&el('label').textContent==='분석 결과')restore();return;}
  if(now-stableSince>=STABLE_MS)analyze(box,current);
}
function restore(){
  if(last.data){card(last.data.cached?'저장된 답':labels[last.data.kind],last.data.titleLine,last.data.explanation);status('읽기 완료');}
  else if(last.error){card('분석 안내','분석을 완료하지 못했어요',last.error,()=>{last=null;waiting();});status('다시 시도 가능');}
}
async function analyze(box,frame){
  const id=session,entry={frame};
  last=entry;pending=true;status('읽는 중…');card('분석 결과','읽는 중…');
  try{
    const photo=document.createElement('canvas'), scale=Math.min(1,1600/Math.max(box[2],box[3]));
    photo.width=Math.max(1,Math.round(box[2]*scale));photo.height=Math.max(1,Math.round(box[3]*scale));
    photo.getContext('2d').drawImage(video,...box,0,0,photo.width,photo.height);
    const response=await fetch('/api/analyze',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({image:photo.toDataURL('image/jpeg',.85)})});
    const data=await response.json();if(!response.ok)throw Error(data.error||'잠시 후 다시 시도해 주세요.');
    if(data.source==='fallback'){const saved=recall(history,frame);entry.data=saved?{...saved,cached:true}:data;}
    else{history=remember(history,frame,data);entry.data=data;}
    const delay=retryDelay(entry.data);if(delay!==null)entry.retryAt=performance.now()+delay;
  }catch(e){entry.error=e instanceof TypeError?'인터넷 연결을 확인하고 다시 시도해 주세요.':e.message;}
  finally{
    pending=false;
    if(id===session&&stream){
      anchor=null;
      restore();
    }
  }
}
start.onclick=openCamera;stop.onclick=shutdown;retry.onclick=()=>action?.();
window.addEventListener('pagehide',shutdown);
document.addEventListener('visibilitychange',()=>{if(document.hidden)shutdown();});
