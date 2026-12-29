// ============================================================
// Visual Media Enrichment for Icon & Picture Puzzles
// Fetches real Actor Portraits & Movie/Character Posters from
// Wikipedia's public REST API (zero API key, cached in memory).
// ============================================================

const WIKI_SUMMARY_API = 'https://en.wikipedia.org/api/rest_v1/page/summary/';
const WIKI_USER_AGENT = 'WooplioGameHub/1.0 (https://wooplio.com)';
const MAX_CACHE_ENTRIES = 800;

// In-memory LRU cache: wikiTitle -> { url: string | null, ts: number }
const wikiThumbCache = new Map();

// Curated visual metadata keyed by UPPERCASE answer so both curated packs
// and AI-generated cards automatically get crisp actor portraits + reveal posters.
export const PUZZLE_MEDIA_SPECS = {
  // ---- INDIAN / BOLLYWOOD & PAN-INDIAN ----
  '3 IDIOTS': { wikiActors: ['Aamir_Khan', 'R._Madhavan'], wikiPoster: '3_Idiots', year: '2009', industry: 'Hindi · Bollywood' },
  'DILWALE DULHANIA LE JAYENGE': { wikiActors: ['Shah_Rukh_Khan', 'Kajol'], wikiPoster: 'Dilwale_Dulhania_Le_Jayenge', year: '1995', industry: 'Hindi · Bollywood' },
  'LAGAAN': { wikiActors: ['Aamir_Khan'], wikiPoster: 'Lagaan', year: '2001', industry: 'Hindi · Bollywood' },
  'DANGAL': { wikiActors: ['Aamir_Khan'], wikiPoster: 'Dangal_(2016_film)', year: '2016', industry: 'Hindi · Bollywood' },
  'SHOLAY': { wikiActors: ['Amitabh_Bachchan', 'Dharmendra'], wikiPoster: 'Sholay', year: '1975', industry: 'Hindi · Bollywood' },
  'PK': { wikiActors: ['Aamir_Khan', 'Anushka_Sharma'], wikiPoster: 'PK_(film)', year: '2014', industry: 'Hindi · Bollywood' },
  'CHAK DE INDIA': { wikiActors: ['Shah_Rukh_Khan'], wikiPoster: 'Chak_De!_India', year: '2007', industry: 'Hindi · Bollywood' },
  'ZINDAGI NA MILEGI DOBARA': { wikiActors: ['Hrithik_Roshan', 'Farhan_Akhtar'], wikiPoster: 'Zindagi_Na_Milegi_Dobara', year: '2011', industry: 'Hindi · Bollywood' },
  'PADMAAVAT': { wikiActors: ['Deepika_Padukone', 'Ranveer_Singh'], wikiPoster: 'Padmaavat', year: '2018', industry: 'Hindi · Bollywood' },
  'TAARE ZAMEEN PAR': { wikiActors: ['Aamir_Khan'], wikiPoster: 'Taare_Zameen_Par', year: '2007', industry: 'Hindi · Bollywood' },
  'KUCH KUCH HOTA HAI': { wikiActors: ['Shah_Rukh_Khan', 'Kajol'], wikiPoster: 'Kuch_Kuch_Hota_Hai', year: '1998', industry: 'Hindi · Bollywood' },
  'KABHI KHUSHI KABHIE GHAM': { wikiActors: ['Amitabh_Bachchan', 'Shah_Rukh_Khan'], wikiPoster: 'Kabhi_Khushi_Kabhie_Gham', year: '2001', industry: 'Hindi · Bollywood' },
  'STREE': { wikiActors: ['Rajkummar_Rao', 'Shraddha_Kapoor'], wikiPoster: 'Stree_(2018_film)', year: '2018', industry: 'Hindi · Bollywood' },
  'BAJRANGI BHAIJAAN': { wikiActors: ['Salman_Khan'], wikiPoster: 'Bajrangi_Bhaijaan', year: '2015', industry: 'Hindi · Bollywood' },
  'MUNNA BHAI MBBS': { wikiActors: ['Sanjay_Dutt', 'Arshad_Warsi'], wikiPoster: 'Munna_Bhai_M.B.B.S.', year: '2003', industry: 'Hindi · Bollywood' },
  'GULLY BOY': { wikiActors: ['Ranveer_Singh', 'Alia_Bhatt'], wikiPoster: 'Gully_Boy', year: '2019', industry: 'Hindi · Bollywood' },
  'QUEEN': { wikiActors: ['Kangana_Ranaut'], wikiPoster: 'Queen_(2013_film)', year: '2013', industry: 'Hindi · Bollywood' },
  'DRISHYAM': { wikiActors: ['Ajay_Devgn', 'Tabu_(actress)'], wikiPoster: 'Drishyam_(2015_film)', year: '2015', industry: 'Hindi · Bollywood' },
  'BARFI': { wikiActors: ['Ranbir_Kapoor', 'Priyanka_Chopra'], wikiPoster: 'Barfi!', year: '2012', industry: 'Hindi · Bollywood' },
  'JAWAN': { wikiActors: ['Shah_Rukh_Khan', 'Nayanthara'], wikiPoster: 'Jawan_(film)', year: '2023', industry: 'Hindi · Bollywood' },
  'KGF': { wikiActors: ['Yash_(actor)'], wikiPoster: 'K.G.F:_Chapter_1', year: '2018', industry: 'Kannada · Pan-India' },
  'KANTARA': { wikiActors: ['Rishab_Shetty'], wikiPoster: 'Kantara_(film)', year: '2022', industry: 'Kannada · Pan-India' },

  // ---- TELUGU MOVIES (TOLLYWOOD) ----
  'BAAHUBALI': { wikiActors: ['Prabhas', 'Anushka_Shetty'], wikiPoster: 'Baahubali:_The_Beginning', year: '2015', industry: 'Telugu · Tollywood' },
  'RRR': { wikiActors: ['N._T._Rama_Rao_Jr.', 'Ram_Charan'], wikiPoster: 'RRR_(film)', year: '2022', industry: 'Telugu · Tollywood' },
  'PUSHPA': { wikiActors: ['Allu_Arjun', 'Rashmika_Mandanna'], wikiPoster: 'Pushpa:_The_Rise', year: '2021', industry: 'Telugu · Tollywood' },
  'EEGA': { wikiActors: ['Nani_(actor)', 'Samantha_Ruth_Prabhu'], wikiPoster: 'Eega', year: '2012', industry: 'Telugu · Tollywood' },
  'KALKI 2898 AD': { wikiActors: ['Prabhas', 'Amitabh_Bachchan'], wikiPoster: 'Kalki_2898_AD', year: '2024', industry: 'Telugu · Tollywood' },
  'MAGADHEERA': { wikiActors: ['Ram_Charan', 'Kajal_Aggarwal'], wikiPoster: 'Magadheera', year: '2009', industry: 'Telugu · Tollywood' },
  'SITA RAMAM': { wikiActors: ['Dulquer_Salmaan', 'Mrunal_Thakur'], wikiPoster: 'Sita_Ramam', year: '2022', industry: 'Telugu · Tollywood' },
  'ALA VAIKUNTHAPURRAMULOO': { wikiActors: ['Allu_Arjun', 'Pooja_Hegde'], wikiPoster: 'Ala_Vaikunthapurramuloo', year: '2020', industry: 'Telugu · Tollywood' },
  'RANGASTHALAM': { wikiActors: ['Ram_Charan', 'Samantha_Ruth_Prabhu'], wikiPoster: 'Rangasthalam', year: '2018', industry: 'Telugu · Tollywood' },
  'MAYABAZAR': { wikiActors: ['N._T._Rama_Rao', 'Savitri_(actress)'], wikiPoster: 'Mayabazar', year: '1957', industry: 'Telugu Classic' },
  'JERSEY': { wikiActors: ['Nani_(actor)'], wikiPoster: 'Jersey_(2019_film)', year: '2019', industry: 'Telugu · Tollywood' },
  'POKIRI': { wikiActors: ['Mahesh_Babu', 'Ileana_D%27Cruz'], wikiPoster: 'Pokiri', year: '2006', industry: 'Telugu · Tollywood' },
  'ATHADU': { wikiActors: ['Mahesh_Babu', 'Trisha_(actress)'], wikiPoster: 'Athadu', year: '2005', industry: 'Telugu · Tollywood' },
  'BOMMARILLU': { wikiActors: ['Siddharth_(actor)', 'Genelia_D%27Souza'], wikiPoster: 'Bommarillu', year: '2006', industry: 'Telugu · Tollywood' },
  'ARJUN REDDY': { wikiActors: ['Vijay_Deverakonda'], wikiPoster: 'Arjun_Reddy', year: '2017', industry: 'Telugu · Tollywood' },
  'MAHANATI': { wikiActors: ['Keerthy_Suresh', 'Dulquer_Salmaan'], wikiPoster: 'Mahanati', year: '2018', industry: 'Telugu · Tollywood' },
  'HANU-MAN': { wikiActors: ['Teja_Sajja'], wikiPoster: 'Hanu-Man', year: '2024', industry: 'Telugu · Tollywood' },
  'SALAAR': { wikiActors: ['Prabhas', 'Prithviraj_Sukumaran'], wikiPoster: 'Salaar:_Part_1_–_Ceasefire', year: '2023', industry: 'Telugu · Tollywood' },

  // ---- TAMIL MOVIES (KOLLYWOOD) ----
  'ENTHIRAN': { wikiActors: ['Rajinikanth', 'Aishwarya_Rai'], wikiPoster: 'Enthiran', year: '2010', industry: 'Tamil · Kollywood' },
  'VIKRAM': { wikiActors: ['Kamal_Haasan', 'Vijay_Sethupathi'], wikiPoster: 'Vikram_(2022_film)', year: '2022', industry: 'Tamil · Kollywood' },
  'LEO': { wikiActors: ['Vijay_(actor)', 'Trisha_(actress)'], wikiPoster: 'Leo_(2023_Indian_film)', year: '2023', industry: 'Tamil · Kollywood' },
  'JAILER': { wikiActors: ['Rajinikanth'], wikiPoster: 'Jailer_(2023_Tamil_film)', year: '2023', industry: 'Tamil · Kollywood' },
  'PONNIYIN SELVAN': { wikiActors: ['Vikram_(actor)', 'Aishwarya_Rai'], wikiPoster: 'Ponniyin_Selvan:_I', year: '2022', industry: 'Tamil · Kollywood' },
  'KAITHI': { wikiActors: ['Karthi'], wikiPoster: 'Kaithi_(2019_film)', year: '2019', industry: 'Tamil · Kollywood' },
  'SIVAJI': { wikiActors: ['Rajinikanth', 'Shriya_Saran'], wikiPoster: 'Sivaji:_The_Boss', year: '2007', industry: 'Tamil · Kollywood' },
  'SOORARAI POTTRU': { wikiActors: ['Suriya'], wikiPoster: 'Soorarai_Pottru', year: '2020', industry: 'Tamil · Kollywood' },
  'MASTER': { wikiActors: ['Vijay_(actor)', 'Vijay_Sethupathi'], wikiPoster: 'Master_(2021_film)', year: '2021', industry: 'Tamil · Kollywood' },
  '96': { wikiActors: ['Vijay_Sethupathi', 'Trisha_(actress)'], wikiPoster: "'96_(film)", year: '2018', industry: 'Tamil · Kollywood' },
  'ANNIYAN': { wikiActors: ['Vikram_(actor)'], wikiPoster: 'Anniyan', year: '2005', industry: 'Tamil · Kollywood' },
  'GHAJINI': { wikiActors: ['Suriya', 'Asin'], wikiPoster: 'Ghajini_(2005_film)', year: '2005', industry: 'Tamil · Kollywood' },
  'BAASHA': { wikiActors: ['Rajinikanth'], wikiPoster: 'Baashha', year: '1995', industry: 'Tamil · Kollywood' },
  'MAHARAJA': { wikiActors: ['Vijay_Sethupathi'], wikiPoster: 'Maharaja_(2024_film)', year: '2024', industry: 'Tamil · Kollywood' },
  'MERSAL': { wikiActors: ['Vijay_(actor)'], wikiPoster: 'Mersal', year: '2017', industry: 'Tamil · Kollywood' },
  'THUPPAKKI': { wikiActors: ['Vijay_(actor)', 'Kajal_Aggarwal'], wikiPoster: 'Thuppakki', year: '2012', industry: 'Tamil · Kollywood' },
  'ROJA': { wikiActors: ['Arvind_Swamy'], wikiPoster: 'Roja_(film)', year: '1992', industry: 'Tamil · Kollywood' },
  'VAARANAM AAYIRAM': { wikiActors: ['Suriya'], wikiPoster: 'Vaaranam_Aayiram', year: '2008', industry: 'Tamil · Kollywood' },

  // ---- HOLLYWOOD MOVIES ----
  'TITANIC': { wikiActors: ['Leonardo_DiCaprio', 'Kate_Winslet'], wikiPoster: 'Titanic_(1997_film)', year: '1997', industry: 'Hollywood' },
  'JURASSIC PARK': { wikiActors: ['Sam_Neill', 'Jeff_Goldblum'], wikiPoster: 'Jurassic_Park_(film)', year: '1993', industry: 'Hollywood' },
  'INCEPTION': { wikiActors: ['Leonardo_DiCaprio'], wikiPoster: 'Inception', year: '2010', industry: 'Hollywood' },
  'THE MATRIX': { wikiActors: ['Keanu_Reeves'], wikiPoster: 'The_Matrix', year: '1999', industry: 'Hollywood' },
  'STAR WARS': { wikiActors: ['Mark_Hamill', 'Harrison_Ford'], wikiPoster: 'Star_Wars_(film)', year: '1977', industry: 'Hollywood' },
  'AVATAR': { wikiActors: ['Sam_Worthington', 'Zoe_Saldaña'], wikiPoster: 'Avatar_(2009_film)', year: '2009', industry: 'Hollywood' },
  'THE DARK KNIGHT': { wikiActors: ['Christian_Bale', 'Heath_Ledger'], wikiPoster: 'The_Dark_Knight', year: '2008', industry: 'Hollywood' },
  'HARRY POTTER': { wikiActors: ['Daniel_Radcliffe', 'Emma_Watson'], wikiPoster: 'Harry_Potter_and_the_Philosopher%27s_Stone_(film)', year: '2001', industry: 'Hollywood' },
  'TOP GUN': { wikiActors: ['Tom_Cruise'], wikiPoster: 'Top_Gun', year: '1986', industry: 'Hollywood' },
  'LORD OF THE RINGS': { wikiActors: ['Elijah_Wood', 'Ian_McKellen'], wikiPoster: 'The_Lord_of_the_Rings:_The_Fellowship_of_the_Ring', year: '2001', industry: 'Hollywood' },
  'JAWS': { wikiPoster: 'Jaws_(film)', year: '1975', industry: 'Hollywood' },
  'BACK TO THE FUTURE': { wikiActors: ['Michael_J._Fox', 'Christopher_Lloyd'], wikiPoster: 'Back_to_the_Future', year: '1985', industry: 'Hollywood' },
  'SPIDER-MAN': { wikiActors: ['Tom_Holland'], wikiPoster: 'Spider-Man_(2002_film)', year: '2002', industry: 'Hollywood · Marvel' },

  // ---- DISNEY & PIXAR (Blurred Mystery Poster -> Crisp Reveal) ----
  'THE LION KING': { wikiPoster: 'The_Lion_King', year: '1994', industry: 'Disney Animation' },
  'FROZEN': { wikiPoster: 'Frozen_(2013_film)', year: '2013', industry: 'Disney Animation' },
  'FINDING NEMO': { wikiPoster: 'Finding_Nemo', year: '2003', industry: 'Pixar' },
  'TOY STORY': { wikiPoster: 'Toy_Story', year: '1995', industry: 'Pixar' },
  'UP': { wikiPoster: 'Up_(2009_film)', year: '2009', industry: 'Pixar' },
  'ALADDIN': { wikiPoster: 'Aladdin_(1992_Disney_film)', year: '1992', industry: 'Disney Animation' },
  'MOANA': { wikiPoster: 'Moana_(2016_film)', year: '2016', industry: 'Disney Animation' },
  'RATATOUILLE': { wikiPoster: 'Ratatouille_(film)', year: '2007', industry: 'Pixar' },
  'COCO': { wikiPoster: 'Coco_(2017_film)', year: '2017', industry: 'Pixar' },
  'BEAUTY AND THE BEAST': { wikiPoster: 'Beauty_and_the_Beast_(1991_film)', year: '1991', industry: 'Disney Animation' },
  'CARS': { wikiPoster: 'Cars_(film)', year: '2006', industry: 'Pixar' },
  'ENCANTO': { wikiPoster: 'Encanto', year: '2021', industry: 'Disney Animation' },

  // ---- ACTORS & CELEBRITIES (Blurred Mystery Portrait -> Crisp Reveal) ----
  'TOM CRUISE': { wikiPortrait: 'Tom_Cruise', industry: 'Hollywood Star' },
  'SHAH RUKH KHAN': { wikiPortrait: 'Shah_Rukh_Khan', industry: 'Bollywood Superstar' },
  'RAJINIKANTH': { wikiPortrait: 'Rajinikanth', industry: 'Indian Cinema Legend' },
  'DWAYNE JOHNSON': { wikiPortrait: 'Dwayne_Johnson', industry: 'Hollywood Star' },
  'TAYLOR SWIFT': { wikiPortrait: 'Taylor_Swift', industry: 'Global Music Icon' },
  'PRABHAS': { wikiPortrait: 'Prabhas', industry: 'Pan-India Superstar' },
  'LEONARDO DICAPRIO': { wikiPortrait: 'Leonardo_DiCaprio', industry: 'Hollywood Star' },
  'ALLU ARJUN': { wikiPortrait: 'Allu_Arjun', industry: 'Telugu Superstar' },
  'ROBERT DOWNEY JR': { wikiPortrait: 'Robert_Downey_Jr.', industry: 'Hollywood Star' },
  'JACKIE CHAN': { wikiPortrait: 'Jackie_Chan', industry: 'Action Legend' },

  // ---- FAMOUS CHARACTERS (Blurred Mystery Art -> Crisp Reveal) ----
  'BATMAN': { wikiPortrait: 'Batman', industry: 'DC Comics' },
  'PIKACHU': { wikiPortrait: 'Pikachu', industry: 'Pokémon' },
  'JACK SPARROW': { wikiPortrait: 'Jack_Sparrow', industry: 'Pirates of the Caribbean' },
  'THANOS': { wikiPortrait: 'Thanos', industry: 'Marvel' },
  'MARIO': { wikiPortrait: 'Mario', industry: 'Nintendo' },
  'SHERLOCK HOLMES': { wikiPortrait: 'Sherlock_Holmes', industry: 'Classic Detective' },
  'DARTH VADER': { wikiPortrait: 'Darth_Vader', industry: 'Star Wars' },
  'MICKEY MOUSE': { wikiPortrait: 'Mickey_Mouse', industry: 'Disney' },
  'THOR': { wikiPortrait: 'Thor_(Marvel_Comics)', industry: 'Marvel' }
};

