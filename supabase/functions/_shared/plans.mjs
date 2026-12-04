export function mergeResources(saved, fresh) {
  return [
    ...new Map([...saved, ...fresh].map((item) => [item.id, item])).values(),
  ];
}
export function buildSteps(raw, prior, resources) {
  const oldIds = new Set(prior.map((s) => s.id)),
    ids = new Map();
  for (const [index, s] of raw.entries()) {
    if (
      !s ||
      typeof s.title !== 'string' ||
      !s.title.trim() ||
      typeof s.detail !== 'string'
    )
      throw Error('模型步驟不完整，請重試');
    const key = s.id || 'new-' + index;
    if (ids.has(key)) throw Error('模型步驟代號重複，請重試');
    ids.set(key, oldIds.has(key) ? key : crypto.randomUUID());
  }
  const earlier = new Set();
  return raw.map((s, index) => {
    const id = ids.get(s.id || 'new-' + index);
    const dependsOn = (Array.isArray(s.dependsOn) ? s.dependsOn : []).map((k) =>
      ids.get(k),
    );
    if (dependsOn.some((k) => !earlier.has(k)))
      throw Error('前置步驟順序有誤，請重試');
    earlier.add(id);
    return {
      id,
      title: s.title,
      detail: s.detail,
      dependsOn,
      resourceIds: resources
        .filter((r) => Array.isArray(s.resourceIds) && s.resourceIds.includes(r.id))
        .map((r) => r.id),
    };
  });
}
