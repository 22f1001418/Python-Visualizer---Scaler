import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/**
 * Which lessons this browser has watched through to the end.
 *
 * A tick next to a title is the cheapest way to answer "where was I?" — it also
 * gives a student coming back after class something to pick up from.
 */
interface LessonsState {
  done: Record<string, true>;
  markDone: (id: string) => void;
  reset: () => void;
}

export const useLessonsStore = create<LessonsState>()(
  persist(
    (set) => ({
      done: {},
      markDone: (id) =>
        set((state) => (state.done[id] ? state : { done: { ...state.done, [id]: true } })),
      reset: () => set({ done: {} }),
    }),
    { name: 'pylens.lessons' }
  )
);