function cacheSet(key, url) {
  if (wikiThumbCache.size >= MAX_CACHE_ENTRIES) {
    const firstKey = wikiThumbCache.keys().next().value;
    if (firstKey !== undefined) wikiThumbCache.delete(firstKey);
  }
  wikiThumbCache.set(key, { url: url || null, ts: Date.now() });
}

export async function fetchWikiThumbnail(rawTitle, timeoutMs = 2400) {
  const clean = String(rawTitle || '').trim().replace(/\s+/g, '_');
  if (!clean) return null;

  if (wikiThumbCache.has(clean)) {
    return wikiThumbCache.get(clean).url;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    // Allow pre-encoded titles (like %27) without double-encoding
    const safePath = /%[0-9A-Fa-f]{2}/.test(clean) ? clean : encodeURIComponent(clean);
    const resp = await fetch(`${WIKI_SUMMARY_API}${safePath}`, {
      headers: { 'User-Agent': WIKI_USER_AGENT, Accept: 'application/json' },
      signal: controller.signal
    });
    if (!resp.ok) {
      cacheSet(clean, null);
      return null;
    }
    const data = await resp.json();
    const url = data?.thumbnail?.source || data?.originalimage?.source || null;
    cacheSet(clean, url);
    return url;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function runWithConcurrency(items, concurrency, fn) {
  const results = new Array(items.length);
  let idx = 0;
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (idx < items.length) {
      const i = idx++;
      results[i] = await fn(items[i], i);
    }
  });
  await Promise.all(workers);
  return results;
}

