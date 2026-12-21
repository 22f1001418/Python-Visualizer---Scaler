import { useMemo, useRef } from 'react';
import { HeapCard } from './shared/HeapCard';
import { ValueChip } from './shared/values';
import { LensEmpty } from './shared/LensEmpty';
import { useConnectors, type Connector } from './shared/useConnectors';
import { bindingsOf, heapEdges, reachableObjects, referenceCounts } from '@/lib/trace/lensData';
import { changedKeys } from '@/lib/trace/story';
import { inPlaceIds } from '@/lib/trace/mutation';
import { useUiStore } from '@/store/uiStore';
import { isReference } from '@/lib/trace/types';
import type { PrimitiveValue } from '@/lib/trace/types';
import type { LensProps } from './types';

/**
 * Names on the left, objects on the right, arrows in between.
 *
 * This is the lens the tool exists for. A student who believes `b = a` copies
 * the list looks at two arrows landing on one box and stops believing it. Every
 * other lens is a specialisation of this picture.
 */
export function MemoryLens({ step, trace, stepIndex }: LensProps) {
  const host = useRef<HTMLDivElement>(null);
  const changed = useMemo(() => changedKeys(trace, stepIndex), [trace, stepIndex]);

  const bindings = useMemo(() => bindingsOf(step), [step]);
  const objects = useMemo(() => reachableObjects(step), [step]);
  const pointers = useMemo(() => referenceCounts(step), [step]);
  const mutated = useMemo(() => inPlaceIds(trace, stepIndex), [trace, stepIndex]);

  const boxValues = useUiStore((state) => state.boxValues);
  const setBoxValues = useUiStore((state) => state.setBoxValues);

  // Numbers and text are normally written beside their name. In box mode each
  // distinct value becomes an object of its own, keyed by identity, so two names
  // holding the very same 5 point at one box — which is what Python really does.
  const valueBoxes = useMemo(() => {
    const boxes = new Map<string, { value: PrimitiveValue; names: string[] }>();
    if (!boxValues) return boxes;
    for (const binding of bindings) {
      if (binding.value.k !== 'prim' || !binding.value.i) continue;
      const existing = boxes.get(binding.value.i);
      if (existing) existing.names.push(binding.name);
      else boxes.set(binding.value.i, { value: binding.value, names: [binding.name] });
    }
    return boxes;
  }, [bindings, boxValues]);

  const connectors = useMemo<Connector[]>(() => {
    const fromNames: Connector[] = bindings
      .filter((binding) => isReference(binding.value))
      .map((binding) => ({
        key: `name:${binding.key}`,
        from: binding.key,
        to: (binding.value as { id: string }).id,
        emphasis: (pointers.get((binding.value as { id: string }).id)?.length ?? 0) > 1,
      }));

    // Objects point at objects too — a list of lists is a picture, not a rule.
    const fromObjects: Connector[] = heapEdges(objects).map((edge) => ({
      key: `heap:${edge.from}->${edge.to}`,
      from: `obj:${edge.from}`,
      to: edge.to,
    }));

    const fromValues: Connector[] = bindings.flatMap((binding) =>
      binding.value.k === 'prim' && binding.value.i && valueBoxes.has(binding.value.i)
        ? [
            {
              key: `value:${binding.key}`,
              from: binding.key,
              to: `v:${binding.value.i}`,
              emphasis: (valueBoxes.get(binding.value.i)?.names.length ?? 0) > 1,
            },
          ]
        : []
    );

    return [...fromNames, ...fromValues, ...fromObjects];
  }, [bindings, objects, pointers, valueBoxes]);

  const paths = useConnectors(host, connectors, `${step.i}:${boxValues}`);
  const sharedValues = [...valueBoxes.values()].filter((box) => box.names.length > 1);
  const shared = [...pointers.values()].filter((names) => names.length > 1);

  if (objects.length === 0 && valueBoxes.size === 0) {
    return (
      <LensEmpty
        headline="Nothing on the heap yet"
        detail="Numbers, text and booleans are stored with the name itself. Make a list, a dictionary or an object and it appears here with an arrow pointing at it."
        action={<BoxToggle checked={boxValues} onChange={setBoxValues} />}
      />
    );
  }

  return (
    <div className="h-full overflow-auto">
      <div ref={host} className="relative min-h-full p-3">
        <div className="relative mb-2 flex justify-end">
          <BoxToggle checked={boxValues} onChange={setBoxValues} />
        </div>

        <svg className="pointer-events-none absolute inset-0 size-full overflow-visible">
          <defs>
            <marker
              id="pl-arrowhead"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 9 5 L 0 9 z" fill="var(--c-ref-arrow)" />
            </marker>
          </defs>

          {paths.map((path) => (
            <path
              key={path.key}
              d={path.d}
              fill="none"
              stroke="var(--c-ref-arrow)"
              strokeWidth={path.emphasis ? 2.2 : 1.4}
              strokeOpacity={path.emphasis ? 1 : 0.55}
              markerEnd="url(#pl-arrowhead)"
            />
          ))}
        </svg>

        <div className="relative grid grid-cols-[minmax(9rem,1fr)_minmax(11rem,1.35fr)] gap-x-10 gap-y-3">
          <div className="flex flex-col gap-2">
            <h3 className="text-[0.75em] font-semibold tracking-wide text-subtle uppercase">
              Names
            </h3>

            {step.frames.map((frame) => (
              <section key={frame.id} className="rounded-lg border border-line bg-panel">
                <header className="border-b border-line px-2.5 py-1 font-mono text-[0.8em] text-frame">
                  {frame.module ? frame.file : `${frame.name}()`}
                </header>
                <div className="flex flex-col gap-1 p-2">
                  {frame.locals.map(([name, value]) => (
                    <div
                      key={name}
                      data-anchor={`src:${frame.id}:${name}`}
                      className={`flex items-baseline justify-between gap-2 rounded px-1 py-0.5 ${
                        changed.has(`${frame.id}:${name}`) ? 'bg-accent-soft' : ''
                      }`}
                    >
                      <span className="font-mono text-[0.85em] text-fg">{name}</span>
                      {isReference(value) || (value.i && valueBoxes.has(value.i)) ? (
                        <span className="text-[0.8em] text-subtle">points at</span>
                      ) : (
                        <ValueChip value={value} heap={step.heap} />
                      )}
                    </div>
                  ))}
                  {frame.locals.length === 0 ? (
                    <p className="text-[0.78em] text-subtle italic">no variables yet</p>
                  ) : null}
                </div>
              </section>
            ))}
          </div>

          <div className="flex flex-col gap-2">
            <h3 className="text-[0.75em] font-semibold tracking-wide text-subtle uppercase">
              Objects
            </h3>

            {[...valueBoxes.entries()].map(([identity, box]) => (
              <div
                key={identity}
                data-anchor={`dst:v:${identity}`}
                className={`rounded-lg border bg-panel ${
                  box.names.length > 1
                    ? 'border-frame shadow-[0_0_0_2px_var(--c-frame-soft)]'
                    : 'border-line'
                }`}
              >
                <div className="flex items-baseline gap-2 px-2.5 py-1.5">
                  <span className="font-mono text-[0.85em] font-semibold text-heap">
                    {box.value.t}
                  </span>
                  <ValueChip value={box.value} heap={step.heap} />
                  <span className="rounded bg-inset px-1 py-0.5 text-[0.66em] tracking-wide text-subtle uppercase">
                    frozen
                  </span>
                  <span
                    className={`ml-auto rounded px-1.5 py-0.5 text-[0.72em] ${
                      box.names.length > 1 ? 'bg-frame-soft font-medium text-frame' : 'text-subtle'
                    }`}
                  >
                    {box.names.length > 1 ? `${box.names.length} names: ` : ''}
                    {box.names.join(', ')}
                  </span>
                </div>
              </div>
            ))}

            {objects.map((object) => (
              <div key={object.id} data-anchor={`src:obj:${object.id}`}>
                <HeapCard
                  object={object}
                  heap={step.heap}
                  names={(pointers.get(object.id) ?? []).map((binding) => binding.name)}
                  anchored
                  changedInPlace={mutated.has(object.id)}
                />
              </div>
            ))}
          </div>
        </div>

        {sharedValues.length > 0 ? (
          <p className="relative mt-3 rounded border border-line bg-inset px-2.5 py-1.5 text-[0.82em] text-muted">
            {sharedValues.map((box) => box.names.join(' and ')).join('; ')} point at the same{' '}
            {sharedValues[0].value.t === 'str' ? 'text' : 'value'}. That is safe: a number or piece
            of text cannot be changed, so &ldquo;changing&rdquo; one always builds a new one.
            (Python also reuses small whole numbers and some identical text behind the scenes, so
            two names can share a value even when you typed it twice.)
          </p>
        ) : null}

        {shared.length > 0 ? (
          <p className="relative mt-3 rounded border border-frame/40 bg-frame-soft px-2.5 py-1.5 text-[0.82em] text-frame">
            {shared.map((names) => names.map((binding) => binding.name).join(' and ')).join('; ')}{' '}
            point at the same object. Change it through one name and the other sees the change too.
          </p>
        ) : null}
      </div>
    </div>
  );
}

function BoxToggle({ checked, onChange }: { checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <label
      className="flex cursor-pointer items-center gap-1.5 text-[0.78em] text-muted select-none"
      title="Draw numbers and text as objects too, so you can see when two names share one"
    >
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="accent-[var(--c-accent)]"
      />
      Show numbers &amp; text as objects
    </label>
  );
}
