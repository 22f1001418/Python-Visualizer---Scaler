import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import {
  EyeIcon,
  NoteIcon,
  PauseIcon,
  PlayIcon,
  SkipEndIcon,
  SkipStartIcon,
  StepBackIcon,
  StepForwardIcon,
} from '@/components/ui/Icons';
import { activeFrame, frameLabel } from '@/lib/trace/types';
import {
  BASE_STEPS_PER_SECOND,
  SPEEDS,
  selectCurrentStep,
  useTraceStore,
} from '@/store/traceStore';
import { annotatedSteps, useNotesStore } from '@/store/notesStore';
import { useUiStore } from '@/store/uiStore';

/**
 * The timeline for a finished run.
 *
 * It spans the whole window rather than living inside a pane, because it drives
 * every pane at once: the editor's highlighted line, the output shown so far,
 * and — from phase 3 — whichever lens is open.
 */
export function TransportBar() {
  const trace = useTraceStore((s) => s.trace);
  const stepIndex = useTraceStore((s) => s.stepIndex);
  const playing = useTraceStore((s) => s.playing);
  const speed = useTraceStore((s) => s.speed);
  const step = useTraceStore(selectCurrentStep);

  const goTo = useTraceStore((s) => s.goTo);
  const stepBy = useTraceStore((s) => s.stepBy);
  const toStart = useTraceStore((s) => s.toStart);
  const toEnd = useTraceStore((s) => s.toEnd);
  const togglePlay = useTraceStore((s) => s.togglePlay);
  const setSpeed = useTraceStore((s) => s.setSpeed);

  const notes = useNotesStore((s) => s.notes);
  const setNoteEditing = useUiStore((s) => s.setNoteEditing);
  const predict = useUiStore((s) => s.predict);
  const togglePredict = useUiStore((s) => s.togglePredict);

  usePlayback();

  // Calls, returns and errors are the landmarks of a run. Showing them on the
  // track turns it from "somewhere between 1 and 400" into a map: you can see
  // where the function starts, where it gives up, where the error is.
  const marks = useMemo(() => {
    if (!trace) return [];
    const found: Array<{ index: number; kind: 'call' | 'return' | 'error' }> = [];
    trace.steps.forEach((entry, index) => {
      if (entry.e === 'call') found.push({ index, kind: 'call' });
      else if (entry.e === 'return') found.push({ index, kind: 'return' });
      else if (entry.e === 'exception') found.push({ index, kind: 'error' });
    });
    // A thousand ticks is a smear, not a map. Errors always survive the thinning.
    const keep = Math.ceil(found.length / 160);
    return found.filter((mark, order) => mark.kind === 'error' || order % keep === 0);
  }, [trace]);

  const track = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<{ index: number; x: number } | null>(null);

  if (!trace || trace.steps.length === 0) return null;

  const lastIndex = trace.steps.length - 1;
  const frame = step ? activeFrame(step) : undefined;

  return (
    <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b border-line bg-panel px-3 py-2">
      <div className="flex items-center gap-0.5">
        <Button
          icon={<SkipStartIcon className="size-full" />}
          onClick={toStart}
          disabled={stepIndex === 0}
          title="First step (Home)"
          aria-label="First step"
        />
        <Button
          icon={<StepBackIcon className="size-full" />}
          onClick={() => stepBy(-1)}
          disabled={stepIndex === 0}
          title="Previous step (left arrow)"
          aria-label="Previous step"
        />
        <Button
          variant="primary"
          icon={playing ? <PauseIcon className="size-full" /> : <PlayIcon className="size-full" />}
          onClick={togglePlay}
          title={playing ? 'Pause (Space)' : 'Play (Space)'}
          aria-label={playing ? 'Pause' : 'Play'}
        />
        <Button
          icon={<StepForwardIcon className="size-full" />}
          onClick={() => stepBy(1)}
          disabled={stepIndex === lastIndex}
          title="Next step (right arrow)"
          aria-label="Next step"
        />
        <Button
          icon={<SkipEndIcon className="size-full" />}
          onClick={toEnd}
          disabled={stepIndex === lastIndex}
          title="Last step (End)"
          aria-label="Last step"
        />
      </div>

      <div
        ref={track}
        className="relative flex min-w-40 flex-1 items-center"
        onPointerMove={(event) => {
          const box = track.current?.getBoundingClientRect();
          if (!box || box.width === 0) return;
          const x = Math.min(Math.max(event.clientX - box.left, 0), box.width);
          setHover({ index: Math.round((x / box.width) * lastIndex), x });
        }}
        onPointerLeave={() => setHover(null)}
      >
        <input
          type="range"
          className="pl-scrubber w-full"
          min={0}
          max={lastIndex}
          value={stepIndex}
          onChange={(event) => goTo(Number(event.target.value))}
          aria-label="Step through the run"
          aria-valuetext={`Step ${stepIndex + 1} of ${trace.steps.length}${
            step?.src ? `, line ${step.line}: ${step.src}` : ''
          }`}
        />

        {/* Notes are marked on the track so a prepared lecture reads as a set of
            stops rather than a slider you have to remember positions on. */}
        {annotatedSteps(notes)
          .filter((index) => index <= lastIndex)
          .map((index) => (
            <span
              key={index}
              className="pointer-events-none absolute top-0 h-2 w-0.5 -translate-x-1/2 rounded-full bg-warn"
              style={{ left: `${lastIndex === 0 ? 0 : (index / lastIndex) * 100}%` }}
              aria-hidden="true"
            />
          ))}

        <div
          className="pointer-events-none absolute inset-x-0 top-full mt-0.5 h-2"
          aria-hidden="true"
        >
          {marks.map((mark) => (
            <span
              key={`${mark.kind}-${mark.index}`}
              className={`absolute top-0 w-px -translate-x-1/2 ${
                mark.kind === 'error'
                  ? 'h-2 w-0.5 bg-error'
                  : mark.kind === 'call'
                    ? 'h-1.5 bg-accent'
                    : 'h-1 bg-subtle'
              }`}
              style={{ left: `${lastIndex === 0 ? 0 : (mark.index / lastIndex) * 100}%` }}
            />
          ))}
        </div>

        {hover && trace.steps[hover.index] ? (
          <HoverPreview
            step={trace.steps[hover.index]}
            index={hover.index}
            total={trace.steps.length}
            x={hover.x}
          />
        ) : null}
      </div>

      <div className="flex items-center gap-2 font-mono text-[0.8em] text-muted tabular-nums">
        <span>
          {stepIndex + 1}
          <span className="text-subtle"> / {trace.steps.length}</span>
        </span>
        {frame ? (
          <span className="text-subtle">
            line {step?.line} · {frameLabel(frame)}
          </span>
        ) : null}
      </div>

      <div className="flex items-center gap-0.5" role="group" aria-label="Playback speed">
        {SPEEDS.map((value) => (
          <Button
            key={value}
            active={speed === value}
            onClick={() => setSpeed(value)}
            className="px-1.5 font-mono text-[0.78em]"
            title={`${value * BASE_STEPS_PER_SECOND} steps per second`}
          >
            {value}x
          </Button>
        ))}
      </div>

      <div className="flex items-center gap-0.5">
        <Button
          icon={<NoteIcon className="size-full" />}
          active={Boolean(notes[stepIndex])}
          onClick={() => setNoteEditing(true)}
          title={notes[stepIndex] ? 'Edit the note on this step (N)' : 'Note this step (N)'}
          aria-label="Note this step"
        />
        <Button
          icon={<EyeIcon className="size-full" />}
          active={predict}
          onClick={togglePredict}
          title="Predict the output — hide the console until someone answers (P)"
          aria-label="Predict the output"
        />
      </div>

      {trace.capped ? (
        <span
          className="rounded border border-warn/40 bg-warn-soft px-2 py-0.5 text-[0.78em] text-warn"
          title="The program ran to the end — only the recording stopped early."
        >
          {trace.capReason === 'time'
            ? 'Recording stopped after 20s'
            : `Recording stopped at ${trace.steps.length} steps`}
        </span>
      ) : null}
    </div>
  );
}

