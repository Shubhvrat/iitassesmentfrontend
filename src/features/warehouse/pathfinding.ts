interface Neighbor {
  index: number
  cost: number
  cornerCells?: [number, number]
}

function getNeighbors(index: number, gridSize: number): Neighbor[] {
  const row = Math.floor(index / gridSize)
  const column = index % gridSize
  const neighbors: Neighbor[] = []

  for (const [rowOffset, columnOffset] of [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ]) {
    const nextRow = row + rowOffset
    const nextColumn = column + columnOffset
    if (nextRow < 0 || nextRow >= gridSize || nextColumn < 0 || nextColumn >= gridSize) continue
    neighbors.push({ index: nextRow * gridSize + nextColumn, cost: 1 })
  }

  for (const rowOffset of [-1, 1]) {
    for (const columnOffset of [-1, 1]) {
      const nextRow = row + rowOffset
      const nextColumn = column + columnOffset
      if (nextRow < 0 || nextRow >= gridSize || nextColumn < 0 || nextColumn >= gridSize) continue

      const horizontalCell = row * gridSize + nextColumn
      const verticalCell = nextRow * gridSize + column
      neighbors.push({
        index: nextRow * gridSize + nextColumn,
        cost: Math.SQRT2,
        cornerCells: [horizontalCell, verticalCell],
      })
    }
  }

  return neighbors
}

function findShortestRoute(
  start: number,
  destination: number,
  gridSize: number,
  blockedLocations: ReadonlySet<number>,
): number[] | null {
  const totalLocations = gridSize * gridSize
  if (start < 0 || destination < 0 || start >= totalLocations || destination >= totalLocations) return null

  const distances = Array<number>(totalLocations).fill(Number.POSITIVE_INFINITY)
  const previous = Array<number | null>(totalLocations).fill(null)
  const unvisited = new Set(Array.from({ length: totalLocations }, (_, index) => index))

  distances[start] = 0

  while (unvisited.size > 0) {
    let current: number | null = null

    for (const location of unvisited) {
      if (current === null || distances[location] < distances[current]) current = location
    }

    if (current === null || !Number.isFinite(distances[current])) break
    if (current === destination) break

    unvisited.delete(current)

    for (const neighbor of getNeighbors(current, gridSize)) {
      if (!unvisited.has(neighbor.index) || blockedLocations.has(neighbor.index)) continue
      if (neighbor.cornerCells?.some((cell) => blockedLocations.has(cell))) continue

      const distance = distances[current] + neighbor.cost
      if (distance < distances[neighbor.index]) {
        distances[neighbor.index] = distance
        previous[neighbor.index] = current
      }
    }
  }

  if (!Number.isFinite(distances[destination])) return null

  const route = [destination]
  let current = destination

  while (current !== start) {
    const parent = previous[current]
    if (parent === null) return null
    route.push(parent)
    current = parent
  }

  return route.reverse()
}

export { findShortestRoute }
