export interface WorldRadioStation {
  id: string;
  name: string;
  url: string;
  logo: string;
  description: string;
  genre: 'spanish' | 'latino' | 'jazz' | 'electronic' | 'rock' | 'lofi' | 'retro' | 'classical' | 'ambient';
  genreLabel: string;
  country: string;
}

export const WORLD_GENRES = [
  { id: 'all', label: 'ყველა ჟანრი', icon: '🌍' },
  { id: 'spanish', label: 'ესპანური', icon: '🇪🇸' },
  { id: 'latino', label: 'ლათინო', icon: '💃' },
  { id: 'jazz', label: 'Jazz & Blues', icon: '🎷' },
  { id: 'electronic', label: 'Deep House / Dance', icon: '🎧' },
  { id: 'rock', label: 'Rock Classics', icon: '🎸' },
  { id: 'lofi', label: 'Lo-Fi & Chill', icon: '☕' },
  { id: 'retro', label: '80s / 90s Retro', icon: '📻' },
  { id: 'classical', label: 'კლასიკური', icon: '🎻' },
  { id: 'ambient', label: 'Ambient & Relax', icon: '🌿' },
] as const;

export const WORLD_RADIO_STATIONS: WorldRadioStation[] = [
  // --- SPANISH (ესპანური რადიოები) ---
  {
    id: 'es_los40',
    name: 'Los 40 España',
    url: 'https://playerservices.streamtheworld.com/api/livestream-redirect/Los40.mp3',
    logo: 'https://los40es00.epimg.net/iconos/v1.x/v1.0/touch-apple.png',
    description: 'FM 93.9 • Pop & Top 40 España',
    genre: 'spanish',
    genreLabel: 'ესპანური',
    country: 'Spain'
  },
  {
    id: 'es_cadenaser',
    name: 'Cadena SER España',
    url: 'https://playerservices.streamtheworld.com/api/livestream-redirect/CADENASER.mp3',
    logo: 'https://cadenaser00.epimg.net/favicon.png',
    description: 'FM 105.4 • Noticias y Cultura España',
    genre: 'spanish',
    genreLabel: 'ესპანური',
    country: 'Spain'
  },
  {
    id: 'es_cadenadial',
    name: 'Cadena Dial',
    url: 'https://playerservices.streamtheworld.com/api/livestream-redirect/CADENADIAL.mp3',
    logo: 'https://www.cadenadial.com/wp-content/uploads/2024/03/cropped-512x512_favicon_dial-180x180.png',
    description: 'FM 91.7 • La Mejor Música en Español',
    genre: 'spanish',
    genreLabel: 'ესპანური',
    country: 'Spain'
  },
  {
    id: 'es_los40classic',
    name: 'LOS40 Classic',
    url: 'https://playerservices.streamtheworld.com/api/livestream-redirect/LOS40_CLASSIC.mp3',
    logo: 'https://los40es00.epimg.net/estaticos/recursosgraficos/v1/img/app/los40_192.png',
    description: 'FM 89.0 • Los Grandes Éxitos',
    genre: 'spanish',
    genreLabel: 'ესპანური',
    country: 'Spain'
  },
  {
    id: 'es_los40dance',
    name: 'LOS40 Dance España',
    url: 'https://playerservices.streamtheworld.com/api/livestream-redirect/LOS40_DANCE.mp3',
    logo: 'https://recursosweb.prisaradio.com/fotos/original/010002753887.png',
    description: 'FM 92.2 • Electronic & Dance España',
    genre: 'spanish',
    genreLabel: 'ესპანური',
    country: 'Spain'
  },
  {
    id: 'es_radiole',
    name: 'Radiolé',
    url: 'https://playerservices.streamtheworld.com/api/livestream-redirect/RADIOLE.mp3',
    logo: 'https://static.mytuner.mobi/media/tvos_radios/hp9JgkDT82.png',
    description: 'FM 92.4 • Música Española & Flamenco',
    genre: 'spanish',
    genreLabel: 'ესპანური',
    country: 'Spain'
  },
  {
    id: 'es_kissfm',
    name: 'KISS FM Spain',
    url: 'https://adhandler.kissfmradio.cires21.com/get_link?url=https://bbkissfm.kissfmradio.cires21.com/bbkissfm.mp3',
    logo: 'https://cdn.onlineradiobox.com/img/logo/8/388.png',
    description: 'FM 102.7 • Lo Mejor de los 80 y 90',
    genre: 'spanish',
    genreLabel: 'ესპანური',
    country: 'Spain'
  },
  {
    id: 'es_ondacero',
    name: 'Onda Cero España',
    url: 'https://atres-live.ondacero.es/live/ondacero/bitrate_1.m3u8',
    logo: 'https://cdn.onlineradiobox.com/img/logo/7/387.png',
    description: 'FM 98.0 • Noticias y Entretenimiento',
    genre: 'spanish',
    genreLabel: 'ესპანური',
    country: 'Spain'
  },
  {
    id: 'es_radiomarca',
    name: 'Radio Marca',
    url: 'https://sonic.mediatelekom.net/9316/stream',
    logo: 'https://e00-marca.uecdn.es/favicon.ico',
    description: 'FM 94.2 • El Deporte Que Se Escucha',
    genre: 'spanish',
    genreLabel: 'ესპანური',
    country: 'Spain'
  },
  {
    id: 'es_80exitos',
    name: '80 Éxitos España',
    url: 'https://80sexitos.stream.laut.fm/80sexitos',
    logo: 'https://cdn.onlineradiobox.com/img/logo/5/43925.png',
    description: 'FM 101.4 • Éxitos Románticos y Pop 80s',
    genre: 'spanish',
    genreLabel: 'ესპანური',
    country: 'Spain'
  },
  {
    id: 'es_cafedelmar',
    name: 'Café del Mar Ibiza',
    url: 'https://streams.radio.co/se1a320b47/listen',
    logo: 'https://cafedelmar.com/apple-touch-icon.png',
    description: 'FM 104.2 • Sunset Lounge & Balearic Beats',
    genre: 'spanish',
    genreLabel: 'ესპანური',
    country: 'Spain'
  },

  // --- LATINO (ლათინო ამერიკული ჰიტები & რადიოები) ---
  {
    id: 'lat_los40urban',
    name: 'LOS40 Urban',
    url: 'https://playerservices.streamtheworld.com/api/livestream-redirect/LOS40_URBAN.mp3',
    logo: 'https://los40es00.epimg.net/iconos/v1.x/v1.0/promos/promo_og_los40.png',
    description: 'FM 96.0 • Reggaeton & Dembow Latino',
    genre: 'latino',
    genreLabel: 'ლათინო',
    country: 'International'
  },
  {
    id: 'lat_reggaeton',
    name: 'Reggaeton Hits Latino',
    url: 'https://reggaeton.stream.laut.fm/reggaeton',
    logo: 'https://cdn.onlineradiobox.com/img/logo/8/73408.png',
    description: 'FM 98.4 • Puro Reggaeton y Flow Urbano',
    genre: 'latino',
    genreLabel: 'ლათინო',
    country: 'Puerto Rico'
  },
  {
    id: 'lat_sabrosita',
    name: 'Sabrosita Salsa & Cumbia',
    url: 'https://playerservices.streamtheworld.com/api/livestream-redirect/XEPHAMAAC.aac',
    logo: 'https://yt3.ggpht.com/ytc/AAUvwnjGCqHNgRIXL-qgnm4HKlYyXS_1Yy-ctciPKLMI=s900-c-k-c0x00ffffff-no-rj',
    description: 'FM 97.8 • Salsa, Merengue y Cumbia',
    genre: 'latino',
    genreLabel: 'ლათინო',
    country: 'Mexico'
  },
  {
    id: 'lat_mix',
    name: 'Mix Latino Urbana',
    url: 'https://playerservices.streamtheworld.com/api/livestream-redirect/MIX_MEDELLINAAC.aac',
    logo: 'https://mixradio.co/icon?b8748d2f62517688',
    description: 'FM 89.9 • Reggaeton, Bachata & Urbano',
    genre: 'latino',
    genreLabel: 'ლათინო',
    country: 'Colombia'
  },
  {
    id: 'lat_olimpica',
    name: 'Olímpica Stereo',
    url: 'https://playerservices.streamtheworld.com/api/livestream-redirect/OLP_MEDELLINAAC.aac',
    logo: 'https://olimpicastereo.com.co/wp-content/uploads/2019/12/Logo_olimpica_stereologo.png',
    description: 'FM 104.9 • Salsa Brava, Vallenato y Merengue',
    genre: 'latino',
    genreLabel: 'ლათინო',
    country: 'Colombia'
  },
  {
    id: 'lat_bachata',
    name: 'Bachata Dominicana Radio',
    url: 'https://bachata.stream.laut.fm/bachata',
    logo: 'https://cdn.onlineradiobox.com/img/logo/2/78642.png',
    description: 'FM 94.6 • Romeo Santos, Aventura & Bachata',
    genre: 'latino',
    genreLabel: 'ლათინო',
    country: 'Dominican Republic'
  },
  {
    id: 'lat_salsamania',
    name: 'Salsa Mania Latino',
    url: 'https://salsamania.stream.laut.fm/salsamania',
    logo: 'https://cdn.onlineradiobox.com/img/logo/5/24105.png',
    description: 'FM 101.2 • Salsa Dura, Mambo & Guaguanco',
    genre: 'latino',
    genreLabel: 'ლათინო',
    country: 'Puerto Rico'
  },

  // --- JAZZ & BLUES ---
  {
    id: 'jazz_swiss',
    name: 'Radio Swiss Jazz',
    url: 'https://stream.srg-ssr.ch/m/rsj/mp3_128',
    logo: 'https://cdn.onlineradiobox.com/img/logo/8/708.png',
    description: 'FM 89.2 • Pure Jazz, Soul & Swing',
    genre: 'jazz',
    genreLabel: 'Jazz & Blues',
    country: 'Switzerland'
  },
  {
    id: 'jazz_infomaniak',
    name: 'Jazz Radio International',
    url: 'https://jazz-wr01.ice.infomaniak.ch/jazz-wr01-128.mp3',
    logo: 'https://cdn.onlineradiobox.com/img/logo/2/312.png',
    description: 'FM 90.8 • Classic Jazz & Bebop',
    genre: 'jazz',
    genreLabel: 'Jazz & Blues',
    country: 'France'
  },
  {
    id: 'jazz_blues',
    name: 'Blues Radio Classic',
    url: 'https://jazz-wr08.ice.infomaniak.ch/jazz-wr08-128.mp3',
    logo: 'https://cdn.onlineradiobox.com/img/logo/5/24105.png',
    description: 'FM 93.4 • Delta Blues & Chicago Blues',
    genre: 'jazz',
    genreLabel: 'Jazz & Blues',
    country: 'USA'
  },
  {
    id: 'jazz_somafm',
    name: 'SomaFM Sonic Universe',
    url: 'https://ice1.somafm.com/sonicuniverse-128-mp3',
    logo: 'https://somafm.com/img/sonicuniverse120.jpg',
    description: 'FM 95.8 • NuJazz & Avant-Garde',
    genre: 'jazz',
    genreLabel: 'Jazz & Blues',
    country: 'USA'
  },

  // --- LO-FI & CHILLOUT ---
  {
    id: 'lofi_somafm_groove',
    name: 'SomaFM Groove Salad',
    url: 'https://ice1.somafm.com/groovesalad-128-mp3',
    logo: 'https://somafm.com/img/groovesalad120.png',
    description: 'FM 98.2 • A Nicely Chilled Plate of Ambient',
    genre: 'lofi',
    genreLabel: 'Lo-Fi & Chill',
    country: 'USA'
  },
  {
    id: 'lofi_somafm_secret',
    name: 'SomaFM Secret Agent',
    url: 'https://ice1.somafm.com/secretagent-128-mp3',
    logo: 'https://somafm.com/img/secretagent120.jpg',
    description: 'FM 97.4 • Spy Soundtrack & Lounge Chill',
    genre: 'lofi',
    genreLabel: 'Lo-Fi & Chill',
    country: 'USA'
  },
  {
    id: 'lofi_chillout',
    name: 'Chillout Lounge Radio',
    url: 'https://chillout.stream.laut.fm/chillout',
    logo: 'https://cdn.onlineradiobox.com/img/logo/4/27844.png',
    description: 'FM 96.7 • Relaxing Beats & Downtempo',
    genre: 'lofi',
    genreLabel: 'Lo-Fi & Chill',
    country: 'Germany'
  },
  {
    id: 'lofi_loungefm',
    name: 'Lounge FM Chillout',
    url: 'https://stream.lounge.fm/chillout',
    logo: 'https://cdn.onlineradiobox.com/img/logo/2/60722.png',
    description: 'FM 100.4 • Sunset Melodies & Acoustic',
    genre: 'lofi',
    genreLabel: 'Lo-Fi & Chill',
    country: 'Austria'
  },

  // --- ELECTRONIC & DEEP HOUSE ---
  {
    id: 'elec_somafm_beat',
    name: 'SomaFM Beat Blender',
    url: 'https://ice1.somafm.com/beatblender-128-mp3',
    logo: 'https://somafm.com/img/blender120.png',
    description: 'FM 106.1 • Deep-House & Downtempo Groove',
    genre: 'electronic',
    genreLabel: 'Deep House',
    country: 'USA'
  },
  {
    id: 'elec_perfect_deep',
    name: 'Perfect Deep House',
    url: 'https://stream.radiojar.com/asngk2sg798uv?1659885393',
    logo: 'https://perfect-radio.com/____impro/1/onewebmedia/Logo%20Perfect%20Deephouse.jpg?etag=W%2F%22847e5-619665ca%22&sourceContentType=image%2Fjpeg&ignoreAspectRatio&resize=355%2B372&extract=0%2B0%2B354%2B372&quality=85',
    description: 'FM 103.5 • Tropical & Vocal Deep House',
    genre: 'electronic',
    genreLabel: 'Deep House',
    country: 'Spain'
  },
  {
    id: 'elec_sunshine',
    name: 'Sunshine Live House',
    url: 'https://stream.sunshine-live.de/house/mp3-128',
    logo: 'https://cdn.onlineradiobox.com/img/logo/3/1323.png',
    description: 'FM 104.9 • Electronic Dance Music',
    genre: 'electronic',
    genreLabel: 'Deep House',
    country: 'Germany'
  },
  {
    id: 'elec_deephouse',
    name: 'Deep House Lounge',
    url: 'https://deephouse.stream.laut.fm/deephouse',
    logo: 'https://cdn.onlineradiobox.com/img/logo/2/78642.png',
    description: 'FM 101.8 • Underground Club & House',
    genre: 'electronic',
    genreLabel: 'Deep House',
    country: 'UK'
  },
  {
    id: 'elec_somafm_defcon',
    name: 'SomaFM DEF CON Radio',
    url: 'https://ice1.somafm.com/defcon-128-mp3',
    logo: 'https://somafm.com/img/defcon120.png',
    description: 'FM 99.8 • Electronic Hacking Vibes',
    genre: 'electronic',
    genreLabel: 'Deep House',
    country: 'USA'
  },

  // --- ROCK CLASSICS ---
  {
    id: 'rock_somafm_indie',
    name: 'SomaFM Indie Pop Rocks!',
    url: 'https://ice1.somafm.com/indiepop-128-mp3',
    logo: 'https://somafm.com/img/indiepop120.png',
    description: 'FM 97.1 • New and Classic Indie Rock',
    genre: 'rock',
    genreLabel: 'Rock',
    country: 'USA'
  },
  {
    id: 'rock_virgin',
    name: 'Virgin Radio Rock Hits',
    url: 'https://icecast.unitedradio.it/Virgin.mp3',
    logo: 'https://cdn.onlineradiobox.com/img/logo/1/701.png',
    description: 'FM 104.5 • Style Rock & Alternative',
    genre: 'rock',
    genreLabel: 'Rock',
    country: 'Italy'
  },
  {
    id: 'rock_somafm_leftcoast',
    name: 'SomaFM Left Coast 70s',
    url: 'https://ice1.somafm.com/seventies-128-mp3',
    logo: 'https://somafm.com/img/seventies120.jpg',
    description: 'FM 102.1 • Classic 70s Vinyl Rock',
    genre: 'rock',
    genreLabel: 'Rock',
    country: 'USA'
  },
  {
    id: 'rock_classics',
    name: 'Rock Classics FM',
    url: 'https://rock.stream.laut.fm/rock',
    logo: 'https://cdn.onlineradiobox.com/img/logo/9/1379.png',
    description: 'FM 95.3 • Led Zeppelin, Queen, AC/DC',
    genre: 'rock',
    genreLabel: 'Rock',
    country: 'Spain'
  },

  // --- 80s & 90s RETRO ---
  {
    id: 'retro_80s',
    name: 'Best of 80s Pop & Disco',
    url: 'https://80s.stream.laut.fm/80s',
    logo: 'https://cdn.onlineradiobox.com/img/logo/6/216.png',
    description: 'FM 88.8 • Synthwave, Pop & Disco 80s',
    genre: 'retro',
    genreLabel: '80s / 90s Retro',
    country: 'International'
  },
  {
    id: 'retro_somafm_pop',
    name: 'SomaFM Underground 80s',
    url: 'https://ice1.somafm.com/u80s-128-mp3',
    logo: 'https://somafm.com/img/u80s-120.png',
    description: 'FM 91.2 • Synthpop, New Wave & Post-Punk',
    genre: 'retro',
    genreLabel: '80s / 90s Retro',
    country: 'USA'
  },
  {
    id: 'retro_italo',
    name: 'Italo Disco Classic',
    url: 'https://italo-disco.stream.laut.fm/italo-disco',
    logo: 'https://cdn.onlineradiobox.com/img/logo/7/127.png',
    description: 'FM 90.1 • 80s Italo & European Synth',
    genre: 'retro',
    genreLabel: '80s / 90s Retro',
    country: 'Italy'
  },

  // --- CLASSICAL ---
  {
    id: 'class_swiss',
    name: 'Radio Swiss Classic',
    url: 'https://stream.srg-ssr.ch/m/rsc_de/mp3_128',
    logo: 'https://cdn.onlineradiobox.com/img/logo/9/709.png',
    description: 'FM 99.1 • Symphony, Mozart, Chopin',
    genre: 'classical',
    genreLabel: 'კლასიკური',
    country: 'Switzerland'
  },
  {
    id: 'class_classicfm',
    name: 'Classic FM UK',
    url: 'https://media-ice.musicradio.com/ClassicFMMP3',
    logo: 'https://cdn.onlineradiobox.com/img/logo/7/57.png',
    description: 'FM 100.0 • The World’s Greatest Music',
    genre: 'classical',
    genreLabel: 'კლასიკური',
    country: 'UK'
  },
  {
    id: 'class_somafm_thistle',
    name: 'SomaFM ThistleRadio',
    url: 'https://ice1.somafm.com/thistle-128-mp3',
    logo: 'https://somafm.com/img/thistle120.png',
    description: 'FM 94.8 • Celtic & Classical Folk',
    genre: 'classical',
    genreLabel: 'კლასიკური',
    country: 'USA'
  },
  {
    id: 'class_klassik',
    name: 'Klassik Radio Symphony',
    url: 'https://klassik.stream.laut.fm/klassik',
    logo: 'https://cdn.onlineradiobox.com/img/logo/9/1379.png',
    description: 'FM 102.8 • Beethoven, Bach & Vivaldi',
    genre: 'classical',
    genreLabel: 'კლასიკური',
    country: 'Germany'
  },

  // --- AMBIENT & RELAX ---
  {
    id: 'amb_dronezone',
    name: 'SomaFM Drone Zone',
    url: 'https://ice1.somafm.com/dronezone-128-mp3',
    logo: 'https://somafm.com/img/dronezone120.jpg',
    description: 'FM 107.5 • Atmospheric Ambient Space',
    genre: 'ambient',
    genreLabel: 'Ambient & Relax',
    country: 'USA'
  },
  {
    id: 'amb_space',
    name: 'SomaFM Space Station',
    url: 'https://ice1.somafm.com/spacestation-128-mp3',
    logo: 'https://somafm.com/img/spacestation120.jpg',
    description: 'FM 96.2 • Deep Space Electronics & Chill',
    genre: 'ambient',
    genreLabel: 'Ambient & Relax',
    country: 'USA'
  },
  {
    id: 'amb_deep_space',
    name: 'SomaFM Deep Space One',
    url: 'https://ice1.somafm.com/deepspaceone-128-mp3',
    logo: 'https://somafm.com/img/deepspaceone120.jpg',
    description: 'FM 88.0 • Deep Ambient Meditation',
    genre: 'ambient',
    genreLabel: 'Ambient & Relax',
    country: 'USA'
  },
  {
    id: 'amb_relax',
    name: 'Ambient Relax Radio',
    url: 'https://ambient.stream.laut.fm/ambient',
    logo: 'https://cdn.onlineradiobox.com/img/logo/3/93853.png',
    description: 'FM 105.8 • Stress Relief & Calm Soundscapes',
    genre: 'ambient',
    genreLabel: 'Ambient & Relax',
    country: 'Germany'
  }
];
