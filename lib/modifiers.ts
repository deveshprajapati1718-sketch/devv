export type ModifierGroupInput = { id: string; menuItemId: string; name: string; required: boolean; minSelect: number; maxSelect: number };
export type ModifierOptionInput = { id: string; groupId: string; name: string; price: number; available: boolean };
export function resolveModifierSelection(menuItemId: string, groups: ModifierGroupInput[], options: ModifierOptionInput[], selectedIds: string[]) {
  if (new Set(selectedIds).size !== selectedIds.length) return { ok: false as const, reason: "Duplicate modifier selection" };
  const itemGroups = groups.filter(g => g.menuItemId === menuItemId);
  const selected = options.filter(o => selectedIds.includes(o.id) && o.available);
  if (selected.length !== selectedIds.length || selected.some(o => !itemGroups.some(g => g.id === o.groupId))) return { ok: false as const, reason: "Invalid modifier selection" };
  for (const group of itemGroups) {
    const count = selected.filter(o => o.groupId === group.id).length;
    if (count < group.minSelect || count > group.maxSelect || (group.required && count === 0)) return { ok: false as const, reason: `Please select ${group.name} options` };
  }
  return { ok: true as const, selected, price: selected.reduce((sum, o) => sum + o.price, 0) };
}
