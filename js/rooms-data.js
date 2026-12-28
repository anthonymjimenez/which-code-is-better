// What's in each room: things to look at. The words are script, and they have nothing to do with progress.
import { t } from './script.js';
// Clues painted into a room that the art pipeline gave no hotspot. [x, y, width, height], as in room-spots.js.
export const extraSpots = {quarters:{earthsign:[11.8,18.4,7,10]}};

export const objects = {
  office:{board:[t('object.office.board.title')],duck:[t('object.office.duck.title'),t('object.office.duck')],
    coffee:[t('object.office.coffee.title'),t('object.office.coffee')]},
  kitchen:{toaster:[t('object.kitchen.toaster.title'),t('object.kitchen.toaster')],fridge:[t('object.kitchen.fridge.title'),t('object.kitchen.fridge')],
    tin:[t('object.kitchen.tin.title'),t('object.kitchen.tin')],mug:[t('object.kitchen.mug.title'),t('object.kitchen.mug')]},
  quarters:{earthsign:[t('object.quarters.earthsign.title'),t('object.quarters.earthsign')],locker:[t('object.quarters.locker.title'),t('object.quarters.locker')],trunk:[t('object.quarters.trunk.title'),t('object.quarters.trunk')],
    cat:[t('object.quarters.cat.title'),t('object.quarters.cat')],chorechart:[t('object.quarters.chorechart.title'),t('object.quarters.chorechart')]},
  meeting:{board:[t('object.meeting.board.title'),t('object.meeting.board')],puck:[t('object.meeting.puck.title'),t('object.meeting.puck')],notes:[t('object.meeting.notes.title'),t('object.meeting.notes')]},
  lounge:{coffee:[t('object.lounge.coffee.title'),t('object.lounge.coffee')],table:[t('object.lounge.table.title'),t('object.lounge.table')],pingpong:[t('object.lounge.pingpong.title'),t('object.lounge.pingpong')],sofa:[t('object.lounge.sofa.title'),t('object.lounge.sofa')]},
  medical:{skeleton:[t('object.medical.skeleton.title'),t('object.medical.skeleton')],sweets:[t('object.medical.sweets.title'),t('object.medical.sweets')]},
  'cold-store':{snowman:[t('object.cold-store.snowman.title'),t('object.cold-store.snowman')],butter:[t('object.cold-store.butter.title'),t('object.cold-store.butter')]},
  water:{duck:[t('object.water.duck.title'),t('object.water.duck')],glove:[t('object.water.glove.title'),t('object.water.glove')]},
  fabrication:{goggles:[t('object.fabrication.goggles.title'),t('object.fabrication.goggles')],rejects:[t('object.fabrication.rejects.title'),t('object.fabrication.rejects')]},
  power:{hamster:[t('object.power.hamster.title'),t('object.power.hamster')],meter:[t('object.power.meter.title'),t('object.power.meter')]},
  pressure:{rocket:[t('object.pressure.rocket.title'),t('object.pressure.rocket')]},
  oxygen:{algae:[t('object.oxygen.algae.title'),t('object.oxygen.algae')]},
  'life-support':{fan:[t('object.life-support.fan.title'),t('object.life-support.fan')],priyanote:[t('object.life-support.priyanote.title'),t('object.life-support.priyanote')]},
  'rover-bay':{cbradio:[t('object.rover-bay.cbradio.title'),t('object.rover-bay.cbradio')],cab:[t('object.rover-bay.cab.title')],rock:[t('object.rover-bay.rock.title'),t('object.rover-bay.rock')]},
  airlock:{checklist:[t('object.airlock.checklist.title'),t('object.airlock.checklist')],boots:[t('object.airlock.boots.title'),t('object.airlock.boots')]},
  ship:{starchart:[t('object.ship.starchart.title'),t('object.ship.starchart')],album:[t('object.ship.album.title'),t('object.ship.album')],window:[t('object.ship.window.title'),t('object.ship.window')]},
};
