// Part two of the campaign, "The Quiet Star": the same kind of data as in story.js, and the list of both parts (BOOKS) at the end.
// Chapters 1 and 5 have tasks on the console; everything else is played in ways of its own (acts.js, herd.js, dark.js).
// The pilot is the daughter of Maya. Cap is the pilot of part one. y.old: what is kept of part one. {y2}: years lost at home in chapter 4. {age2}: how old Maya is then.
import { CHAPTERS, CHOICE, ENDS, TRIPS, plot } from './story.js';
const EASY = ['knob', 'throttle', 'slider', 'switches'], MORE = [...EASY, 'plug', 'button'], ALL = [...MORE, 'wheel', 'rocks', 'seq'];
// Did Cap stay with Knock at the end of part one? Then Cap is out there too.
const away = y => (y.old?.end || y.old?.ends?.at(-1)) === 'friend';
export const CHAPTERS2 = [
  { name: 'The star that stopped', place: 'earth', kit: MORE, from: 3, goal: 15,
    before: [['', 'Every night one small star blinked three times. Your mother Maya always blinked back, with an old lamp on the roof.'],
      ['', y => away(y) ? 'That star was Knock. And Cap was there too, the pilot who turned back for a friend, and never saw you grow up.' : 'That star was Knock. Cap, who once flew there and back, sat next to her every time, wrapped in a very old coat.'],
      ['', 'Tonight you sit there too. One blink. Two blinks. And then nothing. The star stays dark.'],
      ['Maya', 'I am too old to fly. You are not. Your ship is behind the house. I never told you what is under that big blanket, did I?']],
    beats: [[0, 'Tobi', 'Good morning! I am Tobi. You are louder than the last pilot.'], [4, 'You', 'Everybody says that.'], [8, 'Tobi', 'My jokes are back at 60 percent. You have been warned.'], [12, 'Maya', 'I can see you from the roof. Fly well, my loud one.', 'shake']],
    after: [['', 'Saturn fills the whole window. And behind it something round is waiting, black and closed, like an eye that sleeps.']],
    mail: [['Maya', 'It is strange to be the one who waits again. I am better at it now. I put your photo next to the old one.']] },
  { name: 'The door again', place: 'door',
    before: [['', 'The door behind Saturn closed a lifetime ago, right behind Cap. Nobody has seen it open since then.'],
      ['Tobi', 'I remember this place. It did not like us. Maybe we should knock.']],
    after: [['', 'You fall through. For one long moment there is only color, and a deep humming, from very far away and from very many.'],
      ['', 'Then there it is, the star of Knock. It is not dead. It is wrapped in moss, all of it. There was never so much on the Sun.'],
      ['Tobi', 'I am looking for the ship of Knock. I found it. It does not answer.']],
    mail: [['Maya', 'When I was little, I got letters from a star. Now I write them. Is there cake up there? There should be cake.']] },
  { name: 'Nobody home', place: 'quiet',
    before: [['', 'The jar is warm. There is a small piece of moss in it, and it hums. Around the jar Knock has painted colors, row after row.'],
      ['Tobi', 'Those are words. Knock was teaching it to talk! And here is the logbook. The moss came from two suns, it says. All of it, at once.'],
      ['You', 'From our Sun? Because of the song?'], ['Tobi', 'There is one more page. It says where Knock went.']],
    after: [['', '"Too much moss. Too small me. I go where waiting is short. One hour there, many years here. Somebody will come."'],
      ['You', 'The sea world. Time is slow there. Knock is not hiding. Knock is waiting for us.']],
    mail: [['Maya', 'I blink every night, three times, just in case. The neighbors think I am broken.']] },
  { name: 'The slow sea', place: 'sea',
    after: [['', y => away(y) ? 'Two climb on board. Knock, and Cap, with white hair now. Cap looks at you for a long time, and then laughs. "You have my eyes."' : 'Knock sits on the floor of your ship, dripping, and looks at you. "I know these eyes," it says. "I had them for a friend."'],
      ['Tobi', 'We were down there for less than an hour. At home, {y2} years went by. And Knock has a map of every swarm.'],
      ['Maya', 'I am {age2} now. I still climb up to the roof. Slowly. If you hear this: I set the table every Sunday. For everybody.']] },
  { name: 'The shepherd', place: 'quiet', kit: ALL, from: 12, goal: 21, breaks: true, help: true, ship: true,
    before: [['Knock', 'Moss is not bad. Moss is hungry. You woke your sun, I woke my sun. Moss had to go. Nobody asked where.'],
      ['', 'You think of the jar, and of the small thing that hums in it. It never wanted to hurt anybody. It only wanted to eat.'],
      ['Knock', 'Every swarm follows an old one. Old ones like lamps. Call them, and all moss comes. First I fix lamp. You fix all other things.']],
    beats: [[3, 'Knock', 'Good lamp. Very hot. Do not touch. Ow.'], [8, 'Tobi', 'The star is spitting fire at us!', 'shake'], [13, 'You', 'It is humming again. Louder.', 'dark'], [18, 'Knock', 'They know we are here.']],
    after: [['', 'They hang around the ship like snow in the light of a lamp. Behind them the rest of the moss begins to move. All of it.'],
      ['You', 'They are following us. What do we do now?']],
    mail: [['Maya', 'You know what I learned in the long night? Nobody is bad at dinner. They are only bad when there is no dinner.']] },
];
export const CHOICE2 = { name: 'A place to eat', place: 'quiet',
  before: [['Tobi', 'I know one place with endless light where nobody lives. The ring of fire around the dark star. But we would have to lead them there, very close.'],
    ['Knock', 'Or we play the song. Loud, now. My star wakes up today. The moss flies away, into the dark. I do not know where.']],
  ask: 'What do you do?' };
