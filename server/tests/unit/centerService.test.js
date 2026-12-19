const { computeGeometricMedian, computeSearchGeometry } = require('../../src/services/centerService');

describe('centerService', () => {
  test('throws on empty points array', () => {
    expect(() => computeGeometricMedian([])).toThrow();
  });

  test('returns identical point when all points match', () => {
    const p = { lat: 12.97, lng: 77.59 };
    const median = computeGeometricMedian([p, p, p]);
    expect(median.lat).toBeCloseTo(12.97, 6);
    expect(median.lng).toBeCloseTo(77.59, 6);
  });

  test('returns midpoint for two distinct points', () => {
    const median = computeGeometricMedian([
      { lat: 12.9, lng: 77.5 },
      { lat: 13.0, lng: 77.7 },
    ]);
    expect(median.lat).toBeCloseTo(12.95, 4);
    expect(median.lng).toBeCloseTo(77.6, 4);
  });

  test('resists a far-away outlier better than plain arithmetic centroid', () => {
    const points = [
      { lat: 12.97, lng: 77.60 },
      { lat: 12.972, lng: 77.602 },
      { lat: 12.968, lng: 77.598 },
      { lat: 13.35, lng: 78.05 }, // outlier ~55 km away
    ];
    const median = computeGeometricMedian(points);
    const centroidLat = points.reduce((s, p) => s + p.lat, 0) / points.length;
    const centroidLng = points.reduce((s, p) => s + p.lng, 0) / points.length;

    expect(median.lat).toBeLessThan(centroidLat);
    expect(median.lng).toBeLessThan(centroidLng);
  });

  test('computeSearchGeometry clamps initial radius within [1500, 5000]', () => {
    const close = computeSearchGeometry([
      { lat: 12.97, lng: 77.60 },
      { lat: 12.972, lng: 77.602 },
    ]);
    expect(close.initialRadiusMeters).toBe(1500);

    const wide = computeSearchGeometry([
      { lat: 12.80, lng: 77.45 },
      { lat: 13.15, lng: 77.80 },
    ]);
    expect(wide.initialRadiusMeters).toBe(5000);
  });
});