/** Drives playback while `playing` is set. */
function usePlayback(): void {
  const playing = useTraceStore((s) => s.playing);
  const speed = useTraceStore((s) => s.speed);

  useEffect(() => {
    if (!playing) return;

    const interval = window.setInterval(
      () => {
        const { trace, stepIndex, pause, goTo } = useTraceStore.getState();
        if (!trace) return;

        if (stepIndex >= trace.steps.length - 1) {
          pause();
          return;
        }
        goTo(stepIndex + 1);
      },
      1000 / (BASE_STEPS_PER_SECOND * speed)
    );

    return () => window.clearInterval(interval);
  }, [playing, speed]);
}

/** What the timeline would show if you let go here — without moving the timeline. */
function HoverPreview({
  step,
  index,
  total,
  x,
}: {
  step: NonNullable<ReturnType<typeof selectCurrentStep>>;
  index: number;
  total: number;
  x: number;
}) {
  const what =
    step.e === 'call'
      ? 'a function starts'
      : step.e === 'return'
        ? 'a function finishes'
        : step.e === 'exception'
          ? `error: ${step.exc?.type ?? 'something went wrong'}`
          : null;

  return (
    <div
      className="pointer-events-none absolute top-full z-20 mt-5 w-max max-w-72 -translate-x-1/2 rounded-md border border-line-strong bg-elevated px-2.5 py-1.5 shadow-panel"
      style={{ left: `clamp(9rem, ${x}px, calc(100% - 9rem))` }}
      role="presentation"
    >
      <p className="font-mono text-[0.78em] text-subtle tabular-nums">
        step {index + 1} of {total} · line {step.line}
      </p>
      {step.src ? <p className="truncate font-mono text-[0.85em] text-fg">{step.src}</p> : null}
      {what ? <p className="text-[0.78em] text-muted">{what}</p> : null}
    </div>
  );
}
