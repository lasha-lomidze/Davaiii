import type { City } from '@/components/discover/data';

/**
 * Real-world location for each event: coordinates of the meeting point and the
 * nearest public-transport stop. Replace with backend data when it exists.
 */
export type Transit = { lines: string; stop: string; walkMin: number };
export type Geo = { lat: number; lng: number; transit: Transit; entry: string };

export const CITY_CENTER: Record<City, { lat: number; lng: number }> = {
  Berlin: { lat: 52.52, lng: 13.405 },
  Hamburg: { lat: 53.5511, lng: 9.9937 },
  Leipzig: { lat: 51.3397, lng: 12.3731 },
  Vienna: { lat: 48.2082, lng: 16.3738 },
  Prague: { lat: 50.0755, lng: 14.4378 },
  Tbilisi: { lat: 41.7151, lng: 44.8271 },
};

const GEO: Record<string, Geo> = {
  // Berlin
  'sunset-vinyl': {
    lat: 52.5113,
    lng: 13.4253,
    transit: { lines: 'S3, S5, S7, S9, U8', stop: 'Jannowitzbrücke', walkMin: 5 },
    entry: 'Riverside gate, take the stairs to the rooftop terrace',
  },
  'taco-lab': {
    lat: 52.4878,
    lng: 13.4262,
    transit: { lines: 'U8', stop: 'Schönleinstraße', walkMin: 6 },
    entry: 'Through the green door, second courtyard on the left',
  },
  'boulder-beer': {
    lat: 52.5497,
    lng: 13.3519,
    transit: { lines: 'U6', stop: 'Seestraße', walkMin: 5 },
    entry: 'Main hall entrance, meet at the front desk',
  },
  'chess-ambient': {
    lat: 52.5009,
    lng: 13.4186,
    transit: { lines: 'U1, U3, U8', stop: 'Kottbusser Tor', walkMin: 6 },
    entry: 'Inner courtyard buzzer #4, basement stairs',
  },
  ceramics: {
    lat: 52.5393,
    lng: 13.4176,
    transit: { lines: 'U2', stop: 'Eberswalder Straße', walkMin: 5 },
    entry: 'Ground-floor studio, ring “Ton”',
  },
  'film-club': {
    lat: 52.4979,
    lng: 13.4452,
    transit: { lines: 'U1, U3', stop: 'Schlesisches Tor', walkMin: 4 },
    entry: 'Warehouse 4, follow the projector light to the back',
  },
  'hack-night': {
    lat: 52.4968,
    lng: 13.4372,
    transit: { lines: 'U1, U3', stop: 'Görlitzer Bahnhof', walkMin: 3 },
    entry: 'Main entrance, 2nd floor event space',
  },
  'canal-run': {
    lat: 52.4957,
    lng: 13.4107,
    transit: { lines: 'U7', stop: 'Südstern', walkMin: 7 },
    entry: 'Meet at the harbor steps by the canal',
  },
  'disco-dumplings': {
    lat: 52.5272,
    lng: 13.4012,
    transit: { lines: 'U8', stop: 'Rosenthaler Platz', walkMin: 4 },
    entry: 'Shared kitchen, 3rd floor, ring “Küche 22”',
  },
  // Hamburg
  'hh-harbor-jam': {
    lat: 53.5458,
    lng: 9.968,
    transit: { lines: 'S1, S3, U3', stop: 'Landungsbrücken', walkMin: 2 },
    entry: 'Steps between bridge 3 and 4, look for the guitars',
  },
  'hh-fischbroetchen': {
    lat: 53.5627,
    lng: 9.9626,
    transit: { lines: 'S11, S21, S31, U3', stop: 'Sternschanze', walkMin: 5 },
    entry: 'Meet at the corner of Schulterblatt & Susannenstraße',
  },
  'hh-elbe-run': {
    lat: 53.5441,
    lng: 9.9105,
    transit: { lines: 'Bus 112', stop: 'Neumühlen/Övelgönne', walkMin: 3 },
    entry: 'Old ferry pier, look for the lime flag',
  },
  // Leipzig
  'le-warehouse-print': {
    lat: 51.3291,
    lng: 12.3149,
    transit: { lines: 'S1', stop: 'Leipzig-Plagwitz', walkMin: 8 },
    entry: 'Spinnerei gate, Halle 14 side door',
  },
  'le-techno-picnic': {
    lat: 51.3366,
    lng: 12.3348,
    transit: { lines: 'Tram 14', stop: 'Felsenkeller', walkMin: 5 },
    entry: 'Canal bank under the old bridge',
  },
  'le-board-games': {
    lat: 51.3241,
    lng: 12.3758,
    transit: { lines: 'Tram 10, 11', stop: 'Südplatz', walkMin: 3 },
    entry: 'Back room of the café, ask for the Davai table',
  },
  // Vienna
  'vi-heuriger': {
    lat: 48.1994,
    lng: 16.3499,
    transit: { lines: 'U3', stop: 'Neubaugasse', walkMin: 4 },
    entry: 'Through the archway, courtyard at the back',
  },
  'vi-danube-swim': {
    lat: 48.2351,
    lng: 16.4152,
    transit: { lines: 'U1', stop: 'Alte Donau', walkMin: 6 },
    entry: 'Wooden jetty 3, next to the boathouse',
  },
  'vi-jazz-cellar': {
    lat: 48.1977,
    lng: 16.3461,
    transit: { lines: 'U3', stop: 'Zieglergasse', walkMin: 3 },
    entry: 'Cellar door left of the shop entrance',
  },
  // Prague
  'pr-zizkov-tower': {
    lat: 50.0838,
    lng: 14.4453,
    transit: { lines: 'Tram 5, 9, 15, 26', stop: 'Husinecká', walkMin: 3 },
    entry: 'Rooftop access via the courtyard lift',
  },
  'pr-beer-garden': {
    lat: 50.0953,
    lng: 14.4212,
    transit: { lines: 'Tram 1, 8, 25, 26', stop: 'Letenské náměstí', walkMin: 6 },
    entry: 'Long table nearest the viewpoint railing',
  },
  'pr-hack': {
    lat: 50.0929,
    lng: 14.4519,
    transit: { lines: 'Metro B', stop: 'Křižíkova', walkMin: 4 },
    entry: 'Factory hall, side entrance on the river side',
  },
  // Tbilisi
  'tb-supra': {
    lat: 41.6929,
    lng: 44.8004,
    transit: { lines: 'Metro M1', stop: 'Liberty Square', walkMin: 7 },
    entry: 'Wooden balcony building, 2nd floor, ring “Beridze”',
  },
  'tb-fabrika': {
    lat: 41.7094,
    lng: 44.8026,
    transit: { lines: 'Metro M1', stop: 'Marjanishvili', walkMin: 6 },
    entry: 'Main courtyard, follow the music',
  },
  'tb-mtatsminda': {
    lat: 41.7064,
    lng: 44.7821,
    transit: { lines: 'Bus 61', stop: 'Vera Park', walkMin: 2 },
    entry: 'Park gate by the fountain',
  },
};

