import type { Station, NearbyStation } from "@/types";
import { haversineDistance, toWalkMinutes } from "./distance";

const MAX_WALK_DISTANCE_M = 1600; // 徒歩20分上限
const MAX_STATIONS = 3;

let cache: Station[] | null = null;

async function loadStations(): Promise<Station[]> {
  if (cache) return cache;
  const res = await fetch("/data/stations.json");
  if (!res.ok) throw new Error("駅データの読み込みに失敗しました");
  cache = (await res.json()) as Station[];
  return cache;
}

export async function findNearestStations(
  lat: number,
  lng: number,
): Promise<NearbyStation[]> {
  const stations = await loadStations();

  const withDistance = stations
    .map((s) => ({
      station: s,
      distance: haversineDistance(lat, lng, s.lat, s.lng),
    }))
    .filter((s) => s.distance <= MAX_WALK_DISTANCE_M)
    .sort((a, b) => a.distance - b.distance)
    .slice(0, MAX_STATIONS);

  return withDistance.map(({ station, distance }) => ({
    name: station.name,
    walkMinutes: toWalkMinutes(distance),
    lines: station.lines,
  }));
}
