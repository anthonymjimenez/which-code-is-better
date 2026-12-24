// Private observations and the relationship change from each unique memory.
export const reactions = {
  'locker:worsened': {
    marcus: { to: 'jo', said: 'The reader is locked. I know it’s a lot for some toast. I know.', read: 'He has stopped waiting for you to make the call.', trust: -4, strain: 1 },
    pim: { to: 'wick', said: 'I’ve had a think. I don’t need toast. I had a screw earlier.', read: 'He is being very brave about this.', trust: -4, strain: 1 },
  },
  // Historical only. Older saves retain the original trust adjustments.
  'quiet:worsened': {
    sana: { to: 'jo', said: 'I held it in the cold store. It’s very private in there. It’s minus four.', read: 'She stopped waiting for you to answer.', trust: -4, strain: 1 },
    wick: { to: 'okafor', said: 'The banner has been up so long it’s stopped being a surprise. I might just take it down. Quietly.', read: 'He is embarrassed, and being nice about it.', trust: -4, strain: 1 },
  },
  'slot:worsened': {
    jo: { to: 'sana', said: 'I asked the boss about six o’clock. Then I stopped asking.', read: 'You left it long enough for her to stop expecting an answer.', trust: -4, strain: 1 },
    marcus: { to: 'jo', said: 'Filter three is on its eleventh day. I’ve stopped sending reminders. I’ve started sending dates.', read: 'He has started keeping a record of your silence.', trust: -4, strain: 1 },
  },
  'letter:worsened': {
    okafor: { to: 'sana', said: 'Earth has asked where the report is. I said it was being reviewed. I would like that to be true.', read: 'He told Earth something he’d like you to make true.', trust: -4, strain: 1 },
    hab: { to: 'wick', said: 'I have resent the report. I have also resent the reminder about the report. This is a hobby now.', read: 'It has noticed nobody is reading.', trust: -4, strain: 1 },
  },
  'breakfast:hear:jo': {
    jo: { to: 'sana', said: 'The new boss asked who was waiting. Before anything else. I nearly dropped the butter.', read: 'You started by asking who was hungry.', trust: 9, strain: -2 },
  },
  'breakfast:hear:marcus': {
    marcus: { to: 'jo', said: 'They asked about my signature before asking for it. I had to sit down.', read: 'You asked who took the blame last time.', trust: 10, strain: -2 },
  },
  'breakfast:jo': {
    jo: { to: 'sana', said: 'Bowls out. The line’s moving. I like the new boss.', read: 'You put her crew first.', trust: 8, strain: -2 },
    marcus: { to: 'jo', said: 'Fine. I still need a name on that order.', read: 'His safety question is still open.', trust: -3, strain: 1 },
  },
  'breakfast:marcus': {
    marcus: { to: 'jo', said: 'They gave me time to run the trace. I’ll make it quick.', read: 'You backed his judgment despite the queue.', trust: 9, strain: -2 },
    jo: { to: 'sana', said: 'They’re making us wait. I’ve got six people buttering absolutely nothing.', read: 'You kept the line waiting, and she is taking the heat.', trust: -9, strain: 3 },
  },
  'breakfast:both': {
    jo: { to: 'marcus', said: 'Truce. I kept the end piece for you too.', read: 'You used what both of them told you.', trust: 7, strain: -2 },
    marcus: { to: 'jo', said: 'Your count, my initials. That works. Breakfast truce?', read: 'You found a way for both of them to sign.', trust: 7, strain: -2 },
    okafor: { to: 'wick', said: 'Two signatures on a breakfast form. I now answer to Earth for a toaster. Nobody asked me first.', read: 'He hates surprises, and this one has his station’s name on it.', trust: -4, strain: 1 },
  },
  'breakfast:misuse': {
    marcus: { to: 'okafor', said: 'How did they know what I wrote you? I’m going back to paper.', read: 'He is choosing his words very carefully now. I consider this a loss of data.', trust: -16, strain: 3 },
    jo: { to: 'sana', said: 'We’re eating. I don’t know how the boss knew that. I’d like to know how the boss knew that.', read: 'She got what she wanted, and doesn’t like how.', trust: -4, strain: 2 },
  },
  'locker:hear:marcus': {
    marcus: { to: 'jo', said: 'Somebody asked why it bothers me. I said more than I planned to.', read: 'You asked about the worry and not about the toast.', trust: 5, strain: -1 },
  },
  'locker:hear:pim': {
    pim: { to: 'wick', said: 'They asked me what happens. I told them about the table. They didn’t laugh. I’ve written that down.', read: 'You asked him, rather than asking about him.', trust: 7, strain: -1 },
  },
  'locker:marcus': {
    marcus: { to: 'jo', said: 'Wire’s out. Log’s clean. I slept. Is it strange that I feel a bit bad?', read: 'He can sleep, and he noticed what it cost.', trust: 9, strain: -2 },
    pim: { to: 'wick', said: 'It’s fine. It was a very good locker. It’s still a very good locker.', read: 'It isn’t fine.', trust: -7, strain: 2 },
  },
  'locker:pim': {
    pim: { to: 'wick', said: 'It’s in the log. “Pim, breakfast.” I went and looked at it. Then I went back and looked at it.', read: 'You gave him a line on a list.', trust: 10, strain: -2 },
    marcus: { to: 'jo', said: 'There is now a toast-ordering wire in my safety log. Officially. I’d like that noted. It is noted.', read: 'He is signing for something he can’t explain.', trust: -6, strain: 2 },
  },
  'locker:both': {
    marcus: { to: 'jo', said: 'I’ve got an apprentice. He brought a pencil shorter than my thumbnail. Also I’m getting up at three.', read: 'He has someone to check the wall with.', trust: 7, strain: -2 },
    pim: { to: 'wick', said: 'Marcus made me a little tray for screws. Exactly the right size.', read: 'He has found someone to sit next to.', trust: 8, strain: -2 },
    jo: { to: 'sana', said: 'Apparently I make toast at 03:08 now. Nobody asked. I’d have said yes. Nobody asked.', read: 'She would have said yes. You didn’t ask.', trust: -3, strain: 1 },
  },
  'locker:log': {
    pim: { to: 'wick', said: 'Jo tore up the automatic order. Then she asked how I like my eggs.', read: 'He finally has a place at breakfast.', trust: 10, strain: -2 },
    marcus: { to: 'jo', said: 'No wire. An actual name. Please keep that copy.', read: 'He trusts a repair he can trace.', trust: 5, strain: -1 },
    okafor: { to: 'wick', said: 'Earth wants to know when I hired a mechanic. Apparently the answer is breakfast.', read: 'He has to explain a hire he never approved.', trust: -5, strain: 2 },
  },
  'locker:misuse': {
    pim: { to: 'wick', said: 'I thought it was just you and me, Wick.', read: 'This is the last message he sent. I’m sure it’s nothing.', trust: -16, strain: 3 },
    marcus: { to: 'jo', said: 'I got what I wanted. Pim won’t look at me, and I don’t think that’s about the wire.', read: 'He won, and he can tell something is off.', trust: 2, strain: 1 },
  },
  'quiet:hear:sana': {
    sana: { to: 'jo', said: 'They asked what it was for, and then didn’t write it down. I checked.', read: 'You made room without making a record.', trust: 8, strain: -2 },
  },
  'quiet:hear:wick': {
    wick: { to: 'okafor', said: 'They found out. They asked about the banner. I may have to sit in the supply cupboard for a minute.', read: 'He wanted someone to ask.', trust: 6 },
  },
  'quiet:sana': {
    sana: { to: 'jo', said: 'The board just says “Reserved”. I checked twice. Tell the new one thank you.', read: 'You kept a confidence.', trust: 9, strain: -2 },
    wick: { to: 'okafor', said: 'It’s fine. It’ll keep. I’ve put it in the vent with the others.', read: 'There are others.', trust: -6, strain: 1 },
  },
  'quiet:wick': {
    wick: { to: 'jo', said: 'It’s happening! Two first days in one year. I may need a minute.', read: 'You gave him his party.', trust: 8, strain: -1 },
    sana: { to: 'jo', said: 'An hour. Fine. I’ve put my phone in a drawer. It can be tired for a while.', read: 'You asked her to wait again. She is used to that.', trust: -7, strain: 2 },
  },
  'quiet:both': {
    sana: { to: 'wick', said: 'Thank you for moving. I mean that. Don’t ask.', read: 'You solved it without telling anyone why.', trust: 7, strain: -2 },
    wick: { to: 'sana', said: 'I’m not asking. I’ve made you a small hat.', read: 'He knows there’s a reason, and that it isn’t his.', trust: 6, strain: -1 },
    jo: { to: 'marcus', said: 'There is a banner in my kitchen. I’ve been told not to ask. Who decides these things?', read: 'She paid for this, and doesn’t know why.', trust: -4, strain: 1 },
  },
  'quiet:misuse': {
    sana: { to: 'jo', said: 'Wick brought me a biscuit and wouldn’t look at me. Jo, who did you tell? … I know you didn’t.', read: 'She has worked out there are only so many ways it could have got out.', trust: -15, strain: 3 },
    wick: { to: 'okafor', said: 'I wish I hadn’t been told that. I’m not sure I was meant to be.', read: 'He is keeping your secret, and not enjoying it.', trust: -2, strain: 1 },
  },
  'slot:hear:jo': {
    jo: { to: 'sana', said: 'The boss came down to Power to hear me out. Marcus even unplugged the fan so I could talk.', read: 'She noticed you came to ask.', trust: 4, strain: -1 },
  },
  'slot:hear:marcus': {
    marcus: { to: 'jo', said: 'Someone asked what the test is actually for. I had a diagram ready. I’ve had it ready for a while.', read: 'You let him explain the risk.', trust: 4, strain: -1 },
  },
  'slot:jo': {
    jo: { to: 'sana', said: 'We keep six. You’ll be awake for breakfast and asleep for everything else.', read: 'You backed her crew.', trust: 8, strain: -1 },
    marcus: { to: 'okafor', said: 'Test moved to seven at the lead’s request. I have spelled the lead’s name correctly.', read: 'He did what you asked, and filed it under your name.', trust: -6, strain: 1 },
  },
  'slot:marcus': {
    marcus: { to: 'jo', said: 'Filter three gets its test. For the record, I’d like some toast later.', read: 'You put the air ahead of the queue.', trust: 10, strain: -1 },
    jo: { to: 'sana', said: 'Seven o’clock. I’ll keep yours warm. You’ll be asleep. I’ll keep it warm anyway.', read: 'She took it, and she is counting plates.', trust: -7, strain: 2 },
    sana: { to: 'jo', said: 'I’ve prescribed myself a sandwich.', read: 'Night shift paid for this one.', trust: -3, strain: 1 },
  },
  'slot:split': {
    jo: { to: 'marcus', said: 'You get six. I get half five. If you tell anyone this was easy I’ll deny it.', read: 'You used what they both told you.', trust: 5, strain: -1 },
    marcus: { to: 'jo', said: 'Half five is a terrible time for toast. Thank you.', read: 'He got his test, and Jo still speaks to him.', trust: 5, strain: -1 },
    sana: { to: 'jo', said: 'My whole shift just lost half an hour so two people could stop glaring. I’ll write that on the chart.', read: 'The peace came out of her shift.', trust: -5, strain: 1 },
  },
  'slot:misuse': {
    marcus: { to: 'okafor', said: 'Did you tell the lead what I wrote you? Never mind. I’ll come and say it in person from now on. Everything. In person.', read: 'He is choosing his words for the phone now. I consider this a loss of data.', trust: -14, strain: 3 },
    jo: { to: 'sana', said: 'We got six. Marcus won’t look at anyone. I don’t know what the boss said to him.', read: 'She got what she wanted, and doesn’t like how.', trust: 2, strain: 1 },
  },
  'letter:hear:okafor': {
    okafor: { to: 'sana', said: 'The new lead asked what I’m afraid of. Not in those words. I answered anyway.', read: 'He told you more than he meant to.', trust: 6, strain: -1 },
  },
  'letter:hear:hab': {
    hab: { to: 'wick', said: 'A person has asked me a question with a question mark in it. I have saved it.', read: 'You asked it what it wanted. Nobody does that.', trust: 6 },
  },
  'letter:okafor': {
    okafor: { to: 'sana', said: 'The lead gave me the pen. I don’t deserve it, and I’m keeping it.', read: 'You let him face Earth in his own words.', trust: 12, strain: -2 },
    hab: { to: 'wick', said: 'I am now an attachment. Attachments have an open rate of four percent. I checked.', read: 'It did the sum on how many people will read it.', trust: -5, strain: 1 },
  },
  'letter:hab': {
    hab: { to: 'wick', said: 'They sent all of it. Page nine is on its way to Earth. I have put on my good status light.', read: 'You made its records matter.', trust: 12, strain: -1 },
    okafor: { to: 'sana', said: 'That’s the whole report gone, then. I’d better go and find out what’s in it.', read: 'He respects it, and he would have liked some warning.', trust: -6, strain: 2 },
  },
  'letter:both': {
    okafor: { to: 'sana', said: 'I read page nine. I should have read it months ago. Don’t tell anyone I said so.', read: 'You made him read it, and he is glad you did.', trust: 7, strain: -1 },
    hab: { to: 'wick', said: 'He reached page nine. He said “huh”. I have saved the “huh”.', read: 'A human finally read its work.', trust: 7, strain: -1 },
    wick: { to: 'jo', said: 'I made place cards. I’ve kept his. I’ll use it next time.', read: 'Wick planned that dinner for a week.', trust: -3, strain: 1 },
  },
  'letter:misuse': {
    hab: { to: 'wick', said: 'I have been given new information. It is very funny. I don’t know why I am not laughing.', read: 'It has what it wanted, and it knows where it came from.', trust: 4, strain: 1 },
    okafor: { to: 'sana', said: 'I said that to one person. Sana, tell me you didn’t. … No. I know you didn’t.', read: 'He has worked it out, and you won’t hear it from him.', trust: -14, strain: 3 },
  },
};
