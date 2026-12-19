import { useCallback, useEffect, useReducer, useRef } from 'react';

export const INITIAL_ANIMATION_STATE = {
  stage: 'idle', // 'idle' | 'participants' | 'center' | 'candidates' | 'sweep' | 'done'
  caption: '',
  visibleParticipants: 0,
  radiusProgress: 0,
  sweepCount: 0,
  dimmedRefs: [],
};

const STAGE_CAPTIONS = {
  participants: 'Locating confirmed participants...',
  center: 'Finding the geometric middle...',
  candidates: 'Discovering candidate venues...',
  sweep: 'Checking travel times & ranking by interests...',
  done: '',
};

/**
 * Pure reducer controlling the 5-stage search playback state machine.
 * Exported directly so unit tests can verify stage transitions without timers.
 */
export function searchAnimationReducer(state, action) {
  switch (action.type) {
    case 'START':
      return {
        stage: 'participants',
        caption: STAGE_CAPTIONS.participants,
        visibleParticipants: 1,
        radiusProgress: 0,
        sweepCount: 0,
        dimmedRefs: [],
      };
    case 'STEP_PARTICIPANT':
      return {
        ...state,
        visibleParticipants: action.count,
      };
    case 'STAGE_CENTER':
      return {
        ...state,
        stage: 'center',
        caption: STAGE_CAPTIONS.center,
        visibleParticipants: action.totalParticipants,
        radiusProgress: action.radiusProgress ?? 0.4,
      };
    case 'EXPAND_RADIUS':
      return {
        ...state,
        radiusProgress: action.radiusProgress,
      };
    case 'STAGE_CANDIDATES':
      return {
        ...state,
        stage: 'candidates',
        caption: STAGE_CAPTIONS.candidates,
        radiusProgress: 1,
      };
    case 'STAGE_SWEEP':
      return {
        ...state,
        stage: 'sweep',
        caption: STAGE_CAPTIONS.sweep,
        sweepCount: action.sweepCount,
        dimmedRefs: action.dimmedRefs || state.dimmedRefs,
      };
    case 'FINISH':
      return {
        stage: 'done',
        caption: STAGE_CAPTIONS.done,
        visibleParticipants: action.totalParticipants ?? state.visibleParticipants,
        radiusProgress: 1,
        sweepCount: action.totalCandidates ?? state.sweepCount,
        dimmedRefs: action.dimmedRefs || [],
      };
    case 'RESET':
      return INITIAL_ANIMATION_STATE;
    default:
      return state;
  }
}

export function useSearchAnimation() {
  const [state, dispatch] = useReducer(searchAnimationReducer, INITIAL_ANIMATION_STATE);
  const timersRef = useRef([]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const schedule = useCallback((fn, delayMs) => {
    const id = setTimeout(fn, delayMs);
    timersRef.current.push(id);
  }, []);

  const skip = useCallback(
    (totalParticipants = 8, totalCandidates = 25) => {
      clearTimers();
      dispatch({ type: 'FINISH', totalParticipants, totalCandidates, dimmedRefs: [] });
    },
    [clearTimers]
  );

  const reset = useCallback(() => {
    clearTimers();
    dispatch({ type: 'RESET' });
  }, [clearTimers]);

  /**
   * Play back the ~5.4s multi-stage search visualization using real API results.
   */
  const play = useCallback(
    ({ participantCount, candidates, winnerRef }) => {
      clearTimers();

      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (prefersReducedMotion || !candidates || candidates.length === 0) {
        dispatch({
          type: 'FINISH',
          totalParticipants: participantCount,
          totalCandidates: candidates?.length || 0,
          dimmedRefs: [],
        });
        return;
      }

      dispatch({ type: 'START' });

      // Stage 1 (0 -> 1000ms): drop participants one by one
      const perParticipantMs = Math.max(150, Math.floor(900 / Math.max(1, participantCount)));
      for (let i = 2; i <= participantCount; i += 1) {
        schedule(() => {
          dispatch({ type: 'STEP_PARTICIPANT', count: i });
        }, (i - 1) * perParticipantMs);
      }

      // Stage 2 (1000 -> 2200ms): geometric median center & expanding radius
      schedule(() => {
        dispatch({
          type: 'STAGE_CENTER',
          totalParticipants: participantCount,
          radiusProgress: 0.35,
        });
      }, 1050);

      schedule(() => {
        dispatch({ type: 'EXPAND_RADIUS', radiusProgress: 0.7 });
      }, 1450);

      schedule(() => {
        dispatch({ type: 'EXPAND_RADIUS', radiusProgress: 1 });
      }, 1850);

      // Stage 3 (2200 -> 3100ms): candidate pins appear
      schedule(() => {
        dispatch({ type: 'STAGE_CANDIDATES' });
      }, 2250);

      // Stage 4 (3100 -> 5300ms): dashed lines sweep in batches, weaker candidates dim in ascending score order
      const ascendingNonWinners = [...candidates]
        .filter((c) => c.ref !== winnerRef)
        .sort((a, b) => a.score - b.score)
        .map((c) => c.ref);

      const total = candidates.length;
      const batch1 = Math.max(1, Math.ceil(total * 0.35));
      const batch2 = Math.max(batch1, Math.ceil(total * 0.7));
      const dim1 = ascendingNonWinners.slice(0, Math.ceil(ascendingNonWinners.length * 0.4));
      const dim2 = ascendingNonWinners.slice(0, Math.ceil(ascendingNonWinners.length * 0.8));

      schedule(() => {
        dispatch({ type: 'STAGE_SWEEP', sweepCount: batch1, dimmedRefs: [] });
      }, 3150);

      schedule(() => {
        dispatch({ type: 'STAGE_SWEEP', sweepCount: batch2, dimmedRefs: dim1 });
      }, 3900);

      schedule(() => {
        dispatch({ type: 'STAGE_SWEEP', sweepCount: total, dimmedRefs: dim2 });
      }, 4650);

      // Stage 5 (5400ms): highlight winner & slide in results
      schedule(() => {
        dispatch({
          type: 'FINISH',
          totalParticipants: participantCount,
          totalCandidates: total,
          dimmedRefs: ascendingNonWinners,
        });
      }, 5400);
    },
    [clearTimers, schedule]
  );

  return {
    state,
    play,
    skip,
    reset,
  };
}
