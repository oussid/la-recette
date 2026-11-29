/** Whether `a` names exactly the ids of `b`, each once, in any order. */
export function sameIdSet(a: readonly string[], b: readonly string[]) {
  const set = new Set(a);
  return set.size === a.length && a.length === b.length && b.every((id) => set.has(id));
}
