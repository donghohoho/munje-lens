import test from 'node:test';
import assert from 'node:assert/strict';
import {fingerprint,changed,crop} from '../public/vision.js';
test('exposure drift and a changed line of text',()=>{
  const pixels=new Uint8Array(120*90*4).fill(190);
  const original=fingerprint(pixels);
  assert.equal(changed(original,fingerprint(pixels.fill(200))),false);
  pixels.fill(50,120*35*4,120*44*4);
  assert.equal(changed(original,fingerprint(pixels)),true);
});
test('portrait crop of landscape sensor',()=>{
  assert.deepEqual(crop(1920,1080,{width:360,height:540,left:20,top:100},{width:300,height:200,left:50,top:200}),[660,200,600,400]);
});

test('hand jitter preserves the page while a different question triggers capture',()=>{
  function page(dx,dy,seed){
    return Int16Array.from({length:120*90},(_,i)=>{
      const x=i%120-dx,y=Math.floor(i/120)-dy;
      return y%10<5 && (x*17+Math.floor(y/10)*seed)%23<8 ? -125 : 20;
    });
  }
  const original=page(0,0,7);
  assert.equal(changed(original,page(4,-5,7)),false);
  assert.equal(changed(original,page(-5,3,19)),true);
});

test('with no overlapping pixels, changed() reports a change instead of NaN=unchanged (review: correctness #5)', () => {
  assert.equal(changed(new Int16Array(0), new Int16Array(0)), true);
  assert.equal(changed(new Int16Array(4), new Int16Array(4), 2), true);
});
