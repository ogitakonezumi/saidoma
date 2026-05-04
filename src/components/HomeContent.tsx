"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { APIProvider } from "@vis.gl/react-google-maps";
import type { Hotel, Venue, SearchResult } from "@/types";
import { findNearestStations } from "@/lib/nearestStations";
import { addHistory } from "@/lib/searchHistory";
import SearchBar from "./SearchBar";
import HotelList from "./HotelList";
import MapView from "./MapView";

export default function HomeContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [venue, setVenue] = useState<Venue | null>(null);
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchRadius, setSearchRadius] = useState<number | null>(null);
  const [activeHotelId, setActiveHotelId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"map" | "list">("list");
  const [scrollToHotelId, setScrollToHotelId] = useState<string | null>(null);

  const searchHotels = useCallback(async (v: Venue) => {
    setIsLoading(true);
    setError(null);
    setHotels([]);

    try {
      const params = new URLSearchParams({
        lat: String(v.lat),
        lng: String(v.lng),
        place_id: v.placeId,
        name: v.name,
        address: v.address,
      });
      const res = await fetch(`/api/hotels?${params.toString()}`);
      if (!res.ok) {
        const body = (await res.json()) as { error?: string };
        throw new Error(body.error ?? "検索に失敗しました");
      }
      const result = (await res.json()) as SearchResult;

      const hotelsWithStations = await Promise.all(
        result.hotels.map(async (h) => ({
          ...h,
          nearbyStations: await findNearestStations(h.lat, h.lng),
        })),
      );

      setVenue(v);
      setHotels(hotelsWithStations);
      setSearchRadius(result.searchRadius);
      addHistory({
        name: v.name,
        placeId: v.placeId,
        lat: v.lat,
        lng: v.lng,
        address: v.address,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "予期しないエラーが発生しました",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleVenueSelect = useCallback(
    (v: Venue) => {
      router.replace(
        `?venue=${encodeURIComponent(v.name)}&place_id=${v.placeId}&lat=${v.lat}&lng=${v.lng}&address=${encodeURIComponent(v.address)}`,
        { scroll: false },
      );
      searchHotels(v);
    },
    [router, searchHotels],
  );

  // URL パラメータから復元
  useEffect(() => {
    const placeId = searchParams.get("place_id");
    const name = searchParams.get("venue");
    const lat = parseFloat(searchParams.get("lat") ?? "");
    const lng = parseFloat(searchParams.get("lng") ?? "");
    const address = searchParams.get("address") ?? "";

    if (placeId && name && !isNaN(lat) && !isNaN(lng)) {
      const v: Venue = { placeId, name, address, lat, lng };
      setVenue(v);
      searchHotels(v);
    }
    // 初回のみ実行
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleHotelClick = useCallback((placeId: string) => {
    setActiveHotelId(placeId);
    setActiveTab("list");
    setScrollToHotelId(placeId);
  }, []);

  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "";

  return (
    <APIProvider apiKey={apiKey} libraries={["places"]}>
      <div className="flex h-screen flex-col bg-gray-50">
        {/* ヘッダー */}
        <header className="shrink-0 border-b border-gray-200 bg-white shadow-sm">
          <div className="mx-auto max-w-screen-xl px-4 py-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <h1 className="shrink-0 text-lg font-bold text-gray-900">
                🎵 ライブ会場周辺ホテル検索
              </h1>
              <div className="flex flex-1 items-center gap-2">
                <SearchBar
                  onVenueSelect={handleVenueSelect}
                  isLoading={isLoading}
                />
              </div>
            </div>
          </div>
        </header>

        {/* モバイルタブ */}
        <div className="shrink-0 border-b border-gray-200 bg-white md:hidden">
          <div className="flex">
            {(["list", "map"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex-1 py-2.5 text-sm font-medium transition-colors ${
                  activeTab === tab
                    ? "border-b-2 border-blue-600 text-blue-600"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                {tab === "list" ? "一覧" : "地図"}
              </button>
            ))}
          </div>
        </div>

        {/* メインコンテンツ */}
        <div className="flex min-h-0 flex-1">
          {/* 地図エリア（PC: 常時表示 / モバイル: タブ制御） */}
          <div
            className={`flex-1 ${activeTab === "map" ? "block" : "hidden"} md:block`}
          >
            <MapView
              venue={venue}
              hotels={hotels}
              activeHotelId={activeHotelId}
              onHotelHover={setActiveHotelId}
              onHotelClick={handleHotelClick}
            />
          </div>

          {/* ホテル一覧エリア */}
          <div
            className={`flex w-full flex-col md:w-96 md:shrink-0 ${
              activeTab === "list" ? "flex" : "hidden md:flex"
            }`}
          >
            <div className="shrink-0 border-b border-gray-200 bg-white px-4 py-3">
              <p className="text-sm font-medium text-gray-700">
                {venue ? (
                  <>
                    <span className="text-blue-600">{venue.name}</span>
                    &nbsp;周辺のホテル
                    {hotels.length > 0 && (
                      <span className="ml-1 text-gray-400">
                        ({hotels.length}件)
                      </span>
                    )}
                  </>
                ) : (
                  "会場を検索してください"
                )}
              </p>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              <HotelList
                hotels={hotels}
                isLoading={isLoading}
                error={error}
                searchRadius={searchRadius}
                activeHotelId={activeHotelId}
                onHotelHover={setActiveHotelId}
                scrollToHotelId={scrollToHotelId}
                onScrollDone={() => setScrollToHotelId(null)}
              />
            </div>
          </div>
        </div>
      </div>
    </APIProvider>
  );
}
