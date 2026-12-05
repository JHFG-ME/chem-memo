import {
  db,
  DEFAULT_SETTINGS,
  type JudgeStat,
  type Rating,
  type SessionSnapshot,
  type Settings,
  type StatRow,
} from './schema'
import { seedCards, seedJudge } from '../data/seed'
import { emptySrs, rate } from '../lib/fsrs'

export function todayKey(d = new Date()): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

const emptyStat = (date: string): StatRow => ({
  date,
  reviewed: 0,
  again: 0,
  hard: 0,
  good: 0,
  durationMs: 0,
  judgeCount: 0,
  judgeWrong: 0,
})

/** 启动时合并知识库：新卡补齐、已有卡保留用户状态（星标/停用），旧进度不动。 */
export async function ensureSeed(): Promise<void> {
  await db.transaction('rw', db.cards, db.judgeCards, db.srs, async () => {
    const oldCards = await db.cards.bulkGet(seedCards.map((c) => c.id))
    const merged = seedCards.map((c, i) => {
      const old = oldCards[i]
      return old ? { ...c, starred: old.starred, disabled: old.disabled } : c
    })
    await db.cards.bulkPut(merged)
    await db.judgeCards.bulkPut(seedJudge)

    const oldSrs = await db.srs.bulkGet(seedCards.map((c) => c.id))
    const now = Date.now()
    const missing = seedCards.filter((_, i) => !oldSrs[i])
    if (missing.length) {
      await db.srs.bulkPut(missing.map((c) => emptySrs(c.id, now)))
    }
  })
}

export async function getSettings(): Promise<Settings> {
  const row = await db.settings.get('settings')
  return { ...DEFAULT_SETTINGS, ...((row?.value as Partial<Settings>) ?? {}) }
}

export async function saveSettings(patch: Partial<Settings>): Promise<Settings> {
  const next = { ...(await getSettings()), ...patch }
  await db.settings.put({ key: 'settings', value: next })
  return next
}

/** 点评级：立刻写 srs + stats，返回间隔天数 */
export async function rateCard(cardId: string, rating: Rating): Promise<number> {
  const now = Date.now()
  const prev = (await db.srs.get(cardId)) ?? emptySrs(cardId, now)
  const { row, days } = rate(prev, rating, now)
  // 常错池只增不清：忘一次记一次，模糊也会让间隔缩到会了的一半以内
  const rowWithWrongs = { ...row, wrongs: (prev.wrongs ?? 0) + (rating === 1 ? 1 : 0) }
  await db.transaction('rw', db.srs, db.stats, async () => {
    await db.srs.put(rowWithWrongs)
    const key = todayKey()
    const s = (await db.stats.get(key)) ?? emptyStat(key)
    s.reviewed += 1
    if (rating === 1) s.again += 1
    else if (rating === 2) s.hard += 1
    else s.good += 1
    await db.stats.put(s)
  })
  return days
}

export async function addDuration(ms: number): Promise<void> {
  const key = todayKey()
  const s = (await db.stats.get(key)) ?? emptyStat(key)
  s.durationMs += ms
  await db.stats.put(s)
}

export async function answerJudge(cardId: string, correct: boolean): Promise<JudgeStat> {
  const now = Date.now()
  const prev = (await db.judgeStats.get(cardId)) ?? {
    cardId,
    attempts: 0,
    wrongs: 0,
    lastResult: null,
    lastAt: 0,
  }
  const next: JudgeStat = {
    ...prev,
    attempts: prev.attempts + 1,
    wrongs: prev.wrongs + (correct ? 0 : 1),
    lastResult: correct ? 'right' : 'wrong',
    lastAt: now,
  }
  await db.transaction('rw', db.judgeStats, db.stats, async () => {
    await db.judgeStats.put(next)
    const key = todayKey()
    const s = (await db.stats.get(key)) ?? emptyStat(key)
    s.judgeCount += 1
    if (!correct) s.judgeWrong += 1
    await db.stats.put(s)
  })
  return next
}

export async function removeFromPool(cardId: string): Promise<void> {
  const prev = await db.judgeStats.get(cardId)
  if (!prev) return
  await db.judgeStats.put({ ...prev, wrongs: 0 })
}

export const loadSession = () => db.session.get('current')
export const clearSession = () => db.session.delete('current')

export async function saveSession(s: Omit<SessionSnapshot, 'id'>): Promise<void> {
  await db.session.put({ id: 'current', ...s })
}

/** 导出备份（只含进度与设置） */
export async function exportBackup(): Promise<string> {
  const [settings, srs, judgeStats, stats, session] = await Promise.all([
    db.settings.get('settings'),
    db.srs.toArray(),
    db.judgeStats.toArray(),
    db.stats.toArray(),
    db.session.get('current'),
  ])
  return JSON.stringify(
    {
      app: 'chem-memo',
      schema: 1,
      exportedAt: new Date().toISOString(),
      settings: settings?.value ?? null,
      srs,
      judgeStats,
      stats,
      session: session ?? null,
    },
    null,
    0,
  )
}

/** 导入备份：校验后覆盖进度表，卡片内容不动 */
export async function importBackup(text: string): Promise<number> {
  const obj = JSON.parse(text) as {
    app?: string
    schema?: number
    settings?: unknown
    srs?: unknown[]
    judgeStats?: unknown[]
    stats?: unknown[]
    session?: unknown
  }
  if (obj.app !== 'chem-memo') throw new Error('不是本应用的备份文件')
  if (obj.schema !== 1) throw new Error('备份版本不兼容（schema ' + String(obj.schema) + '）')
  const srs = (obj.srs ?? []) as never[]
  await db.transaction('rw', db.srs, db.judgeStats, db.stats, db.settings, db.session, async () => {
    await db.srs.clear()
    await db.judgeStats.clear()
    await db.stats.clear()
    await db.session.clear()
    await db.srs.bulkPut(srs)
    await db.judgeStats.bulkPut((obj.judgeStats ?? []) as never[])
    await db.stats.bulkPut((obj.stats ?? []) as never[])
    if (obj.settings) await db.settings.put({ key: 'settings', value: obj.settings })
    if (obj.session) await db.session.put(obj.session as never)
  })
  const settings = await getSettings()
  await saveSettings({ lastBackupAt: settings.lastBackupAt || Date.now() })
  return srs.length
}

export async function resetProgress(): Promise<void> {
  await db.transaction('rw', db.srs, db.judgeStats, db.stats, db.session, async () => {
    await db.srs.clear()
    await db.judgeStats.clear()
    await db.stats.clear()
    await db.session.clear()
    const now = Date.now()
    const cards = await db.cards.toArray()
    for (const c of cards) await db.srs.put(emptySrs(c.id, now))
  })
}

/** 只清正确率（统计表），卡片进度、到期日、星标、常错池都不动。 */
export async function resetStats(): Promise<void> {
  await db.stats.clear()
}