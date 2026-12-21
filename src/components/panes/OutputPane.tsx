import { useEffect, useState } from 'react';
import { PaneFrame } from '@/components/layout/PaneFrame';
import { ConsoleView } from '@/components/output/ConsoleView';
import { ErrorCard } from '@/components/output/ErrorCard';
import { ReplayView } from '@/components/output/ReplayView';
import { Button } from '@/components/ui/Button';
import { TerminalIcon } from '@/components/ui/Icons';
import { useRunStore } from '@/store/runStore';
import { PredictCard } from '@/components/teach/PredictCard';
import { selectVisibleStdout, useTraceStore } from '@/store/traceStore';
import { useUiStore } from '@/store/uiStore';

/**
 * `framed` is the stand-alone pane (phone layout). Unframed, it sits inside the
 * visualizer's Output tab, which already supplies the header.
 */
export function OutputPane({ framed = true }: { framed?: boolean }) {
  const lines = useRunStore((s) => s.lines);
  const truncated = useRunStore((s) => s.truncated);
  const error = useRunStore((s) => s.error);
  const durationMs = useRunStore((s) => s.durationMs);
  const status = useRunStore((s) => s.status);
  const fatal = useRunStore((s) => s.fatal);
  const clearOutput = useRunStore((s) => s.clearOutput);

  const trace = useTraceStore((s) => s.trace);
  const stepIndex = useTraceStore((s) => s.stepIndex);
  const visibleStdout = useTraceStore(selectVisibleStdout);

  const predict = useUiStore((s) => s.predict);
  const [revealed, setRevealed] = useState(false);

  // Each new step is a new question, so the cover goes back on by itself.
  useEffect(() => setRevealed(false), [stepIndex, predict]);

  const replaying = trace !== null && trace.steps.length > 0;
  const hidden = predict && !revealed;
  const atEnd = !replaying || stepIndex >= trace.steps.length - 1;
  const isEmpty = lines.length === 0 && !error && !fatal && !replaying;

  const actions = (
    <>
      {replaying && !atEnd ? (
        <span className="mr-1 text-[0.78em] text-accent">replaying to step {stepIndex + 1}</span>
      ) : durationMs !== null && !error ? (
        <span className="mr-1 font-mono text-[0.78em] text-subtle">
          finished in {formatDuration(durationMs)}
        </span>
      ) : null}
      <Button onClick={clearOutput} disabled={isEmpty}>
        Clear
      </Button>
    </>
  );

  const content = (
    <>
      {hidden ? <PredictCard onReveal={() => setRevealed(true)} /> : null}

      {!hidden && fatal ? (
        <div className="m-3 rounded-lg border border-error/40 bg-error-soft p-3">
          <p className="text-[0.95em] font-semibold text-error">The Python runtime stopped</p>
          <p className="pt-1 text-[0.88em] text-fg">{fatal}</p>
          <p className="pt-1.5 text-[0.85em] text-muted">Reload the page to start it again.</p>
        </div>
      ) : null}

      {!hidden && isEmpty && !fatal ? (
        <p className="p-3 text-[0.88em] text-subtle">
          {status === 'booting'
            ? 'Starting Python…'
            : 'Nothing yet. Press Run, or Ctrl/Cmd + Enter in the editor.'}
        </p>
      ) : null}

      {/* While the program runs, output streams in live; once it finishes there
          is a recording, and the timeline decides how much of it to show. */}
      {!hidden && replaying ? (
        <ReplayView text={visibleStdout} atEnd={atEnd} />
      ) : !hidden && lines.length > 0 ? (
        <ConsoleView lines={lines} truncated={truncated} />
      ) : null}

      {!hidden && error && atEnd ? <ErrorCard error={error} /> : null}
    </>
  );

  if (!framed) {
    return (
      <div className="flex h-full min-h-0 flex-col">
        <div className="flex h-9 shrink-0 items-center justify-end gap-1 border-b border-line px-3">
          {actions}
        </div>
        <div
          className="min-h-0 flex-1 overflow-auto"
          tabIndex={0}
          role="region"
          aria-label="Program output"
        >
          {content}
        </div>
      </div>
    );
  }

  return (
    <PaneFrame title="Output" icon={<TerminalIcon className="size-full" />} actions={actions}>
      {content}
    </PaneFrame>
  );
}

function formatDuration(ms: number): string {
  return ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(2)} s`;
}
