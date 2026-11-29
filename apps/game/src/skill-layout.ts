export type LayoutNode = { readonly id: string; readonly requires: readonly string[] };

/** Column of each skill: roots are 0, a skill sits one column right of its deepest requirement. */
export const skillColumns = (nodes: readonly LayoutNode[]): readonly (readonly string[])[] => {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const depth = (id: string, seen: readonly string[]): number => {
    const node = byId.get(id);
    if (!node || seen.includes(id)) return 0;
    return node.requires.length === 0
      ? 0
      : 1 + Math.max(...node.requires.map((r) => depth(r, [...seen, id])));
  };
  const depths = nodes.map((node) => depth(node.id, []));
  const columnCount = Math.max(-1, ...depths) + 1;
  return Array.from({ length: columnCount }, (_, column) =>
    nodes.filter((_, index) => depths[index] === column).map((node) => node.id),
  );
};
