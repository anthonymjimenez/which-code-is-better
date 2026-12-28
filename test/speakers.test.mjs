// The workbook says who speaks each line. The staging has to agree, or a rewrite is written for the wrong mouth.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conversation } from '../js/mornings.js';
import { briefings } from '../js/story.js';
import { lines } from '../js/breakfast-script.js';
import { crew } from '../js/crew.js';
import { scriptRows, t } from '../js/script.js';

const rows = scriptRows(), row = id => rows.find(r => r.id === id);
const key = r => ['okafor','jo','marcus','wick','sana','hab','pim'].find(k => k === r.speaker.toLowerCase());
test('every briefing and table line is spoken by the workbook’s speaker',() => {
  for (const steps of Object.values(briefings)) for (const [who,id] of steps) assert.equal(key(row(id)),who,id);
  for (const [id,{who}] of Object.entries(lines)) assert.equal(key(row(id)),who,id);
});
test('every room line is spoken by the workbook’s speaker',() => {
  const everyone = new Set(Object.keys(crew)), states = [{},{sat:true},{sat:true,atTable:true}];
  const memories = [[],['coffee'],['news'],['honest'],['tiny'],['slot:marcus']];
  for (const room of ['office','kitchen','quarters','meeting','lounge','power','medical','oxygen','water','fabrication','cold-store','rover-bay'])
    for (const state of states) for (const m of memories)
      for (const [who,line] of conversation({resident:true,sol:1,room,memories:m,...state},everyone)) {
        const speakers = rows.filter(r => t(r.id) === line).map(key);
        assert.ok(speakers.includes(who),`${room}: ${who} says "${line}", and the workbook gives it to ${speakers}`);
      }
});
