// The campaign, "The Long Night": what is told, how each flight goes, and in which order (plot, at the end). No screen here.
// {y4} {y7}: years lost at home in chapters 4 and 7. {age4} {age7}: how old Maya is after them.
// A line is [who, text]; nobody = the story itself. beats: [tasks done, who, text, trouble]. rate: years at home for each second of flight.
const EASY = ['knob', 'throttle', 'slider', 'switches'], MORE = [...EASY, 'plug', 'button'], ALL = [...MORE, 'wheel', 'rocks', 'seq'];
export const CHAPTERS = [
  { name: 'Wake up', place: 'lantern', kit: EASY, from: 0, goal: 12,
    before: [['', 'It is a photo of a girl, nine years old, with your eyes. On the back it says: "Come home. Maya."'],
      ['Tobi', 'My jokes are set to 60 percent, but this is not one of them. That bottle lasts an hour, and the air machine is broken.'],
      ['Tobi', 'Sit down, please. Do what the red cards say, or we stop breathing.']],
    beats: [[1, 'Tobi', 'See? Your hands remember.'], [5, 'You', 'Who else is on board?'], [7, 'Tobi', 'Nobody. I am sorry.'], [9, 'Tobi', 'Air is back. You may breathe in now.']],
    after: [['', 'It is quiet. You put the photo next to the window. Maya. You cannot remember her voice yet, but your hands are shaking.']],
    mail: [['Maya', 'Hi! I am ten today. Grandma says you are asleep and cannot hear me. I saved you some cake. It is gone now.']] },
  { name: 'The cold Sun', place: 'earth', kit: MORE, from: 2, goal: 16,
    before: [['', 'It comes back in pieces. Something was growing on the Sun. People called it the moss. It eats light.'],
      ['', 'Every summer was shorter than the last. Then it snowed in July, and the corn died.'],
      ['', 'Only one star near us never went dark. It is called Lantern. Somebody had to go and ask it why. You remember launch day.']],
    beats: [[0, 'Radio', 'You are in space. Now light the big engine.', 'shake'], [5, 'Maya', 'Is it dark up there?'], [8, 'You', 'Very dark. But I can see our house. Almost.'], [12, 'Radio', 'You are leaving Earth. Hold on!', 'shake']],
    after: [['', 'You promised her. That was four years ago. She is thirteen now.']],
    mail: [['Maya', 'I am twelve. We moved south because of the snow. I took your coat with me. It is still too big.']] },
  { name: 'The door', place: 'door', kit: [...MORE, 'wheel'], from: 4, goal: 19, breaks: true,
    before: [['', 'Behind Saturn hangs a round hole in space. Nobody knows who left it there.'],
      ['Tobi', 'Think of space as a sheet of paper. Fold it, push a pencil through. We are the pencil.'],
      ['Tobi', 'On the other side is Lantern. Probably.']],
    beats: [[1, 'Tobi', 'Parts may come off. Put them back when you need them.'], [7, 'Tobi', 'The door is pulling at us. Everything rattles!', 'shake'], [12, 'You', 'Is space supposed to bend like that?', 'glitch'], [16, 'Tobi', 'Here is the edge. Get ready to take the stick.']],
    after: [['', 'It is quiet again. There are stars everywhere, and not one of them is where it should be.']],
    mail: [['Maya', 'They say you went through the door, and that letters take long now. I am thirteen. The coat almost fits.']] },
  { name: 'One hour', place: 'sea', kit: [...MORE, 'wheel', 'rocks'], from: 7, goal: 20, breaks: true, rate: 0.25, years: [8, 20],
    before: [['', 'On the way lies a world that is all sea. An old probe landed there, with the only map of Lantern.'],
      ['Tobi', 'It circles a dark star, and heavy things slow down time. Every second down there is three months at home.'],
      ['Tobi', 'So please do not stop to look at the view.']],
    beats: [[1, 'Tobi', 'The water only reaches your knees. How nice.'], [5, 'You', 'Are those mountains?'], [8, 'Tobi', 'Those are not mountains. Those are waves!', 'fog'], [13, 'Tobi', 'I found the probe! And a very big wave found us!', 'shake']],
    after: [['Tobi', 'We were down there for less than an hour. At home, {y4} years went by. There are messages.'],
      ['Maya', y => y.y4 > 16 ? 'Hi. I am {age4}. I stopped writing for some years. I did not know what to say to a star. It is cold here. I still look up.' : 'Hi. I am {age4} now. I was angry at you for a long time. It is cold here. I still look up every night.']] },
  { name: 'Knock, knock', place: 'lantern', kit: [...EASY, 'plug', 'seq', 'wheel'], from: 10, goal: 20, breaks: true, help: true, ship: true, love: 'seq',
    before: [['', 'Lantern, at last. Warm and bright. And next to you hangs another ship. It is not one of ours.'],
      ['', 'Something knocks on your hull. Three times. You knock back, three times.'],
      ['Tobi', 'It cannot hear words. I think it talks in colors. Answer it! Blue cards are help from out there. You can skip those.']],
    beats: [[3, 'Tobi', 'That means hello. Or soup.'], [8, 'Knock', 'You. Small. Alone. Me also alone.'], [12, 'Knock', 'My sun goes dark. Your sun goes dark?'], [16, 'You', 'Yes. Mine too.']],
    after: [['', 'You name your friend Knock. It came for the same reason as you, and it has been waiting here since before you were born.'],
      ['Knock', 'Two is better than one. Two is much better.']],
    mail: [['Maya', 'I work on the big mirrors now. We catch what is left of the light and send it to the farms. Some days it is enough.']] },
  { name: 'The song of a star', place: 'close', kit: ALL, from: 13, goal: 23, breaks: true, help: true, ship: true,
    before: [['', 'Together you find the answer. Lantern flickers, very fast, in colors. It is like a song, and the moss cannot hold on to it.'],
      ['', 'If you record the song, you can play it to a sick sun. But you have to fly close. Much too close.'],
      ['Knock', 'You do hard thing. I do help. Go, go, go.']],
    beats: [[3, 'Tobi', 'It is getting warm. I am not joking.'], [8, 'Tobi', 'A flare! We are losing the lights!', 'dark'], [14, 'Knock', 'Bad heat. Good friend. Stay.'], [19, 'Tobi', 'Almost all of it. A few more notes!', 'shake']],
    after: [['', 'You have it. A song that can wake a sun. Knock gets a copy, and you both knock on the glass for a while, because there is no word for this.']],
    mail: [['Maya', 'I have a daughter. She is loud and very funny, so she is like you. I showed her which star is Lantern. She waved.']] },
  { name: 'The dark star', place: 'hole', kit: ALL, from: 16, goal: 24, breaks: true, help: true, ship: true, rate: 0.6, years: [25, 40],
    before: [['Tobi', 'The door behind us has closed. There is another way home: we fall at the dark star, and miss.'],
      ['Tobi', 'It will throw us all the way back. But time stands almost still down there. It will cost years. Many years.']],
    beats: [[3, 'Tobi', 'I am setting my jokes to zero.'], [8, 'Tobi', 'Light is bending. So are we.', 'glitch'], [13, 'Knock', 'I fly beside. Do not look down.', 'dark'], [20, 'Tobi', 'Now! Everything we have!', 'shake']],
    after: [['', 'Out. The dark star lets you go. At home, {y7} more years are gone.'],
      ['Maya', y => y.word === 'free' ? 'I am {age7}. You told me not to wait. I cried, and then I lived. I had a good life in the snow. I still look up.' : 'I am {age7}. I have gray hair, and your eyes. The snow is up to the roof. You said you are coming. I set the table.']] },
];
export const CHOICE = { name: 'One tank', place: 'hole',
  before: [['', 'Knock does not answer. Its ship was hit, and it is sliding back toward the dark star.'],
    ['Tobi', 'We have fuel for one thing. We fly home, or we turn around for Knock.'],
    ['Tobi', 'I can put the song in a small probe and send it home alone. It should get there. Should.']],
  ask: 'What do you do?' };
