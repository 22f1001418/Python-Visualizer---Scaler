import type { HeapObject } from './types';

/** A one-glance description of a heap object: `list[3]`, `dict{2}`, `Dog`. */
export function summarise(object: HeapObject | undefined): string {
  if (!object) return '?';

  switch (object.kind) {
    case 'sequence':
      return object.type === 'set' || object.type === 'frozenset'
        ? `${object.type}{${object.length}}`
        : `${object.type}[${object.length}]`;
    case 'mapping':
      return `${object.type}{${object.length}}`;
    case 'class':
      return `class ${object.name}`;
    case 'function':
      return `${object.name}()`;
    case 'generator':
      return `${object.name}(…)`;
    case 'instance':
      return object.type;
    default:
      return object.type;
  }
}

const FROZEN_TYPES = new Set(['tuple', 'frozenset']);

/**
 * Can this object be changed after it is made?
 *
 * Numbers, text and tuples cannot; lists, dictionaries, sets and ordinary
 * objects can. That one fact decides whether `b = a` followed by a change to `b`
 * also changes `a`, so it earns a label on every card.
 */
export function mutabilityOf(object: HeapObject): 'can change' | 'frozen' | null {
  switch (object.kind) {
    case 'sequence':
      return FROZEN_TYPES.has(object.type) ? 'frozen' : 'can change';
    case 'mapping':
    case 'instance':
      return 'can change';
    default:
      return null;
  }
}