// Opaque token -> { url, buffer?, contentType? } (prevents Wikimedia filename spoilers & 429 bursts)
const mediaUrlToToken = new Map();
const mediaTokenStore = new Map();
const MAX_MEDIA_TOKENS = 1200;
const MAX_CACHED_BLOBS = 180;
let cachedBlobCount = 0;

function registerMediaProxyUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  if (rawUrl.startsWith('/api/media/')) return rawUrl;
  let token = mediaUrlToToken.get(rawUrl);
  if (!token) {
    // Deterministic 16-char opaque hex token from URL (no filename leaked!)
    let h1 = 0xdeadbeef ^ rawUrl.length;
    let h2 = 0x41c6ce57 ^ rawUrl.length;
    for (let i = 0; i < rawUrl.length; i++) {
      const ch = rawUrl.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    token = (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
    if (mediaTokenStore.size >= MAX_MEDIA_TOKENS) {
      const oldest = mediaTokenStore.keys().next().value;
      if (oldest !== undefined) {
        const entry = mediaTokenStore.get(oldest);
        if (entry?.buffer) cachedBlobCount = Math.max(0, cachedBlobCount - 1);
        mediaUrlToToken.delete(entry?.url);
        mediaTokenStore.delete(oldest);
      }
    }
    mediaUrlToToken.set(rawUrl, token);
    mediaTokenStore.set(token, { url: rawUrl, buffer: null, contentType: null });
  }
  return `/api/media/${token}`;
}

export async function fetchProxiedMedia(token) {
  const clean = String(token || '').replace(/[^a-f0-9]/gi, '').slice(0, 32);
  const entry = mediaTokenStore.get(clean);
  if (!entry) return null;
  if (entry.buffer) {
    return { buffer: entry.buffer, contentType: entry.contentType || 'image/jpeg' };
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const resp = await fetch(entry.url, {
      headers: { 'User-Agent': WIKI_USER_AGENT, Accept: 'image/*' },
      signal: controller.signal
    });
    if (!resp.ok) return null;
    const contentType = resp.headers.get('content-type') || 'image/jpeg';
    if (!contentType.startsWith('image/')) return null;
    const arrBuf = await resp.arrayBuffer();
    const buffer = Buffer.from(arrBuf);
    if (buffer.length > 0 && buffer.length <= 2 * 1024 * 1024) {
      if (cachedBlobCount >= MAX_CACHED_BLOBS) {
        for (const [k, v] of mediaTokenStore.entries()) {
          if (v.buffer) {
            v.buffer = null;
            cachedBlobCount = Math.max(0, cachedBlobCount - 1);
            if (cachedBlobCount < MAX_CACHED_BLOBS) break;
          }
        }
      }
      entry.buffer = buffer;
      entry.contentType = contentType;
      cachedBlobCount++;
    }
    return { buffer, contentType };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Enriches an array of icon puzzle items with real Actor Portraits (as non-spoiler clues)
 * and official Movie/Character Posters (for dramatic Reveal or frosted Mystery Poster clues).
 * Gracefully degrades to emoji-only if any lookup times out or has no image.
 */
export async function enrichIconPuzzleDeck(items) {
  if (!Array.isArray(items) || items.length === 0) return items;

  const enrichOne = async (item) => {
    if (!item || item.kind !== 'emoji_clue') return item;
    if (item.media?.clueImages?.length || item.media?.revealPosterUrl) return item;

    const key = String(item.answer || '').trim().toUpperCase();
    const curatedSpec = PUZZLE_MEDIA_SPECS[key] || null;

    const wikiActors = Array.isArray(item.wikiActors) && item.wikiActors.length > 0
      ? item.wikiActors.slice(0, 2)
      : curatedSpec?.wikiActors || [];
    const wikiPoster = item.wikiPoster || curatedSpec?.wikiPoster || '';
    const wikiPortrait = item.wikiPortrait || curatedSpec?.wikiPortrait || '';
    const year = item.year || curatedSpec?.year || '';
    const industry = item.industry || curatedSpec?.industry || '';

    if (wikiActors.length === 0 && !wikiPoster && !wikiPortrait) {
      return item;
    }

    const [actorUrls, posterUrl, portraitUrl] = await Promise.all([
      Promise.all(wikiActors.map((a) => fetchWikiThumbnail(a))),
      wikiPoster ? fetchWikiThumbnail(wikiPoster) : Promise.resolve(null),
      wikiPortrait ? fetchWikiThumbnail(wikiPortrait) : Promise.resolve(null)
    ]);

    const clueImages = [];
    const validActorUrls = actorUrls.filter(Boolean).map(registerMediaProxyUrl).filter(Boolean);
    const proxiedPoster = registerMediaProxyUrl(posterUrl);
    const proxiedPortrait = registerMediaProxyUrl(portraitUrl);

    if (validActorUrls.length > 0) {
      // Live-action movie: show Lead Actor portrait(s) as crisp visual clues!
      validActorUrls.forEach((url) => {
        clueImages.push({ url, caption: 'Cast Clue', style: 'portrait' });
      });
    } else if (proxiedPortrait) {
      // Actor or Character puzzle: show blurred mystery portrait so it doesn't instantly give it away
      clueImages.push({ url: proxiedPortrait, caption: 'Mystery Picture', style: 'blurred_poster' });
    } else if (proxiedPoster) {
      // Animated / Poster-only movie: show blurred mystery poster (hides title text!)
      clueImages.push({ url: proxiedPoster, caption: 'Mystery Poster', style: 'blurred_poster' });
    }

    const revealPosterUrl = proxiedPoster || proxiedPortrait || validActorUrls[0] || undefined;

    if (clueImages.length === 0 && !revealPosterUrl) {
      return item;
    }

    // Strip internal wiki* helper fields from returned card
    const { wikiActors: _wa, wikiPoster: _wp, wikiPortrait: _wpr, ...cleanItem } = item;
    return {
      ...cleanItem,
      media: {
        ...(clueImages.length > 0 ? { clueImages } : {}),
        ...(revealPosterUrl ? { revealPosterUrl } : {}),
        ...(year ? { year: String(year).slice(0, 12) } : {}),
        ...(industry ? { industry: String(industry).slice(0, 40) } : {})
      }
    };
  };

  // Race against a 3.8s total deck cap so room launch always feels snappy
  try {
    const enriched = await Promise.race([
      runWithConcurrency(items, 8, enrichOne),
      new Promise((resolve) => setTimeout(() => resolve(items), 3800))
    ]);
    return enriched;
  } catch {
    return items;
  }
}

/**
 * Normalizes and validates an AI-generated emoji icon prompt so it:
 *  - Contains ONLY emojis / pictographs joined by `  +  ` (no leaked English words!)
 *  - Has at least 2 distinct emoji clusters
 *  - Returns null if unusable so the caller can drop/replace it
 */
export function sanitizeAiEmojiPrompt(rawPrompt) {
  const str = String(rawPrompt || '').trim();
  if (!str) return null;

  // Split by '+' or whitespace and keep only tokens containing at least one emoji / keycap symbol
  const emojiRegex = /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}]/u;
  const rawParts = str
    .split(/\s*\+\s*|\s{2,}/)
    .map((p) => p.replace(/[A-Za-z0-9_.,:;!?'"()\[\]{}\-/\\]+/g, '').trim())
    .filter((p) => p && emojiRegex.test(p));

  // If the AI packed emojis together without '+' (e.g. "🦁👑"), split via Intl.Segmenter
  let parts = rawParts;
  if (parts.length < 2) {
    const seg = new Intl.Segmenter('en', { granularity: 'grapheme' });
    const clusters = [...seg.segment(str)]
      .map((s) => s.segment.trim())
      .filter((g) => g && emojiRegex.test(g));
    parts = clusters;
  }

  // Deduplicate adjacent identical emojis and cap at 4 clues
  const unique = [];
  for (const p of parts) {
    if (unique[unique.length - 1] !== p) unique.push(p);
    if (unique.length >= 4) break;
  }

  if (unique.length < 2) return null;
  return unique.join('  +  ');
}
