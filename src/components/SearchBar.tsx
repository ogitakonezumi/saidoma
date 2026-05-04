"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useMapsLibrary } from "@vis.gl/react-google-maps";
import type { Venue, SearchHistoryEntry } from "@/types";
import { getHistory } from "@/lib/searchHistory";

interface SearchBarProps {
  onVenueSelect: (venue: Venue) => void;
  isLoading: boolean;
}

type PlacePrediction = google.maps.places.PlacePrediction;

type Suggestion =
  | { kind: "history"; entry: SearchHistoryEntry }
  | { kind: "prediction"; prediction: PlacePrediction };

export default function SearchBar({ onVenueSelect, isLoading }: SearchBarProps) {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [selectError, setSelectError] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  // コールバック内から常に最新の値を参照するための ref
  const suggestionsRef = useRef<Suggestion[]>([]);
  const queryRef = useRef("");

  const placesLib = useMapsLibrary("places");
  const sessionTokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);

  useEffect(() => {
    if (!placesLib) return;
    sessionTokenRef.current = new placesLib.AutocompleteSessionToken();
  }, [placesLib]);

  // suggestions / query を ref にも同期
  useEffect(() => { suggestionsRef.current = suggestions; }, [suggestions]);
  useEffect(() => { queryRef.current = query; }, [query]);

  const refreshSessionToken = useCallback(() => {
    if (!placesLib) return;
    sessionTokenRef.current = new placesLib.AutocompleteSessionToken();
  }, [placesLib]);

  const fetchPredictions = useCallback(
    async (input: string) => {
      if (!placesLib || input.trim().length < 1) {
        setSuggestions([]);
        return;
      }
      try {
        const { suggestions: raw } =
          await placesLib.AutocompleteSuggestion.fetchAutocompleteSuggestions({
            input,
            sessionToken: sessionTokenRef.current ?? undefined,
            includedRegionCodes: ["jp"],
            language: "ja",
          });
        setSuggestions(
          raw
            .filter((s) => s.placePrediction !== null)
            .map((s) => ({ kind: "prediction" as const, prediction: s.placePrediction! })),
        );
      } catch (err) {
        console.error("[SearchBar] fetchAutocompleteSuggestions failed:", err);
        setSuggestions([]);
      }
    },
    [placesLib],
  );

  useEffect(() => {
    const timer = setTimeout(() => fetchPredictions(query), 200);
    return () => clearTimeout(timer);
  }, [query, fetchPredictions]);

  const handleFocus = () => {
    setSelectError(null);
    if (queryRef.current.trim().length === 0) {
      const history = getHistory();
      setSuggestions(history.map((entry) => ({ kind: "history", entry })));
    }
    setOpen(true);
    setActiveIndex(-1);
  };

  // prediction → Venue の解決（query 非依存）
  const resolveVenue = async (prediction: PlacePrediction): Promise<Venue> => {
    const place = prediction.toPlace();
    await place.fetchFields({
      fields: ["id", "displayName", "formattedAddress", "location"],
    });
    if (!place.location) throw new Error("位置情報を取得できませんでした");
    return {
      placeId: place.id ?? prediction.placeId,
      name: place.displayName ?? prediction.mainText?.text ?? prediction.text.text,
      address: place.formattedAddress ?? "",
      lat: place.location.lat(),
      lng: place.location.lng(),
    };
  };

  const commitVenue = useCallback(
    (venue: Venue) => {
      setQuery(venue.name);
      setOpen(false);
      setSuggestions([]);
      refreshSessionToken();
      onVenueSelect(venue);
    },
    [onVenueSelect, refreshSessionToken],
  );

  const handleSelect = useCallback(
    async (suggestion: Suggestion) => {
      setSelectError(null);
      if (suggestion.kind === "history") {
        const { entry } = suggestion;
        setQuery(entry.name);
        setOpen(false);
        setSuggestions([]);
        onVenueSelect({ placeId: entry.placeId, name: entry.name, address: entry.address, lat: entry.lat, lng: entry.lng });
        return;
      }
      try {
        const venue = await resolveVenue(suggestion.prediction);
        commitVenue(venue);
      } catch (err) {
        console.error("[SearchBar] place.fetchFields failed:", err);
        setSelectError("会場情報の取得に失敗しました。もう一度選択してください。");
      }
    },
    [commitVenue, onVenueSelect],
  );

  // 検索ボタン / Enter キー（候補選択なし）から呼ばれる
  const handleSubmit = useCallback(async () => {
    setSelectError(null);
    const currentSuggestions = suggestionsRef.current;
    const currentQuery = queryRef.current;

    const firstPrediction = currentSuggestions.find((s) => s.kind === "prediction");
    if (firstPrediction) {
      await handleSelect(firstPrediction);
      return;
    }

    if (!placesLib || currentQuery.trim().length === 0) return;

    try {
      const { suggestions: raw } =
        await placesLib.AutocompleteSuggestion.fetchAutocompleteSuggestions({
          input: currentQuery,
          sessionToken: sessionTokenRef.current ?? undefined,
          includedRegionCodes: ["jp"],
          language: "ja",
        });
      const first = raw.find((s) => s.placePrediction !== null);
      if (!first?.placePrediction) {
        setSelectError("会場が見つかりませんでした。別のキーワードを試してください。");
        return;
      }
      const venue = await resolveVenue(first.placePrediction);
      commitVenue(venue);
    } catch (err) {
      console.error("[SearchBar] handleSubmit failed:", err);
      setSelectError("検索に失敗しました。APIキーの設定を確認してください。");
    }
  }, [handleSelect, placesLib, commitVenue]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const current = suggestionsRef.current;
      if (open && activeIndex >= 0 && current[activeIndex]) {
        handleSelect(current[activeIndex]);
      } else {
        setOpen(false);
        handleSubmit();
      }
      return;
    }
    if (!open || suggestions.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, suggestions.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, -1));
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (
        !dropdownRef.current?.contains(e.target as Node) &&
        !inputRef.current?.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div className="relative flex-1">
      <div className={`flex items-center gap-2 rounded-lg border bg-white px-3 shadow-sm focus-within:ring-1 ${selectError ? "border-red-400 focus-within:ring-red-400" : "border-gray-300 focus-within:border-blue-500 focus-within:ring-blue-500"}`}>
        <svg className="h-4 w-4 shrink-0 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIndex(-1);
            setSelectError(null);
            if (!open) setOpen(true);
          }}
          onFocus={handleFocus}
          onKeyDown={handleKeyDown}
          placeholder="会場名・住所を入力（例：さいたまスーパーアリーナ）"
          className="w-full bg-transparent py-3 text-sm text-gray-900 placeholder-gray-400 outline-none"
          disabled={isLoading}
          autoComplete="off"
        />
        <button
          type="button"
          onClick={() => { setOpen(false); handleSubmit(); }}
          disabled={isLoading || query.trim().length === 0}
          className="shrink-0 rounded bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-40 transition-colors"
        >
          {isLoading ? (
            <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
          ) : "検索"}
        </button>
      </div>

      {selectError && (
        <p className="mt-1 text-xs text-red-600">{selectError}</p>
      )}

      {open && suggestions.length > 0 && (
        <div
          ref={dropdownRef}
          className="absolute left-0 right-0 top-full z-50 mt-1 overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg"
        >
          {suggestions.map((s, i) => (
            <button
              key={s.kind === "history" ? `hist-${s.entry.placeId}` : s.prediction.placeId}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => handleSelect(s)}
              className={`flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm hover:bg-gray-50 ${i === activeIndex ? "bg-blue-50" : ""}`}
            >
              {s.kind === "history" ? (
                <>
                  <svg className="h-4 w-4 shrink-0 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <div>
                    <div className="font-medium text-gray-900">{s.entry.name}</div>
                    <div className="text-xs text-gray-400">{s.entry.address}</div>
                  </div>
                </>
              ) : (
                <>
                  <svg className="h-4 w-4 shrink-0 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  </svg>
                  <div>
                    <div className="font-medium text-gray-900">
                      {s.prediction.mainText?.text ?? s.prediction.text.text}
                    </div>
                    <div className="text-xs text-gray-400">
                      {s.prediction.secondaryText?.text ?? ""}
                    </div>
                  </div>
                </>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
