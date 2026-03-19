import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { formatDistanceKm } from '@/src/utils/distance';

type StatsPanelProps = {
  durationText: string;
  distanceMeters: number;
  isTracking: boolean;
  startedAtMs: number | null;
  statusMessage: string | null;
  saveMessage: string | null;
  isSaving: boolean;
  onPrimaryAction: () => void;
};

export function StatsPanel({
  durationText,
  distanceMeters,
  isTracking,
  startedAtMs,
  statusMessage,
  saveMessage,
  isSaving,
  onPrimaryAction,
}: StatsPanelProps) {
  return (
    <View className="absolute bottom-6 left-4 right-4 rounded-3xl border border-slate-200/70 bg-white/95 px-4 py-4 shadow-sm">
      <Text className="text-xs font-medium uppercase tracking-wide text-slate-500">Live stats</Text>

      <View className="mt-3 flex-row gap-3">
        <View className="flex-1 rounded-2xl bg-slate-50 px-3 py-2">
          <Text className="text-xs text-slate-500">Duration</Text>
          <Text className="mt-0.5 text-xl font-semibold text-slate-900">{durationText}</Text>
        </View>
        <View className="flex-1 rounded-2xl bg-slate-50 px-3 py-2">
          <Text className="text-xs text-slate-500">Distance</Text>
          <Text className="mt-0.5 text-xl font-semibold text-slate-900">{formatDistanceKm(distanceMeters)}</Text>
        </View>
      </View>

      <Pressable
        disabled={isSaving}
        className={`mt-4 h-12 flex-row items-center justify-center rounded-2xl ${
          isTracking ? 'bg-rose-600' : 'bg-emerald-600'
        } ${isSaving ? 'opacity-70' : ''}`}
        onPress={onPrimaryAction}>
        {isSaving ? (
          <>
            <ActivityIndicator size="small" color="#ffffff" />
            <Text className="ml-2 text-base font-semibold text-white">Saving...</Text>
          </>
        ) : (
          <Text className="text-base font-semibold text-white">{isTracking ? 'Stop & Save' : 'Start Tracking'}</Text>
        )}
      </Pressable>

      {startedAtMs ? (
        <Text className="mt-2 text-center text-xs text-slate-500">Started: {new Date(startedAtMs).toLocaleTimeString()}</Text>
      ) : null}
      {statusMessage ? <Text className="mt-2 text-center text-xs text-slate-500">{statusMessage}</Text> : null}
      {saveMessage ? <Text className="mt-2 text-center text-xs font-medium text-slate-600">{saveMessage}</Text> : null}
    </View>
  );
}
