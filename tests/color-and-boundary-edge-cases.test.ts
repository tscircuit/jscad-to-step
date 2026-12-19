import { describe, expect, test } from "bun:test"
import { convertColorInputToStepColor } from "../lib/colors/index.ts"
import { simpleBoundaries } from "../lib/planar-boundaries.ts"

describe("convertColorInputToStepColor", () => {
  test("infers 0-255 scale from alpha channel for low-value RGBA byte arrays", () => {
    const darkRed = convertColorInputToStepColor([1, 0, 0, 255])
    expect(darkRed).toBeDefined()
    expect(darkRed![0]).toBeCloseTo(1 / 255, 6)
    expect(darkRed![1]).toBe(0)
    expect(darkRed![2]).toBe(0)
  })

  test("rejects invalid alpha characters in 4-digit and 8-digit hex strings", () => {
    expect(convertColorInputToStepColor("#f0aZ")).toBeUndefined()
    expect(convertColorInputToStepColor("#ff0000ZZ")).toBeUndefined()
    expect(convertColorInputToStepColor("#ff000080")).toEqual([1, 0, 0])
  })

  test("rejects empty rgb() channels and scales mixed percent/numeric channels individually", () => {
    expect(convertColorInputToStepColor("rgb(,,)")).toBeUndefined()
    expect(convertColorInputToStepColor("rgb(255, 0, )")).toBeUndefined()

    const mixed = convertColorInputToStepColor("rgb(50%, 51, 0)")
    expect(mixed).toBeDefined()
    expect(mixed![0]).toBeCloseTo(0.5, 6)
    expect(mixed![1]).toBeCloseTo(51 / 255, 6)
    expect(mixed![2]).toBe(0)
  })

  test("resolves named CSS colors even when Bun.color is unavailable (Node/browser)", () => {
    const originalColor = Bun.color
    try {
      ;(Bun as unknown as { color?: unknown }).color = undefined
      const red = convertColorInputToStepColor("red")
      const silver = convertColorInputToStepColor("  Silver  ")
      expect(red).toEqual([1, 0, 0])
      expect(silver).toBeDefined()
      expect(silver![0]).toBeCloseTo(192 / 255, 6)
      expect(convertColorInputToStepColor("not-a-color")).toBeUndefined()
    } finally {
      ;(Bun as unknown as { color?: unknown }).color = originalColor
    }
  })
})

describe("simpleBoundaries", () => {
  test("rejects touching boundaries even when edges project to zero length", () => {
    // Loop 1 collapses to a single 2D point (1, 0) lying directly on loop 0's edge (0,0)->(2,0).
    // Without guarding len2 === 0 in distance(), 0/0 produces NaN and bypasses <= 1e-9.
    const points: [number, number, number][] = [
      [0, 0, 0], // 0
      [2, 0, 0], // 1
      [1, 2, 0], // 2
      [1, 0, 0], // 3
      [1, 0, 1], // 4 (projects to same 2D point (1, 0))
      [1, 0, 2], // 5 (projects to same 2D point (1, 0))
    ]
    const loops = [
      [0, 1, 2],
      [3, 4, 5],
    ]
    expect(simpleBoundaries(loops, points, [0, 0, 1])).toBe(false)
  })
})
