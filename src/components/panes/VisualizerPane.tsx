import { PaneFrame } from '@/components/layout/PaneFrame';
import { LensIcon } from '@/components/ui/Icons';
import { LensPicker } from '@/components/lenses/LensPicker';
import { lensById } from '@/components/lenses/registry';
import { StoryView } from '@/components/explain/StoryView';
import { OutputPeek } from '@/components/output/OutputPeek';
import { OutputPane } from './OutputPane';
import { PanePlaceholder } from './PanePlaceholder';
import { narrate } from '@/lib/trace/story';
import { useRunStore } from '@/store/runStore';
import { selectCurrentStep, useTraceStore } from '@/store/traceStore';
import { useUiStore, type VisualMode } from '@/store/uiStore';

const MODES: Array<{ id: VisualMode; label: string; hint: string }> = [
  { id: 'explain', label: 'Explain', hint: 'What this line does, in words (E)' },
  { id: 'inspect', label: 'Inspect', hint: 'The diagrams: memory, stack, collections (E)' },
  { id: 'output', label: 'Output', hint: 'Everything the program printed (O)' },
];

/**
 * `compact` is the phone layout, which already gives Output a panel of its own.
 */
export function VisualizerPane({ compact = false }: { compact?: boolean }) {
  const trace = useTraceStore((s) => s.trace);
  const stepIndex = useTraceStore((s) => s.stepIndex);
  const playing = useTraceStore((s) => s.playing);
  const stdout = useTraceStore((s) => s.stdout);
  const step = useTraceStore(selectCurrentStep);
  const lensId = useUiStore((s) => s.lens);
  const storedMode = useUiStore((s) => s.mode);
  const setMode = useUiStore((s) => s.setMode);

  const error = useRunStore((s) => s.error);
  const fatal = useRunStore((s) => s.fatal);
  const running = useRunStore((s) => s.status === 'running');
  const hasLines = useRunStore((s) => s.lines.length > 0);

  const mode = compact && storedMode === 'output' ? 'explain' : storedMode;

  if (!trace || !step) {
    // Before a recording exists the only thing worth seeing is what the program
    // is saying — a prompt waiting on input(), or why it never started.
    if (!compact && (running || hasLines || error || fatal)) {
      return (
        <PaneFrame title="Output" icon={<LensIcon className="size-full" />}>
          <OutputPane framed={false} />
        </PaneFrame>
      );
    }

    return (
      <PaneFrame title="Visualizer" icon={<LensIcon className="size-full" />}>
        <PanePlaceholder
          headline="Run something and this explains it"
          detail="Explain mode walks through each line in plain words. Inspect mode has the diagrams — memory and references, the call stack, collections, objects."
          phase="Press Run to start"
        />
      </PaneFrame>
    );
  }

  const lens = lensById(lensId);
  const atEnd = stepIndex >= trace.steps.length - 1;
  const showsError = error !== null && atEnd;
  const modes = compact ? MODES.filter((entry) => entry.id !== 'output') : MODES;

  return (
    <PaneFrame
      title="Visualizer"
      icon={<LensIcon className="size-full" />}
      actions={
        <div className="flex items-center gap-0.5 rounded-md bg-inset p-0.5" role="tablist">
          {modes.map((entry) => (
            <button
              key={entry.id}
              type="button"
              role="tab"
              aria-selected={mode === entry.id}
              title={entry.hint}
              onClick={() => setMode(entry.id)}
              className={`relative rounded px-2 py-0.5 text-[0.8em] transition-colors ${
                mode === entry.id
                  ? 'bg-accent text-accent-fg'
                  : 'text-muted hover:bg-hover hover:text-fg'
              }`}
            >
              {entry.label}
              {entry.id === 'output' && showsError && mode !== 'output' ? (
                <span
                  className="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-error"
                  aria-label="the program ended with an error"
                />
              ) : null}
            </button>
          ))}
        </div>
      }
    >
      {/* Read out each step in plain words for screen readers. Muted while the
          timeline plays, because a step every 400ms is not something to listen to. */}
      <p className="sr-only" aria-live={playing ? 'off' : 'polite'} aria-atomic="true">
        Step {stepIndex + 1} of {trace.steps.length}. {narrate(trace, stepIndex)}{' '}
        {step.src ? `The line is: ${step.src}` : ''}
      </p>

      <div className="flex h-full min-h-0 flex-col">
        {mode === 'output' ? (
          <div className="min-h-0 flex-1">
            <OutputPane framed={false} />
          </div>
        ) : (
          <>
            <div className="flex min-h-0 flex-1 flex-col">
              {mode === 'explain' ? (
                <StoryView step={step} trace={trace} stepIndex={stepIndex} stdout={stdout} />
              ) : (
                <>
                  <LensPicker trace={trace} />
                  <div className="min-h-0 flex-1">
                    <lens.Component step={step} trace={trace} stepIndex={stepIndex} />
                  </div>
                </>
              )}
            </div>
            {compact ? null : <OutputPeek />}
          </>
        )}
      </div>
    </PaneFrame>
  );
}
