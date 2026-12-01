function getNeighbors(index: number, gridSize: number): number[] {
  const row = Math.floor(index / gridSize)
  const column = index % gridSize
  const neighbors: number[] = []

  if (row > 0) neighbors.push(index - gridSize)
  if (row < gridSize - 1) neighbors.push(index + gridSize)
  if (column > 0) neighbors.push(index - 1)
  if (column < gridSize - 1) neighbors.push(index + 1)

  return neighbors
}

function findShortestRoute(
  start: number,
  destination: number,
  gridSize: number,
  blockedLocations: ReadonlySet<number>,
): number[] | null {
  const totalLocations = gridSize * gridSize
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
      if (!unvisited.has(neighbor) || blockedLocations.has(neighbor)) continue

      const distance = distances[current] + 1
      if (distance < distances[neighbor]) {
        distances[neighbor] = distance
        previous[neighbor] = current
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
