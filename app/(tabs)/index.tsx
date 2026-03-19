import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import MapView, { LatLng, Polyline, UrlTile } from 'react-native-maps';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getMapTilerTileUrlTemplate, hasMapTilerKey } from '@/src/config/maptiler';
import { StatsPanel } from '@/src/components/StatsPanel';
import { useLiveTracking } from '@/src/hooks/useLiveTracking';
import { useTrackingStore } from '@/src/store/useTrackingStore';

const ACTIVITIES_STORAGE_KEY = 'pathfinder.activities';

type SavedActivity = {
  id: string;
  date: string;
  distance: number;
  coordinates: LatLng[];
};

export default function MapScreen() {
  const mapRef = useRef<MapView | null>(null);
  const insets = useSafeAreaInsets();
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const isLoadingLocation = useTrackingStore((state) => state.isLoadingLocation);
  const permissionState = useTrackingStore((state) => state.permissionState);
  const permissionMessage = useTrackingStore((state) => state.permissionMessage);
  const statusMessage = useTrackingStore((state) => state.statusMessage);
  const isTracking = useTrackingStore((state) => state.isTracking);
  const region = useTrackingStore((state) => state.region);
  const points = useTrackingStore((state) => state.points);
  const distanceMeters = useTrackingStore((state) => state.distanceMeters);
  const durationSeconds = useTrackingStore((state) => state.durationSeconds);
  const startedAtMs = useTrackingStore((state) => state.startedAtMs);

  const { initializeLocation, startTracking, stopTracking } = useLiveTracking();
  const mapTilerUrlTemplate = getMapTilerTileUrlTemplate();

  const pathCoordinates = useMemo<LatLng[]>(
    () => points.map((point) => ({ latitude: point.latitude, longitude: point.longitude })),
    [points]
  );

  const saveActivity = async () => {
    if (pathCoordinates.length === 0) {
      setSaveMessage('No coordinates to save.');
      return;
    }

    const newActivity: SavedActivity = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      date: new Date().toISOString(),
      distance: Number(distanceMeters.toFixed(2)),
      coordinates: pathCoordinates,
    };

    try {
      setIsSaving(true);
      const storedActivitiesJson = await AsyncStorage.getItem(ACTIVITIES_STORAGE_KEY);
      const storedActivities: SavedActivity[] = storedActivitiesJson
        ? (JSON.parse(storedActivitiesJson) as SavedActivity[])
        : [];

      const nextActivities = [newActivity, ...storedActivities];

      await AsyncStorage.setItem(ACTIVITIES_STORAGE_KEY, JSON.stringify(nextActivities));
      setSaveMessage('Activity saved.');
    } catch {
      setSaveMessage('Failed to save activity.');
    } finally {
      setIsSaving(false);
    }
  };

  const stopAndSaveTracking = async () => {
    stopTracking();
    await saveActivity();
  };

  useEffect(() => {
    setSaveMessage(null);
    setIsSaving(false);
  }, [isTracking]);

  useEffect(() => {
    if (region) {
      mapRef.current?.animateToRegion(region, 600);
    }
  }, [region]);

  const formatDuration = (totalSeconds: number) => {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    return [hours, minutes, seconds].map((unit) => String(unit).padStart(2, '0')).join(':');
  };

  if (!region) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-100 px-6">
        <ActivityIndicator size="large" />
        <Text className="mt-3 text-base text-slate-600">Loading map and your location...</Text>
      </View>
    );
  }

  if (permissionState === 'denied') {
    return (
      <View className="flex-1 items-center justify-center bg-slate-100 px-6">
        <Text className="text-center text-base text-slate-700">
          {permissionMessage ?? 'Location permission is needed for map centering and tracking.'}
        </Text>
        <View className="mt-4 flex-row gap-3">
          <Pressable className="rounded-2xl bg-brand-600 px-4 py-3" onPress={() => void initializeLocation()}>
            <Text className="font-semibold text-white">Try again</Text>
          </Pressable>
          <Pressable className="rounded-2xl bg-slate-800 px-4 py-3" onPress={() => void Linking.openSettings()}>
            <Text className="font-semibold text-white">Open Settings</Text>
          </Pressable>
        </View>
        <Text className="mt-3 text-center text-xs text-slate-500">
          If you denied access before, enable Location for PathFinder in Settings.
        </Text>
      </View>
    );
  }

  if (permissionState === 'unknown') {
    return (
      <View className="flex-1 items-center justify-center bg-slate-100 px-6">
        <ActivityIndicator size="large" />
        <Text className="mt-3 text-center text-base text-slate-600">Requesting location permission...</Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-slate-100">
      <MapView
        ref={mapRef}
        style={styles.map}
        mapType={Platform.OS === 'android' && mapTilerUrlTemplate ? 'none' : 'standard'}
        initialRegion={region}
        showsUserLocation
        followsUserLocation
        showsMyLocationButton>
        {mapTilerUrlTemplate ? <UrlTile urlTemplate={mapTilerUrlTemplate} maximumZ={19} /> : null}
        {pathCoordinates.length > 1 ? (
          <Polyline coordinates={pathCoordinates} strokeWidth={5} strokeColor="#2563EB" geodesic />
        ) : null}
      </MapView>

      {isLoadingLocation ? (
        <View
          className="absolute self-center rounded-full bg-white/95 px-3 py-1"
          style={{ top: insets.top + 8 }}>
          <Text className="text-xs font-medium text-slate-700">Fetching your current location...</Text>
        </View>
      ) : null}

      {!hasMapTilerKey ? (
        <View
          className="absolute self-center rounded-full bg-amber-100 px-3 py-1"
          style={{ top: insets.top + 44 }}>
          <Text className="text-xs font-medium text-amber-800">MapTiler key missing, using default map.</Text>
        </View>
      ) : null}

      <StatsPanel
        durationText={formatDuration(durationSeconds)}
        distanceMeters={distanceMeters}
        isTracking={isTracking}
        startedAtMs={startedAtMs}
        statusMessage={statusMessage}
        saveMessage={saveMessage}
        isSaving={isSaving}
        onPrimaryAction={() => {
          if (isSaving) {
            return;
          }

          if (isTracking) {
            void stopAndSaveTracking();
            return;
          }

          void startTracking();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  map: {
    flex: 1,
  },
});
