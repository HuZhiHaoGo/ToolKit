export type Direction = 'up' | 'down' | 'left' | 'right'
export type Position = { player: number; boxes: number[] }
export type Level = { name: string; width: number; height: number; walls: Set<number>; goals: Set<number>; initial: Position; targetSteps: number }

const directions: Record<Direction, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }

function level(name: string, targetSteps: number, rows: string[]): Level {
  const width = rows[0].length
  const walls = new Set<number>()
  const goals = new Set<number>()
  const boxes: number[] = []
  let player = 0

  rows.forEach((row, y) => [...row].forEach((symbol, x) => {
    const index = y * width + x
    if (symbol === '#') walls.add(index)
    if (symbol === '.') goals.add(index)
    if (symbol === '$') boxes.push(index)
    if (symbol === '@') player = index
  }))

  return { name, width, height: rows.length, walls, goals, initial: { player, boxes }, targetSteps }
}

export const levels = [
  level('起步', 2, [
    '#######',
    '#     #',
    '# .   #',
    '# $   #',
    '#  @  #',
    '#######'
  ]),
  level('转角', 6, [
    '########',
    '#      #',
    '#  .   #',
    '#  #$  #',
    '# @    #',
    '#      #',
    '########'
  ]),
  level('双箱', 46, [
    '########',
    '#      #',
    '# . .  #',
    '# # ## #',
    '# $  $ #',
    '#   @  #',
    '#      #',
    '########'
  ]),
  level('回廊', 30, [
    '#########',
    '#       #',
    '# .@. $ #',
    '# # #$# #',
    '#       #',
    '#  # #  #',
    '#   $ . #',
    '#       #',
    '#########'
  ]),
  level('折返', 27, [
    '#########',
    '# $ .   #',
    '#@## ## #',
    '#       #',
    '# # #$$ #',
    '# .   . #',
    '#       #',
    '#########'
  ]),
  level('三重门', 115, [
    '###########',
    '# . . .   #',
    '# ##### # #',
    '#     # # #',
    '#  ## # # #',
    '# $ # # # #',
    '#  $ $    #',
    '#     @   #',
    '###########'
  ])
]

function adjacent(level: Level, index: number, direction: Direction): number | undefined {
  const [dx, dy] = directions[direction]
  const x = index % level.width + dx
  const y = Math.floor(index / level.width) + dy
  if (x < 0 || x >= level.width || y < 0 || y >= level.height) return undefined
  const next = y * level.width + x
  return level.walls.has(next) ? undefined : next
}

export function move(level: Level, position: Position, direction: Direction): Position {
  const next = adjacent(level, position.player, direction)
  if (next === undefined) return position
  if (!position.boxes.includes(next)) return { player: next, boxes: position.boxes }

  const destination = adjacent(level, next, direction)
  if (destination === undefined || position.boxes.includes(destination)) return position
  return { player: next, boxes: position.boxes.map((box) => box === next ? destination : box) }
}

export function solved(level: Level, position: Position): boolean {
  return position.boxes.every((box) => level.goals.has(box))
}