export const ENDS = {
  home: { pick: 'Fly home', hint: 'Bring the song yourself', name: 'The last light', place: 'sun', kit: ALL, from: 20, goal: 26, breaks: true, help: true,
    before: [['', 'The Sun is a dull red coal, wrapped in moss. You turn the ship and open the song.']],
    beats: [[3, 'Tobi', 'Playing the first colors.'], [9, 'Tobi', 'The moss is fighting back!', 'dark'], [16, 'Tobi', 'It is letting go. Keep playing!', 'shake'], [22, 'Maya', 'Is that you up there? I can see you!']],
    bright: 'dawn',
    after: [['', 'The moss slides off like snow from a roof. The Sun is so bright that you have to look away.'],
      ['', 'She is {age7} and you are not even fifty. She stands in the wet grass, looks at you, and measures with her hand.'],
      ['Maya', y => y.word === 'free' ? 'I told you I would live. And you are late. And I am taller than you.' : 'You are late. I am taller than you.'],
      ['', 'That night one small star blinks. Three times. You find a lamp, and you blink back.']] },
  friend: { pick: 'Turn back for Knock', hint: 'Send the song home alone', name: 'Three knocks', place: 'hole', kit: ALL, from: 20, goal: 26, breaks: true, help: true, ship: true,
    before: [['', 'The probe leaves with the song and a letter to Maya. It gets small very fast. You turn the ship around.'], ['Tobi', 'For the record, this is a terrible idea. I like it.']],
    beats: [[3, 'Knock', 'No! You go home! Why you come?'], [6, 'You', 'Two is better than one.'], [12, 'Tobi', 'We are too deep. Lights are going!', 'dark'], [20, 'Tobi', 'I have the hook on its hull. Pull!', 'shake']],
    bright: 'lantern',
    after: [['', 'The hook holds. Two ships climb out of the dark, tied together.'],
      ['', 'Knock will need help with its own sun. It is a long way. You find that you do not mind.'],
      ['Maya', 'Your probe came down in our field. The Sun is back! We planted corn. I read your letter to everyone. Look up tonight, I am waving.'],
      ['', 'Three knocks on the hull. You knock back, three times.']] },
  both: { pick: 'The third way', hint: 'Two ships, one path', name: 'Two lights', place: 'hole', kit: ALL, from: 20, goal: 26, breaks: true, help: true, ship: true,
    before: [['Tobi', 'Wait. The records of the old crew! They found a path around the dark star. With the fuel you gave Knock, two ships can ride it, tied together.'], ['Knock', 'Together?'], ['You', 'Together.']],
    beats: [[3, 'Tobi', 'Rope is tight. Both engines on.'], [8, 'Knock', 'I pull left. You pull right. Good!', 'shake'], [14, 'Tobi', 'It is getting dark. Trust the records.', 'dark'], [21, 'Knock', 'Light! Small light! Your sun!']],
    bright: 'dawn',
    after: [['', 'The moss slides off the Sun like snow from a roof. Two ships hang in the new light, and one of them has never seen it before.'],
      ['Maya', 'You are late. And you brought somebody.'],
      ['Knock', 'Small one is not small. Hello, hello, hello.'],
      ['', 'Knock stays for one summer. Then it takes the song home, to its own sun, with enough fuel for the way back.'],
      ['', 'Every night one star blinks three times. Maya blinks back first. She learned the words from you.']] },
};
// What the pilot decides on the way, and what comes of it. Each pick is [picture, name, what it costs, what is kept].
const CHOICES = {
  records: { name: 'The old crew', place: 'sea', pages: [['Tobi', 'The probe also holds the records of its crew. Where they flew, and what they learned. Copying them takes sixteen seconds. That is four years at home.'], ['', 'Do you take the records?']],
    picks: [['learn', 'Copy them', 'Maya waits 4 years more', { records: true }], ['play', 'Leave them', 'Every second counts', { records: false }]] },
  fuel: { name: 'Half a tank', place: 'lantern', pages: [['Knock', 'Long way home. My fuel is small. Too small, I think.'], ['Tobi', 'We could give half of our spare fuel. Then there is no Boost on the way to the dark star.'], ['', 'Do you share the fuel?']],
    picks: [['friend', 'Share it', 'Your next flight has no Boost', { fuel: true }], ['play', 'Keep it', 'We may need every drop', { fuel: false }]] },
  word: { name: 'One line', place: 'hole', pages: [['Tobi', 'Before we fall, one short message to Maya will get through. After that it will be quiet for a very long time.'], ['', 'What do you write?']],
    picks: [['home', '"I am coming"', 'She will wait for you', { word: 'coming' }], ['friend', '"Do not wait"', 'She will live her life', { word: 'free' }]] },
};
export const NEED = 12;     // stars of chapters 1 to 7 that the third ending asks for, of 21
// The flights by hand from place to place (rules in flight.js), by the chapter they lead to. after: once its pages were told, not before them.
// beats: [part of the way, who, text]. goal: what is ahead. look: colors of the planet below (low land, high land, edge of the air), of its half of the dial, and of the rocks (hue, saturation, light).
export const TRIPS = {
  dock: { kind: 'dock', name: 'Two doors', to: 'Knock', goal: 'lantern', place: 'lantern', look: { ground: ['#1d1a33', '#463f6b', '#9a8fd0'], dial: '#7468ad' }, fly: { far: 125, door: 11, spin: 0.6, room: 2.2, soft: 5, gust: 9.5 },
    pages: [['', 'Knock wants to meet you. Its door goes round and round, like everything on its ship.'], ['Tobi', 'Follow the door with the stick, come close with Boost, and touch it softly. Softly is not how we usually do things.']],
    beats: [[0.25, 'Knock', 'Slow. Slow is good.'], [0.7, 'Tobi', 'Let go of Boost before we touch it.']] },
  wave: { kind: 'wave', name: 'The wave', to: 'Space', goal: 'hole', place: 'sea', look: { ground: ['#0b3a4a', '#17708c', '#9fd8de'], dial: '#17708c' }, fly: { rows: 290, speed: 62, wave: 1.22, far: 4600 },
    pages: [['', 'The water tears the map off the probe, and it floats away over the sea. Behind you a wave stands up, and it does not stop standing up.'], ['Tobi', 'No map, no Lantern. Fly low and catch it! Low over the water Boost also fills up fast. Then get out from under the wave, and pull up to space.']],
    beats: [[0.25, 'Tobi', 'I am not looking back. You are not looking back.'], [0.5, 'You', 'How high is it?'], [0.62, 'Tobi', 'Yes. Look ahead! There is the map, on the water!']] },
  dark: { kind: 'dark', name: 'Darkness', to: 'The bridge', goal: 'lantern', place: 'lantern', look: { ground: ['#1d1a33', '#463f6b', '#9a8fd0'], dial: '#7468ad' }, fly: { air: 85 },
    pages: [['', 'You open your eyes, and it is still dark. You are floating. You do not know where you are, or your own name.'], ['', 'There is a flashlight on your wrist. The air is thin. Somewhere there must be a power switch.']],
    beats: [[0, 'You', 'Hello? Is anybody here?'], [0.3, 'Tobi', 'Good morning! You slept for four years. I am Tobi, the ship.'], [0.31, 'Tobi', 'The air is leaking out. There is a bottle in the store room, on the other side.'], [0.6, 'Tobi', 'Much better. I opened the door to the bridge. Come and sit down.'], [0.61, 'You', 'Something is floating in there.']] },
  launch: { kind: 'launch', name: 'Launch day', to: 'Space', place: 'earth', look: { ground: ['#5f7686', '#a9bcc6', '#e4f1f6'], dial: '#a9c0cc' }, fly: { speed: [46, 92], far: 3500, wide: 10, bend: 29, wind: 34, drops: [0.3, 0.6, 0.86] },
    pages: [['Radio', 'Good morning. The wind is bad today, but tomorrow will be worse. Stay inside the rings.'], ['Radio', 'When an engine is empty, the button turns red. Drop it at once, but not before.']],
    beats: [[0.06, 'Radio', 'The tower is clear. All engines burning!'], [0.17, 'Maya', 'I see you! No, now I do not. There is too much snow.'], [0.4, 'You', 'I am over the clouds. The sky is still blue up here.'], [0.52, 'Maya', 'Will you be gone long?'], [0.68, 'You', 'I will be back before you are taller than me.'], [0.93, 'Radio', 'That is it. You are in space.']] },
  tunnel: { kind: 'tunnel', name: 'Inside', to: 'New stars', goal: 'lantern', place: 'door', look: { ground: ['#1d1a33', '#463f6b', '#9a8fd0'], dial: '#5b3a8c' }, fly: { speed: 74, far: 3700, bend: 0.0055, gap: 200, hole: 8.2, tight: 6 },
    pages: [['', 'The ship slides over the edge. All the stars go out at once.'], ['Tobi', 'We are inside. Do not ask me where that is. Take the stick, and please touch nothing.']],
    beats: [[0.2, 'Maya', 'Will you be gone long?'], [0.36, 'You', 'Tobi, did you hear that? That was Maya.'], [0.6, 'Tobi', 'Somebody is knocking. Three times. But there is nobody out there.', 'knock'], [0.94, 'Tobi', 'I see stars! New ones!']] },
  lasthome: { duty: { every: 4.5, time: 7 }, name: 'Play it loud', to: 'The Sun', goal: 'sun', place: 'sun', look: { ground: ['#5f7686', '#a9bcc6', '#e4f1f6'], dial: '#a9c0cc', rock: [0.03, 0.3, 0.3] }, fly: { n: 228, speed: 84, aim: 1.61, drift: 7, far: 4550, rings: 6, spare: 3, sway: 15, guards: 5 },
    pages: [['Tobi', 'The moss is breaking, but the song has to be played from close by. You fly. And do what the console asks. Both at once.'], ['', 'You put one hand on the stick, and the other on the console.']],
    beats: [[0.3, 'Tobi', 'It hears us!'], [0.6, 'Maya', 'The sky is turning yellow. What are you doing up there?'], [0.8, 'You', 'Coming home.']] },
  lastfriend: { duty: { every: 4.5, time: 7 }, name: 'Pull', to: 'The way out', goal: 'lantern', place: 'hole', look: { ground: ['#2a120c', '#5a2c1b', '#c9744a'], dial: '#a2573a', rock: [0.04, 0.24, 0.32] }, fly: { n: 228, speed: 84, aim: 1.61, drift: 7, far: 4550, rings: 6, spare: 3, sway: 15, guards: 5 },
    pages: [['Tobi', 'The hook holds. Now pull us both out. You fly, and do what the console asks. Both at once.'], ['Knock', 'I hold on. You hold on. We hold on.']],
    beats: [[0.3, 'Knock', 'Rope is good.'], [0.6, 'Tobi', 'The dark star is letting go!'], [0.8, 'Knock', 'You are very bad at going home. Thank you.']] },
  lastboth: { duty: { every: 4, time: 6.5 }, name: 'The song of two', to: 'The Sun', goal: 'sun', place: 'sun', look: { ground: ['#5f7686', '#a9bcc6', '#e4f1f6'], dial: '#a9c0cc', rock: [0.03, 0.3, 0.3] }, fly: { n: 236, speed: 87, aim: 1.51, drift: 8, far: 4800, rings: 6, spare: 3, sway: 16, guards: 6 },
    pages: [['Tobi', 'Two ships, one song, in two voices. You fly, and do what the console asks. Both at once.'], ['Knock', 'I sing low. You sing high.']],
    beats: [[0.3, 'Knock', 'La, la, la. Is this good?'], [0.6, 'Tobi', 'It is terrible. It works!'], [0.8, 'Maya', 'There are two of you!']] },
  both: { name: 'The narrow path', to: 'The path', goal: 'hole', after: true, look: { ground: ['#2a120c', '#5a2c1b', '#c9744a'], dial: '#a2573a', rock: [0.04, 0.24, 0.32] }, fly: { n: 232, speed: 88, aim: 1.47, drift: 8, far: 4700, rings: 7, spare: 3, sway: 16, guards: 6 },
    pages: [['Tobi', 'The old crew marked it with rings. It is narrow, and the stones know it too.']],
    beats: [[0.3, 'Knock', 'Rope is long. Rope is good.'], [0.55, 'You', 'Stay close.'], [0.78, 'Tobi', 'I can see the path!']] },
  2: { name: 'Rings of ice', to: 'The door', goal: 'door', look: { ground: ['#4a3517', '#8a6a35', '#d9b877'], dial: '#b98f4c', rock: [0.1, 0.03, 0.6] }, fly: { n: 216, speed: 82, aim: 1.75, drift: 6, far: 4200, rings: 6, spare: 3, sway: 12, guards: 5 },
    pages: [['', 'The next memory is Saturn. Its rings are ice and stone, and the way to the door goes right through them.'], ['Tobi', 'Take the stick, please. I marked the safe way with white rings. There are three more than we need. Miss a fourth, and we are lost.']],
    beats: [[0.3, 'Tobi', 'That one was as big as a house. I measured.'], [0.6, 'You', 'Is there a quieter road?'], [0.82, 'Tobi', 'There it is. A hole with nothing around it.']] },
  3: { name: 'The broken moon', to: 'The sea world', goal: 'sea', from: 'door', fly: { n: 220, speed: 83, aim: 1.68, drift: 6, far: 4300, rings: 6, spare: 3, sway: 13, guards: 5 },
    pages: [['', 'On this side of the door, something broke a moon into a million pieces. They are still flying.'], ['Tobi', 'The sea world is behind them. I would go around, but we have no fuel for around.']],
    beats: [[0.3, 'Tobi', 'Do not count them. I did. It does not help.'], [0.55, 'You', 'What breaks a moon?'], [0.75, 'Tobi', 'Something very heavy. Let us not meet it.']] },
  4: { name: 'Coal belt', to: 'Lantern', goal: 'lantern', from: 'sea', look: { ground: ['#1d1a33', '#463f6b', '#9a8fd0'], dial: '#7468ad', rock: [0.07, 0.1, 0.2] }, fly: { n: 224, speed: 84, aim: 1.64, drift: 7, far: 4450, rings: 6, spare: 3, sway: 14, guards: 5 },
    pages: [['', 'Between the sea world and Lantern lies a belt of old stones. Nobody ever flew through it.'], ['Tobi', 'The map shows a way. The map is also very old.']],
    beats: [[0.3, 'You', 'Talk to me, Tobi.'], [0.5, 'Tobi', 'Fine. What do you call a stone that hits the ship? My fault.'], [0.78, 'Tobi', 'Do you see that light? That is Lantern.']] },
  6: { name: 'Falling', to: 'The dark star', goal: 'hole', after: true, look: { ground: ['#2a120c', '#5a2c1b', '#c9744a'], dial: '#a2573a', rock: [0.04, 0.24, 0.32] }, fly: { n: 228, speed: 86, aim: 1.57, drift: 7, far: 4600, rings: 7, spare: 3, sway: 15, guards: 5 },
    pages: [['', 'Two ships leave Lantern, side by side. The closer you come, the faster the stones fly. Something pulls them.'], ['Knock', 'I fly behind. You make hole in stones. Good plan.']],
    beats: [[0.3, 'Knock', 'Big stone! Big stone! Ah. You saw.'], [0.55, 'You', 'Still there, Knock?'], [0.72, 'Knock', 'Always there.']] },
  home: { name: 'Almost home', to: 'The Sun', goal: 'sun', from: 'hole', look: { ground: ['#5f7686', '#a9bcc6', '#e4f1f6'], dial: '#a9c0cc', rock: [0.06, 0.16, 0.38] }, fly: { n: 232, speed: 88, aim: 1.47, drift: 8, far: 4700, rings: 7, spare: 3, sway: 16, guards: 6 },
    pages: [['Knock', 'Go. Small one waits for you. Go, go, go.'], ['', 'The ship falls home. Below you lies the Earth, white with snow. Only stones are left between you and the Sun.'], ['Tobi', 'The song is safe. Please keep it that way.']],
    beats: [[0.3, 'Tobi', 'It used to be blue down there.'], [0.55, 'You', 'I know. Keep flying.'], [0.75, 'Tobi', 'There is the Sun. It looks tired.']] },
  friend: { name: 'Against the stream', to: 'Knock', goal: 'hole', after: true, look: { ground: ['#2a120c', '#5a2c1b', '#c9744a'], dial: '#a2573a', rock: [0.04, 0.24, 0.32] }, fly: { n: 232, speed: 88, aim: 1.47, drift: 8, far: 4700, rings: 7, spare: 3, sway: 16, guards: 6 },
    pages: [['Tobi', 'Everything here falls toward the dark star. Pieces of its ship are falling too. Stay out of their way.']],
    beats: [[0.3, 'You', 'Knock! Can you hear me?'], [0.55, 'Tobi', 'Three knocks. Very quiet. Straight ahead.'], [0.78, 'You', 'Hold on!']] },
};
// A failed try makes the next one a little easier.
export function eased(t, tries) {
  const k = 0.86 ** tries, f = t.fly; if (t.kind === 'dock') return { ...f, spin: f.spin * k, room: f.room / k, soft: f.soft / k ** 0.5, gust: f.gust * k };
  if (t.kind === 'wave') return { ...f, rows: f.rows / k, wave: 1 + (f.wave - 1) * k, far: f.far * 0.94 ** tries };
  if (t.kind === 'dark') return { ...f, air: f.air / k ** 1.5 };
  if (t.kind === 'launch') return { ...f, wide: f.wide / k ** 0.7, bend: f.bend * k, wind: f.wind * k };
  if (t.kind === 'tunnel') return { ...f, speed: f.speed * k ** 0.5, bend: f.bend * k, gap: f.gap / k ** 0.5, hole: f.hole / k ** 0.7, tight: f.tight * k };
  if (['sling', 'beam', 'rope', 'land', 'tail', 'song', 'slide', 'guard', 'crane', 'sneak'].includes(t.kind)) return again(f, tries)[t.kind];
  if (t.kind === 'herd') return { ...f, speed: f.speed * k ** 0.3, reach: f.reach / k ** 0.4, spare: f.spare + (tries > 1 ? 1 : 0), shy: f.shy * k ** 0.7, hold: f.hold * k ** 0.4 };
  const rings = Math.max(4, f.rings - tries);   // shorter by one ring, with the same way between them
  return { ...f, n: Math.round(f.n * k), aim: f.aim / k ** 1.5, drift: f.drift * k, far: f.far * (rings + f.spare + 1) / (f.rings + f.spare + 1), rings };
}
// The parts of the second story get easier only slowly.
const again = (f, tries) => { const k = 0.92 ** tries; return { sling: { ...f, throws: f.throws + tries, show: f.show + tries * 0.2, room: f.room + tries * 0.06, quick: f.quick / k }, beam: { ...f, help: f.help / (1 + tries), spare: f.spare + tries }, rope: { ...f, gap: f.gap * k ** 0.5, pull: f.pull * k ** 0.5, far: f.far * k, grip: f.grip / k, calm: f.calm + tries * 0.15 },
  land: { ...f, wind: f.wind * k, every: f.every / k ** 0.6, soft: f.soft / k, fuel: f.fuel / k }, tail: { ...f, need: f.need - tries * 4, speed: f.speed * k ** 0.6, rocks: f.rocks / k }, song: { ...f, beat: f.beat / k ** 0.8, room: f.room / k, cost: f.cost * k ** 1.5 },
  slide: { ...f, speed: f.speed * k ** 0.6, far: f.far * k ** 0.6, gap: f.gap * k, every: f.every / k, more: f.more * k }, guard: { ...f, fall: f.fall / k ** 0.8, every: f.every / k ** 0.8, weave: f.weave * k, cool: f.cool / k ** 0.5 }, crane: { ...f, room: f.room / k, wind: f.wind * k, sway: f.sway * k, time: f.time / k }, sneak: { ...f, wide: f.wide * k, quick: f.quick * k ** 0.6, sharp: f.sharp / k, ears: f.ears * k } }; };
