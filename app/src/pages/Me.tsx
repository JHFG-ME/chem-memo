import { useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/schema'
import { exportBackup, getSettings, importBackup, resetStats, resetProgress, saveSettings, todayKey } from '../db/repo'
import { scheduleDailyReminder, shareBackup } from '../lib/native'
import { Bars } from '../ui'
import type { Settings } from '../db/schema'
import { toPlain } from '../chem/chem'

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between py-2.5">
      <span className="text-sm">{label}</span>
      <div className="flex items-center gap-2">{children}</div>
    </div>
  )
}

export default function Me() {
  const nav = useNavigate()
  const stats = useLiveQuery(() => db.stats.toArray(), [], undefined)
  const srsRows = useLiveQuery(() => db.srs.toArray(), [], undefined)
  const cards = useLiveQuery(() => db.cards.toArray(), [], undefined)
  const settings = useLiveQuery(getSettings, [], undefined)
  const fileRef = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState('')

  if (!stats || !srsRows || !settings || !cards) return null

  const now = Date.now()
  const dueCount = srsRows.filter((r) => r.state !== 0 && r.due <= now).length
  const sum = (k: 'reviewed' | 'good') => stats.reduce((a, s) => a + s[k], 0)
  const reviewed = sum('reviewed')
  const good = sum('good')
  const acc = reviewed ? Math.round((good / reviewed) * 100) : 0

  const days: string[] = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    days.push(todayKey(d))
  }
  const weekBars = days.map((d) => stats.find((s) => s.date === d)?.reviewed ?? 0)
  const weekTotal = weekBars.reduce((a, b) => a + b, 0)

  let streak = 0
  for (let i = 0; i < 365; i++) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const key = todayKey(d)
    const row = stats.find((s) => s.date === key)
    if (row && row.reviewed > 0) streak += 1
    else if (i === 0) continue
    else break
  }

  const byCh = new Map<string, { total: number; ok: number }>()
  for (const c of cards) {
    const item = byCh.get(c.chapter) ?? { total: 0, ok: 0 }
    item.total += 1
    const r = srsRows.find((x) => x.cardId === c.id)
    if (r && r.state === 2 && r.stability >= 21) item.ok += 1
    byCh.set(c.chapter, item)
  }

  const top5 = srsRows
    .filter((r) => r.lapses > 0)
    .sort((a, b) => b.lapses - a.lapses)
    .slice(0, 5)

  const patch = (p: Partial<Settings>) => void saveSettings(p)

  const doExport = async () => {
    const text = await exportBackup()
    const stamp = new Date()
    const pad = (n: number) => String(n).padStart(2, '0')
    const name = `chem-backup-${stamp.getFullYear()}${pad(stamp.getMonth() + 1)}${pad(stamp.getDate())}-${pad(stamp.getHours())}${pad(stamp.getMinutes())}.json`
    if (await shareBackup(name, text)) {
      await saveSettings({ lastBackupAt: Date.now() })
      setMsg('已生成备份，可在分享面板里存到网盘或发给自己')
      return
    }
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = name
    a.click()
    URL.revokeObjectURL(url)
    await saveSettings({ lastBackupAt: Date.now() })
    setMsg('已导出 ' + name)
  }

  const doImport = async (file: File) => {
    const text = await file.text()
    if (!window.confirm('将覆盖当前进度，是否继续？')) return
    try {
      const n = await importBackup(text)
      setMsg(`已恢复 ${n} 条进度`)
    } catch (e) {
      setMsg('导入失败：' + (e instanceof Error ? e.message : '未知错误'))
    }
  }

  return (
    <div className="px-6 pb-8 pt-5">
      <div className="label-caps">progress.</div>
      <h1 className="mt-1.5 font-display text-[1.5rem] font-bold">学习进度</h1>

      <div className="mt-4 grid grid-cols-2 gap-3">
        {[
          ['本周复习', `${weekTotal} 张`],
          ['连续', `${streak} 天`],
          ['正确率', `${acc}%`],
          ['待复习', `${dueCount}`],
        ].map(([k, v]) => (
          <div key={k} className="surface p-3.5">
            <div className="text-[0.7rem] text-slate-400">{k}</div>
            <div className="mt-0.5 font-display text-[1.25rem] font-bold">{v}</div>
          </div>
        ))}
      </div>

      <div className="surface mt-4 p-4">
        <div className="label-caps">近 7 天</div>
        <div className="mt-3"><Bars data={weekBars} height={38} /></div>
      </div>

      <div className="surface mt-4 p-4">
        <div className="label-caps">各章掌握度</div>
        <div className="mt-3 space-y-2">
          {[...byCh.entries()].map(([ch, v]) => {
            const pct = Math.round((v.ok / v.total) * 100)
            return (
              <div key={ch}>
                <div className="flex justify-between text-[0.7rem] text-slate-500">
                  <span className="truncate">{ch}</span>
                  <span>{pct}%</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
                  <div className="h-full rounded-full bg-gradient-to-r from-brand to-[#9BD1FF] dark:from-brand-dark dark:to-[#C4E4FF]" style={{ width: `${pct}%` }} />
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {top5.length > 0 ? (
        <div className="surface mt-4 p-4">
          <div className="label-caps">易错 Top{top5.length}</div>
          <div className="mt-2 space-y-1.5">
            {top5.map((r) => {
              const c = cards.find((x) => x.id === r.cardId)
              if (!c) return null
              return (
                <button
                  key={r.cardId}
                  className="block w-full truncate text-left text-xs text-slate-600 dark:text-slate-300"
                  onClick={() => nav(`/review?card=${c.id}`)}
                >
                  · {toPlain(c.question)} <span className="text-slate-400">（错 {r.lapses} 次）</span>
                </button>
              )
            })}
          </div>
        </div>
      ) : null}

      {msg ? <div className="mt-3 rounded-xl bg-brand-soft px-3 py-2 text-xs text-brand dark:bg-brand/10">{msg}</div> : null}

      <Section title="复习">
        <Row label="每日新卡上限">
          <input
            type="number"
            value={settings.newPerDay}
            onChange={(e) => patch({ newPerDay: Number(e.target.value) })}
            className="w-16 rounded-lg bg-slate-50 px-2 py-1 text-right text-sm dark:bg-white/10"
          />
        </Row>
        <Row label="每日复习上限">
          <input
            type="number"
            value={settings.reviewPerDay}
            onChange={(e) => patch({ reviewPerDay: Number(e.target.value) })}
            className="w-16 rounded-lg bg-slate-50 px-2 py-1 text-right text-sm dark:bg-white/10"
          />
        </Row>
        <Row label="到期不清完不推新卡">
          <Switch on={settings.holdNewIfDue} onChange={(v) => patch({ holdNewIfDue: v })} />
        </Row>
        <Row label="同模块连续上限">
          <input
            type="number"
            value={settings.maxSameModule}
            onChange={(e) => patch({ maxSameModule: Math.max(1, Number(e.target.value)) })}
            className="w-16 rounded-lg bg-slate-50 px-2 py-1 text-right text-sm dark:bg-white/10"
          />
        </Row>
      </Section>

      <Section title="提醒">
        <Row label="每日提醒">
          <Switch
            on={settings.remindOn}
            onChange={(v) => {
              patch({ remindOn: v })
              void scheduleDailyReminder(settings.remindAt, v).then((ok) => {
                if (v && !ok) setMsg('系统未授予通知权限，提醒没排上')
              })
            }}
          />
        </Row>
        <Row label="提醒时间">
          <input
            type="time"
            value={settings.remindAt}
            onChange={(e) => {
              patch({ remindAt: e.target.value })
              if (settings.remindOn) void scheduleDailyReminder(e.target.value, true)
            }}
            className="rounded-lg bg-slate-50 px-2 py-1 text-sm dark:bg-white/10"
          />
        </Row>
      </Section>

      <Section title="备份">
        <button className="w-full py-2.5 text-left text-sm" onClick={() => void doExport()}>导出备份</button>
        <button className="w-full py-2.5 text-left text-sm" onClick={() => fileRef.current?.click()}>导入备份</button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) void doImport(f)
            e.target.value = ''
          }}
        />
        <div className="py-2 text-[0.7rem] text-slate-400">
          上次备份：{settings.lastBackupAt ? new Date(settings.lastBackupAt).toLocaleString() : '从未'}
        </div>
        <button
          className="w-full py-2.5 text-left text-sm text-[#B45309]"
          onClick={() => {
            if (window.confirm('把正确率、连续天数这些统计清零？卡片进度和到期日都保留。')) {
              void resetStats().then(() => setMsg('已重置正确率'))
            }
          }}
        >
          重置正确率
        </button>
        <button
          className="w-full py-2.5 text-left text-sm text-[#B91C1C]"
          onClick={() => {
            if (window.confirm('清空全部学习进度？卡片内容会保留，此操作不可撤销。')) {
              void resetProgress().then(() => setMsg('已清空进度'))
            }
          }}
        >
          清空全部进度
        </button>
      </Section>

      <Section title="外观">
        <Row label="深色">
          <Seg
            value={settings.theme}
            options={[['system', '跟随'], ['light', '亮'], ['dark', '暗']]}
            onChange={(v) => patch({ theme: v as Settings['theme'] })}
          />
        </Row>
        <Row label="字号">
          <Seg
            value={settings.fontScale}
            options={[['sm', '小'], ['md', '中'], ['lg', '大']]}
            onChange={(v) => patch({ fontScale: v as Settings['fontScale'] })}
          />
        </Row>
      </Section>

      <Section title="关于">
        <Row label="高考日期">
          <input
            type="date"
            value={settings.examDate}
            onChange={(e) => patch({ examDate: e.target.value })}
            className="rounded-lg bg-slate-50 px-2 py-1 text-sm dark:bg-white/10"
          />
        </Row>
        <div className="py-2 text-[0.7rem] leading-relaxed text-slate-400">
          化学给我死 v1.1 · 内容来源：《一化·核心方法必刷 100 讲（2027 基础+中档版）·方法册》
          <br />
          数据只存在本机；卸载应用或清除应用数据 = 进度清零。
        </div>
      </Section>
    </div>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="surface mt-4 p-4">
      <div className="label-caps mb-1">{title}</div>
      <div className="divide-y divide-slate-900/[0.05] dark:divide-white/[0.07]">{children}</div>
    </div>
  )
}

function Switch({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!on)}
      className={`relative h-6 w-11 rounded-full transition ${on ? 'bg-brand dark:bg-brand-dark' : 'bg-slate-200 dark:bg-white/15'}`}
    >
      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${on ? 'left-[1.4rem]' : 'left-0.5'}`} />
    </button>
  )
}

function Seg({ value, options, onChange }: { value: string; options: [string, string][]; onChange: (v: string) => void }) {
  return (
    <div className="flex gap-1">
      {options.map(([k, label]) => (
        <button
          key={k}
          onClick={() => onChange(k)}
          className={`rounded-full px-2.5 py-1 text-[0.7rem] ${
            value === k ? 'bg-brand text-white dark:bg-brand-dark' : 'bg-slate-100 text-slate-500 dark:bg-white/10 dark:text-slate-300'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  )
}
