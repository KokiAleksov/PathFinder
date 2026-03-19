import { LatLng } from 'react-native-maps';

const EARTH_RADIUS_METERS = 6371000;

const toRadians = (value: number) => (value * Math.PI) / 180;

export const haversineDistanceMeters = (start: LatLng, end: LatLng) => {
  const deltaLat = toRadians(end.latitude - start.latitude);
  const deltaLon = toRadians(end.longitude - start.longitude);

  const a =
    Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
    Math.cos(toRadians(start.latitude)) *
      Math.cos(toRadians(end.latitude)) *
      Math.sin(deltaLon / 2) *
      Math.sin(deltaLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_METERS * c;
};

export const calculateTotalDistanceMeters = (coordinates: LatLng[]) => {
  if (coordinates.length < 2) {
    return 0;
  }

  let total = 0;
  for (let index = 1; index < coordinates.length; index += 1) {
    total += haversineDistanceMeters(coordinates[index - 1], coordinates[index]);
  }

  return total;
};

export const formatDistanceKm = (distanceMeters: number) => `${(distanceMeters / 1000).toFixed(2)} km`;
