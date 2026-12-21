import type { HeapObject, PyValue, Trace, TraceStep } from './types';
import { isReference } from './types';
import { summarise } from './describe';
import { referenceCounts } from './lensData';

/**
 * Changed in place, or replaced?
 *
 * This is the distinction behind most beginner bugs: `b += [1]` reaches into the
 * list both names share, while `b = b + [1]` quietly builds a new list and only
 * moves `b`. A diagram of where things stand cannot show it; comparing this step
 * with the one before it can. The tracer keeps every object alive for the whole
 * run, so an id that appears in both steps really is the same object.
 */

export interface InPlaceChange {
  id: string;
  type: string;
  /** What happened, in a clause that reads after the object's name. */
  what: string;
  /** Names that point at the object right now. Two or more means a surprise. */
  names: string[];
  object: HeapObject;
}

/** The part of an object that can change, as a comparable string. */
function contentKey(object: HeapObject): string | null {
  switch (object.kind) {
    case 'sequence':
      return JSON.stringify([object.items, object.length]);
    case 'mapping':
      return JSON.stringify([object.entries, object.length]);
    case 'instance':
      return JSON.stringify(object.attrs);
    default:
      // Classes fill up while their body runs and generators move on their own;
      // calling either of those "changed in place" would be noise.
      return null;
  }
}

/** Short text for a value inside a sentence. */
function show(value: PyValue, heap: Record<string, HeapObject>): string {
  return isReference(value) ? summarise(heap[value.id]) : value.r;
}

const same = (a: PyValue, b: PyValue) => JSON.stringify(a) === JSON.stringify(b);

function sequenceWhat(
  before: Extract<HeapObject, { kind: 'sequence' }>,
  after: Extract<HeapObject, { kind: 'sequence' }>,
  heapBefore: Record<string, HeapObject>,
  heapAfter: Record<string, HeapObject>
): string {
  const label = (items: PyValue[], heap: Record<string, HeapObject>) =>
    items.map((item) => show(item, heap)).join(', ');

  if (!after.ordered) {
    const was = new Set(before.items.map((item) => JSON.stringify(item)));
    const now = new Set(after.items.map((item) => JSON.stringify(item)));
    const added = after.items.filter((item) => !was.has(JSON.stringify(item)));
    const removed = before.items.filter((item) => !now.has(JSON.stringify(item)));
    if (added.length && !removed.length) return `gained ${label(added, heapAfter)}`;
    if (removed.length && !added.length) return `lost ${label(removed, heapBefore)}`;
    return 'changed its contents';
  }

  const grew = after.items.length > before.items.length;
  const shrank = after.items.length < before.items.length;

  if (grew && before.items.every((item, index) => same(item, after.items[index]))) {
    return `got ${label(after.items.slice(before.items.length), heapAfter)} added at the end`;
  }
  if (shrank && after.items.every((item, index) => same(item, before.items[index]))) {
    return `lost ${label(before.items.slice(after.items.length), heapBefore)} from the end`;
  }
  if (!grew && !shrank) {
    const at = after.items.findIndex((item, index) => !same(item, before.items[index]));
    if (at >= 0) {
      return `had position ${at} replaced: ${show(before.items[at], heapBefore)} became ${show(after.items[at], heapAfter)}`;
    }
  }
  return 'changed its contents';
}

function describeChange(
  before: HeapObject,
  after: HeapObject,
  heapBefore: Record<string, HeapObject>,
  heapAfter: Record<string, HeapObject>
): string {
  if (before.kind === 'sequence' && after.kind === 'sequence') {
    return sequenceWhat(before, after, heapBefore, heapAfter);
  }

  if (before.kind === 'mapping' && after.kind === 'mapping') {
    const keyText = (entry: [PyValue, PyValue], heap: Record<string, HeapObject>) =>
      show(entry[0], heap);
    const was = new Map(before.entries.map((entry) => [keyText(entry, heapBefore), entry[1]]));
    const now = new Map(after.entries.map((entry) => [keyText(entry, heapAfter), entry[1]]));
    const added = [...now.keys()].filter((key) => !was.has(key));
    const removed = [...was.keys()].filter((key) => !now.has(key));
    const updated = [...now.keys()].filter(
      (key) => was.has(key) && !same(was.get(key)!, now.get(key)!)
    );
    const parts: string[] = [];
    if (added.length) parts.push(`gained the key ${added.join(', ')}`);
    if (updated.length) parts.push(`got a new value for ${updated.join(', ')}`);
    if (removed.length) parts.push(`lost the key ${removed.join(', ')}`);
    return parts.join('; ') || 'changed its contents';
  }

  if (before.kind === 'instance' && after.kind === 'instance') {
    const was = new Map(before.attrs);
    const parts = after.attrs
      .filter(([name, value]) => !was.has(name) || !same(was.get(name)!, value))
      .map(([name, value]) =>
        was.has(name)
          ? `self.${name} went from ${show(was.get(name)!, heapBefore)} to ${show(value, heapAfter)}`
          : `gained self.${name} = ${show(value, heapAfter)}`
      );
    return parts.join('; ') || 'changed its attributes';
  }

  return 'changed its contents';
}

/** Objects that exist in both this step and the previous one but now hold something different. */
export function inPlaceChangesAt(trace: Trace, index: number): InPlaceChange[] {
  const step: TraceStep | undefined = trace.steps[index];
  const previous: TraceStep | undefined = trace.steps[index - 1];
  if (!step || !previous) return [];

  const pointers = referenceCounts(step);
  const changes: InPlaceChange[] = [];

  for (const [id, after] of Object.entries(step.heap)) {
    const before = previous.heap[id];
    if (!before || before.kind !== after.kind || before.type !== after.type) continue;

    const was = contentKey(before);
    const now = contentKey(after);
    if (was === null || now === null || was === now) continue;

    changes.push({
      id,
      type: after.type,
      what: describeChange(before, after, previous.heap, step.heap),
      names: [...new Set((pointers.get(id) ?? []).map((binding) => binding.name))],
      object: after,
    });
  }

  return changes;
}

/** Ids only — what the diagram lenses need to flag a card. */
export function inPlaceIds(trace: Trace, index: number): Set<string> {
  return new Set(inPlaceChangesAt(trace, index).map((change) => change.id));
}
