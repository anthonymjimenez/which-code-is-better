import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {prints,singles,observation} from '../js/inspection.js';
import {objects,extraSpots} from '../js/rooms-data.js';
import {ROOM_SPOTS} from '../js/room-spots.js';
import {finds} from '../js/arrival-data.js';
import {findsByRoom,keepsakes} from '../js/mornings.js';
import {scriptRows,t} from '../js/script.js';

test('all station and bunker observations have art, a title and a reachable hotspot',()=>{
  assert.ok(existsSync('img/prints/objects.webp'));
  for (const [room,items] of Object.entries({...objects,bunker:finds})) {
    for (const key of Object.keys(items)) {
      const id=room+'/'+key, crop=prints[key];
      if (crop) {
        const [x,y,r,b]=crop;
        assert.ok(0<=x && x<r && r<=1254 && 0<=y && y<b && b<=1254,id);
      } else assert.ok(existsSync('img/prints/'+singles[key]+'.webp'),id);
      if (room!=='bunker') assert.ok(ROOM_SPOTS[room]?.[key] || extraSpots[room]?.[key],id);
      if (findsByRoom[id]) assert.ok(keepsakes[findsByRoom[id]],id);
      for (const memories of [[],['seat','coffee'],['news','torch','tiny'],['company','news','honest','visit:house']]) {
        const state=Object.freeze({room,memories:Object.freeze(memories),resident:true,sol:memories.includes('company')?3:1});
        const {title,line,reply}=observation(state,key);
        assert.ok(title && typeof line==='string',id);
        assert.doesNotMatch(title+line,/\[missing:/,id);
        if (reply?.[1]) {
          const [who,words]=reply;
          assert.ok(scriptRows().some(row=>row.speaker.toLowerCase()===who && t(row.id)===words),id);
        }
      }
    }
  }
});

test('the night shift, first visit and shared breakfast leave different details',()=>{
  const see=(room,key,memories,cupSeen=false)=>observation({room,memories,cupSeen},key).line;
  assert.equal(see('kitchen','mug',[],true),t('look.mug.cup'));
  assert.equal(see('kitchen','mug',['company'],true),t('look.mug.shared'));
  assert.equal(see('quarters','chorechart',['torch']),t('look.chart.torch'));
  assert.equal(see('quarters','chorechart',['torch','company']),t('look.chart.shared'));
  assert.equal(see('rover-bay','cbradio',['news']),t('look.radio.news'));
  assert.equal(see('bunker','rocket',['visit:house']),t('look.rocket.pim'));
  assert.equal(see('bunker','rocket',['visit:door']),t('find.rocket'));
});
