const { haversineMeters, haversineKm, clamp, toLatLng } = require('../../src/utils/geo');

describe('geo utils', () => {
  test('haversineMeters returns 0 for identical coordinates', () => {
    const p = { lat: 12.9716, lng: 77.5946 };
    expect(haversineMeters(p, p)).toBe(0);
  });

  test('haversineKm matches known distance between MG Road and Indiranagar (~5 km)', () => {
    const mgRoad = { lat: 12.9756, lng: 77.6066 };
    const indiranagar = { lat: 12.9784, lng: 77.6408 };
    const km = haversineKm(mgRoad, indiranagar);
    expect(km).toBeGreaterThan(3.4);
    expect(km).toBeLessThan(4.2);
  });

  test('clamp restricts values to [min, max]', () => {
    expect(clamp(500, 1500, 5000)).toBe(1500);
    expect(clamp(7000, 1500, 5000)).toBe(5000);
    expect(clamp(2500, 1500, 5000)).toBe(2500);
  });

  test('toLatLng converts GeoJSON [lng, lat] to { lat, lng } and rejects invalid points', () => {
    expect(toLatLng({ type: 'Point', coordinates: [77.6408, 12.9784] })).toEqual({
      lat: 12.9784,
      lng: 77.6408,
    });
    expect(toLatLng(null)).toBeNull();
    expect(toLatLng({ coordinates: [77.64] })).toBeNull();
  });
});
