import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { CloseIcon } from '@/components/ui/Icons';
import { LESSONS, type Lesson } from '@/lessons/lessons';
import { lessonForSource, openLesson } from '@/lessons/openLesson';
import { selectActiveFile, useFilesStore } from '@/store/filesStore';
import { useLessonsStore } from '@/store/lessonsStore';
import { useUiStore } from '@/store/uiStore';

/**
 * The lesson deck.
 *
 * Prepared snippets, grouped the way a foundations course runs, so the sidebar
 * doubles as a syllabus. Picking one loads it, clears the previous run, and
 * switches to the lens it was written for — one click between topics mid-class.
 * A tick marks the ones already watched to the end, and the one in the editor is
 * marked, so coming back mid-course shows where you are.
 */
export function LessonDrawer() {
  const open = useUiStore((s) => s.lessonsOpen);
  const setOpen = useUiStore((s) => s.setLessonsOpen);
  const done = useLessonsStore((s) => s.done);
  const source = useFilesStore((s) => selectActiveFile(s).source);

  const [query, setQuery] = useState('');
  const search = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) search.current?.focus();
    else setQuery('');
  }, [open]);

  const current = lessonForSource(source);
  const doneCount = LESSONS.filter((lesson) => done[lesson.id]).length;

  const groups = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const matches = (lesson: Lesson) =>
      needle === '' ||
      `${lesson.title} ${lesson.blurb} ${lesson.topic}`.toLowerCase().includes(needle);

    const byTopic: Array<{ topic: string; lessons: Lesson[] }> = [];
    for (const lesson of LESSONS.filter(matches)) {
      const group = byTopic.find((entry) => entry.topic === lesson.topic);
      if (group) group.lessons.push(lesson);
      else byTopic.push({ topic: lesson.topic, lessons: [lesson] });
    }
    return byTopic;
  }, [query]);

  if (!open) return null;

  return (
    <div className="absolute inset-0 z-30 flex">
      {/* Click-away, but only over the workspace — the transport bar stays live
          so a lesson can be picked without losing your place in the timeline. */}
      <div
        className="absolute inset-0 bg-black/40"
        onClick={() => setOpen(false)}
        aria-hidden="true"
      />

      <aside
        role="dialog"
        aria-label="Lessons"
        onKeyDown={(event) => event.key === 'Escape' && setOpen(false)}
        className="relative flex h-full w-[22rem] max-w-[85vw] flex-col border-r border-line bg-panel shadow-panel outline-none"
      >
        <header className="flex h-11 shrink-0 items-center gap-2 border-b border-line px-3">
          <h2 className="text-[0.95em] font-semibold">Lessons</h2>
          <span className="text-[0.78em] text-subtle">
            {doneCount} of {LESSONS.length} done
          </span>
          <Button
            className="ml-auto"
            icon={<CloseIcon className="size-full" />}
            onClick={() => setOpen(false)}
            aria-label="Close lessons"
          />
        </header>

        <div className="shrink-0 border-b border-line p-2">
          <label className="sr-only" htmlFor="pl-lesson-search">
            Search lessons
          </label>
          <input
            id="pl-lesson-search"
            ref={search}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search lessons — try “list”, “loop”, “copy”"
            className="w-full rounded-md border border-line-strong bg-inset px-2.5 py-1.5 text-[0.88em] text-fg outline-none placeholder:text-subtle focus-visible:border-accent"
          />
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-inset" aria-hidden="true">
            <div
              className="h-full rounded-full bg-accent transition-[width] duration-300"
              style={{ width: `${(doneCount / LESSONS.length) * 100}%` }}
            />
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-auto p-2">
          {groups.map((group) => (
            <section key={group.topic} className="mb-3">
              <h3 className="px-2 py-1 text-[0.78em] font-semibold tracking-wide text-subtle uppercase">
                {group.topic}
              </h3>

              <div className="flex flex-col gap-1">
                {group.lessons.map((lesson) => {
                  const finished = Boolean(done[lesson.id]);
                  const isCurrent = current?.id === lesson.id;

                  return (
                    <button
                      key={lesson.id}
                      type="button"
                      onClick={() => openLesson(lesson)}
                      aria-current={isCurrent || undefined}
                      className={`flex items-start gap-2 rounded-md border px-2 py-1.5 text-left hover:border-line hover:bg-hover ${
                        isCurrent ? 'border-accent/50 bg-accent-soft' : 'border-transparent'
                      }`}
                    >
                      <span
                        className={`mt-0.5 grid size-4 shrink-0 place-items-center rounded-full text-[0.78em] ${
                          finished ? 'bg-ok text-inverted' : 'border border-line-strong'
                        }`}
                        aria-hidden="true"
                      >
                        {finished ? '✓' : ''}
                      </span>
                      <span>
                        <span className="block text-[0.88em] font-medium text-fg">
                          {lesson.title}
                          {finished ? <span className="sr-only"> (done)</span> : null}
                          {isCurrent ? <span className="sr-only"> (open now)</span> : null}
                        </span>
                        <span className="mt-0.5 block text-[0.8em] leading-snug text-muted">
                          {lesson.blurb}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          ))}

          {groups.length === 0 ? (
            <p className="px-2 py-6 text-center text-[0.88em] text-muted">
              No lesson matches “{query}”.{' '}
              <button
                type="button"
                className="text-accent underline-offset-2 hover:underline"
                onClick={() => setQuery('')}
              >
                Show all
              </button>
            </p>
          ) : null}
        </div>

        <footer className="shrink-0 border-t border-line px-3 py-2 text-[0.78em] text-subtle">
          Opening a lesson replaces what is in the editor.
        </footer>
      </aside>
    </div>
  );
}