export const STEPS_FOR_TESTS = TRIPS;

// A chapter as a list of steps. y: what is kept of the story so far (see saga in main.js). at: 0 to 6, or 7 for the last one, which begins with the great choice.
// tell: pages. sail: a flight by hand. tasks: the console. talk: words with Knock. choose: a choice to keep. stars: how the chapter went.
const missing = y => [!y.records && 'the records of the old crew', !y.fuel && 'fuel for Knock', y.sum < NEED && `${NEED} stars before the last chapter`].filter(Boolean);
export function plot(at, y) {
  const c = CHAPTERS[at], tell = (pages, more) => ({ do: 'tell', pages, ...more }), fly = (key, place) => [tell(TRIPS[key].pages, { name: TRIPS[key].name, place: TRIPS[key].place ?? TRIPS[key].from ?? place, last: 'Fly' }), { do: 'sail', key }], pick = k => ({ do: 'choose', ...CHOICES[k] });
  const tasks = { do: 'tasks', at }, end = c && [tell(c.after, { last: c.mail ? 'Next' : '' }), ...(c.mail ? [tell(c.mail, { head: 'A message from home', name: 'Maya', last: '' })] : []), { do: 'stars' }];
  if (at === 0) return [...fly('dark'), tell(c.before, { last: 'Fly' }), tasks, ...end];
  if (at === 1) return [tell(c.before), ...fly('launch'), tasks, ...end];
  if (at === 2) return [...fly(2), tell(c.before, { last: 'Fly' }), tasks, ...fly('tunnel'), ...end];
  if (at === 3) return [...fly(3), tell(c.before, { last: 'Fly' }), tasks, pick('records'), ...fly('wave'), ...end];
  if (at === 4) return [...fly(4), tell(c.before, { last: 'Fly' }), tasks, ...fly('dock'), ...end];
  if (at === 5) return [tell([['', 'There is a wall of glass between you now. Knock taps a color on it, and waits.'], ['Tobi', 'I can guess what it means. But I think it wants to teach you, not me.']], { name: 'Words', last: 'Listen' }), { do: 'talk', n: 1 }, tell(c.before, { last: 'Fly' }), tasks, ...end.slice(0, 1), pick('fuel'), ...end.slice(1)];
  if (at === 6) return [tell(c.before), pick('word'), tell([['', 'Where you are going, radios will not work. Colors will.'], ['Knock', 'Again! More words!']], { name: 'More words', place: 'lantern', last: 'Listen' }), { do: 'talk', n: 2 }, ...fly(6, 'lantern'), tasks, ...end];
  const third = !missing(y).length; if (!y.end) return [{ do: 'end', name: CHOICE.name, place: CHOICE.place, pages: [...CHOICE.before, ['', CHOICE.ask]], picks: Object.entries(ENDS).filter(([k]) => k !== 'both' || third).map(([k, e]) => [k === 'both' ? 'both' : k, e.pick, e.hint, { end: k }]) }];
  const e = ENDS[y.end], begin = y.end === 'home' ? [...fly('home'), tell(e.before, { last: 'Fly' })] : [tell(e.before), ...fly(y.end, 'hole')], quiet = y.end === 'friend' ? [tell([['', 'Its ship is dark. The radio is dead. One small light blinks in the window.']], { name: 'One small light', last: 'Listen' }), { do: 'talk', n: 3 }] : [];
  const more = y.ends?.includes('both') || y.end === 'both' ? [] : [['', third ? 'There is one more ending. You already have everything for it. Look closely at the last choice.' : `There is one more ending, for those who bring ${missing(y).join(', and ')}.`]];
  return [...begin, ...quiet, tasks, ...fly('last' + y.end), tell([...e.after, ...more], { name: 'The end', head: 'The Long Night', place: e.bright, last: '' }), { do: 'stars' }];
}
export const fill = (s, y) => (typeof s === 'function' ? s(y) : s).replace(/\{(\w+)\}/g, (_, k) => ({ y4: y.y4, y7: y.y7, age4: 13 + y.y4, age7: 13 + y.y4 + y.y7, y2: y.y2, age2: 16 + (y.old?.y4 ?? 12) + (y.old?.y7 ?? 30) + y.y2 })[k]);
