"use client";

import type { Hotel } from "@/types";
import { formatDistance } from "@/lib/distance";

interface HotelCardProps {
  hotel: Hotel;
  index: number;
  isActive: boolean;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
}

export default function HotelCard({
  hotel,
  index,
  isActive,
  onMouseEnter,
  onMouseLeave,
}: HotelCardProps) {
  const linkUrl = hotel.website ?? hotel.googleMapsUrl;
  const linkLabel = hotel.website ? "公式サイト" : "Google Mapsで見る";

  return (
    <div
      id={`hotel-${hotel.placeId}`}
      className={`rounded-lg border p-4 transition-colors ${
        isActive
          ? "border-blue-500 bg-blue-50"
          : "border-gray-200 bg-white hover:border-blue-300"
      }`}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
          {index + 1}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-semibold text-gray-900">
            {hotel.name}
          </h3>
          <p className="mt-0.5 truncate text-xs text-gray-500">
            {hotel.address}
          </p>

          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
            <span className="flex items-center gap-1 text-blue-700 font-medium">
              <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              会場から {formatDistance(hotel.distanceFromVenue)}
            </span>

            {hotel.rating !== undefined && (
              <span className="flex items-center gap-0.5 text-amber-600 font-medium">
                <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 20 20">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
                {hotel.rating.toFixed(1)}
                {hotel.userRatingsTotal !== undefined && (
                  <span className="text-gray-400 font-normal">
                    ({hotel.userRatingsTotal.toLocaleString()}件)
                  </span>
                )}
              </span>
            )}
          </div>

          {hotel.nearbyStations.length > 0 && (
            <div className="mt-2 flex items-start gap-1 text-xs text-gray-600">
              <svg className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
              </svg>
              <span>
                {hotel.nearbyStations
                  .map((s) => `${s.name}駅 徒歩${s.walkMinutes}分`)
                  .join(" / ")}
              </span>
            </div>
          )}

          <div className="mt-3">
            <a
              href={linkUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded bg-blue-600 px-3 py-1 text-xs font-medium text-white hover:bg-blue-700 transition-colors"
            >
              {linkLabel}
              <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