export const ENDS2 = {
  table: { pick: 'Lead them to the dark star', hint: 'A long and dangerous way', name: 'A big table', place: 'hole',
    before: [['', 'You turn the ship, and you leave the lamp on. Behind you a whole star takes off its coat, and follows.'], ['Tobi', 'For the record, we are now the leader of a trillion hungry plants. This was not in the manual.']],
    bright: 'awake',
    after: [['', 'The moss sees the ring of fire, and for a moment it stops humming. Then it pours past you, like birds, and begins to eat.'],
      ['', 'It will never be full, and the fire will never end. Around the dark star there is now a thin green ring. It hums.'],
      ['Knock', 'My star! Look! Look, look, look!'],
      ['Maya', 'One star is back, and there is a new one next to it. A green one! What did you do? Come home and tell me. The food gets cold.'],
      ['', y => away(y) ? 'On the roof there is one lamp, and there are four of you: Maya, Cap, Knock, and you. You blink three times. Two stars blink back.' : 'On the roof there is one lamp, and not enough chairs. You blink three times. Two stars blink back.']] },
  song: { pick: 'Play the song now', hint: 'The star wakes up today', name: 'The loud song', place: 'quiet',
    before: [['', y => y.jar ? 'You open the old song. In the jar on your table the humming stops.' : 'You open the old song. Around the ship the humming stops.'], ['Tobi', 'It worked twice. It will work again. I only wish it would look at me less.']],
    bright: 'awake',
    after: [['', 'The star wakes up, warm and bright. The moss rises from it like smoke, and flies out into the dark. It does not hum.'],
      ['Knock', 'My star. My star is back. Thank you. Why are you sad?'],
      ['Maya', 'I saw it! Three blinks! You did it. Come home, I set the table.'],
      ['', 'You go home, and it is good to be home. On clear nights you all sit on the roof and blink.'],
      ['', 'And very far away, on another roof, under another sun, a child looks up and says: "Is it a little darker today?"']] },
};
const JAR = { name: 'The jar', place: 'quiet', pages: [['Tobi', 'The moss in the jar eats light, and our tank is full of it. With the jar on board there is less fuel when we land on the sea world.'], ['Tobi', 'But it hums, and the others may listen to it. It could help us later.'], ['', 'Do you take the jar with you?']],
  picks: [['friend', 'Take it', 'Less fuel for the landing', { jar: true }], ['play', 'Leave it here', 'Land with a full tank', { jar: false }]] };
