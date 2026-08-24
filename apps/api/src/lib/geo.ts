// Haversine distance in kilometers. Ported from the `_distance`/`_distance_km`
// helpers duplicated across backend/app/services/challenges.py and
// verification.py — consolidated here since both TS ports need it.
export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const [rlat1, rlon1, rlat2, rlon2] = [toRad(lat1), toRad(lon1), toRad(lat2), toRad(lon2)];
  const h =
    Math.sin((rlat2 - rlat1) / 2) ** 2 +
    Math.cos(rlat1) * Math.cos(rlat2) * Math.sin((rlon2 - rlon1) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
