// The station monitor for every ticket, in three states: waiting on you, fixed, and broken.
// The pictures are rendered by render/scenes.py; the caption says what they show.
const STATES = ['wait', 'good', 'bad'];
export const CAPTIONS = {
  101: ['Toaster waiting on ration report', 'Report ran · toast authorised', 'Report crashed · toaster refuses bread'],
  102: ['Marcus is about to reach into the pump', 'Cycles 0 · pump stopped', 'Cycles 10 · pump running, arm inside'],
  103: ['Cabinet waiting for its new check', 'Medics in · everyone else out', 'Open to people with no roles'],
  104: ['Shower tokens go out in bunk order', 'Audit sorted · bunks untouched', 'Bunk list re-sorted · wrong tokens'],
  105: ['Spare-seal queue is empty', '“No price” · printer resting', 'Printing a job priced at Infinity'],
  106: ['Greenhouse alert is carrying old tags', 'One alert, one tag · med bay stands down', 'Old tags still piling up'],
  111: ['Air audit: one canister is empty', 'Count matches the rack: 3', 'Audit still waiting on a fix'],
  112: ['10 crates · 4 per trip', 'Every crate is on a trip', 'Crates left on the dock'],
  113: ['Air filters: untouched, marked done', 'Real plan restored · filters changing', 'Plan says done. Filters say no.'],
  114: ['Panel set to 0 events', 'Silence. As requested.', 'Reading four months of history aloud'],
  115: ['Scale reads NaN', 'Failed reading caught · cat exists', 'Cat recorded as NaN kg · feeder improvising'],
  116: ['Override ready for tonight', 'Tonight only · defaults untouched', 'Override became the default · heaters off'],
  121: ['Cold store locked · reading 0°', 'Door open · dinner and vaccines free', '“No data” · dinner sealed inside'],
  122: ['Removing a part that is not listed', 'Nothing removed · coffee lives', 'The only coffee pump is gone'],
  123: ['Night display reads the pressure log', 'Log intact · every reading kept', 'Each refresh eats a record'],
  124: ['Packs unlock in this order', 'Oldest food first', '100-day packs served · 9-day crate rotting'],
  125: ['Half power soon · need the total draw', 'Total right · only decor switched off', 'Total is NaN · medical freezer off'],
  126: ['Splitting 10 litres between 4', 'Shares add up · everyone drinks', 'Shares overshoot · last cup is dry'],
  1101: ['Heating budget: residents unknown', 'Seven residents · heat on', 'Zero residents · heating off'],
  1102: ['Pim’s hand on the door scanner', 'Door knows Pim', 'Refused, nine times'],
  1103: ['Intake form says allergies: null', 'Galley checks cleanly', 'Galley crashed · kelp served'],
  1104: ['Breakfast queue, bunk 9 first', 'Served in arrival order', 'Bunk 2 cuts the line'],
  1105: ['A locker with only a label', 'Counted: 0', 'Water plant stuck'],
  1106: ['Pim puts one bulb away', 'One locker, one bulb', 'Every locker has bulbs'],
  1111: ['Draft manifest and the real one', 'Draft has forms · real untouched', 'Forms still waiting'],
  1112: ['Pim chose lights off', 'Dark and snoring', 'Light still on · bulb bitten'],
  1113: ['Door button ready', '“Welcome Pim”', 'Greeting crashed'],
  1114: ['Air budget by kind', 'Every kind counted', 'NaN martians · air unallocated'],
  1115: ['Saving Pim’s record', 'Bunk field kept, as null', 'Bunk field gone'],
  1116: ['Air rules about to be sealed', 'Sealed all the way down', 'Minimum oxygen set to 0'],
  1121: ['Pim at the keypad, storm coming', 'Door open · Pim inside', '“Unknown” · Pim locked out'],
  1122: ['Private notes before the filter', 'Public copy made · notes kept', 'Notes deleted from the original'],
  1123: ['Commander at the storm door, level 10', 'Door open for level 10', 'Commander left outside'],
  1124: ['Shelter roll call', 'In order · all answered', 'Out of order · names skipped'],
  1125: ['One resident, one heater', 'Heated once', 'Four heaters on Pim'],
  1126: ['Eight residents, one dispenser', 'A cup each', 'One cup for everyone'],
};

export function scene(id, state = 'wait') {
  const caption = CAPTIONS[id][STATES.indexOf(state)];
  const figure = document.createElement('figure');
  figure.className = `scene ${state}`;
  const image = Object.assign(document.createElement('img'), { src: `img/scenes/${id}-${state}.jpg`, alt: caption, width: 1280, height: 720 });
  const label = document.createElement('figcaption');
  label.textContent = caption;
  figure.append(image, label);
  return figure;
}
