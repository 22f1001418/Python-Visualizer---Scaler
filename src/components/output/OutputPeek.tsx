import { useRunStore } from '@/store/runStore';
import { selectVisibleStdout, useTraceStore } from '@/store/traceStore';
import { useUiStore } from '@/store/uiStore';

/**
 * The last thing the program printed, in one strip under the explanation.
 *
 * Output used to be a pane of its own and covered a third of the visualizer. It
 * is a tab now, but a print() is exactly the moment a class wants to look at, so
 * the newest lines stay in view here and a click opens the whole thing. It
 * follows the timeline, so scrubbing back un-prints it, and it honours predict
 * mode — the answer is never shown by the peek before it is shown by the pane.
 */
export function OutputPeek() {
  const text = useTraceStore(selectVisibleStdout);
  const stepIndex = useTraceStore((s) => s.stepIndex);
  const lastIndex = useTraceStore((s) => (s.trace ? s.trace.steps.length - 1 : 0));
  const error = useRunStore((s) => s.error);
  const predict = useUiStore((s) => s.predict);
  const setMode = useUiStore((s) => s.setMode);

  const lines = text.split('\n').filter((line) => line.trim() !== '');
  const showError = error !== null && stepIndex >= lastIndex;

  if (lines.length === 0 && !showError) return null;

  const tail = lines.slice(-2);

  return (
    <button
      type="button"
      onClick={() => setMode('output')}
      title="Open the full output (O)"
      className="group flex w-full shrink-0 items-start gap-3 border-t border-line bg-inset px-3 py-2 text-left transition-colors hover:bg-hover"
    >
      <span className="mt-0.5 shrink-0 text-[0.78em] font-semibold tracking-wide text-muted uppercase">
        Output
      </span>

      <span className="min-w-0 flex-1 font-mono text-[0.85em] leading-snug">
        {predict ? (
          <span className="font-sans text-subtle italic">Hidden while you predict</span>
        ) : (
          tail.map((line, index) => (
            <span key={index} className="block truncate text-fg">
              {line}
            </span>
          ))
        )}
        {showError && error ? (
          <span className="block truncate font-sans text-error">
            {error.type}: {error.message}
          </span>
        ) : null}
      </span>

      <span className="mt-0.5 shrink-0 text-[0.78em] text-subtle group-hover:text-fg">
        Open <span aria-hidden="true">›</span>
      </span>
    </button>
  );
}
