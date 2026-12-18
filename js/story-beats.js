// What the crew say after each job, and the one private chat per shift that changes what comes next.
// Each act gets a file like this. Lines are [who, text].
//   good   the call was right        bad    it was wrong
//   fixed  an incident was resolved  (a failed fix reuses `bad`)
export const BEATS = {
  // Morning: toast, the pump, the cabinet, and whoever is queueing for a shower.
  101: {
    good: [['hab', 'Toast released. Forty slices. I have been asked not to announce each one.'], ['jo', 'marcus is eating his in silence. reflective toast.']],
    bad: [['jo', 'I have given everyone crackers. nobody is taking it well.'], ['marcus', 'so it works when the lockers have things in. which they sometimes do.']],
    fixed: [['jo', 'TOAST. the mutiny is cancelled.']],
  },
  102: {
    good: [['marcus', 'i would have bet a week of coffee on zero.'], ['priya', 'Signal delay, sorry. If that was about || and a zero: yes. It got me on the air scrubbers.']],
    bad: [['jo', 'marcus is wearing the oven glove again. he says it is “for confidence”.']],
  },
  103: {
    good: [['marcus', 'i tried it with a medic. it did not occur to me to try it with a not-medic.'], ['jo', 'writing that down. try the person who should be told no.']],
    bad: [['okafor', 'I found the night’s supply of sleeping tablets on the galley table. We are going to talk about that cabinet.']],
    fixed: [['okafor', 'Cabinet locks for strangers and opens for medics. Both. I checked both, apparently that is a thing now.']],
  },
  104: {
    good: [['hab', 'Shower queue unchanged. Bunk 6 remains, statistically, very clean.']],
    bad: [['jo', 'bunk 1 has no tokens and bunk 6 has been in there since breakfast. this is my fault. can I hide in the greenhouse']],
    fixed: [['jo', 'tokens are back in bunk order. I apologised to bunk 1 through the door.']],
  },
  105: {
    good: [['jo', 'I rewrote my comment with the empty queue in it and Marcus fixed it in two minutes. TWO.']],
    bad: [['jo', 'note to self: “not very robust” is not a sentence about anything.']],
  },
  106: {
    good: [['hab', 'Med bay has removed its hazmat suits. One of them was on backwards.']],
    bad: [['okafor', 'Med bay has now sealed itself for a leak, a fire and a missing cat from last spring. All in one alert.']],
    fixed: [['okafor', 'One alert, one problem. That is all I have ever asked of an alert.']],
  },

  // Midday: the air audit and the rover run.
  111: {
    good: [['jo', 'it was FINE. I have been rewriting a fine thing since 6 a.m.'], ['priya', 'Saying “this is fine, ship it” is half the job. Glad somebody did.']],
    bad: [['jo', 'ok, back to draft five.'], ['marcus', 'for once it is not me making the audit late. savouring this.']],
  },
  112: {
    good: [['okafor', 'Rover is away with every crate, insulin included.'], ['marcus', 'it took an extra half trip. which i am told is a trip.']],
    bad: [['okafor', 'I am calling the rover back. Lunch at the far dome will be air.']],
    fixed: [['okafor', 'Second run made it. Note the time. Then never make me do that again.']],
  },
  113: {
    good: [['jo', 'new filters are in. I can smell things again. I regret this.']],
    bad: [['hab', 'The plan says the filters are clean. The filters disagree. I am siding with the filters.']],
    fixed: [['hab', 'Plan and reality are speaking again.']],
  },
  114: {
    good: [['marcus', 'the noodles stay between me and the airlock.'], ['hab', 'And me. I have been there the whole time.']],
    bad: [['jo', 'it is still going. we are in February. he has SO many snacks.']],
    fixed: [['jo', 'silence. I will never look at Marcus the same way though.']],
  },
  115: {
    good: [['hab', 'Biscuit’s existence is restored. She has responded by sitting on the sensor.']],
    bad: [['jo', 'the feeder thinks NaN is a lot of cat. she is being served continuously. she is delighted.']],
  },
  116: {
    good: [['marcus', 'i was one click from turning the greenhouse off forever. the tomatoes send their regards.']],
    bad: [['jo', 'the basil has gone very quiet.']],
    fixed: [['jo', 'heaters are back. the basil is thinking about forgiving us.']],
  },

  // Night cycle: half power, and nothing can wait.
  121: {
    good: [['okafor', 'Vaccines are safe and dinner is soup. Cold soup. I will not complain.']],
    bad: [['okafor', 'I am standing outside the cold store with a torch and a crowbar. Tell me there is a better way.']],
    fixed: [['hab', 'Door open. I have asked the commander to put down the crowbar.']],
  },
  122: {
    good: [['marcus', 'so from now on i test the thing that is not there.'], ['jo', 'marcus said “from now on”. somebody mark the date.']],
    bad: [['jo', 'no coffee. night shift. with Marcus. please.']],
  },
  123: {
    good: [['okafor', 'When Earth asks what happened on a bad night, that log is all I can show them.']],
    bad: [['hab', 'I remember less than I did an hour ago. I do not care for it.']],
    fixed: [['hab', 'The log has stopped getting shorter. What it lost stays lost.']],
  },
  124: {
    good: [['jo', 'oldest food first! we are eating a 2-day lentil situation. heroically.']],
    bad: [['marcus', 'i have found the 9-day crate. we do not talk about the 9-day crate.']],
    fixed: [['jo', 'the order is right now. the crate has been given a small funeral.']],
  },
  125: {
    good: [['hab', 'Decorative lights off. Medical freezer on. I know which of those I would choose, now.']],
    bad: [['okafor', 'Someone is moving the blood supply by hand into a box outside. Outside is minus sixty, so that may even work.']],
    fixed: [['hab', 'Freezer restored. The box outside can come in.']],
  },
  126: {
    good: [['priya', 'Last message before I lose signal for the night: you counted the water back. You will be fine.'], ['jo', 'everyone got a full cup. marcus is pretending not to be emotional about a cup.']],
    bad: [['jo', 'I gave the last person mine.']],
    fixed: [['okafor', 'Everyone has drunk. Good.']],
  },
};

export const BONUS = 4;

// One per shift, in order. Answer that chat before the shift closes and someone steps up.
export const HANDOFFS = [
  { talk: 501,
    yes: [['marcus', 'before you ask: i tried my midday stuff with NOTHING in it before sending it. an empty list. it felt illegal.'], ['okafor', 'Marcus is testing things. The crew have noticed.']],
    no: [['marcus', 'i tried my midday stuff before sending it. full load, all good 🙂'], ['jo', 'oh no. the smiley.']] },
  { talk: 515,
    yes: [['jo', 'update: I read one of Marcus’s changes alone, asked “what happens when it is empty?” and he WENT AWAY AND FIXED IT.'], ['okafor', 'So there are one and a half reviewers on Mars. I will take it.']],
    no: [['jo', 'Marcus asked me to check something while you were busy and I said “looks good??” and now I cannot stop thinking about it.']] },
  { talk: 523,
    yes: [['okafor', 'I sent Earth your sentence about the cold store. The whole reply was “Understood.” Two years, and that has never happened.']],
    no: [['okafor', 'Earth asked why dinner was locked. I wrote “computers”. They have sent a form.']] },
];
export const handoffByTalk = new Map(HANDOFFS.map((h, shift) => [h.talk, shift]));
