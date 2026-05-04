"use client";

import { useEffect, useRef } from "react";
import {
  Map,
  AdvancedMarker,
  Pin,
  useMap,
  useMapsLibrary,
} from "@vis.gl/react-google-maps";
import type { Hotel, Venue } from "@/types";

interface MapViewProps {
  venue: Venue | null;
  hotels: Hotel[];
  activeHotelId: string | null;
  onHotelHover: (placeId: string | null) => void;
  onHotelClick: (placeId: string) => void;
}

function MapContent({ venue, hotels, activeHotelId, onHotelHover, onHotelClick }: MapViewProps) {
  const map = useMap();
  const coreLib = useMapsLibrary("core");
  const boundsRef = useRef<google.maps.LatLngBounds | null>(null);

  useEffect(() => {
    if (!map || !coreLib || !venue) return;

    const bounds = new coreLib.LatLngBounds();
    bounds.extend({ lat: venue.lat, lng: venue.lng });
    hotels.forEach((h) => bounds.extend({ lat: h.lat, lng: h.lng }));
    boundsRef.current = bounds;

    map.fitBounds(bounds, { top: 60, right: 20, bottom: 20, left: 20 });
  }, [map, coreLib, venue, hotels]);

  if (!venue) return null;

  return (
    <>
      {/* 会場マーカー */}
      <AdvancedMarker position={{ lat: venue.lat, lng: venue.lng }} title={venue.name}>
        <div className="flex flex-col items-center">
          <div className="rounded-full bg-red-600 px-2 py-1 text-xs font-bold text-white shadow-md whitespace-nowrap max-w-32 truncate">
            {venue.name}
          </div>
          <div className="h-0 w-0 border-x-4 border-t-8 border-x-transparent border-t-red-600" />
        </div>
      </AdvancedMarker>

      {/* ホテルマーカー */}
      {hotels.map((hotel, i) => (
        <AdvancedMarker
          key={hotel.placeId}
          position={{ lat: hotel.lat, lng: hotel.lng }}
          title={hotel.name}
          onMouseEnter={() => onHotelHover(hotel.placeId)}
          onMouseLeave={() => onHotelHover(null)}
          onClick={() => onHotelClick(hotel.placeId)}
        >
          <Pin
            background={activeHotelId === hotel.placeId ? "#1d4ed8" : "#2563eb"}
            borderColor={activeHotelId === hotel.placeId ? "#1e3a8a" : "#1d4ed8"}
            glyphColor="#ffffff"
            glyph={String(i + 1)}
            scale={activeHotelId === hotel.placeId ? 1.3 : 1}
          />
        </AdvancedMarker>
      ))}
    </>
  );
}

export default function MapView(props: MapViewProps) {
  const defaultCenter = props.venue
    ? { lat: props.venue.lat, lng: props.venue.lng }
    : { lat: 35.6895, lng: 139.6917 };

  return (
    <Map
      mapId={process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID ?? "DEMO_MAP_ID"}
      defaultCenter={defaultCenter}
      defaultZoom={props.venue ? 14 : 10}
      gestureHandling="greedy"
      disableDefaultUI={false}
      className="h-full w-full"
    >
      <MapContent {...props} />
    </Map>
  );
}
