import { EXTRA_EASTER_EGGS_PART1 } from './extraEasterEggsPart1.js';
import { EXTRA_EASTER_EGGS_PART2 } from './extraEasterEggsPart2.js';

// =========================================================
// SECRET EASTER EGG ANSWERS (Hidden from TAB hints & spoilers!)
// Easy to customize: add a prompt id and list of cheeky answers!
// =========================================================

const BASE_EASTER_EGGS = {
  // --- GENERAL PROMPTS ---
  'gen-things-cold': [
    {
      label: 'Me',
      aliases: ['ako', 'myself', 'i am'],
      altitude: 30000,
      quip: 'Ice cold. Stay frosty, legend.',
    },
    {
      label: 'My Ex',
      aliases: ['ex', 'my exs heart', 'ex heart', 'her replies', 'his replies', 'their replies', 'crush'],
      altitude: 31500,
      quip: 'Emotionally sub-zero. Who hurt you?!',
    },
    {
      label: 'Seenzone',
      aliases: ['seen', 'left on read', 'ghosted'],
      altitude: 29500,
      quip: 'Left on read at -273°C.',
    },
  ],
  'things-people-lose': [
    {
      label: 'My Mind',
      aliases: ['mind', 'sanity', 'my sanity', 'brain'],
      altitude: 30000,
      quip: 'Lost it 3 rounds ago — still flying!',
    },
    {
      label: 'Motivation',
      aliases: ['hope', 'my will to live', 'will to live', 'sleep', 'dignity'],
      altitude: 31000,
      quip: 'Check under the bed, maybe it’s hiding there.',
    },
    {
      label: 'Arguments',
      aliases: ['an argument', 'the argument'],
      altitude: 29000,
      quip: 'Lost the argument, won the altitude!',
    },
  ],
  'things-with-holes': [
    {
      label: 'Plot',
      aliases: ['plot hole', 'plot holes', 'my story', 'the plot'],
      altitude: 30500,
      quip: 'CinemaSins just dinged +30.5 km!',
    },
    {
      label: 'My Wallet',
      aliases: ['wallet', 'my pocket', 'pocket', 'my budget', 'budget'],
      altitude: 31000,
      quip: 'Payday really can’t come soon enough.',
    },
    {
      label: 'My Excuses',
      aliases: ['excuses', 'my heart', 'heart'],
      altitude: 29500,
      quip: 'Full of holes, yet somehow launches you to space!',
    },
  ],
  'things-in-fridge': [
    {
      label: 'Nothing',
      aliases: ['air', 'emptiness', 'empty'],
      altitude: 30000,
      quip: 'Opens fridge 5 times expecting new food to spawn.',
    },
    {
      label: 'Light',
      aliases: ['lightbulb', 'light bulb'],
      altitude: 29500,
      quip: 'Does it really turn off when you close the door?',
    },
    {
      label: 'My Dreams',
      aliases: ['dreams', 'hopes and dreams'],
      altitude: 31000,
      quip: 'Chilling nicely right next to Tuesday’s leftovers.',
    },
  ],
  'gen-things-round': [
    {
      label: 'Me',
      aliases: ['ako', 'myself', 'my face', 'my belly', 'belly', 'tummy'],
      altitude: 30000,
      quip: 'Round is a peak aerodynamic shape!',
    },
    {
      label: 'Zero',
      aliases: ['0', 'my grades', 'my bank account'],
      altitude: 31000,
      quip: 'Technically round... and painfully relatable.',
    },
    {
      label: 'Karma',
      aliases: [],
      altitude: 29500,
      quip: 'What goes around comes around — straight up!',
    },
  ],
  'gen-things-yellow': [
    {
      label: 'Pee',
      aliases: ['urine', 'ihi'],
      altitude: 29500,
      quip: 'Drink more water, bestie!',
    },
    {
      label: 'My Teeth',
      aliases: ['teeth'],
      altitude: 29000,
      quip: 'Bold confession. Take this altitude and brush!',
    },
    {
      label: 'Coldplay',
      aliases: ['stars'],
      altitude: 31000,
      quip: 'Look at the stars, look how they shine for you!',
    },
  ],
  'superpowers': [
    {
      label: 'Being Rich',
      aliases: ['money', 'rich', 'wealth', 'batman'],
      altitude: 30500,
      quip: 'Worked pretty well for Batman and Iron Man!',
    },
    {
      label: 'Common Sense',
      aliases: ['sleeping on time', 'good sleep', 'sleep'],
      altitude: 31500,
      quip: 'Statistically the rarest superpower on Earth.',
    },
  ],
  'movie-villains': [
    {
      label: 'Me',
      aliases: ['myself', 'ako', 'my alarm', 'alarm clock', 'monday'],
      altitude: 30000,
      quip: 'You either die a hero, or snooze 5 alarms.',
    },
    {
      label: 'Taxes',
      aliases: ['bills', 'capitalism', 'adulting'],
      altitude: 31500,
      quip: 'The undefeated final boss of adulthood.',
    },
  ],
  'phobias': [
    {
      label: 'Adulting',
      aliases: ['responsibilities', 'bills', 'work', 'monday', 'deadlines'],
      altitude: 31000,
      quip: '100% medically valid modern phobia.',
    },
    {
      label: 'Commitment',
      aliases: ['love', 'feelings', 'rejection'],
      altitude: 30000,
      quip: 'Running away from feelings straight into orbit!',
    },
    {
      label: 'Math',
      aliases: ['exams', 'quiz', 'recitation'],
      altitude: 29500,
      quip: 'Instant cold sweat when the teacher picks a name.',
    },
  ],
  'gen-careers': [
    {
      label: 'Procrastinator',
      aliases: ['tambay', 'unemployed', 'professional sleeper', 'rich kid'],
      altitude: 30000,
      quip: 'Full-time certified specialist. Respect.',
    },
  ],
  'gen-pocket-bag': [
    {
      label: 'Nothing',
      aliases: ['air', 'empty', 'dust', 'lint', 'broke'],
      altitude: 30000,
      quip: 'Broke mode activated — enjoy this free altitude!',
    },
    {
      label: 'Hopes and Dreams',
      aliases: ['dreams', 'my dreams'],
      altitude: 31000,
      quip: 'Lightweight and always in your pocket.',
    },
  ],
  'gen-airport': [
    {
      label: 'Running',
      aliases: ['crying', 'sleeping', 'sprint', 'panicking'],
      altitude: 30000,
      quip: 'Sprinting to Gate 42B builds character!',
    },
    {
      label: 'Overpriced Water',
      aliases: ['expensive food', 'overpriced coffee'],
      altitude: 31000,
      quip: 'Nothing humbles you like an airport snack bill.',
    },
  ],
  'things-in-space': [
    {
      label: 'My Kite',
      aliases: ['kite', 'saranggola', 'apex'],
      altitude: 33333,
      quip: 'Fourth wall broken! Your saranggola reached deep space!',
    },
    {
      label: 'Aliens',
      aliases: ['ufo', 'my brain', 'elon musk'],
      altitude: 30000,
      quip: 'Spaced out — literally!',
    },
  ],
  'gen-wild-mammals': [
    {
      label: 'Me',
      aliases: ['human', 'humans', 'myself', 'my friend', 'my bro'],
      altitude: 30000,
      quip: 'Technically a mammal... and definitely wild!',
    },
  ],
  'gen-world-beverages': [
    {
      label: 'My Tears',
      aliases: ['tears', 'luha'],
      altitude: 30500,
      quip: 'Salty, organic, and worth +30.5 km.',
    },
  ],
  'gen-academics': [
    {
      label: 'Napping',
      aliases: ['sleep', 'procrastination', 'lunch', 'recess'],
      altitude: 30000,
      quip: 'Summa Cum Laude in Napping 101!',
    },
  ],
  'pizza-toppings': [
    {
      label: 'Banana Ketchup',
      aliases: ['ketchup', 'catsup'],
      altitude: 30500,
      quip: 'Peak Filipino pizza energy detected!',
    },
    {
      label: 'More Pizza',
      aliases: ['pizza', 'nothing', 'none'],
      altitude: 29500,
      quip: 'Pure culinary chaos. We respect it.',
    },
  ],
  'video-games': [
    {
      label: 'Apex',
      aliases: ['this game', 'apex trivia'],
      altitude: 33333,
      quip: 'Meta Easter egg unlocked! Thanks for playing APEX!',
    },
  ],
  'gen-movies-alltime': [
    {
      label: 'My Life',
      aliases: ['my love life', 'shrek'],
      altitude: 30000,
      quip: 'Oscar-worthy comedy/tragedy right there.',
    },
  ],

  // --- PH CATEGORY PROMPTS ---
  'ph-excuses': [
    {
      label: 'Tinamad',
      aliases: ['katamaran', 'lazy', 'ayoko lang', 'tamad'],
      altitude: 31000,
      quip: 'Brutal honesty! The rarest excuse in the Philippines.',
    },
    {
      label: 'Filipino Time',
      aliases: ['pinoy time'],
      altitude: 30000,
      quip: 'Not late — just culturally synchronized.',
    },
  ],
  'ph-sari-sari': [
    {
      label: 'Utang',
      aliases: ['lista', 'palista', 'pautang'],
      altitude: 31500,
      quip: '“Pabili po... palista muna!” Legendary Pinoy staple.',
    },
    {
      label: 'Chismis',
      aliases: ['tsismis', 'marites'],
      altitude: 30500,
      quip: 'Complimentary with every sari-sari purchase!',
    },
  ],
  'ph-handaan': [
    {
      label: 'Tita',
      aliases: ['titas', 'chismosa', 'tumaba ka'],
      altitude: 31000,
      quip: '“Uy tumaba ka, may jowa ka na?” Instant +31 km!',
    },
    {
      label: 'Gatecrasher',
      aliases: ['uninvited', 'sino may birthday'],
      altitude: 30000,
      quip: 'Wait... kaninong birthday nga pala ’to?',
    },
  ],
  'ph-teleserye': [
    {
      label: 'Commercial',
      aliases: ['ads', 'patalastas'],
      altitude: 31000,
      quip: '5 minutes of drama, 25 minutes of commercials!',
    },
    {
      label: 'Cardo Dalisay',
      aliases: ['cardo', 'immortal'],
      altitude: 31500,
      quip: 'Unbreakable primetime plot armor unlocked!',
    },
  ],
  'ph-tagalog-love': [
    {
      label: 'Walang Tayo',
      aliases: ['me', 'ako', 'tayo', 'ikaw'],
      altitude: 31000,
      quip: 'Walang tayo... pero at least may +31 km ka!',
    },
    {
      label: 'Ghosting',
      aliases: ['seen', 'seenzone', 'friendzone', 'red flag'],
      altitude: 30500,
      quip: 'Aray ko po — maximum emotional damage boost!',
    },
  ],
  'ph-school-memories': [
    {
      label: 'Crush',
      aliases: ['my crush'],
      altitude: 30500,
      quip: 'The real reason you had 100% attendance!',
    },
    {
      label: 'Tulog',
      aliases: ['sleep', 'antok', 'nap'],
      altitude: 30000,
      quip: 'Nothing beats a 1 PM electric-fan classroom nap.',
    },
  ],
  'ph-school-subjects': [
    {
      label: 'Recess',
      aliases: ['lunch', 'vacant', 'uwian', 'dismissal'],
      altitude: 31000,
      quip: 'Top of the honor roll in Recess & Uwian 101!',
    },
  ],
  'ph-jollibee-menu': [
    {
      label: 'Unli Gravy',
      aliases: ['gravy', 'sabaw', 'gravy soup'],
      altitude: 31500,
      quip: 'Certified gravy-as-sabaw connoisseur!',
    },
    {
      label: 'Jollibee',
      aliases: ['the bee', 'mascot'],
      altitude: 29500,
      quip: 'Bida ang saya — and your altitude!',
    },
  ],
  'ph-household': [
    {
      label: 'WiFi Router',
      aliases: ['wifi', 'router', 'internet'],
      altitude: 30500,
      quip: 'The true beating heart of every Pinoy household.',
    },
    {
      label: 'Ipis',
      aliases: ['flying ipis', 'butiki', 'cockroach'],
      altitude: 31000,
      quip: 'Everybody’s gangsta until the ipis starts flying!',
    },
  ],
  'ph-pulutan': [
    {
      label: 'Chismis',
      aliases: ['chika', 'tsismis', 'drama', 'ex'],
      altitude: 31500,
      quip: 'The most flavorful pulutan at 1 AM!',
    },
  ],
  'ph-mall-culture': [
    {
      label: 'Aircon',
      aliases: ['free aircon', 'palamig', 'window shopping'],
      altitude: 31000,
      quip: 'Peak Filipino summer survival strategy!',
    },
  ],
  'ph-merienda': [
    {
      label: 'Tulog',
      aliases: ['sleep', 'siesta'],
      altitude: 30500,
      quip: 'Classic Pinoy 3 PM merienda: siesta!',
    },
  ],
  'ph-values-traits': [
    {
      label: 'Chismis',
      aliases: ['marites', 'sana all'],
      altitude: 30500,
      quip: 'Unofficial national pastime unlocked!',
    },
  ],
  'ph-viral-internet': [
    {
      label: 'Me',
      aliases: ['ako', 'myself'],
      altitude: 30000,
      quip: 'Manifesting your viral arc right now!',
    },
  ],
  'ph-jeepney-culture': [
    {
      label: 'Nakatulog',
      aliases: ['tulog', 'sleeping', 'lampas'],
      altitude: 30500,
      quip: 'Woke up 4km past your stop — extra altitude though!',
    },
  ],
  'ph-nanay-lines': [
    {
      label: 'Wait Lang',
      aliases: ['mamaya na', 'sandali lang'],
      altitude: 31000,
      quip: 'Brave... yet extremely dangerous reply to Nanay!',
    },
  ],
  // --- SCIENCE EASTER EGGS ---
  'ph-sci-agencies': [
    {
      label: 'Walang Pasok',
      aliases: ['no classes', 'suspension', 'signal no 3'],
      altitude: 31500,
      quip: 'Every student refreshing PAGASA at 5:00 AM!',
    },
  ],
  'gen-sci-biology': [
    {
      label: 'Powerhouse of the Cell',
      aliases: ['mitochondria is the powerhouse of the cell', 'powerhouse'],
      altitude: 31000,
      quip: 'The one high school biology sentence nobody ever forgets!',
    },
  ],
  'gen-sci-units': [
    {
      label: 'Banana for Scale',
      aliases: ['banana', 'football field', 'football fields'],
      altitude: 31500,
      quip: 'The internet’s official international unit of measurement!',
    },
  ],
  'gen-sci-physics': [
    {
      label: 'Murphy’s Law',
      aliases: ['murphys law', 'anime physics'],
      altitude: 30500,
      quip: 'Anything that can go wrong... just launched you +30.5 km!',
    },
  ],
  'gen-sci-geology': [
    {
      label: 'The Rock',
      aliases: ['dwayne johnson', 'dwayne the rock johnson'],
      altitude: 31000,
      quip: 'Can you smell what geology is cooking?!',
    },
  ],
  // --- COLOR EASTER EGGS ---
  'gen-color-blue': [
    {
      label: 'Blue Screen of Death',
      aliases: ['bsod', 'blue screen', 'windows crash'],
      altitude: 31500,
      quip: 'Your PC ran into a problem... and launched +31.5 km!',
    },
    {
      label: 'My Mood',
      aliases: ['me', 'monday', 'feeling blue', 'sadness'],
      altitude: 30000,
      quip: 'Feeling blue? Hope this +30 km cheers you up!',
    },
  ],
  'gen-color-red': [
    {
      label: 'Red Flag',
      aliases: ['my ex', 'red flags', 'him', 'her'],
      altitude: 31500,
      quip: 'Huge red flag... and yet we still chased it to space!',
    },
    {
      label: 'My Grades',
      aliases: ['failed grade', 'f', 'singko', '5.0'],
      altitude: 30500,
      quip: 'Ouch — crimson red on the report card!',
    },
  ],
  'gen-color-black': [
    {
      label: 'My Soul',
      aliases: ['my humor', 'dark humor', 'my future'],
      altitude: 31000,
      quip: 'Edgy. Certified dark-mode enjoyer.',
    },
    {
      label: 'Dark Mode',
      aliases: ['brownout', 'blackout'],
      altitude: 30000,
      quip: 'The only correct IDE & game theme!',
    },
  ],
  'gen-color-white': [
    {
      label: 'White Flag',
      aliases: ['surrender', 'giving up', 'i give up'],
      altitude: 30500,
      quip: 'Waving the white flag somehow won you +30.5 km!',
    },
    {
      label: 'Light Mode',
      aliases: ['flashbang', 'discord light mode'],
      altitude: 31500,
      quip: 'MY EYES!! Flashbanged straight into orbit!',
    },
  ],
};

function expandTuple([label, aliases = [], altitude = 30500, quip = 'Secret out-of-the-box answer unlocked!']) {
  return { label, aliases, altitude, quip };
}

const MERGED_EASTER_EGGS = {};
for (const [id, list] of Object.entries(BASE_EASTER_EGGS)) {
  MERGED_EASTER_EGGS[id] = [...list];
}

for (const pack of [EXTRA_EASTER_EGGS_PART1, EXTRA_EASTER_EGGS_PART2]) {
  for (const [id, tuples] of Object.entries(pack)) {
    const existing = MERGED_EASTER_EGGS[id] || [];
    MERGED_EASTER_EGGS[id] = [...existing, ...tuples.map(expandTuple)];
  }
}

export const PROMPT_EASTER_EGGS = MERGED_EASTER_EGGS;
