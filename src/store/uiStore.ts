import { create } from 'zustand';
import { persist } from 'zustand/middleware';
// Type-only import: erased at build time, so the store never pulls the lens
// components into its module graph.
import type { LensId } from '@/components/lenses/registry';

export type Theme = 'light' | 'dark';

/**
 * How much of the machine to show.
 *
 * 'explain' answers what a line does, in words. 'inspect' is the diagram set —
 * right for later in a course, wrong for the first week. Keeping both and
 * letting the teacher choose is the concreteness-fading idea made into a switch.
 */
export type VisualMode = 'explain' | 'inspect' | 'output';

interface UiState {
  theme: Theme;
  /** Presenter mode: bigger type, hidden chrome, projector contrast. */
  presenter: boolean;
  lens: LensId;
  mode: VisualMode;
  /** Memory lens: draw numbers and text as objects too, so shared values show. */
  boxValues: boolean;
  /** Editor caret position, shown in the status bar. */
  cursor: { line: number; column: number };
  /** Predict-the-output: hides the console until someone asks for the answer. */
  predict: boolean;
  /** Whether the lesson deck drawer is open. */
  lessonsOpen: boolean;
  /** Whether the keyboard help overlay is open. */
  helpOpen: boolean;
  /** True while the note for the current step is being written. */
  noteEditing: boolean;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  setPresenter: (on: boolean) => void;
  togglePresenter: () => void;
  setLens: (lens: LensId) => void;
  setMode: (mode: VisualMode) => void;
  setBoxValues: (on: boolean) => void;
  setCursor: (line: number, column: number) => void;
  togglePredict: () => void;
  setLessonsOpen: (open: boolean) => void;
  setHelpOpen: (open: boolean) => void;
  toggleHelp: () => void;
  setNoteEditing: (editing: boolean) => void;
}

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      theme: 'light',
      presenter: false,
      lens: 'memory',
      mode: 'explain',
      boxValues: false,
      cursor: { line: 1, column: 1 },
      predict: false,
      lessonsOpen: false,
      helpOpen: false,
      noteEditing: false,
      setTheme: (theme) => set({ theme }),
      toggleTheme: () => set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),
      setPresenter: (presenter) => set({ presenter }),
      togglePresenter: () => set((s) => ({ presenter: !s.presenter })),
      setLens: (lens) => set({ lens }),
      setMode: (mode) => set({ mode }),
      setBoxValues: (boxValues) => set({ boxValues }),
      setCursor: (line, column) => set({ cursor: { line, column } }),
      togglePredict: () => set((s) => ({ predict: !s.predict })),
      setLessonsOpen: (lessonsOpen) => set({ lessonsOpen }),
      setHelpOpen: (helpOpen) => set({ helpOpen }),
      toggleHelp: () => set((s) => ({ helpOpen: !s.helpOpen })),
      setNoteEditing: (noteEditing) => set({ noteEditing }),
    }),
    {
      name: 'pylens.ui',
      // v2: the default theme became light. Anyone who had the old default saved
      // would otherwise keep seeing dark forever, so the stored theme is reset
      // once; they can still switch, and the choice sticks from then on.
      version: 2,
      migrate: (stored) => ({ ...(stored as object), theme: 'light' }) as never,
      // Presenter mode is a per-session decision, not something to restore on
      // the next launch — you don't want yesterday's lecture layout at your desk.
      // Output is somewhere you go to read, not a place to wake up in tomorrow.
      partialize: ({ theme, lens, mode, boxValues }) => ({
        theme,
        lens,
        mode: mode === 'output' ? 'explain' : mode,
        boxValues,
      }),
    }
  )
);
