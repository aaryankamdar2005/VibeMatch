const { PLAN_PRESETS, suggestPlanFromMessage } = require('../../src/services/planAssistantService');

describe('planAssistantService', () => {
  test('maps mystery rooms and turf prompts to custom plans', () => {
    const mystery = suggestPlanFromMessage('Let us go to mystery rooms today');
    expect(mystery.suggestedPlan).toEqual({
      mode: 'custom',
      label: 'Mystery rooms',
      interests: ['mystery_rooms'],
    });

    const turf = suggestPlanFromMessage('Book a turf for football');
    expect(turf.suggestedPlan).toEqual({
      mode: 'custom',
      label: 'Turf & sports',
      interests: ['turf'],
    });

    const karting = suggestPlanFromMessage('go karting and coffee');
    expect(karting.suggestedPlan.mode).toBe('custom');
    expect(karting.suggestedPlan.interests).toEqual(['go_karting', 'coffee']);
  });

  test('supports switching back to saved profile interests', () => {
    const res = suggestPlanFromMessage('use our saved profile interests');
    expect(res.suggestedPlan).toEqual({
      mode: 'profiles',
      label: 'Group profile interests',
      interests: [],
    });
    expect(res.presets).toHaveLength(PLAN_PRESETS.length);
  });

  test('handles unknown prompts gracefully with presets', () => {
    const res = suggestPlanFromMessage('hmm idk');
    expect(res.suggestedPlan).toBeNull();
    expect(res.presets.length).toBeGreaterThan(0);
  });
});
