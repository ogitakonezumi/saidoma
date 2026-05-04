export interface Station {
  id: string;
  name: string;
  lat: number;
  lng: number;
  lines: string[];
}

export interface NearbyStation {
  name: string;
  walkMinutes: number;
  lines: string[];
}

export interface Hotel {
  placeId: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  distanceFromVenue: number;
  nearbyStations: NearbyStation[];
  website?: string;
  googleMapsUrl: string;
  rating?: number;
  userRatingsTotal?: number;
}

export interface Venue {
  placeId: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
}

export interface SearchResult {
  venue: Venue;
  hotels: Hotel[];
  searchRadius: number;
}

export interface SearchHistoryEntry {
  name: string;
  placeId: string;
  lat: number;
  lng: number;
  address: string;
}
