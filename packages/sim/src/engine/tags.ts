/**
 * Tags are slash-separated paths: `weather/rain/heavy`. Having a tag also means having every
 * ancestor on its path (`weather/rain`, `weather`), so an effect written for `weather/rain`
 * covers heavy rain too. That is the whole hierarchy: data, not inheritance.
 *
 * Relations that are not a path ("a putter is also understable") go in `implies`.
 */
export type Tag = string;

export type TagTable = {
  /** Extra tags a tag brings with it, beyond its path ancestors. Keys and values are full tags. */
  readonly implies: Readonly<Record<Tag, readonly Tag[]>>;
};

/** `a/b/c` gives `a/b` and `a`. */
export const ancestorsOf = (tag: Tag): readonly Tag[] => {
  const parts = tag.split('/');
  return parts.slice(1).map((_, index) => parts.slice(0, parts.length - 1 - index).join('/'));
};

/** Every tag a situation really has: the given ones, their ancestors, and what they imply, all the way down. */
export const closureOf = (tags: Iterable<Tag>, table: TagTable): ReadonlySet<Tag> => {
  const reached = new Set<Tag>();
  // Local mutation: a work list inside one pure function.
  const pending = [...tags];
  for (let tag = pending.pop(); tag !== undefined; tag = pending.pop()) {
    if (reached.has(tag)) continue;
    reached.add(tag);
    pending.push(...ancestorsOf(tag), ...(table.implies[tag] ?? []));
  }
  return reached;
};

/** Problems with a tag table, as readable lines. Empty means fine. */
export const validateTagTable = (vocabulary: readonly Tag[], table: TagTable): readonly string[] => {
  const known = new Set(vocabulary);
  const missingAncestors = vocabulary.flatMap((tag) =>
    ancestorsOf(tag)
      .filter((ancestor) => !known.has(ancestor))
      .map((ancestor) => `"${tag}" needs its parent "${ancestor}" in the vocabulary`),
  );
  const unknownImplies = Object.entries(table.implies).flatMap(([from, targets]) =>
    [from, ...targets]
      .filter((tag) => !known.has(tag))
      .map((tag) => `implies mentions "${tag}", which is not in the vocabulary`),
  );
  // A cycle would still terminate (closure tracks what it has seen) but is almost always a typo.
  const cycles = vocabulary.filter((tag) => {
    const reachedFromTargets = closureOf(table.implies[tag] ?? [], table);
    return reachedFromTargets.has(tag);
  });
  return [...missingAncestors, ...unknownImplies, ...cycles.map((tag) => `"${tag}" implies itself`)];
};
