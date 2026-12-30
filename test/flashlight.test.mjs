import { test } from 'node:test';
import assert from 'node:assert/strict';
import { axle, hubs, dwell, illuminate } from '../js/flashlight.js';

test('only the requested hub advances, and sweeping off it interrupts the check',()=>{
  for (const [index,x] of hubs.entries()) {
    const point={x,y:axle};
    let lit=illuminate(point,index,0,60);
    assert.equal(lit,60);
    assert.equal(illuminate(point,index+1,lit,60),0);
    assert.equal(illuminate({...point,y:axle+18},index,lit,60),0);
    assert.equal(illuminate({...point,x:x+10},index,lit,60),0);
    for (let i=0;i<dwell;i+=60) lit=illuminate(point,index,lit,60);
    assert.equal(lit,dwell);
  }
});
test('a stalled frame cannot finish a wheel on its own',()=>{
  assert.ok(illuminate({x:hubs[0],y:axle},0,0,30000)<dwell);
});
