// The station monitor for every ticket, in three states: waiting on you, fixed, and broken.
// The pictures are rendered by render/scenes.py; the caption says what they show.
const STATES = ['wait', 'good', 'bad'];
const CAPTIONS = {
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