/** Location for a newly hosted event. */
export function registerGeo(id: string, geo: Geo) {
  GEO[id] = geo;
}

/** Rough centre of a neighborhood: average of known spots there, else the city centre. */
export function hoodCenter(city: City, hood: string | null, events: { id: string; city: City; hood: string }[]) {
  const spots = events.filter((e) => e.city === city && e.hood === hood && GEO[e.id]).map((e) => GEO[e.id]);
  if (!spots.length) return CITY_CENTER[city];
  return {
    lat: spots.reduce((s, g) => s + g.lat, 0) / spots.length,
    lng: spots.reduce((s, g) => s + g.lng, 0) / spots.length,
  };
}

export function eventGeo(id: string, city: City): Geo {
  return (
    GEO[id] ?? {
      ...CITY_CENTER[city],
      transit: { lines: 'Transit', stop: 'City center', walkMin: 10 },
      entry: 'The host will share the exact entrance in chat',
    }
  );
}

/**
 * A point roughly 120 m from the real spot, stable per event: the centre of the
 * "approximate area" circle shown before someone joins, so the circle never
 * gives away the exact address.
 */
export function fuzzedCenter(id: string, geo: Geo) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  const angle = ((h % 360) * Math.PI) / 180;
  const meters = 120;
  const dLat = (meters * Math.cos(angle)) / 111_320;
  const dLng = (meters * Math.sin(angle)) / (111_320 * Math.cos((geo.lat * Math.PI) / 180));
  return { lat: geo.lat + dLat, lng: geo.lng + dLng };
}
