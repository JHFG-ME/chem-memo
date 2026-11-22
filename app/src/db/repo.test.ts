import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { db } from './schema'
import { ensureSeed } from './repo'
import { seedCards } from '../data/seed'

describe('知识库增量合并（确保后续内容更新能下发）', () => {
  it('重复启动不重复写卡，卡片数与种子一致', async () => {
    await ensureSeed()
    const first = await db.cards.count()
    await ensureSeed()
    expect(await db.cards.count()).toBe(first)
    expect(first).toBe(seedCards.length)
    expect(await db.srs.count()).toBeGreaterThanOrEqual(seedCards.length)
  })

  it('用户星标在知识库更新后保留', async () => {
    const id = seedCards[0].id
    await db.cards.update(id, { starred: true })
    await ensureSeed()
    expect((await db.cards.get(id))?.starred).toBe(true)
  })

  it('新下发的卡片会自动补进库并带空复习状态', async () => {
    const id = seedCards[5].id
    await db.cards.delete(id)
    await db.srs.delete(id)
    await ensureSeed()
    expect(await db.cards.get(id)).toBeTruthy()
    expect(await db.srs.get(id)).toBeTruthy()
  })
})
