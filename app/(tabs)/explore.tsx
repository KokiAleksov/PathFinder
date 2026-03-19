import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import MapView, { LatLng, Polyline, Region, UrlTile } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getMapTilerTileUrlTemplate } from '@/src/config/maptiler';
import { formatDistanceKm } from '@/src/utils/distance';

const ACTIVITIES_STORAGE_KEY = 'pathfinder.activities';

type SavedActivity = {
  id: string;
  date: string;
  distance: number;
  coordinates: LatLng[];
};
type StoredActivity = Omit<SavedActivity, 'id'> & Partial<Pick<SavedActivity, 'id'>>;

export default function HistoryScreen() {
  const router = useRouter();
  const [activities, setActivities] = useState<SavedActivity[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const mapTilerUrlTemplate = getMapTilerTileUrlTemplate();

  const getInitialRegion = (coordinates: LatLng[]): Region | null => {
    if (coordinates.length === 0) {
      return null;
    }

    const first = coordinates[0];
    return {
      latitude: first.latitude,
      longitude: first.longitude,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    };
  };

  const loadActivities = useCallback(async () => {
    try {
      setIsLoading(true);
      const storedActivitiesJson = await AsyncStorage.getItem(ACTIVITIES_STORAGE_KEY);
      const parsedActivities = storedActivitiesJson
        ? (JSON.parse(storedActivitiesJson) as StoredActivity[])
        : [];

      const normalizedActivities: SavedActivity[] = parsedActivities
        .map((activity, index) => ({
          id: activity.id ?? `${activity.date}-${index}`,
          date: activity.date,
          distance: activity.distance,
          coordinates: activity.coordinates ?? [],
        }))
        .sort((a, b) => b.date.localeCompare(a.date));

      setActivities(normalizedActivities);
    } catch {
      setActivities([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadActivities();
    }, [loadActivities])
  );

  return (
    <SafeAreaView className="flex-1 bg-slate-100 px-4" edges={['top']}>
      <Text className="pt-2 text-3xl font-bold text-slate-900">History</Text>
      <Text className="mt-1 text-sm text-slate-500">Your saved activities</Text>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" />
          <Text className="mt-3 text-sm text-slate-500">Loading activities...</Text>
        </View>
      ) : (
        <FlatList
          data={activities}
          keyExtractor={(item) => item.id}
          className="mt-4"
          contentContainerStyle={{ paddingBottom: 32, gap: 12, flexGrow: activities.length === 0 ? 1 : 0 }}
          renderItem={({ item }) => (
            <Pressable
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
              onPress={() => router.push({ pathname: '/activity/[id]', params: { id: item.id } })}>
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center">
                  <View className="h-10 w-10 items-center justify-center rounded-xl bg-brand-50">
                    <Ionicons name="walk-outline" size={20} color="#2563EB" />
                  </View>
                  <View className="ml-3">
                    <Text className="text-base font-semibold text-slate-900">{new Date(item.date).toLocaleString()}</Text>
                    <Text className="mt-0.5 text-sm text-slate-500">Distance: {formatDistanceKm(item.distance)}</Text>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#94A3B8" />
              </View>

              {getInitialRegion(item.coordinates) ? (
                <View className="mt-3 h-28 overflow-hidden rounded-xl border border-slate-200">
                  <MapView
                    style={{ flex: 1 }}
                    mapType={mapTilerUrlTemplate ? 'none' : 'standard'}
                    initialRegion={getInitialRegion(item.coordinates)!}
                    scrollEnabled={false}
                    zoomEnabled={false}
                    rotateEnabled={false}
                    pitchEnabled={false}
                    toolbarEnabled={false}>
                    {mapTilerUrlTemplate ? <UrlTile urlTemplate={mapTilerUrlTemplate} maximumZ={19} /> : null}
                    {item.coordinates.length > 1 ? (
                      <Polyline coordinates={item.coordinates} strokeWidth={4} strokeColor="#2563EB" geodesic />
                    ) : null}
                  </MapView>
                </View>
              ) : null}
            </Pressable>
          )}
          ListEmptyComponent={
            <View className="flex-1 items-center justify-center">
              <Ionicons name="time-outline" size={34} color="#94A3B8" />
              <Text className="mt-2 text-sm text-slate-500">No saved activities yet.</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}
