export interface NodeCopy {
  title: string;
  detail?: string;
}

export function nodeCopy(label: string, detail?: string): NodeCopy {
  if (detail?.trim()) return { title: label, detail };
  const [title, ...rest] = label.split(' · ');
  return rest.length ? { title, detail: rest.join(' · ') } : { title: label };
}