const SEALOOK = { ground: ['#123', '#246', '#9cc'], dial: '#1d6a78' }, TEAL = { ground: ['#0c3a3a', '#1f7f78', '#8ff0e0'], dial: '#2f9a90' };
Object.assign(TRIPS, {
  sling: { kind: 'sling', to: '', name: 'Around the planets', place: 'earth', fly: { throws: 4, show: 1.2, room: 0.75, quick: 1.2 }, hints: ['Aim with the stick. Hold Pull, and let go when the power is right.', 'Planets bend your way. The dots show the first part of it.'], why: 'We are out of tries, and a little lost. I found a way that shows more of the road. Once more?',
    pages: [['Tobi', 'Saturn is far, and our tank is small. But planets pull. If we fall past them just right, they throw us on, for free.'], ['Tobi', 'You pull back, you let go, and then we both hope. That is called science.']],
    beats: [[0.24, 'Maya', 'I can see you going around the Moon!'], [0.49, 'You', 'Mars is really red. I thought they made that up.'], [0.74, 'Tobi', 'Next stop, Saturn. Please keep your arms inside the ship.']] },
  beam: { kind: 'beam', to: '', name: 'The four locks', place: 'door', fly: { help: 75, spare: 3 }, hints: ['Look at a mirror with the stick, and press Turn.', 'Light every lock. The turns are counted, so look before you turn.'], why: 'The mirrors went back to how they were. I think they are laughing at us. Once more?',
    pages: [['', 'The door is dark, like an eye that is closed. In front of it hang mirrors. You put on the suit and float out to them. Your mother built mirrors just like these.'], ['Tobi', 'The door opens for light. Four locks, and one beam from the Sun. Turn the mirrors. I will not help. I will only sigh.']],
    beats: [[0.24, 'Tobi', 'One. It looked at us. Did you see that?'], [0.49, 'You', 'Mom taught me this at the kitchen table. With spoons.'], [0.74, 'Tobi', 'One more. I am not sighing. That was the air machine.']] },
  ship: { kind: 'dark', name: 'The ship of Knock', to: 'The window', place: 'quiet', look: TEAL, fly: { air: 44, map: 'knock' }, why: 'I pulled you back to our ship on a rope. I also found a bigger bottle of air. Once more?',
    pages: [['', 'The ship of Knock turns slowly in the dark. Its door is open. You knock three times, and nobody knocks back.'], ['Tobi', 'There is no up or down in there. Rooms are over you and under you. And there is not much air in your suit, so do not look at the pictures.']],
    beats: [[0, 'You', 'Knock? It is me. Well, you do not know me.'], [0.3, 'Tobi', 'Light! Now air. It has a garden, down below. Plants make air.'], [0.6, 'Tobi', 'You can breathe. Something hums, in the front.'], [0.61, 'You', 'I hear it too.']] },
  rope: { kind: 'rope', to: '', name: 'The ash road', place: 'quiet', goal: 'sea', fly: { far: 1150, gap: 49, pull: 29, grip: 2.4, calm: 0.15 }, hints: ['Hold Rope to swing under the next stone.', 'Let go on the way up, and you fly. Hold too long, and the rope slips.'], why: 'I pulled us out of the ash. The rope is fine. My nerves are not. Once more?',
    pages: [['', 'Where the moss flew, it left a road of ash and stone. The ash would choke the engine, so the engine has to stay off.'], ['Tobi', 'But your suit has a hook and a long rope. Swing from stone to stone. I saw it in an old film about a jungle.']],
    beats: [[0.12, 'You', 'Wooo!'], [0.35, 'Tobi', 'The red stones still burn. Please do not hug them.'], [0.62, 'You', 'So much moss. And all of it came here.'], [0.85, 'Tobi', 'I can see the sea world. Still wet.']] },
  land: { kind: 'land', to: '', name: 'Between two waves', place: 'sea', goal: 'hole', look: SEALOOK, fly: { every: 12.5, high: 58, pull: 6.5, push: 15.5, side: 12, fuel: 11.5, soft: 9, wind: 6, rate: 0.085 }, years: [4, 10], hints: ['Hold Engine to go up, let go to sink. The stick pushes you to the sides.', 'Land softly on the rock with the light. Mind the wind, and the wave.'], why: 'We are very wet. I dried the engine, and I know a calmer hour. Once more?',
    pages: [['Tobi', 'The sea world again. Every second down there is weeks at home. I would like to be quick, and dry.'], ['', 'Somewhere between the waves one small light blinks. Three times. It has to be on one of the rocks.']],
    picks: ['Only an old lamp', 'Knock!'], beats: [[0.3, 'Tobi', 'A lamp of Knock, but no Knock. There is a light on the other rock!'], [0.64, 'Knock', 'New small one! Up! Up! Big water comes!']] },
  herd: { kind: 'herd', name: 'Calling the old ones', to: 'The swarms', place: 'quiet', look: TEAL, fly: { speed: 62, need: 9, spare: 2, way: 240, reach: 12, fire: 1 }, why: 'That star has a temper. I patched the ship, and I will fly a little slower. Once more?', stray: 'Too many of them stayed behind. They are hungry, not angry. Let us try again.',
    pages: [['Knock', 'Fly low over my star. When an old one is in front of you, hold Lamp until it comes. Lamp gets tired. Let it rest.'], ['Tobi', 'And please fly around the fire. Or over it. Not through it.']],
    beats: [[0.12, 'Knock', 'It comes! It likes you!'], [0.36, 'You', 'It tickles the window.'], [0.6, 'Tobi', 'I am not afraid of plants. I am not afraid of plants.'], [0.85, 'Knock', 'Listen! They sing.']] },
  tail: { kind: 'tail', to: '', name: 'Dinner is ready', place: 'hole', fly: { need: 42, speed: 51, rocks: 1.4 }, hints: ['Fly through the moss, and it follows you.', 'Lead your tail through the ring of fire. Stones cut the tail.'], why: 'That was too close to the dark. I called everybody back, and I count fewer stones now. Once more?',
    pages: [['', 'The dark star. All around it the ring of fire, bright and endless and useless, until today.'], ['Tobi', 'Lead them in, one line at a time. Not too long a line, stones cut it. And do not fall into the middle. I was there once.']],
    beats: [[0.12, 'Tobi', 'They are eating! Is this what being proud feels like?'], [0.4, 'Knock', 'Hungry ones first. Go, go, go!'], [0.75, 'You', 'Eat. There is enough for everybody.']] },
  song: { kind: 'song', to: '', name: 'The loud song', place: 'quiet', fly: { beat: 0.5, room: 0.11, cost: 0.095 }, hints: ['Touch each bell when its color reaches it.'], why: 'The song broke off, and the moss came back. Let us play it a little slower. Once more?',
    pages: [['Tobi', 'The star only hears it if every color comes in time. Knock hung four bells outside, in front of my window. You play. I will count. Quietly.']],
    beats: [[0.12, 'Knock', 'I sing low. You sing high.'], [0.4, 'Tobi', 'They are letting go!'], [0.72, 'You', 'They are afraid. I did not know they can be afraid.']] },
});
// A chapter of part two as a list of steps, as in story.js. at: 0 to 4, or 5 for the last one.
export function plot2(at, y) {
  const c = CHAPTERS2[at], tell = (pages, more) => ({ do: 'tell', pages, ...more }), fly = (key, more) => [tell(TRIPS[key].pages, { name: TRIPS[key].name, place: TRIPS[key].place, last: 'Fly' }), { do: 'sail', key, ...more }], tasks = { do: 'tasks', at };
  const end = c && [tell(c.after, { last: c.mail ? 'Next' : '' }), ...(c.mail ? [tell(c.mail, { head: 'A message from home', name: 'Maya', last: '' })] : []), { do: 'stars' }], begin = c && tell(c.before, { last: 'Fly' });
  if (at === 0) return [begin, tasks, ...fly('sling'), ...end];
  if (at === 1) return [tell(c.before), ...fly('beam'), ...end];
  if (at === 2) return [...fly('ship'), tell(c.before), end[0], { do: 'choose', ...JAR }, ...end.slice(1)];
  if (at === 3) return [...fly('rope'), ...fly('land', y.jar ? { set: { fuel: 10.5 } } : {}), ...end];
  if (at === 4) return [tell([['', 'Knock takes the lamp, and looks at you. There are words you do not know yet.'], ...(y.jar ? [['Knock', 'And you brought the jar! Clever. It will call the others from far away.']] : [['Knock', 'The jar is still on my ship? A pity. Then we must fly very close.']])], { name: 'New words', last: 'Listen' }), { do: 'talk', n: 4 }, begin, tasks, ...fly('herd', y.jar ? { set: { reach: 15 } } : {}), ...end];
  if (!y.end) return [{ do: 'end', name: CHOICE2.name, place: CHOICE2.place, pages: [...CHOICE2.before, ['', CHOICE2.ask]], picks: Object.entries(ENDS2).map(([k, e]) => [k === 'table' ? 'friend' : 'play', e.pick, e.hint, { end: k }]) }];
  const e = ENDS2[y.end]; return [tell(e.before), ...fly(y.end === 'table' ? 'tail' : 'song'), tell(e.after, { name: 'The end', head: 'The Quiet Star', place: e.bright, last: '' }), { do: 'stars' }];
}
// Both parts. key: where it is kept on the device.
export const BOOKS = [{ key: 'Story', title: 'The Long Night', hint: 'Part one', chapters: CHAPTERS, choice: CHOICE, ends: ENDS, plot }, { key: 'Story2', title: 'The Quiet Star', hint: 'Part two: a star stops blinking', chapters: CHAPTERS2, choice: CHOICE2, ends: ENDS2, plot: plot2 }];
