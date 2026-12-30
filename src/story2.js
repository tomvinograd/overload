// Part two of the campaign, "The Quiet Star": the same kind of data as in story.js, and the list of both parts (BOOKS) at the end.
// Chapters 1 and 9 have tasks on the console, five flights go through stones as in part one; everything else is played in ways of its own (acts.js, acts2.js, herd.js, dark.js).
// The pilot is the daughter of Maya. Cap is the pilot of part one. y.old: what is kept of part one. {y2}: years lost at home in chapter 4. {age2}: how old Maya is then.
import { CHAPTERS, CHOICE, ENDS, TRIPS, plot } from './story.js';
const EASY = ['knob', 'throttle', 'slider', 'switches'], MORE = [...EASY, 'plug', 'button'], ALL = [...MORE, 'wheel', 'rocks', 'seq'];
// Did Cap stay with Knock at the end of part one? Then Cap is out there too.
const away = y => (y.old?.end || y.old?.ends?.at(-1)) === 'friend';
export const CHAPTERS2 = [
  { name: 'The star that stopped', place: 'earth', kit: MORE, from: 6, goal: 17,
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
  { name: 'The frozen city', place: 'ice',
    before: [['Knock', 'My star is cold, so my home is cold. All my people sleep under ice. I went to get help. I waited very long for you.'],
      ['Tobi', 'The city is at the bottom of a frozen river. I cannot land there. Knock says there is another way down. Knock is laughing.']],
    after: [['', 'The ice opens into a wide, dark valley. Round houses stand there, hundreds of them, and in every window burns one tiny light.'],
      ['Knock', 'They sleep. They dream slow. Come. Walk softly.']],
    mail: [['Maya', 'It snowed today! I went down the hill on a kitchen tray. Do not tell the doctor.']] },
  { name: 'Stones from the sky', place: 'ice',
    before: [['Tobi', 'I have bad news from above. The moss pulled at the little moon until it broke. The pieces are coming down. Here.'],
      ['Knock', 'Three towers keep my people warm. If all three fall, nobody wakes up. There is an old light cannon on the wall!']],
    after: [['', 'The last stone turns to dust, and the dust falls on the roofs like snow. In one window a small shadow moves, and sleeps on.'],
      ['Knock', 'You did not know them. You stayed. That is a big word in my language. I teach you later.']],
    mail: [['Maya', 'So many shooting stars tonight. I used up all of my wishes on you. The rest I gave to the neighbors.']] },
  { name: 'The great lamp', place: 'ice',
    before: [['Knock', 'Long ago a great lamp stood in the middle of the city. As warm as a small sun. The ice broke it. We have the pieces now.'],
      ['Tobi', 'The crane is older than all of us together. It swings. The tower swings too. I will look the other way.']],
    after: [['', 'The great lamp stands, taller than every house. Knock turns the big wheel at its foot. Nothing happens.'],
      ['Knock', 'It needs a spark that never goes out. There is one. But somebody sleeps next to it.']],
    mail: [['Maya', 'My lamp on the roof broke. I fixed it with a spoon. You see, it runs in the family.']] },
  { name: 'The sleeping one', place: 'ice',
    before: [['Knock', 'Deep under the city lives the first moss. The oldest one. It took the last spark, and it holds it, and it never closes its eye.'],
      ['You', 'Can we ask for it?'], ['Knock', 'I asked. I ran very fast after that.']],
    after: [['', 'You put the spark into the great lamp. Warm light runs down the streets. The ice begins to drip, and somewhere a door opens.'],
      ['', 'A hundred small ones come out, and look at you, and knock on the ground. Three times.'],
      ['Knock', 'Now a small fire for my own lamp. The city is warm. But my star is still asleep. We go and wake it.']],
    mail: [['Maya', 'I had a dream that somebody very old was afraid of the dark. It was not me. Well, maybe a little.']] },
  { name: 'The shepherd', place: 'quiet', kit: ALL, from: 14, goal: 22, breaks: true, help: true, ship: true,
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
  // Four flights through the stones, as in part one, each with something of its own: rings that swing wide, more stones in front of the rings, tasks at the same time, the fastest of all.
  ice: { name: 'The ice came closer', to: 'The door', goal: 'door', place: 'earth', look: { ground: ['#4a3517', '#8a6a35', '#d9b877'], dial: '#b98f4c', rock: [0.55, 0.12, 0.6] }, fly: { n: 226, speed: 84, aim: 1.6, drift: 7, far: 4300, rings: 6, spare: 3, sway: 24, guards: 5 },
    pages: [['', 'The rings of Saturn are not where the old maps say. Something pulled the ice apart, and now it flies everywhere.'], ['Tobi', 'I marked the way with white rings. They swing, because the ice pushes them. There are three more than we need.']],
    beats: [[0.3, 'You', 'Mom flew through this?'], [0.55, 'Tobi', 'The last pilot did. With more screaming.'], [0.8, 'Tobi', 'There. The round black thing. I hoped it was gone.']] },
  ash: { name: 'The burned road', to: 'The star of Knock', goal: 'quiet', place: 'sea', look: { ground: ['#0c3a3a', '#1f7f78', '#8ff0e0'], dial: '#2f9a90', rock: [0.04, 0.3, 0.2] }, fly: { n: 224, speed: 83, aim: 1.72, drift: 6, far: 4400, rings: 6, spare: 3, sway: 12, guards: 6 },
    pages: [['', 'The way back to the star of Knock goes through the ash road again. This time with the engine on, and with everybody on board.'], ['Knock', 'Stones wait in front of rings. Bad stones. Look first, then go.']],
    beats: [[0.3, 'Knock', 'Left! No. Other left!'], [0.55, 'Tobi', 'Now I have two of them who shout.'], [0.8, 'You', 'I see it. It is so dark.']] },
  far: { duty: { every: 4.5, time: 7 }, name: 'Follow me', to: 'The dark star', goal: 'hole', after: true, place: 'quiet', look: { ground: ['#2a120c', '#5a2c1b', '#c9744a'], dial: '#a2573a', rock: [0.04, 0.24, 0.32] }, fly: { n: 228, speed: 84, aim: 1.6, drift: 7, far: 4500, rings: 6, spare: 3, sway: 16, guards: 5 },
    pages: [['', 'The lamp is on, and all of the moss flies behind you. In front of you are the stones that fall around the dark star.'], ['Tobi', 'The lamp needs somebody to look after it while you fly. I have no hands. So that is you, too.']],
    beats: [[0.3, 'Knock', 'They follow! All of them!'], [0.55, 'Tobi', 'Do not stop. They would hug us.'], [0.8, 'You', 'I can see the fire.']] },
  coat: { name: 'Under the coat', to: 'The star of Knock', goal: 'quiet', place: 'quiet', look: { ground: ['#0c3a3a', '#1f7f78', '#8ff0e0'], dial: '#2f9a90', rock: [0.3, 0.3, 0.26] }, fly: { n: 236, speed: 90, aim: 1.45, drift: 8, far: 4800, rings: 7, spare: 3, sway: 18, guards: 6 },
    pages: [['', 'To be heard, the song has to be played close to the star. Between you and it hang old stones, green with moss.'], ['Tobi', 'They know what we want to do. Fly fast, please.']],
    beats: [[0.3, 'Tobi', 'That stone hummed at me. Rude.'], [0.55, 'Knock', 'My star is under there. Cold.'], [0.8, 'You', 'Nearly there. Get the bells.']] },
  sling: { kind: 'sling', to: '', name: 'Around the planets', place: 'earth', fly: { throws: 3, show: 0.9, room: 0.6, quick: 0.95 }, hints: ['Aim with the stick. Hold Pull, and let go when the power is right.', 'Planets bend your way. The dots show the first part of it.'], why: 'We are out of tries, and a little lost. I found a way that shows more of the road. Once more?',
    pages: [['Tobi', 'Saturn is far, and our tank is small. But planets pull. If we fall past them just right, they throw us on, for free.'], ['Tobi', 'You pull back, you let go, and then we both hope. That is called science.']],
    beats: [[0.24, 'Maya', 'I can see you going around the Moon!'], [0.49, 'You', 'Mars is really red. I thought they made that up.'], [0.74, 'Tobi', 'Next stop, Saturn. Please keep your arms inside the ship.']] },
  beam: { kind: 'beam', to: '', name: 'The four locks', place: 'door', fly: { help: 120, spare: 1 }, hints: ['Look at a mirror with the stick, and press Turn.', 'Light every lock. The turns are counted, so look before you turn.'], why: 'The mirrors went back to how they were. I think they are laughing at us. Once more?',
    pages: [['', 'The door is dark, like an eye that is closed. In front of it hang mirrors. You put on the suit and float out to them. Your mother built mirrors just like these.'], ['Tobi', 'The door opens for light. Four locks, and one beam from the Sun. Turn the mirrors. I will not help. I will only sigh.']],
    beats: [[0.24, 'Tobi', 'One. It looked at us. Did you see that?'], [0.49, 'You', 'Mom taught me this at the kitchen table. With spoons.'], [0.74, 'Tobi', 'One more. I am not sighing. That was the air machine.']] },
  ship: { kind: 'dark', name: 'The ship of Knock', to: 'The window', place: 'quiet', look: TEAL, fly: { air: 37, map: 'knock' }, why: 'I pulled you back to our ship on a rope. I also found a bigger bottle of air. Once more?',
    pages: [['', 'The ship of Knock turns slowly in the dark. Its door is open. You knock three times, and nobody knocks back.'], ['Tobi', 'There is no up or down in there. Rooms are over you and under you. And there is not much air in your suit, so do not look at the pictures.']],
    beats: [[0, 'You', 'Knock? It is me. Well, you do not know me.'], [0.3, 'Tobi', 'Light! Now air. It has a garden, down below. Plants make air.'], [0.6, 'Tobi', 'You can breathe. Something hums, in the front.'], [0.61, 'You', 'I hear it too.']] },
  rope: { kind: 'rope', to: '', name: 'The ash road', place: 'quiet', goal: 'sea', fly: { far: 1300, gap: 51, pull: 30, grip: 2.1, calm: 0 }, hints: ['Hold Rope to swing under the next stone.', 'Let go on the way up, and you fly. Hold too long, and the rope slips.'], why: 'I pulled us out of the ash. The rope is fine. My nerves are not. Once more?',
    pages: [['', 'Where the moss flew, it left a road of ash and stone. The ash would choke the engine, so the engine has to stay off.'], ['Tobi', 'But your suit has a hook and a long rope. Swing from stone to stone. I saw it in an old film about a jungle.']],
    beats: [[0.12, 'You', 'Wooo!'], [0.35, 'Tobi', 'The red stones still burn. Please do not hug them.'], [0.62, 'You', 'So much moss. And all of it came here.'], [0.85, 'Tobi', 'I can see the sea world. Still wet.']] },
  land: { kind: 'land', to: '', name: 'Between two waves', place: 'sea', goal: 'hole', look: SEALOOK, fly: { every: 12.1, high: 58, pull: 6.6, push: 16, side: 12.5, fuel: 11.6, soft: 8.9, wind: 6.2, rate: 0.085 }, years: [4, 10], hints: ['Hold Engine to go up, let go to sink. The stick pushes you to the sides.', 'Land softly on the rock with the light, then get away over the wave. If it hits you first, land there again.'], why: 'We are very wet. I dried the engine, and I know a calmer hour. Once more?',
    pages: [['Tobi', 'The sea world again. Every second down there is weeks at home. I would like to be quick, and dry.'], ['', 'Somewhere between the waves one small light blinks. Three times. It has to be on one of the rocks.']],
    picks: ['Only an old lamp', 'Knock!'], beats: [[0.24, 'Tobi', 'A lamp of Knock, but no Knock. Up, before the wave gets us!'], [0.5, 'Tobi', 'There is a light on the other rock!'], [0.74, 'Knock', 'New small one! Up! Up! Big water comes!']] },
  herd: { kind: 'herd', name: 'Calling the old ones', to: 'The swarms', place: 'quiet', look: TEAL, fly: { speed: 64, need: 10, spare: 2, way: 240, reach: 10, fire: 1, shy: 7, hold: 0.7, fill: 3.2 }, why: 'That star has a temper. I patched the ship, and I will fly a little slower. Once more?', stray: 'Too many of them stayed behind. They are hungry, not angry. Let us try again.',
    pages: [['Knock', 'Fly low over my star. Old ones dance. Stay with one, and hold Lamp on it until it comes. Too early, and lamp gets tired.'], ['Tobi', 'And please fly around the fire. Or over it. Not through it.']],
    beats: [[0.12, 'Knock', 'It comes! It likes you!'], [0.36, 'You', 'It tickles the window.'], [0.6, 'Tobi', 'I am not afraid of plants. I am not afraid of plants.'], [0.85, 'Knock', 'Listen! They sing.']] },
  tail: { kind: 'tail', to: '', name: 'Dinner is ready', place: 'hole', fly: { need: 48, speed: 56, rocks: 1.15 }, hints: ['Fly through the moss, and it follows you.', 'Lead your tail through the ring of fire. Stones cut the tail.'], why: 'That was too close to the dark. I called everybody back, and I count fewer stones now. Once more?',
    pages: [['', 'The dark star. All around it the ring of fire, bright and endless and useless, until today.'], ['Tobi', 'Lead them in, one line at a time. Not too long a line, stones cut it. And do not fall into the middle. I was there once.']],
    beats: [[0.12, 'Tobi', 'They are eating! Is this what being proud feels like?'], [0.4, 'Knock', 'Hungry ones first. Go, go, go!'], [0.75, 'You', 'Eat. There is enough for everybody.']] },
  moon: { name: 'The broken moon', to: 'The frozen city', goal: 'ice', place: 'ice', look: { ground: ['#1d3a4a', '#4a7f94', '#d6f2ff'], dial: '#5f9fb8', rock: [0.55, 0.16, 0.42] }, fly: { n: 230, speed: 85, aim: 1.58, drift: 8, far: 4400, rings: 6, spare: 3, sway: 20, guards: 6 },
    pages: [['Knock', 'The glass of the great lamp was kept on the little moon. Now little moon is many little moons. Glass is on board. Go home!'], ['Tobi', 'It broke only yesterday, so everything still flies around. Rings show the way. As always, not where I would like them.']],
    beats: [[0.3, 'Knock', 'Careful! Glass!'], [0.55, 'Tobi', 'It says careful. We are doing a loop.'], [0.8, 'You', 'I can see the lights of the city.']] },
  slide: { kind: 'slide', to: '', name: 'The river of ice', place: 'ice', hints: ['Lean with the stick. The bends push you up the side.', 'Press Jump just before a crack. Do not jump where ice hangs low.'], why: 'I found you in a pile of snow. Knock wants to go again. I found a slower river. Once more?',
    pages: [['', 'The river froze while it was running. It goes down through the mountain, smooth and steep and round, all the way to the city.'], ['Knock', 'Small ones do this every day! Sit. Lean. Jump. Do not cry.']],
    beats: [[0.15, 'You', 'Aaaaah!'], [0.4, 'Knock', 'Faster! You are slow like grandmother!'], [0.65, 'Tobi', 'I am so glad that I am a ship.'], [0.88, 'You', 'I see lights! Down there!']], fly: { far: 2700, speed: 50, more: 0.4, bend: 1, gap: 0.6, every: 1.4 } },
  guard: { kind: 'guard', to: '', name: 'The light cannon', place: 'ice', hints: ['Aim with the stick, and press Fire. Light needs time: aim ahead of the stone.', 'Big stones break in two. Too many shots, and the cannon gets hot.'], why: 'The towers are damaged, but they still stand. I counted the stones, and they come slower now. Once more?',
    pages: [['', 'The cannon stands on the old wall. It was made to melt ice, and nobody has touched it for a hundred years. It is still warm.'], ['Tobi', 'Shoot where the stone will be, not where it is. And leave the towers alone, please.']],
    beats: [[0.15, 'Knock', 'Good shot! Do it again!'], [0.4, 'Tobi', 'The big ones break in two. How rude.'], [0.7, 'You', 'They are coming faster!'], [0.9, 'Tobi', 'Only a few more. Breathe.']], fly: { count: 26, fall: 8.6, every: 2.7, weave: 9, cool: 0.4 } },
  crane: { kind: 'crane', to: '', name: 'Piece by piece', place: 'ice', hints: ['Move the crane with the stick. The piece swings, and the tower sways.', 'Press Drop when it will land on the ring. It keeps its swing while it falls.'], why: 'We picked up the pieces. Only one has a new dent. The wind is weaker now. Once more?',
    pages: [['', 'You climb up to the crane. Far below you are the roofs of the city, and in front of you hangs the first piece, slowly swinging.'], ['Knock', 'Nine pieces. One on top of other. Middle on middle. My grandfather did it in one day. He was very proud. Very loud.']],
    beats: [[0.2, 'Knock', 'Yes! Again!'], [0.44, 'Tobi', 'The tower is moving. I hope you know that.'], [0.66, 'You', 'Do not look down. Do not look down.'], [0.88, 'Knock', 'Last one! Do not breathe!']], fly: { need: 9, room: 2.5, time: 12, wind: 2.8, sway: 2.8 } },
  sneak: { kind: 'sneak', to: '', name: 'Do not wake it', place: 'ice', hints: ['Walk with the stick. Its light does not go through the pillars: stay in their shadow.', 'Slide a finger over the screen to look around.', 'Run is fast, but it hears you. Take the spark, and come back to the door.'], why: 'It did not hurt you. It only carried you out, like a kitten. It looks more sleepy now. Once more?',
    pages: [['', 'The hall is as big as a cathedral, and it breathes. At the far end something glows, and above it one eye goes slowly from side to side.'], ['Tobi', 'I will be very quiet now. This is me being quiet.']],
    beats: [[0.12, 'Tobi', 'Psst. Am I quiet enough?'], [0.3, 'You', 'No.'], [0.55, 'You', 'I am sorry. I will bring you something better to eat.'], [0.8, 'Knock', 'Door is here! Here! Oh. Too loud.']], fly: { wide: 6.5, quick: 24, sharp: 0.58, ears: 0.8, keen: 0.6 } },
  song: { kind: 'song', to: '', name: 'The loud song', place: 'quiet', fly: { beat: 0.44, room: 0.105, cost: 0.13 }, hints: ['Touch each bell when its color reaches it.'], why: 'The song broke off, and the moss came back. Let us play it a little slower. Once more?',
    pages: [['Tobi', 'The star only hears it if every color comes in time. Knock hung four bells outside, in front of my window. You play. I will count. Quietly.']],
    beats: [[0.12, 'Knock', 'I sing low. You sing high.'], [0.4, 'Tobi', 'They are letting go!'], [0.72, 'You', 'They are afraid. I did not know they can be afraid.']] },
});
// From part one to part two: the last picture of the ending, and in it somebody new, who is "you" from here on. By the ending that was seen last.
const BRIDGE = {
  home: ['dawn', [['', 'Maya did not come to the wet grass alone. Behind her stands a young woman with crossed arms. "So that is Cap," she says. "You said taller."'], ['', 'That young woman is you now: the daughter of Maya. Until today, Cap was only a story that you got at bedtime.']]],
  friend: ['lantern', [['', 'Very far from those three knocks, in a field of corn, Maya waves at the sky. Next to her a young woman waves too, a little louder.'], ['', 'That young woman is you now: the daughter of Maya. You never met Cap. You only know the letter. It hangs in the kitchen.']]],
  both: ['dawn', [['', 'Maya blinks at the star, and behind her somebody runs up the stairs, too late again. "Did I miss Knock? The whole summer?"'], ['', 'That somebody is you now: the daughter of Maya. You were far away at school. You are still angry about it.']]],
};
const LATER = [['', y => away(y) ? 'Three summers go by. You learn to fly, in an old plane that smells of corn. Maya never asks why.' : 'Three summers go by. Cap teaches you to fly, in an old plane that smells of corn. "Softer," says Cap. You are not soft.'],
  ['', 'And every evening, when it gets dark, somebody takes the old lamp and climbs up to the roof.']];
const bridge = y => { const b = BRIDGE[y.old?.end] || BRIDGE[y.old?.ends?.at(-1)]; return b ? [{ do: 'tell', pages: b[1], head: 'The Quiet Star', name: 'Somebody new', place: b[0] }, { do: 'tell', pages: LATER, head: 'The Quiet Star', name: 'Three summers later', place: 'earth' }] : []; };
// Until version 36 this part had six chapters: the four on the ice were not there. What was saved then is moved to where it belongs now, once (v: 2).
// Whoever was past them starts with the first new one, and keeps every other chapter.
export const grow = s => { if (s.v || s.at === undefined) return { ...s, v: 2 }; const { 4: old, ...stars } = s.stars || {}, on = s.on?.at === 5 ? { ...s.on, at: 9 } : s.on && s.on.at < 4 ? s.on : s.at >= 5 || s.on ? { at: 4, i: 0, lost: 0, missed: 0, skipped: 0 } : null; return { ...s, v: 2, at: s.at >= 5 ? 9 : s.at, on, stars: old ? { ...stars, 8: old } : stars }; };
// A chapter of part two as a list of steps, as in story.js. at: 0 to 8, or 9 for the last one.
export function plot2(at, y) {
  const c = CHAPTERS2[at], tell = (pages, more) => ({ do: 'tell', pages, ...more }), fly = (key, more) => [tell(TRIPS[key].pages, { name: TRIPS[key].name, place: TRIPS[key].place, last: 'Fly' }), { do: 'sail', key, ...more }], tasks = { do: 'tasks', at };
  const end = c && [tell(c.after, { last: c.mail ? 'Next' : '' }), ...(c.mail ? [tell(c.mail, { head: 'A message from home', name: 'Maya', last: '' })] : []), { do: 'stars' }], begin = c && tell(c.before, { last: 'Fly' });
  if (at === 0) return [...bridge(y), begin, tasks, ...fly('sling'), ...end];
  if (at === 1) return [...fly('ice'), tell(c.before), ...fly('beam'), ...end];
  if (at === 2) return [...fly('ship'), tell(c.before), end[0], { do: 'choose', ...JAR }, ...end.slice(1)];
  if (at === 3) return [...fly('rope'), ...fly('land', y.jar ? { set: { fuel: 11 } } : {}), ...end];
  if (at === 4) return [...fly('ash'), tell(c.before), ...fly('slide'), ...end];
  if (at === 5) return [tell(c.before), ...fly('guard'), ...end];
  if (at === 6) return [...fly('moon'), tell(c.before), ...fly('crane'), ...end];
  if (at === 7) return [tell(c.before), ...fly('sneak'), ...end];
  if (at === 8) return [tell([['', 'Knock takes the lamp, and looks at you. There are words you do not know yet.'], ...(y.jar ? [['Knock', 'And we have the jar! It hums. It will call the others from far away.']] : [['Knock', 'The jar is still on my ship? A pity. Then we must fly very close.']])], { name: 'New words', last: 'Listen' }), { do: 'talk', n: 4 }, begin, tasks, ...fly('herd', y.jar ? { set: { reach: 11 } } : {}), ...end];
  if (!y.end) return [{ do: 'end', name: CHOICE2.name, place: CHOICE2.place, pages: [...CHOICE2.before, ['', CHOICE2.ask]], picks: Object.entries(ENDS2).map(([k, e]) => [k === 'table' ? 'friend' : 'play', e.pick, e.hint, { end: k }]) }];
  const e = ENDS2[y.end]; return [tell(e.before), ...(y.end === 'table' ? [...fly('far'), ...fly('tail')] : [...fly('coat'), ...fly('song')]), tell(e.after, { name: 'The end', head: 'The Quiet Star', place: e.bright, last: '' }), { do: 'stars' }];
}
// Both parts. key: where it is kept on the device.
export const BOOKS = [{ key: 'Story', title: 'The Long Night', hint: 'Part one', chapters: CHAPTERS, choice: CHOICE, ends: ENDS, plot }, { key: 'Story2', title: 'The Quiet Star', hint: 'Part two: a star stops blinking', chapters: CHAPTERS2, choice: CHOICE2, ends: ENDS2, plot: plot2, grow }];
