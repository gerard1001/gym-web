/**
 * GymPin's dark map, in the spirit of Apple Maps at night: slate-grey land instead of black, blue
 * water, green parks, buildings you can still make out, roads lighter than the land (amber
 * motorways) and soft light labels.
 *
 * It is OpenFreeMap's "liberty" style (the light map) recoloured, so dark mode shows the same
 * detail as light mode. The result is committed as public/map-styles/dark.json; tiles, icons and
 * fonts still come from OpenFreeMap. Re-run after changing a colour below (needs the network):
 *
 *   node scripts/build-dark-map-style.mjs
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SOURCE = 'https://tiles.openfreemap.org/styles/liberty';
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'map-styles', 'dark.json');

const C = {
  land: '#2c2d31',
  residential: '#303136',
  park: '#25382c',
  parkEdge: '#2d4535',
  wood: '#26392d',
  grass: '#283c2f',
  pitch: '#2a3e31',
  cemetery: '#2b3730',
  wetland: '#26372f',
  sand: '#39362d',
  ice: '#373d44',
  hospital: '#3a2d33',
  school: '#34332c',
  water: '#1b2a3d',
  waterway: '#284060',
  aeroway: '#333439',
  runway: '#45474d',
  building: '#333439',
  buildingEdge: '#3d3f45',

  casing: '#232428',
  casingMotorway: '#5a4a30',
  service: '#404248',
  path: '#4d4f56',
  minor: '#4b4d54',
  secondary: '#5d6068',
  primary: '#72747c',
  motorwayLink: '#8c7044',
  motorway: '#a6844d',
  rail: '#55575d',
  boundary: '#63656c',

  halo: '#1e1f23',
  place: '#e9e9ee',
  placeMinor: '#b9bac0',
  poi: '#a9abb2',
  transit: '#7fa6de',
  roadName: '#b4b6bc',
  roadNameMajor: '#c8cad0',
  pathName: '#8e9097',
  waterName: '#7f9bcb',
};

/** Paint for road, tunnel and bridge layers by what follows the prefix (road_minor → minor). */
const ROADS = {
  motorway_link_casing: { 'line-color': C.casingMotorway },
  motorway_casing: { 'line-color': C.casingMotorway },
  link_casing: { 'line-color': C.casing },
  secondary_tertiary_casing: { 'line-color': C.casing },
  trunk_primary_casing: { 'line-color': C.casing },
  service_track_casing: { 'line-color': C.casing },
  street_casing: { 'line-color': C.casing },
  minor_casing: { 'line-color': C.casing },
  path_pedestrian_casing: { 'line-color': C.casing },
  path_pedestrian: { 'line-color': C.path },
  service_track: { 'line-color': C.service },
  minor: { 'line-color': C.minor },
  street: { 'line-color': C.minor },
  link: { 'line-color': C.secondary },
  secondary_tertiary: { 'line-color': C.secondary },
  trunk_primary: { 'line-color': C.primary },
  motorway_link: { 'line-color': C.motorwayLink },
  motorway: { 'line-color': C.motorway },
  major_rail: { 'line-color': C.rail },
  major_rail_hatching: { 'line-color': C.rail },
  transit_rail: { 'line-color': C.rail },
  transit_rail_hatching: { 'line-color': C.rail },
  area_pattern: { 'fill-opacity': 0.12 },
  one_way_arrow: { 'icon-opacity': 0.5 },
  one_way_arrow_opposite: { 'icon-opacity': 0.5 },
};

const label = (color) => ({ 'text-color': color, 'text-halo-color': C.halo });

const LAYERS = {
  background: { 'background-color': C.land },
  // shaded relief, only when zoomed far out
  natural_earth: { 'raster-brightness-max': 0.35, 'raster-saturation': -0.5 },
  park: { 'fill-color': C.park, 'fill-outline-color': C.parkEdge },
  park_outline: { 'line-color': C.parkEdge },
  landuse_residential: { 'fill-color': C.residential },
  landcover_wood: { 'fill-color': C.wood },
  landcover_grass: { 'fill-color': C.grass },
  landcover_ice: { 'fill-color': C.ice },
  // the light map draws wetland as a pale hatch; a flat dark green reads better at night
  landcover_wetland: { 'fill-pattern': null, 'fill-color': C.wetland, 'fill-opacity': 0.8 },
  landuse_pitch: { 'fill-color': C.pitch },
  landuse_track: { 'fill-color': C.pitch },
  landuse_cemetery: { 'fill-color': C.cemetery },
  landuse_hospital: { 'fill-color': C.hospital },
  landuse_school: { 'fill-color': C.school },
  waterway_tunnel: { 'line-color': C.waterway },
  waterway_river: { 'line-color': C.waterway },
  waterway_other: { 'line-color': C.waterway },
  water: { 'fill-color': C.water },
  landcover_sand: { 'fill-color': C.sand },
  aeroway_fill: { 'fill-color': C.aeroway },
  aeroway_runway: { 'line-color': C.runway },
  aeroway_taxiway: { 'line-color': C.runway },
  building: { 'fill-color': C.building, 'fill-outline-color': C.buildingEdge },
  'building-3d': { 'fill-extrusion-color': C.building },
  boundary_3: { 'line-color': C.boundary },
  boundary_2: { 'line-color': C.boundary },
  boundary_disputed: { 'line-color': C.boundary },
  waterway_line_label: label(C.waterName),
  water_name_point_label: label(C.waterName),
  water_name_line_label: label(C.waterName),
  poi_r20: label(C.poi),
  poi_r7: label(C.poi),
  poi_r1: label(C.poi),
  poi_transit: label(C.transit),
  'highway-name-path': label(C.pathName),
  'highway-name-minor': label(C.roadName),
  'highway-name-major': label(C.roadNameMajor),
  'highway-shield-non-us': {},
  'highway-shield-us-interstate': {},
  road_shield_us: {},
  airport: label(C.poi),
  label_other: label(C.placeMinor),
  label_village: label(C.place),
  label_town: label(C.place),
  label_state: label(C.placeMinor),
  label_city: label(C.place),
  label_city_capital: label(C.place),
  label_country_3: label(C.place),
  label_country_2: label(C.place),
  label_country_1: label(C.place),
};

const res = await fetch(SOURCE);
if (!res.ok) throw new Error(`${SOURCE} answered ${res.status}`);
const style = await res.json();

const unknown = [];
for (const layer of style.layers) {
  const road = /^(?:road|tunnel|bridge)_(.+)$/.exec(layer.id);
  const paint = LAYERS[layer.id] ?? (road ? ROADS[road[1]] : undefined);
  if (!paint) {
    unknown.push(layer.id);
    continue;
  }
  // null removes a property (a pattern replaced by a colour)
  layer.paint = Object.fromEntries(
    Object.entries({ ...layer.paint, ...paint }).filter(([, value]) => value !== null),
  );
}
// a layer OpenFreeMap added or renamed would keep its light colours: name it here instead
if (unknown.length) throw new Error(`No dark colours for: ${unknown.join(', ')}`);

style.name = 'GymPin dark (from OpenFreeMap liberty)';
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, `${JSON.stringify(style)}\n`);
console.log(`dark map style → public/map-styles/dark.json (${style.layers.length} layers)`);
