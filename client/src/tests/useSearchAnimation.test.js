import { describe, expect, test } from 'vitest';
import {
  INITIAL_ANIMATION_STATE,
  searchAnimationReducer,
} from '../hooks/useSearchAnimation';

describe('searchAnimationReducer', () => {
  test('transitions through all stages and reaches done', () => {
    let state = INITIAL_ANIMATION_STATE;

    state = searchAnimationReducer(state, { type: 'START' });
    expect(state.stage).toBe('participants');
    expect(state.visibleParticipants).toBe(1);

    state = searchAnimationReducer(state, { type: 'STEP_PARTICIPANT', count: 3 });
    expect(state.visibleParticipants).toBe(3);

    state = searchAnimationReducer(state, { type: 'STAGE_CENTER', totalParticipants: 3 });
    expect(state.stage).toBe('center');

    state = searchAnimationReducer(state, { type: 'STAGE_CANDIDATES' });
    expect(state.stage).toBe('candidates');

    state = searchAnimationReducer(state, {
      type: 'STAGE_SWEEP',
      sweepCount: 5,
      dimmedRefs: ['node/2'],
    });
    expect(state.stage).toBe('sweep');
    expect(state.dimmedRefs).toEqual(['node/2']);

    state = searchAnimationReducer(state, {
      type: 'FINISH',
      totalParticipants: 3,
      totalCandidates: 5,
      dimmedRefs: ['node/2', 'node/3'],
    });
    expect(state.stage).toBe('done');
    expect(state.radiusProgress).toBe(1);
    expect(state.sweepCount).toBe(5);
  });
});
