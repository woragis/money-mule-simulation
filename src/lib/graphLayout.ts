const POSITIONS: Record<string, { x: number; y: number }> = {
  C1: { x: -300, y: 0 },
  M1: { x: -150, y: -110 },
  M2: { x: -150, y: 0 },
  M3: { x: -150, y: 110 },
  M4: { x: 10, y: -90 },
  M5: { x: 10, y: 20 },
  M6: { x: 10, y: 130 },
  X1: { x: 170, y: -50 },
  X2: { x: 170, y: 90 },
  N1: { x: -130, y: 240 },
  N2: { x: -50, y: 280 },
  N3: { x: 30, y: 240 },
  N4: { x: 110, y: 280 },
  N5: { x: 190, y: 240 },
  NEW: { x: 300, y: -130 },
}

export function getNodePosition(id: string, index: number): { x: number; y: number } {
  if (POSITIONS[id]) return POSITIONS[id]

  const angle = (index / 8) * Math.PI * 2
  return {
    x: Math.cos(angle) * 220,
    y: Math.sin(angle) * 160 + 40,
  }
}
