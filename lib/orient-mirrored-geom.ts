export interface OrientableGeom {
  polygons: Array<{ vertices: unknown[] }>
  transforms?: number[]
}

export function orientMirroredGeom<T extends OrientableGeom>(geom: T): T {
  const m = geom.transforms
  if (!Array.isArray(m) || m.length !== 16) return geom
  const m0 = m[0] ?? 0
  const m1 = m[1] ?? 0
  const m2 = m[2] ?? 0
  const m4 = m[4] ?? 0
  const m5 = m[5] ?? 0
  const m6 = m[6] ?? 0
  const m8 = m[8] ?? 0
  const m9 = m[9] ?? 0
  const m10 = m[10] ?? 0
  const det =
    m0 * (m5 * m10 - m6 * m9) -
    m4 * (m1 * m10 - m2 * m9) +
    m8 * (m1 * m6 - m2 * m5)
  if (!(det < 0)) return geom

  const orientedPolygons: Array<{ vertices: unknown[] }> = []
  for (const polygon of geom.polygons) {
    if (!polygon?.vertices) continue
    orientedPolygons.push({
      ...polygon,
      vertices: [...polygon.vertices].reverse(),
    })
  }
  return { ...geom, polygons: orientedPolygons }
}
