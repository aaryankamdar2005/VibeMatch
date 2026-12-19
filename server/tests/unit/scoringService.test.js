const { scoreCandidate, scoreCandidates } = require('../../src/services/scoringService');

describe('scoringService', () => {
  const participants = [
    { name: 'Asha', interests: ['coffee', 'books'] },
    { name: 'Ravi', interests: ['coffee', 'food'] },
  ];

  test('excludes venues with 0 interest coverage', () => {
    const cinema = {
      ref: 'node/1',
      name: 'PVR',
      lat: 12.97,
      lng: 77.60,
      categories: ['amenity=cinema'],
      confidence: 2,
      osmUrl: 'https://www.openstreetmap.org/node/1',
    };
    const res = scoreCandidate({
      venue: cinema,
      participants,
      travelSeconds: [600, 600],
    });
    expect(res).toBeNull();
  });

  test('handles zero travel time without dividing by zero (fairness = 1, convenience = 1)', () => {
    const cafe = {
      ref: 'node/2',
      name: 'Zero Min Cafe',
      lat: 12.97,
      lng: 77.60,
      categories: ['amenity=cafe'],
      confidence: 3,
      osmUrl: 'https://www.openstreetmap.org/node/2',
    };
    const res = scoreCandidate({
      venue: cafe,
      participants,
      travelSeconds: [0, 0],
    });
    expect(res.score).toBe(100);
    expect(res.reasons.some((r) => r.includes('Asha and Ravi both like coffee'))).toBe(true);
  });

  test('breaks ties by higher coverage first, then lower maxTravel', () => {
    const cafeBoth = {
      ref: 'node/10',
      name: 'Shared Cafe',
      lat: 12.97,
      lng: 77.60,
      categories: ['amenity=cafe'],
      confidence: 1,
      osmUrl: 'https://www.openstreetmap.org/node/10',
    };
    const restaurantOneFast = {
      ref: 'node/11',
      name: 'Fast Diner',
      lat: 12.97,
      lng: 77.60,
      categories: ['amenity=restaurant'],
      confidence: 1,
      osmUrl: 'https://www.openstreetmap.org/node/11',
    };

    const ranked = scoreCandidates({
      candidates: [restaurantOneFast, cafeBoth],
      participants,
      durations: [
        [300, 900],
        [300, 900],
      ],
    });

    expect(ranked[0].ref).toBe('node/10'); // 100% coverage beats 50% coverage even with longer trip
  });
});
