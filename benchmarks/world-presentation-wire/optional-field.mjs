// Source-specific, explicitly documented optional field only.
// Apply on the plain snapshot copy before the existing strict wire validator.
// No recursive omission, coercion, or receiver relaxation.
export function normalizeOptionalNull(snapshot, sourceId, approvedSourceId, field) {
  if (!snapshot || Object.getPrototypeOf(snapshot)!==Object.prototype ||
      sourceId!==approvedSourceId || typeof field!=='string') return snapshot;
  const d=Object.getOwnPropertyDescriptor(snapshot,field);
  if (!d || !d.enumerable || !Object.hasOwn(d,'value') || d.value!==undefined) return snapshot;
  return {...snapshot,[field]:null};
}
