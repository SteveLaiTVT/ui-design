import { apply, Issue } from '../src/state'
import type { Board, Op } from '../src/state'

export type Store = {
  read: () => Promise<Board>
  write: (before: number, after: Board) => Promise<boolean>
}

export async function commit(store: Store, op: Op, human = false) {
  for (let retry = 0; retry < 24; retry++) {
    const b = await store.read()
    const next = apply(b, op, new Date().toISOString(), human)
    if (next === b || (await store.write(b.version, next))) return next
  }
  throw new Issue('CONFLICT', '多人同时更新，请重新读取任务后重试')
}
export function readBoard(value: string) {
  const board = JSON.parse(value) as Board
  if (
    !Number.isSafeInteger(board?.version) ||
    !Array.isArray(board.people) ||
    !Array.isArray(board.tasks)
  )
    throw new Issue('STORAGE', '无法读取任务数据，请检查存储')
  return board
}
export const schema =
  'CREATE TABLE IF NOT EXISTS luma_board (id INTEGER PRIMARY KEY, version INTEGER NOT NULL, data TEXT NOT NULL)'
export const seed = 'INSERT OR IGNORE INTO luma_board (id,version,data) VALUES(1,0,?)'
export const select = 'SELECT data FROM luma_board WHERE id=1'
export const update = 'UPDATE luma_board SET version=?, data=? WHERE id=1 AND version=?'
