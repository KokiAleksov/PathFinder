import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocalSearchParams } from 'expo-router';
import MapView, { LatLng, Marker, Polyline, Region, UrlTile } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getMapTilerTileUrlTemplate, hasMapTilerKey } from '@/src/config/maptiler';
import { formatDistanceKm } from '@/src/utils/distance';

const ACTIVITIES_STORAGE_KEY = 'pathfinder.activities';

type SavedActivity = {
  id: string;
  date: string;
  distance: number;
  coordinates: LatLng[];
};
type StoredActivity = Omit<SavedActivity, 'id'> & Partial<Pick<SavedActivity, 'id'>>;

export default function ActivityDetailScreen() {
  const mapRef = useRef<MapView | null>(null);
  const mapTilerUrlTemplate = getMapTilerTileUrlTemplate();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [loading, setLoading] = useState(true);
  const [activity, setActivity] = useState<SavedActivity | null>(null);

  useEffect(() => {
    const loadActivity = async () => {
      try {
        const storedActivitiesJson = await AsyncStorage.getItem(ACTIVITIES_STORAGE_KEY);
        const parsedActivities = storedActivitiesJson
          ? (JSON.parse(storedActivitiesJson) as StoredActivity[])
          : [];

        const normalizedActivities: SavedActivity[] = parsedActivities.map((item, index) => ({
          id: item.id ?? `${item.date}-${index}`,
          date: item.date,
          distance: item.distance,
          coordinates: item.coordinates ?? [],
        }));

        const foundActivity = normalizedActivities.find((item) => item.id === id) ?? null;
        setActivity(foundActivity);
      } catch {
        setActivity(null);
      } finally {
        setLoading(false);
      }
    };

    void loadActivity();
  }, [id]);

  const region = useMemo<Region | null>(() => {
    if (!activity || activity.coordinates.length === 0) {
      return null;
    }

    if (activity.coordinates.length === 1) {
      const first = activity.coordinates[0];
      return {
        latitude: first.latitude,
        longitude: first.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      };
    }

    const latitudes = activity.coordinates.map((coordinate) => coordinate.latitude);
    const longitudes = activity.coordinates.map((coordinate) => coordinate.longitude);
    const minLat = Math.min(...latitudes);
    const maxLat = Math.max(...latitudes);
    const minLng = Math.min(...longitudes);
    const maxLng = Math.max(...longitudes);

    const centerLat = (minLat + maxLat) / 2;
    const centerLng = (minLng + maxLng) / 2;
    const latDelta = Math.max((maxLat - minLat) * 1.8, 0.008);
    const lngDelta = Math.max((maxLng - minLng) * 1.8, 0.008);

    return {
      latitude: centerLat,
      longitude: centerLng,
      latitudeDelta: latDelta,
      longitudeDelta: lngDelta,
    };
  }, [activity]);

  const startPoint = activity?.coordinates[0] ?? null;
  const endPoint = activity?.coordinates[activity.coordinates.length - 1] ?? null;

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-100">
        <ActivityIndicator size="large" />
        <Text className="mt-3 text-sm text-slate-500">Loading activity...</Text>
      </View>
    );
  }

  if (!activity) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-100 px-6">
        <Text className="text-lg font-semibold text-slate-900">Activity not found</Text>
      </View>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-slate-100" edges={['bottom']}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}>
        <View className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <View className="flex-row items-center justify-between">
            <Text className="text-sm font-medium text-slate-500">Recorded on</Text>
            <View className="h-8 w-8 items-center justify-center rounded-lg bg-brand-50">
              <Ionicons name="calendar-outline" size={16} color="#2563EB" />
            </View>
          </View>
          <Text className="mt-1 text-base font-semibold text-slate-900">{new Date(activity.date).toLocaleString()}</Text>

          <View className="mt-4 flex-row gap-3">
            <View className="flex-1 rounded-xl bg-slate-50 px-3 py-2">
              <Text className="text-xs text-slate-500">Distance</Text>
              <Text className="mt-0.5 text-lg font-semibold text-slate-900">{formatDistanceKm(activity.distance)}</Text>
            </View>
            <View className="flex-1 rounded-xl bg-slate-50 px-3 py-2">
              <Text className="text-xs text-slate-500">Points</Text>
              <Text className="mt-0.5 text-lg font-semibold text-slate-900">{activity.coordinates.length}</Text>
            </View>
          </View>

          <View className="mt-4 gap-2 rounded-xl bg-slate-50 px-3 py-3">
            {startPoint ? (
              <View className="flex-row items-start">
                <Text className="w-14 text-xs font-medium text-slate-500">Start</Text>
                <Text className="flex-1 text-xs text-slate-700">
                  {startPoint.latitude.toFixed(5)}, {startPoint.longitude.toFixed(5)}
                </Text>
              </View>
            ) : null}
            {endPoint ? (
              <View className="flex-row items-start">
                <Text className="w-14 text-xs font-medium text-slate-500">End</Text>
                <Text className="flex-1 text-xs text-slate-700">
                  {endPoint.latitude.toFixed(5)}, {endPoint.longitude.toFixed(5)}
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        <View className="mt-4">
          <Text className="mb-2 text-sm font-medium text-slate-600">Route Map</Text>
          {region ? (
            <View className="h-80 overflow-hidden rounded-2xl border border-slate-200">
              <MapView
                ref={mapRef}
                style={styles.map}
                mapType="standard"
                initialRegion={region}
                scrollEnabled
                zoomEnabled
                rotateEnabled
                pitchEnabled={false}
                toolbarEnabled={false}>
                {mapTilerUrlTemplate ? <UrlTile urlTemplate={mapTilerUrlTemplate} maximumZ={22} /> : null}
                {activity.coordinates.length > 1 ? (
                  <Polyline coordinates={activity.coordinates} strokeWidth={5} strokeColor="#2563EB" geodesic />
                ) : null}
                {startPoint ? <Marker coordinate={startPoint} pinColor="#16A34A" title="Start" /> : null}
                {endPoint ? <Marker coordinate={endPoint} pinColor="#DC2626" title="End" /> : null}
              </MapView>
            </View>
          ) : (
            <View className="h-44 items-center justify-center rounded-2xl border border-slate-200 bg-white">
              <Text className="text-sm text-slate-500">No coordinates available.</Text>
            </View>
          )}
        </View>

        {!hasMapTilerKey ? (
          <View className="mt-3 self-start rounded-full bg-amber-100 px-3 py-1">
            <Text className="text-xs font-medium text-amber-800">MapTiler key missing</Text>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  map: {
    flex: 1,
  },
});
