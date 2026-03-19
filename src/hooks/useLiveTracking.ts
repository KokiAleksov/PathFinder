import { useCallback, useEffect, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import * as Location from 'expo-location';
import { Region } from 'react-native-maps';

import { TrackPoint, useTrackingStore } from '@/src/store/useTrackingStore';

const DEFAULT_REGION: Region = {
  latitude: 37.78825,
  longitude: -122.4324,
  latitudeDelta: 0.01,
  longitudeDelta: 0.01,
};

export function useLiveTracking() {
  const locationSubscriptionRef = useRef<Location.LocationSubscription | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const isTracking = useTrackingStore((state) => state.isTracking);
  const setLoadingLocation = useTrackingStore((state) => state.setLoadingLocation);
  const setPermission = useTrackingStore((state) => state.setPermission);
  const setRegion = useTrackingStore((state) => state.setRegion);
  const setStatusMessage = useTrackingStore((state) => state.setStatusMessage);
  const resetSession = useTrackingStore((state) => state.resetSession);
  const startSession = useTrackingStore((state) => state.startSession);
  const stopSession = useTrackingStore((state) => state.stopSession);
  const tickDuration = useTrackingStore((state) => state.tickDuration);
  const addPoint = useTrackingStore((state) => state.addPoint);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const clearWatch = useCallback(() => {
    locationSubscriptionRef.current?.remove();
    locationSubscriptionRef.current = null;
  }, []);

  const stopTracking = useCallback(() => {
    clearWatch();
    clearTimer();
    stopSession();
  }, [clearTimer, clearWatch, stopSession]);

  const requestForegroundPermission = useCallback(async () => {
    const existing = await Location.getForegroundPermissionsAsync();
    if (existing.status === 'granted') {
      setPermission('granted');
      return true;
    }

    const requested = await Location.requestForegroundPermissionsAsync();
    if (requested.status !== 'granted') {
      setPermission('denied', 'Location permission denied. Enable it in settings to start tracking.');
      return false;
    }

    setPermission('granted');
    return true;
  }, [setPermission]);

  const initializeLocation = useCallback(async () => {
    // Show a map immediately while resolving permissions and precise GPS.
    setRegion(DEFAULT_REGION);
    setLoadingLocation(true);
    try {
      const granted = await requestForegroundPermission();
      if (!granted) {
        return;
      }

      const lastKnown = await Location.getLastKnownPositionAsync();
      if (lastKnown) {
        setRegion({
          latitude: lastKnown.coords.latitude,
          longitude: lastKnown.coords.longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        });
      }

      const current = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      setRegion({
        latitude: current.coords.latitude,
        longitude: current.coords.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      });
    } catch {
      setStatusMessage('Unable to determine current location.');
      setRegion(DEFAULT_REGION);
    } finally {
      setLoadingLocation(false);
    }
  }, [requestForegroundPermission, setLoadingLocation, setRegion, setStatusMessage]);

  const startTracking = useCallback(async () => {
    const granted = await requestForegroundPermission();
    if (!granted) {
      return false;
    }

    try {
      const startedAt = Date.now();
      resetSession();
      startSession(startedAt);
      setStatusMessage(null);

      const first = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      addPoint({
        latitude: first.coords.latitude,
        longitude: first.coords.longitude,
        timestamp: first.timestamp,
        accuracy: first.coords.accuracy,
      });

      clearTimer();
      timerRef.current = setInterval(() => {
        tickDuration(Date.now());
      }, 1000);

      clearWatch();
      locationSubscriptionRef.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.BestForNavigation,
          timeInterval: 3000,
          distanceInterval: 2,
          mayShowUserSettingsDialog: true,
        },
        (location) => {
          const point: TrackPoint = {
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
            timestamp: location.timestamp,
            accuracy: location.coords.accuracy,
          };

          addPoint(point);
        }
      );

      return true;
    } catch {
      stopTracking();
      setStatusMessage('Unable to start tracking.');
      return false;
    }
  }, [
    addPoint,
    clearTimer,
    clearWatch,
    requestForegroundPermission,
    resetSession,
    setStatusMessage,
    startSession,
    stopTracking,
    tickDuration,
  ]);

  useEffect(() => {
    void initializeLocation();

    return () => {
      clearWatch();
      clearTimer();
    };
  }, [clearTimer, clearWatch, initializeLocation]);

  useEffect(() => {
    const onAppStateChange = (nextState: AppStateStatus) => {
      if (nextState !== 'active' && isTracking) {
        stopTracking();
        setStatusMessage('Tracking paused when app moved to background.');
      }
    };

    const subscription = AppState.addEventListener('change', onAppStateChange);
    return () => {
      subscription.remove();
    };
  }, [isTracking, setStatusMessage, stopTracking]);

  return {
    initializeLocation,
    startTracking,
    stopTracking,
  };
}
