import { LatLng, Region } from 'react-native-maps';
import { create } from 'zustand';
import { calculateTotalDistanceMeters, haversineDistanceMeters } from '@/src/utils/distance';

type PermissionState = 'unknown' | 'granted' | 'denied';

export type TrackPoint = LatLng & {
  timestamp: number;
  accuracy?: number | null;
};

type TrackingStoreState = {
  isTracking: boolean;
  isLoadingLocation: boolean;
  permissionState: PermissionState;
  permissionMessage: string | null;
  statusMessage: string | null;
  region: Region | null;
  startedAtMs: number | null;
  durationSeconds: number;
  distanceMeters: number;
  points: TrackPoint[];
  setLoadingLocation: (loading: boolean) => void;
  setPermission: (state: PermissionState, message?: string | null) => void;
  setStatusMessage: (message: string | null) => void;
  setRegion: (region: Region) => void;
  resetSession: () => void;
  startSession: (startedAtMs: number) => void;
  stopSession: () => void;
  tickDuration: (nowMs: number) => void;
  addPoint: (point: TrackPoint) => void;
};

const MIN_DISTANCE_METERS = 0.8;
const MAX_GLITCH_SPEED_METERS_PER_SECOND = 25;

export const useTrackingStore = create<TrackingStoreState>((set) => ({
  isTracking: false,
  isLoadingLocation: true,
  permissionState: 'unknown',
  permissionMessage: null,
  statusMessage: null,
  region: null,
  startedAtMs: null,
  durationSeconds: 0,
  distanceMeters: 0,
  points: [],
  setLoadingLocation: (loading) => set({ isLoadingLocation: loading }),
  setPermission: (state, message = null) =>
    set({
      permissionState: state,
      permissionMessage: message,
    }),
  setStatusMessage: (message) => set({ statusMessage: message }),
  setRegion: (region) => set({ region }),
  resetSession: () =>
    set({
      points: [],
      distanceMeters: 0,
      durationSeconds: 0,
      startedAtMs: null,
      statusMessage: null,
    }),
  startSession: (startedAtMs) =>
    set({
      isTracking: true,
      startedAtMs,
      durationSeconds: 0,
      distanceMeters: 0,
      points: [],
      statusMessage: null,
    }),
  stopSession: () => set({ isTracking: false }),
  tickDuration: (nowMs) =>
    set((state) => {
      if (!state.startedAtMs || !state.isTracking) {
        return state;
      }

      return {
        durationSeconds: Math.max(0, Math.floor((nowMs - state.startedAtMs) / 1000)),
      };
    }),
  addPoint: (point) =>
    set((state) => {
      const prevPoint = state.points[state.points.length - 1];

      if (!prevPoint) {
        return { points: [point] };
      }

      const deltaTimeSec = (point.timestamp - prevPoint.timestamp) / 1000;
      if (deltaTimeSec <= 0) {
        return state;
      }

      const segmentDistance = haversineDistanceMeters(prevPoint, point);
      if (segmentDistance < MIN_DISTANCE_METERS) {
        return state;
      }

      const speed = segmentDistance / deltaTimeSec;
      if (speed > MAX_GLITCH_SPEED_METERS_PER_SECOND) {
        return state;
      }

      const nextPoints = [...state.points, point];
      return {
        points: nextPoints,
        distanceMeters: calculateTotalDistanceMeters(nextPoints),
      };
    }),
}));
