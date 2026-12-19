const {
  collectTagsForInterests,
  buildOverpassQuery,
  parseOverpassElements,
  computeConfidence,
} = require('../../src/services/overpassService');

describe('overpassService', () => {
  test('collectTagsForInterests deduplicates shared OSM tags across interests', () => {
    // Both coffee and board_games map to amenity=cafe
    const tags = collectTagsForInterests(['coffee', 'board_games']);
    const cafeCount = tags.filter((t) => t.key === 'amenity' && t.value === 'cafe').length;
    expect(cafeCount).toBe(1);
    expect(tags.some((t) => t.key === 'shop' && t.value === 'games')).toBe(true);
  });

  test('buildOverpassQuery produces valid Overpass QL with radius and coordinates', () => {
    const tags = collectTagsForInterests(['coffee', 'nature']);
    const query = buildOverpassQuery({
      lat: 12.9716,
      lng: 77.5946,
      radiusMeters: 2000,
      tags,
    });
    expect(query).toContain('[out:json][timeout:15];');
    expect(query).toContain('nwr["amenity"="cafe"]["name"](around:2000,12.9716,77.5946);');
    expect(query).toContain('nwr["leisure"="park"]["name"](around:2000,12.9716,77.5946);');
    expect(query).toContain('out center tags 100;');
  });

  test('parseOverpassElements parses nodes and ways, dedupes by type/id, and skips unnamed', () => {
    const fixture = [
      {
        type: 'node',
        id: 100,
        lat: 12.971,
        lon: 77.595,
        tags: {
          name: 'Third Wave Coffee',
          amenity: 'cafe',
          opening_hours: '08:00-23:00',
          website: 'https://thirdwave.example',
        },
      },
      {
        type: 'way',
        id: 100, // same numeric id as node/100, different type -> must NOT be dropped
        center: { lat: 12.976, lon: 77.592 },
        tags: {
          name: 'Cubbon Park',
          leisure: 'park',
          'addr:street': 'Kasturba Road',
        },
      },
      {
        type: 'node',
        id: 100, // duplicate node/100 -> must be dropped
        lat: 12.971,
        lon: 77.595,
        tags: { name: 'Third Wave Coffee Duplicate', amenity: 'cafe' },
      },
      {
        type: 'node',
        id: 200,
        lat: 12.972,
        lon: 77.596,
        tags: { amenity: 'cafe' }, // missing name -> skip
      },
      {
        type: 'way',
        id: 300, // missing center coordinates -> skip
        tags: { name: 'Broken Way', leisure: 'park' },
      },
    ];

    const parsed = parseOverpassElements(fixture);
    expect(parsed).toHaveLength(2);
    expect(parsed[0]).toMatchObject({
      ref: 'node/100',
      name: 'Third Wave Coffee',
      lat: 12.971,
      lng: 77.595,
      categories: ['amenity=cafe'],
      confidence: 2,
      osmUrl: 'https://www.openstreetmap.org/node/100',
    });
    expect(parsed[1]).toMatchObject({
      ref: 'way/100',
      name: 'Cubbon Park',
      lat: 12.976,
      lng: 77.592,
      categories: ['leisure=park'],
      confidence: 1,
    });
  });

  test('computeConfidence counts opening_hours, website, phone, and address tags (0-4)', () => {
    expect(computeConfidence({})).toBe(0);
    expect(
      computeConfidence({
        opening_hours: '09:00-21:00',
        'contact:website': 'https://example.com',
        'contact:phone': '+91123456',
        'addr:housenumber': '42',
      })
    ).toBe(4);
  });
});
