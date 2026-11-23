/** Free OpenStreetMap vector tiles from OpenFreeMap: no API key, no usage limits. */
export const MAP_STYLES = {
  light: 'https://tiles.openfreemap.org/styles/liberty',
  /** liberty recoloured for dark mode, Apple Maps style (scripts/build-dark-map-style.mjs) */
  dark: '/map-styles/dark.json',
  calm: 'https://tiles.openfreemap.org/styles/positron',
} as const;
