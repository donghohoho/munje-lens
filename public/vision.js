// Stability is measured against an anchor so slow pans accumulate.
export const STABLE_MS = 1000;
export function fingerprint(rgba) {
  const pixels=new Uint8Array(rgba.length/4);
  let sum=0;
  for(let i=0;i<pixels.length;i++){
    pixels[i]=(rgba[i*4]*3+rgba[i*4+1]*6+rgba[i*4+2])/10;
    sum+=pixels[i];
  }
  const mean=sum/pixels.length;
  return Int16Array.from(pixels,v=>v-mean);
}
// Align the thumbnail before judging the content. A sparse pass finds the
// translation cheaply; the full pass verifies it against all overlapping ink.
export function changed(a,b,width=120){
  if(!a||!b||a.length!==b.length)return true;
  const height=a.length/width;
  const radius=Math.min(6,Math.floor(Math.min(width,height)/8));
  let bestOffset=0,bestScore=Infinity;
  for(let dy=-radius;dy<=radius;dy++){
    for(let dx=-radius;dx<=radius;dx++){
      const offset=dy*width+dx;
      let score=0;
      for(let y=radius;y<height-radius;y+=3){
        for(let x=radius;x<width-radius;x+=3){
          const i=y*width+x;
          score+=Math.abs(a[i]-b[i+offset]);
        }
      }
      if(score<bestScore||(score===bestScore&&Math.abs(offset)<Math.abs(bestOffset))){
        bestOffset=offset;bestScore=score;
      }
    }
  }
  let total=0,edges=0,count=0;
  for(let y=radius;y<height-radius;y++){
    for(let x=radius;x<width-radius;x++){
      const i=y*width+x;
      const diff=Math.abs(a[i]-b[i+bestOffset]);
      total+=diff;
      if(diff>42)edges++;
      count++;
    }
  }
  if(!count)return true;
  return total/count>12||edges/count>.065;
}
export function crop(videoW,videoH,screen,guide){
  const scale=Math.max(screen.width/videoW,screen.height/videoH);
  return [(guide.left-screen.left+(videoW*scale-screen.width)/2)/scale,(guide.top-screen.top+(videoH*scale-screen.height)/2)/scale,guide.width/scale,guide.height/scale];
}
