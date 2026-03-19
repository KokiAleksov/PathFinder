const MAPTILER_STYLE = 'base-v4';
const MAPTILER_API_KEY = process.env.EXPO_PUBLIC_MAPTILER_KEY?.trim();

export const hasMapTilerKey = Boolean(MAPTILER_API_KEY);

export const getMapTilerTileUrlTemplate = () => {
  if (!MAPTILER_API_KEY) {
    return null;
  }

  return `https://api.maptiler.com/maps/${MAPTILER_STYLE}/{z}/{x}/{y}.png?key=${MAPTILER_API_KEY}`;
};
