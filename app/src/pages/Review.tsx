import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Rating } from '../db/schema'
import { addDuration, clearSession, getSettings, loadSession, rateCard, saveSession } from '../db/repo'
import { intervalText } from '../lib/fsrs'
import { buildQueue } from '../lib/queue'
import { ChemText, toPlain } from '../chem/chem'
import DraftPad from '../components/DraftPad'

type Resume = { queue: string[]; index: number; retryIds: string[] }

export default function Review() {
  const [params] = useSearchParams()
  const nav = useNavigate()
  const cards = useLiveQuery(() => db.cards.toArray(), [], undefined)
  const settings = useLiveQuery(getSettings, [], undefined)

  const [queue, setQueue] = useState<string[] | null>(null)
  const [idx, setIdx] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [againIds, setAgainIds] = useState<string[]>([])
  const [badIds, setBadIds] = useState<string[]>([])
  const [rated, setRated] = useState(0)
  const [good, setGood] = useState(0)
  const [days, setDays] = useState<number | null>(null)
  const [locked, setLocked] = useState(false)
  const [done, setDone] = useState(false)
  const [resume, setResume] = useState<Resume | null>(null)
  const [start, setStart] = useState(Date.now())
  const resumedRef = useRef(false)

  async function startNewQueue() {
    if (!cards) return
    const srsRows = await db.srs.toArray()
    const plan = buildQueue(cards, new Map(srsRows.map((r) => [r.cardId, r])), await getSettings())
    setIdx(0)
    setRevealed(false)
    setAgainIds([])
    setBadIds([])
    setRated(0)
    setGood(0)
    setDone(false)
    setDays(null)
    setStart(Date.now())
    setQueue(plan.queue.map((c) => c.id))
  }

  useEffect(() => {
    if (!cards || queue !== null || resumedRef.current) return
    const moduleParam = params.get('module')
    const cardParam = params.get('card')
    const extra = params.get('extra')

    if (moduleParam) {
      const ids = cards.filter((c) => c.module === moduleParam && !c.disabled).map((c) => c.id)
      setQueue(ids)
      setStart(Date.now())
      return
    }
    if (cardParam) {
      setQueue([cardParam])
      setStart(Date.now())
      return
    }
    if (extra) {
      const pool = cards.filter((c) => !c.disabled)
      const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, 20).map((c) => c.id)
      setQueue(shuffled)
      setStart(Date.now())
      return
    }
    resumedRef.current = true
    void (async () => {
      const snap = await loadSession()
      if (snap && snap.kind === 'equation') {
        // 校验上次会话：知识库更新后卡 id 可能失效，剔除不存在的卡，避免进入空白页
        const alive = new Set(cards.filter((c) => !c.disabled).map((c) => c.id))
        const keptQueue = snap.queue.filter((id) => alive.has(id))
        const keptIndex = Math.min(
          snap.queue.slice(0, snap.index).filter((id) => alive.has(id)).length,
          keptQueue.length,
        )
        if (keptQueue.length > keptIndex) {
          setResume({
            queue: keptQueue,
            index: keptIndex,
            retryIds: snap.retryIds.filter((id) => alive.has(id)),
          })
          return
        }
        void clearSession()
      }
      await startNewQueue()
    })()
  }, [cards, queue, params])

  const current = useMemo(() => {
    if (!cards || !queue) return null
    return cards.find((c) => c.id === queue[idx]) ?? null
  }, [cards, queue, idx])

  if (!cards || !settings) return null

  if (resume) {
    return (
      <div className="flex min-h-full flex-col justify-center px-6 pb-10">
        <div className="surface overflow-hidden">
          <div className="h-1 bg-gradient-to-r from-brand to-[#9FD2FF]" />
          <div className="px-6 py-8 text-center">
            <div className="text-2xl">📖</div>
            <div className="mt-3 text-lg font-semibold">继续上次？</div>
            <div className="mt-1.5 text-sm text-slate-500">还剩 {resume.queue.length - resume.index} 张没背完</div>
            <button
              className="btn-primary mt-6 w-full py-3.5"
              onClick={() => {
                setQueue(resume.queue)
                setIdx(resume.index)
                setAgainIds(resume.retryIds)
                setStart(Date.now())
                setResume(null)
              }}
            >
              继续
            </button>
            <button
              className="mt-4 text-sm text-slate-400"
              onClick={() => { setResume(null); void clearSession(); void startNewQueue() }}
            >
              重新开始一组
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (!queue) {
    return (
      <div className="flex min-h-full items-center justify-center">
        <div className="text-sm text-slate-400">正在准备…</div>
      </div>
    )
  }

  if (queue.length === 0) {
    return (
      <div className="flex min-h-full flex-col items-center justify-center gap-3 px-8 pb-10">
        <div className="grid h-16 w-16 place-items-center rounded-full bg-brand-soft text-2xl text-brand dark:bg-brand/15 dark:text-brand-dark">✓</div>
        <div className="text-lg font-semibold">没有要复习的卡</div>
        <div className="text-sm text-slate-400">今天已经清空，去判断题逛逛？</div>
        <button className="mt-4 text-sm font-medium text-brand" onClick={() => nav('/')}>返回今日</button>
      </div>
    )
  }

  const finish = () => {
    setDone(true)
    void addDuration(Date.now() - start)
    void clearSession()
  }

  const onRate = async (r: Rating) => {
    if (!current || locked) return
    setLocked(true)
    const id = current.id
    const d = await rateCard(id, r)
    setDays(d)
    setRated((n) => n + 1)
    if (r === 3) setGood((n) => n + 1)
    if (r === 1 && !badIds.includes(id)) setBadIds((v) => [...v, id])

    let q = queue
    let again = againIds
    if (r === 1 && !again.includes(id)) {
      q = [...queue, id]
      again = [...againIds, id]
      setAgainIds(again)
      setQueue(q)
    }
    void saveSession({ kind: 'equation', queue: q, index: idx + 1, retryIds: again, startedAt: start, updatedAt: Date.now() })

    window.setTimeout(() => {
      setDays(null)
      setLocked(false)
      if (idx + 1 >= q.length) finish()
      else {
        setIdx(idx + 1)
        setRevealed(false)
      }
    }, 750)
  }

  if (done) {
    const acc = rated ? Math.round((good / rated) * 100) : 0
    return (
      <div className="flex min-h-full flex-col px-6 pb-8 pt-6">
        <div className="surface overflow-hidden">
          <div className="h-1 bg-gradient-to-r from-brand to-[#B7E0FF]" />
          <div className="px-6 pb-6 pt-7 text-center">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-brand-soft text-2xl text-brand dark:bg-brand/15 dark:text-brand-dark">✓</div>
            <div className="mt-3 text-xl font-semibold">一组完成</div>
            <div className="mt-1 text-[0.72rem] text-slate-400">继续攒，考试那天就稳了</div>

            <div className="mt-6 grid grid-cols-3 divide-x divide-slate-900/[0.06] dark:divide-white/[0.08]">
              {[
                [rated, '已复习'],
                [`${acc}%`, '会了'],
                [`${Math.round((Date.now() - start) / 60000)}`, '分钟'],
              ].map(([v, k]) => (
                <div key={String(k)} className="px-1">
                  <div className="text-lg font-semibold">{v}</div>
                  <div className="mt-0.5 text-[0.68rem] text-slate-400">{k}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {badIds.length > 0 ? (
          <div className="mt-5">
            <div className="flex items-center justify-between px-1">
              <span className="label-caps">本轮错卡</span>
              <span className="text-[0.7rem] text-slate-400">{badIds.length} 张</span>
            </div>
            <div className="mt-2 space-y-2">
              {badIds.map((id) => {
                const c = cards.find((x) => x.id === id)
                return c ? (
                  <div key={id} className="surface px-4 py-3 text-sm text-slate-600 dark:text-slate-300">
                    <ChemText text={c.question} />
                  </div>
                ) : null
              })}
            </div>
          </div>
        ) : null}

        <button
          className="btn-primary mt-7 w-full py-3.5"
          onClick={() => {
            setQueue(null); setIdx(0); setRevealed(false); setAgainIds([]); setBadIds([])
            setRated(0); setGood(0); setDone(false); setDays(null); setStart(Date.now())
            resumedRef.current = false
            nav('/review?extra=1')
          }}
        >
          再来一组
        </button>
        <button className="btn-quiet mt-3 w-full py-3" onClick={() => nav('/cards')}>回卡片库</button>
        <button className="mt-4 text-sm text-slate-400" onClick={() => nav('/')}>返回首页</button>
      </div>
    )
  }

  if (!current) {
    return (
      <div className="flex min-h-full flex-col items-center justify-center gap-3 px-8 pb-10">
        <div className="text-sm text-slate-500">这张卡已不在卡片库里</div>
        <button className="text-sm font-medium text-brand" onClick={() => void startNewQueue()}>重新开始一组</button>
        <button className="text-sm text-slate-400" onClick={() => nav('/cards')}>回卡片库</button>
      </div>
    )
  }

  const progress = Math.round((idx / queue.length) * 100)

  return (
    <div className="pad-bottom flex min-h-full flex-col px-5 pt-4">
      <div className="flex items-center gap-3">
        <button
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/80 text-lg text-slate-500 ring-1 ring-slate-900/[0.06] active:scale-95 dark:bg-white/[0.06] dark:text-slate-300 dark:ring-white/10"
          onClick={() => {
            void saveSession({ kind: 'equation', queue, index: idx, retryIds: againIds, startedAt: start, updatedAt: Date.now() })
            nav(-1)
          }}
        >
          ✕
        </button>
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200/80 dark:bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-brand to-[#93CBFF] transition-all duration-300 dark:from-brand-dark dark:to-[#B9DFFF]"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="shrink-0 text-[0.72rem] font-medium tabular-nums text-slate-400">
          {idx + 1}/{queue.length}
        </div>
      </div>

      <div className="mt-5 flex">
        <span className="chip">
          <span className="mr-0.5 inline-block h-1.5 w-1.5 rounded-full bg-brand dark:bg-brand-dark" />
          {current.module}
        </span>
      </div>

      <div className="mt-3 flex flex-col">
        <div className="surface p-5">
          <div className="label-caps">question.</div>
          <div className="mt-2 font-display text-[1.3rem] font-semibold leading-snug">
            <ChemText text={current.question} />
          </div>
        </div>

        <div className="mt-3">
          <DraftPad resetKey={current.id} />
        </div>

        {!revealed ? (
          <div className="mt-6 flex flex-col items-center">
            <button className="action-link" onClick={() => setRevealed(true)}>
              显示答案
            </button>
            <div className="mt-2 text-center text-[0.7rem] text-slate-400">先在草稿纸上写一遍，再对答案</div>
          </div>
        ) : (
          <div className="animate-rise mt-4">
            <div className="surface overflow-hidden">
              <div className="h-1 bg-gradient-to-r from-brand via-[#8CC8FF] to-[#CBE7FF]" />
              <div className="px-5 pb-5 pt-4 text-center">
                <div className="label-caps">answer.</div>
                <ChemText
                  text={current.answer}
                  size="text-[1.16rem]"
                  className="mt-2 block font-medium leading-relaxed text-ink dark:text-slate-50"
                />
              </div>

              {current.phenomenon || current.principle || current.pitfall ? (
                <div className="space-y-2.5 border-t border-slate-900/[0.05] px-5 py-4 dark:border-white/[0.07]">
                  {current.phenomenon ? (
                    <div className="flex gap-2 text-[0.85rem] leading-relaxed">
                      <span className="mt-0.5 h-fit shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[0.66rem] font-medium text-slate-500 dark:bg-white/[0.07] dark:text-slate-400">现象</span>
                      <span className="text-slate-600 dark:text-slate-300">{current.phenomenon}</span>
                    </div>
                  ) : null}
                  {current.principle ? (
                    <div className="flex gap-2 text-[0.85rem] leading-relaxed">
                      <span className="mt-0.5 h-fit shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[0.66rem] font-medium text-slate-500 dark:bg-white/[0.07] dark:text-slate-400">原理</span>
                      <span className="text-slate-600 dark:text-slate-300">{current.principle}</span>
                    </div>
                  ) : null}
                  {current.pitfall ? (
                    <div className="flex gap-2 text-[0.85rem] leading-relaxed">
                      <span className="mt-0.5 h-fit shrink-0 rounded-md bg-[#FFF4E8] px-1.5 py-0.5 text-[0.66rem] font-medium text-[#B45309] dark:bg-[#B45309]/15 dark:text-[#F4B860]">易错</span>
                      <span className="text-[#B45309] dark:text-[#F4B860]">{current.pitfall}</span>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>

            <div className="mt-2 flex items-center justify-between px-1">
              <button
                className="text-[0.76rem] text-slate-400 underline decoration-slate-200 underline-offset-4"
                onClick={() => void navigator.clipboard?.writeText(toPlain(current.answer))}
              >
                复制方程式
              </button>
              <div className="text-[0.74rem] font-medium text-brand dark:text-brand-dark">
                {days ? intervalText(days) : ''}
              </div>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2.5">
              <button
                disabled={locked}
                onClick={() => void onRate(1)}
                className="flex min-h-[68px] flex-col items-center justify-center gap-1.5 rounded-2xl bg-[#FDF0F0] py-3.5 text-[0.92rem] font-semibold text-[#B91C1C] ring-1 ring-[#F4C9C9] transition active:scale-[0.98] disabled:opacity-50 dark:bg-[#3A1717]/70 dark:text-[#FCA5A5] dark:ring-[#7F1D1D]"
              >
                <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round">
                  <path d="M9 14 4.5 9.5 9 5" />
                  <path d="M4.5 9.5h9.2a5.3 5.3 0 0 1 0 10.6H10" />
                </svg>
                忘记
              </button>
              <button
                disabled={locked}
                onClick={() => void onRate(2)}
                className="flex min-h-[68px] flex-col items-center justify-center gap-1.5 rounded-2xl bg-[#FFF7EA] py-3.5 text-[0.92rem] font-semibold text-[#B45309] ring-1 ring-[#F3D9AF] transition active:scale-[0.98] disabled:opacity-50 dark:bg-[#3B2A12]/70 dark:text-[#F4B860] dark:ring-[#7C4A12]"
              >
                <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round">
                  <path d="M3 12h3.2l2-5 3.2 10 2.6-7 1.8 4h3.2" />
                </svg>
                模糊
              </button>
              <button
                disabled={locked}
                onClick={() => void onRate(3)}
                className="flex min-h-[68px] flex-col items-center justify-center gap-1.5 rounded-2xl bg-[#F1FBF5] py-3.5 text-[0.92rem] font-semibold text-[#047857] ring-1 ring-[#C9EBD8] transition active:scale-[0.98] disabled:opacity-50 dark:bg-[#0C2A20]/70 dark:text-[#6EE7B7] dark:ring-[#155E43]"
              >
                <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round">
                  <path d="m5 12.5 4.5 4.5L19 7" />
                </svg>
                会了
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
