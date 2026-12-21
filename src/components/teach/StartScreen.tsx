import { LESSONS } from '@/lessons/lessons';
import { openLesson } from '@/lessons/openLesson';
import { useRunStore } from '@/store/runStore';
import { useUiStore } from '@/store/uiStore';

const STARTERS = ['variables', 'aliasing', 'loops'] as const;

/**
 * What the right-hand pane says before anything has run.
 *
 * It used to be an apology ("run something"). A first-time visitor has no code
 * of their own yet, so the useful thing is a way in: three small lessons that
 * each make one idea visible, and the two keys that run and step. Python takes a
 * couple of seconds to boot, so that wait is shown here rather than hidden.
 */
export function StartScreen() {
  const booting = useRunStore((s) => s.status === 'booting' || s.status === 'idle');
  const setLessonsOpen = useUiStore((s) => s.setLessonsOpen);

  const starters = STARTERS.map((id) => LESSONS.find((lesson) => lesson.id === id)).filter(
    (lesson): lesson is NonNullable<typeof lesson> => lesson !== undefined
  );

  return (
    <div className="h-full overflow-auto">
      <div className="mx-auto flex min-h-full max-w-xl flex-col justify-center gap-5 px-6 py-8">
        <div>
          <h3 className="text-[1.45em] leading-tight font-semibold tracking-tight text-fg">
            Watch your Python code think.
          </h3>
          <p className="mt-2 text-[0.95em] leading-relaxed text-muted">
            Run any program, then step through it one line at a time. PyLens shows what each line
            does, which values change, and where every name points.
          </p>
        </div>

        <div role="status" aria-live="polite" className="text-[0.85em]">
          {booting ? (
            <div className="flex items-center gap-3 text-muted">
              <span className="pl-shimmer h-1.5 w-28 rounded-full" aria-hidden="true" />
              Starting Python — about two seconds, then it works offline.
            </div>
          ) : (
            <span className="text-ok">
              Python is ready. Press <kbd className="pl-kbd">Run</kbd> or{' '}
              <kbd className="pl-kbd">Ctrl/Cmd</kbd> + <kbd className="pl-kbd">Enter</kbd>.
            </span>
          )}
        </div>

        <div>
          <p className="mb-2 text-[0.78em] font-semibold tracking-wide text-subtle uppercase">
            Or start with a lesson
          </p>
          <div className="flex flex-col gap-2">
            {starters.map((lesson, index) => (
              <button
                key={lesson.id}
                type="button"
                onClick={() => openLesson(lesson)}
                className="group flex items-start gap-3 rounded-lg border border-line bg-elevated px-3 py-2.5 text-left shadow-panel transition-colors hover:border-accent"
              >
                <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-accent-soft text-[0.8em] font-semibold text-accent">
                  {index + 1}
                </span>
                <span>
                  <span className="block text-[0.95em] font-medium text-fg group-hover:text-accent">
                    {lesson.title}
                  </span>
                  <span className="mt-0.5 block text-[0.85em] leading-snug text-muted">
                    {lesson.blurb}
                  </span>
                </span>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setLessonsOpen(true)}
            className="mt-3 text-[0.85em] text-accent underline-offset-2 hover:underline"
          >
            Browse all {LESSONS.length} lessons
          </button>
        </div>

        <p className="text-[0.8em] text-subtle">
          Once it runs: <kbd className="pl-kbd">←</kbd> <kbd className="pl-kbd">→</kbd> step,{' '}
          <kbd className="pl-kbd">Space</kbd> play, <kbd className="pl-kbd">?</kbd> all shortcuts.
        </p>
      </div>
    </div>
  );
}
