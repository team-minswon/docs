export function actorPosition(index: number, actorCount: number) {
  const count = Math.max(1, actorCount);
  return Math.round((((index + 0.5) / count) * 100) * 100) / 100;
}

export function messageGeometry(sourceIndex: number, targetIndex: number, actorCount: number) {
  const from = actorPosition(sourceIndex, actorCount);
  const to = actorPosition(targetIndex, actorCount);
  const self = sourceIndex === targetIndex;
  return {
    from,
    to,
    left: Math.min(from, to),
    width: self ? 8 : Math.abs(to - from),
    reverse: targetIndex < sourceIndex,
    self,
  };
}
