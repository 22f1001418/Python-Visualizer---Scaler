import { useEffect } from 'react';
import { lessonForSource } from '@/lessons/openLesson';
import { selectActiveFile, useFilesStore } from '@/store/filesStore';
import { useLessonsStore } from '@/store/lessonsStore';
import { useTraceStore } from '@/store/traceStore';

/** A lesson counts as done once its recording has been followed to the last step. */
export function useLessonProgress(): void {
  const source = useFilesStore((s) => selectActiveFile(s).source);
  const atEnd = useTraceStore((s) =>
    s.trace && s.trace.steps.length > 0 ? s.stepIndex >= s.trace.steps.length - 1 : false
  );
  const markDone = useLessonsStore((s) => s.markDone);

  useEffect(() => {
    if (!atEnd) return;
    const lesson = lessonForSource(source);
    if (lesson) markDone(lesson.id);
  }, [atEnd, source, markDone]);
}
