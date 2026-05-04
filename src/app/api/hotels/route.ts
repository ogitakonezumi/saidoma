import { NextRequest, NextResponse } from "next/server";
import { haversineDistance } from "@/lib/distance";

const PLACES_API_BASE = "https://places.googleapis.com/v1";
const SEARCH_RADII = [1000, 2000, 3000];
const TARGET_COUNT = 10;
const MAX_FETCH_COUNT = 20;

const EXCLUDE_KEYWORDS = [
  "旅館",
  "カプセル",
  "ゲストハウス",
  "ホステル",
  "ユースホステル",
  "民宿",
  "民泊",
  // 法人格（会社・事務所）
  "株式会社",
  "有限会社",
  "合同会社",
  "㈱",
  "㈲",
];

const LODGING_TYPES = new Set([
  "hotel",
  "lodging",
  "motel",
  "extended_stay_hotel",
  "resort_hotel",
  "boutique_hotel",
  "budget_japanese_inn",
]);

interface PlaceResult {
  id: string;
  displayName?: { text: string; languageCode: string };
  formattedAddress?: string;
  location?: { latitude: number; longitude: number };
  types?: string[];
  rating?: number;
  userRatingCount?: number;
  websiteUri?: string;
  googleMapsUri?: string;
}

function isExcluded(name: string): boolean {
  return EXCLUDE_KEYWORDS.some((kw) => name.includes(kw));
}

function isLodging(types: string[] | undefined): boolean {
  return (types ?? []).some((t) => LODGING_TYPES.has(t));
}

async function fetchNearbyHotels(
  lat: number,
  lng: number,
  radius: number,
  apiKey: string,
): Promise<PlaceResult[]> {
  const res = await fetch(`${PLACES_API_BASE}/places:searchNearby`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask": [
        "places.id",
        "places.displayName",
        "places.formattedAddress",
        "places.location",
        "places.types",
        "places.rating",
        "places.userRatingCount",
        "places.websiteUri",
        "places.googleMapsUri",
      ].join(","),
    },
    body: JSON.stringify({
      includedPrimaryTypes: ["hotel", "motel", "extended_stay_hotel", "resort_hotel"],
      maxResultCount: MAX_FETCH_COUNT,
      locationRestriction: {
        circle: {
          center: { latitude: lat, longitude: lng },
          radius,
        },
      },
    }),
  });

  if (!res.ok) {
    throw new Error(`Places API error: ${res.status}`);
  }

  const data = (await res.json()) as { places?: PlaceResult[] };
  return data.places ?? [];
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const lat = parseFloat(searchParams.get("lat") ?? "");
  const lng = parseFloat(searchParams.get("lng") ?? "");
  const venuePlaceId = searchParams.get("place_id") ?? "";
  const venueName = searchParams.get("name") ?? "";
  const venueAddress = searchParams.get("address") ?? "";

  if (isNaN(lat) || isNaN(lng)) {
    return NextResponse.json(
      { error: "lat / lng が不正です" },
      { status: 400 },
    );
  }

  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "サーバー設定エラー" },
      { status: 500 },
    );
  }

  let allResults: PlaceResult[] = [];
  let usedRadius = SEARCH_RADII[0];

  for (const radius of SEARCH_RADII) {
    usedRadius = radius;
    const places = await fetchNearbyHotels(lat, lng, radius, apiKey);
    const filtered = places.filter(
      (p) => isLodging(p.types) && !isExcluded(p.displayName?.text ?? ""),
    );
    if (filtered.length >= TARGET_COUNT) {
      allResults = filtered;
      break;
    }
    allResults = filtered;
  }

  const hotels = allResults
    .map((p) => ({
      placeId: p.id,
      name: p.displayName?.text ?? "",
      address: p.formattedAddress ?? "",
      lat: p.location?.latitude ?? 0,
      lng: p.location?.longitude ?? 0,
      distanceFromVenue: haversineDistance(
        lat,
        lng,
        p.location?.latitude ?? 0,
        p.location?.longitude ?? 0,
      ),
      website: p.websiteUri,
      googleMapsUrl:
        p.googleMapsUri ??
        `https://www.google.com/maps/place/?q=place_id:${p.id}`,
      rating: p.rating,
      userRatingsTotal: p.userRatingCount,
    }))
    .sort((a, b) => a.distanceFromVenue - b.distanceFromVenue)
    .slice(0, TARGET_COUNT);

  return NextResponse.json(
    {
      venue: {
        placeId: venuePlaceId,
        name: venueName,
        address: venueAddress,
        lat,
        lng,
      },
      hotels,
      searchRadius: usedRadius,
    },
    {
      headers: {
        "Cache-Control": "s-maxage=3600, stale-while-revalidate=86400",
      },
    },
  );
}
