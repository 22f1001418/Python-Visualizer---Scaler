import { LESSONS, type Lesson } from './lessons';
import { useFilesStore } from '@/store/filesStore';
import { useNotesStore } from '@/store/notesStore';
import { useRunStore } from '@/store/runStore';
import { useTraceStore } from '@/store/traceStore';
import { useUiStore } from '@/store/uiStore';

/**
 * Put a lesson in the editor and clear the previous run.
 *
 * One function, because three places start lessons — the drawer, the start
 * screen and the "next lesson" prompt — and they must all leave the app in the
 * same state.
 */
export function openLesson(lesson: Lesson): void {
  useFilesStore
    .getState()
    .loadWorkspace([{ name: 'main.py', source: lesson.source }], lesson.stdin ?? '');
  useTraceStore.getState().clear();
  useRunStore.getState().clearOutput();
  useNotesStore.getState().clear();
  const ui = useUiStore.getState();
  if (lesson.lens) ui.setLens(lesson.lens);
  ui.setLessonsOpen(false);
}

const same = (a: string, b: string) => a.trim() === b.trim();

/** The lesson whose code is exactly what is in the editor now, if any. */
export function lessonForSource(source: string): Lesson | undefined {
  return LESSONS.find((lesson) => same(lesson.source, source));
}

export function nextLessonAfter(lesson: Lesson): Lesson | undefined {
  const index = LESSONS.findIndex((entry) => entry.id === lesson.id);
  return index >= 0 ? LESSONS[index + 1] : undefined;
}
