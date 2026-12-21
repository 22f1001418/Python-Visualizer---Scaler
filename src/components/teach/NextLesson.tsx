import { Button } from '@/components/ui/Button';
import { lessonForSource, nextLessonAfter, openLesson } from '@/lessons/openLesson';
import { selectActiveFile, useFilesStore } from '@/store/filesStore';

/**
 * The end of a lesson is the moment someone decides whether to carry on, so it
 * says so and offers the next one — rather than leaving a finished timeline and
 * a blank space to wonder what to do with.
 */
export function NextLesson() {
  const source = useFilesStore((s) => selectActiveFile(s).source);
  const lesson = lessonForSource(source);
  if (!lesson) return null;

  const next = nextLessonAfter(lesson);

  return (
    <div className="rounded-lg border border-ok/40 bg-ok-soft p-3">
      <p className="text-[0.95em] font-medium text-fg">That is the end of this lesson.</p>
      <p className="mt-0.5 text-[0.85em] text-muted">
        Step back with the left arrow to see any moment again, or change the code and run it.
      </p>
      {next ? (
        <div className="mt-2 flex items-center gap-3">
          <Button variant="primary" onClick={() => openLesson(next)}>
            Next: {next.title} <span aria-hidden="true">→</span>
          </Button>
        </div>
      ) : (
        <p className="mt-2 text-[0.85em] font-medium text-ok">
          That was the last one. Try writing your own program.
        </p>
      )}
    </div>
  );
}
