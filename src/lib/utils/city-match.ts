export interface SavedCity {
	name: string;
	country: string;
	lat: number;
	lon: number;
}

export const CITY_MATCH_TOLERANCE = 0.03;

export function makeCityKey(lat: number, lon: number): string {
	return `${lat.toFixed(3)},${lon.toFixed(3)}`;
}

/**
 * Compares two coordinates using both latitude and longitude so distinct cities
 * sharing a name (e.g. London, UK vs London, Ontario) never collide.
 */
export function isSameCity(
	a: { lat: number | null; lon: number | null },
	b: { lat: number | null; lon: number | null },
	tolerance = CITY_MATCH_TOLERANCE
): boolean {
	if (a.lat === null || a.lon === null || b.lat === null || b.lon === null) return false;
	return Math.abs(a.lat - b.lat) < tolerance && Math.abs(a.lon - b.lon) < tolerance;
}

export function mergeCityLists(saved: SavedCity[], quick: SavedCity[], max = 6): SavedCity[] {
	const merged = [...saved];
	for (const q of quick) {
		if (!merged.some((s) => isSameCity(s, q))) {
			merged.push(q);
		}
	}
	return merged.slice(0, max);
}
