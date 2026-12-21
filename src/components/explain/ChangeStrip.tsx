import { ValueChip } from '@/components/lenses/shared/values';
import type { NameChange } from '@/lib/trace/story';
import type { InPlaceChange } from '@/lib/trace/mutation';
import type { HeapObject } from '@/lib/trace/types';

/**
 * What the previous line actually did.
 *
 * A memory diagram shows where things stand; it never shows what moved. This
 * strip is the difference between two moments, which is the thing a beginner is
 * trying to work out every time they press the arrow key.
 *
 * It tells two different stories and keeps them apart on purpose: a *name* was
 * pointed somewhere else (rebinding), or an *object* was altered where it sits
 * (mutation). Mixing those up is the single most common beginner bug.
 */
export function ChangeStrip({
  changes,
  inPlace,
  heap,
}: {
  changes: NameChange[];
  inPlace: InPlaceChange[];
  heap: Record<string, HeapObject>;
}) {
  if (changes.length === 0 && inPlace.length === 0) return null;

  return (
    <div className="rounded-lg border border-line bg-panel p-2.5">
      <p className="text-[0.75em] tracking-wide text-subtle uppercase">what just changed</p>

      <div className="mt-1.5 flex flex-col gap-2">
        {inPlace.map((change) => (
          <InPlaceRow key={change.id} change={change} />
        ))}

        {changes.map((change) => (
          <div key={`${change.frameId}:${change.name}`} className="flex flex-col gap-0.5">
            <div className="flex items-center gap-2">
              <span className="font-mono text-[0.92em] text-fg">{change.name}</span>

              {change.before ? (
                <>
                  <span className="opacity-60">
                    <ValueChip value={change.before} heap={heap} />
                  </span>
                  <span className="text-subtle" aria-label="becomes">
                    →
                  </span>
                </>
              ) : (
                <span className="text-[0.8em] text-subtle">is new —</span>
              )}

              <ValueChip value={change.after} heap={heap} />
            </div>

            {change.relation ? <RelationNote change={change} /> : null}
          </div>
        ))}
      </div>
    </div>
  );
}

function RelationNote({ change }: { change: NameChange }) {
  const wasObject = change.before?.k === 'ref';

  const text =
    change.relation === 'shared'
      ? `${change.name} now points at an object that already existed — it is a second name for it, not a copy.`
      : wasObject
        ? `${change.name} was pointed at a brand-new object. The one it used to point at was not touched.`
        : `${change.name} points at a brand-new object.`;

  return (
    <p
      className={`pl-1 text-[0.78em] leading-snug ${
        change.relation === 'shared' ? 'text-frame' : 'text-subtle'
      }`}
    >
      {text}
    </p>
  );
}

function InPlaceRow({ change }: { change: InPlaceChange }) {
  const sharedBy = change.names.length;
  const who =
    sharedBy === 0
      ? 'An object inside another object'
      : sharedBy === 1
        ? `The ${change.type} ${change.names[0]} points at`
        : `The ${change.type} that ${joinNames(change.names)} all point at`;

  return (
    <div className="rounded-md border border-accent/40 bg-accent-soft px-2 py-1.5">
      <p className="text-[0.72em] font-semibold tracking-wide text-accent uppercase">
        changed in place
      </p>
      <p className="text-[0.88em] leading-snug text-fg">
        {who} {change.what}.
      </p>
      {sharedBy > 1 ? (
        <p className="pt-0.5 text-[0.78em] leading-snug text-frame">
          {change.names.length} names, one object — so every one of them sees this.
        </p>
      ) : null}
    </div>
  );
}

function joinNames(names: string[]): string {
  if (names.length <= 2) return names.join(' and ');
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}
