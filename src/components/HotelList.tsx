"use client";

import type { Hotel } from "@/types";
import HotelCard from "./HotelCard";

interface HotelListProps {
  hotels: Hotel[];
  isLoading: boolean;
  error: string | null;
  searchRadius: number | null;
  activeHotelId: string | null;
  onHotelHover: (placeId: string | null) => void;
}

export default function HotelList({
  hotels,
  isLoading,
  error,
  searchRadius,
  activeHotelId,
  onHotelHover,
}: HotelListProps) {
  if (isLoading) {
    return (
      <div className="flex flex-col gap-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-32 animate-pulse rounded-lg bg-gray-100" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {error}
      </div>
    );
  }

  if (hotels.length === 0) {
    return (
      <div className="rounded-lg border border-gray-200 bg-gray-50 p-8 text-center text-sm text-gray-500">
        ホテルが見つかりませんでした
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {searchRadius && searchRadius > 1000 && (
        <p className="text-xs text-amber-600">
          半径 {(searchRadius / 1000).toFixed(0)}km 以内で検索しました
        </p>
      )}
      {hotels.length < 10 && (
        <p className="text-xs text-gray-400">
          ※ 周辺に該当するホテルが {hotels.length} 件しか見つかりませんでした
        </p>
      )}
      {hotels.map((hotel, i) => (
        <HotelCard
          key={hotel.placeId}
          hotel={hotel}
          index={i}
          isActive={activeHotelId === hotel.placeId}
          onMouseEnter={() => onHotelHover(hotel.placeId)}
          onMouseLeave={() => onHotelHover(null)}
        />
      ))}
    </div>
  );
}
