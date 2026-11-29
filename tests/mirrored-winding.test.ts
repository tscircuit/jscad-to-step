import jscad from "@jscad/modeling"
import { expect, test } from "bun:test"
import { jscadToStep } from "../lib"

function parseTriple(raw: string): [number, number, number] {
  const nums = raw.match(/-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g) ?? []
  return [Number(nums[0] ?? 0), Number(nums[1] ?? 0), Number(nums[2] ?? 0)]
}

test("preserves outward B-Rep face normals on mirrored geom3 solids", () => {
  const mirroredCube = jscad.transforms.mirrorX(
    jscad.primitives.cuboid({ size: [10, 10, 10] }),
  )
  const step = jscadToStep({ geometries: [{ geom: mirroredCube }] })

  const entities: Record<string, string> = Object.create(null)
  for (const line of step.split(/\r?\n/)) {
    const match = line.match(/^(#\d+)\s*=\s*(.+);$/)
    if (match?.[1] && match[2]) {
      entities[match[1]] = match[2]
    }
  }

  let faceCount = 0
  for (const body of Object.values(entities)) {
    const faceMatch = body.match(
      /^ADVANCED_FACE\s*\([^,]*,\s*\([^)]*\)\s*,\s*(#\d+)\s*,\s*\.(T|F)\.\s*\)$/,
    )
    if (!faceMatch) continue
    const planeBody = entities[faceMatch[1] ?? ""] ?? ""
    const sameSense = faceMatch[2] === "T" ? 1 : -1
    const axisRef = planeBody.match(/^PLANE\s*\([^,]*,\s*(#\d+)\s*\)$/)?.[1]
    const axisBody = entities[axisRef ?? ""] ?? ""
    const axisRefs = axisBody.match(/#\d+/g) ?? []
    const origin = parseTriple(entities[axisRefs[0] ?? ""] ?? "")
    const normal = parseTriple(entities[axisRefs[1] ?? ""] ?? "")
    const dot =
      sameSense *
      (origin[0] * normal[0] + origin[1] * normal[1] + origin[2] * normal[2])
    expect(dot).toBeCloseTo(5, 6)
    faceCount += 1
  }

  expect(faceCount).toBe(6)
})
