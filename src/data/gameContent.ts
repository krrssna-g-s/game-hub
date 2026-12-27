import type { AgeGroup, ThemeId, TreasureClue } from '../types';

export const WORD_RUSH_ROUNDS = [
  {
    letters: ['P', 'A', 'R', 'T', 'Y', 'S', 'M', 'O', 'E'],
    themeHint: 'Celebration & Snacks (PARTY, ROAST, TEAM, STAR, MORE...)'
  },
  {
    letters: ['W', 'I', 'N', 'T', 'E', 'R', 'S', 'O', 'A'],
    themeHint: 'Winter & Holiday Cheer (WINTER, SNOW, STAR, TONE, RAIN...)'
  },
  {
    letters: ['F', 'A', 'M', 'I', 'L', 'Y', 'S', 'O', 'N'],
    themeHint: 'Family Favorites (FAMILY, LION, FILM, SOIL, NAIL...)'
  }
];

export function generateTreasureHuntPlan(
  venue: 'home' | 'apartment' | 'backyard' | 'hall',
  themeId: ThemeId,
  ageGroups: AgeGroup[]
): { title: string; clues: TreasureClue[] } {
  const hasKids = ageGroups.includes('kids') || ageGroups.includes('little');
  const themeTitles: Record<ThemeId, string> = {
    studio: 'Living-Room Treasure Hunt',
    alabaster: 'Grand Family Treasure Hunt',
    new_year: 'Midnight Countdown Treasure Hunt',
    diwali: 'Golden Lantern Scavenger Hunt',
    christmas: "Santa's Secret Workshop Hunt",
    halloween: 'Pumpkin Carnival Clue Trail',
    valentine: "Cupid's Hidden Hearts Hunt",
    thanksgiving: 'Autumn Harvest Golden Pie Hunt'
  };

  const venueSpots: Record<
    typeof venue,
    { spot: string; rhyme: string; emoji: string; kids: string; code: string }[]
  > = {
    home: [
      {
        spot: 'Inside or on top of the Microwave',
        rhyme: 'I spin your popcorn round and round, with a loud BEEP when snacks are found!',
        emoji: '🍿 + 🔄 + 🔊',
        kids: 'Look in the kitchen box that heats up popcorn!',
        code: '314'
      },
      {
        spot: 'Behind a Living-Room Sofa Cushion',
        rhyme: 'Where remotes vanish and families cheer, lift the softest seat right here!',
        emoji: '🛋️ + 📺 + 🔍',
        kids: 'Check under the big couch pillows!',
        code: '729'
      },
      {
        spot: 'By the Front Door Shoe Rack',
        rhyme: 'Pairs line up before you roam—check where sneakers rest at home!',
        emoji: '👟 + 🚪 + 🏠',
        kids: 'Look where everyone puts their shoes!',
        code: '508'
      },
      {
        spot: 'Inside the Refrigerator Door',
        rhyme: 'Open me wide for a chilly breeze—I guard the milk, sweets, and cheese!',
        emoji: '❄️ + 🥛 + 🧀',
        kids: 'Open the cold kitchen door!',
        code: '942'
      },
      {
        spot: 'Next to the Main Bookshelf or Mirror',
        rhyme: 'I hold a hundred tales (or show your grin)—peek beside me to win!',
        emoji: '📚 + 🪞 + 🏆',
        kids: 'Check near the books or hallway mirror!',
        code: '881'
      }
    ],
    apartment: [
      {
        spot: 'Behind the Entryway Coat Hooks',
        rhyme: 'Jackets wait for chilly air—peek behind the hangers there!',
        emoji: '🧥 + 🚪 + ✨',
        kids: 'Look where coats and jackets hang!',
        code: '215'
      },
      {
        spot: 'Under the Dining Table',
        rhyme: 'Feasts are served upon my top, peek underneath before you stop!',
        emoji: '🍽️ + ⬇️ + 🎉',
        kids: 'Look underneath the dinner table!',
        code: '640'
      },
      {
        spot: 'Beside the Coffee Maker / Kettle',
        rhyme: 'Tea and coffee wake the day—look where warm mugs stay!',
        emoji: '☕ + 🫖 + 🔥',
        kids: 'Look near the tea kettle or coffee machine!',
        code: '387'
      },
      {
        spot: 'Next to the TV Stand / Remote Basket',
        rhyme: 'Right below the glowing screen, the final golden clue is seen!',
        emoji: '📺 + 🎮 + 🏆',
        kids: 'Look right near the TV!',
        code: '999'
      }
    ],
    backyard: [
      {
        spot: 'Under a Patio Chair',
        rhyme: 'Sit outside beneath the sky—check beneath where cushions lie!',
        emoji: '🪑 + 🌤️ + 🔍',
        kids: 'Look under an outdoor chair!',
        code: '412'
      },
      {
        spot: 'Near a Potted Plant or Garden Tree',
        rhyme: 'Leaves and roots grow toward the sun—check the greenest pot for Clue #2!',
        emoji: '🪴 + 🌿 + ☀️',
        kids: 'Check beside a flower pot or tree!',
        code: '635'
      },
      {
        spot: 'By the Backyard Gate or Fence Post',
        rhyme: 'I open wide to let friends in—check my latch to help you win!',
        emoji: '🚪 + 🪵 + 🔑',
        kids: 'Look near the garden gate!',
        code: '774'
      },
      {
        spot: 'Inside the Outdoor Cooler / Picnic Basket',
        rhyme: 'Cold drinks wait for party cheers—open the lid, the prize is near!',
        emoji: '🧊 + 🥤 + 🏆',
        kids: 'Look inside the picnic cooler!',
        code: '905'
      }
    ],
    hall: [
      {
        spot: 'Near the Welcome / Sign-In Table',
        rhyme: 'Every guest stops here first—check near the welcome sign!',
        emoji: '👋 + 📋 + ✨',
        kids: 'Look at the front welcome table!',
        code: '128'
      },
      {
        spot: 'By the Dessert / Snack Station',
        rhyme: 'Follow your nose to something sweet—your next clue hides near the treats!',
        emoji: '🍰 + 🥨 + 🔍',
        kids: 'Check near the snacks and sweets!',
        code: '456'
      },
      {
        spot: 'Beside the Speaker or Music Table',
        rhyme: 'Beats and songs fill up the room—look right beside the boom!',
        emoji: '🎵 + 🔊 + 💃',
        kids: 'Look next to the music speaker!',
        code: '719'
      },
      {
        spot: 'Under the Host Podium / Stage Edge',
        rhyme: 'Where champions take their final bow, claim your golden code right now!',
        emoji: '🎤 + 🏆 + 🎆',
        kids: 'Look near the front stage or host screen!',
        code: '950'
      }
    ]
  };

  const raw = venueSpots[venue];
  const clues: TreasureClue[] = raw.map((item, idx) => ({
    step: idx + 1,
    hidingSpot: item.spot,
    hint: hasKids && idx % 2 === 1 ? `${item.emoji}  (${item.rhyme})` : item.rhyme,
    kidsHint: item.kids,
    hintStyle: idx % 2 === 1 ? 'Emoji' : 'Rhyme',
    unlockCode: item.code
  }));

  return { title: themeTitles[themeId] || 'Family Treasure Hunt', clues };
}
