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
    if (params.get('pool')) {
      // 常错池：只练漏过的方程式，按漏的次数从多到少
      void (async () => {
        const rows = await db.srs.toArray()
        const lapse = new Map(rows.map((r) => [r.cardId, r.wrongs ?? 0]))
        const ids = cards
          .filter((c) => !c.disabled && (lapse.get(c.id) ?? 0) > 0)
          .sort((a, b) => (lapse.get(b.id) ?? 0) - (lapse.get(a.id) ?? 0))
          .slice(0, 20)
          .map((c) => c.id)
        setQueue(ids)
        setStart(Date.now())
      })()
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
      <div className="flex h-full flex-col justify-center px-5 pb-16">
        <div className="surface px-6 py-8 text-center">
          <div className="text-center text-[1.6rem] leading-none opacity-80">📖</div>
          <div className="mt-3 text-[1.26rem] font-semibold text-white">继续上次？</div>
          <div className="mt-1.5 text-[0.82rem] text-slate-400">还剩 {resume.queue.length - resume.index} 张没背完</div>
          <button
            className="btn-primary mt-6 w-full py-3.5 font-display text-[1.04rem] tracking-[0.06em]"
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
            className="mt-4 py-1 text-[0.84rem] text-slate-400"
            onClick={() => { setResume(null); void clearSession(); void startNewQueue() }}
          >
            重新开始一组
          </button>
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
    // 只有"还没背完"才留进度快照；否则一组背完会留下一个 index == length 的僵尸会话
    if (idx + 1 < q.length) {
      void saveSession({ kind: 'equation', queue: q, index: idx + 1, retryIds: again, startedAt: start, updatedAt: Date.now() })
    }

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
          className="surface mt-7 w-full py-3.5 text-[1rem] font-semibold text-white transition active:scale-[0.985]"
          onClick={() => {
            setQueue(null); setIdx(0); setRevealed(false); setAgainIds([]); setBadIds([])
            setRated(0); setGood(0); setDone(false); setDays(null); setStart(Date.now())
            resumedRef.current = false
            nav('/review?extra=1')
          }}
        >
          再来一组
        </button>
        <button
          className="surface mt-3 w-full py-3 text-[0.96rem] font-medium text-slate-200 transition active:scale-[0.985]"
          onClick={() => nav('/cards')}
        >
          回卡片库
        </button>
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
    <div className="flex h-full flex-col">
      <div className="flex-1 px-3 pt-1.5">
        <div className="flex items-center gap-3 px-1">
          <button
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[0.95rem] text-slate-300"
            style={{ background: 'rgba(255,255,255,0.08)', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.1)' }}
            onClick={() => {
              void saveSession({ kind: 'equation', queue, index: idx, retryIds: againIds, startedAt: start, updatedAt: Date.now() })
              nav(-1)
            }}
          >
            ✕
          </button>
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-brand-dark to-[#B9DFFF] transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="shrink-0 text-[0.72rem] font-medium tabular-nums text-slate-400">
            {idx + 1}/{queue.length}
          </div>
        </div>

        <div className="mt-3 px-1">
          <span className="chip">
            <span className="mr-0.5 inline-block h-1.5 w-1.5 rounded-full bg-brand-dark" />
            {current.module}
          </span>
        </div>

        <div className="surface mt-2 px-5 py-4">
          <div className="text-[1.3rem] font-semibold leading-snug text-white">
            <ChemText text={current.question} />
          </div>
        </div>

        <div className="mt-2.5">
          <DraftPad resetKey={current.id} />
        </div>

        {revealed ? (
          <div className="animate-rise mt-2.5">
            <div className="surface overflow-hidden">
              <div className="px-5 pb-4 pt-4 text-center">
                <ChemText
                  text={current.answer}
                  size="text-[1.2rem]"
                  className="block font-medium leading-relaxed text-white"
                />
              </div>

              {current.phenomenon || current.principle || current.pitfall ? (
                <div className="space-y-2.5 border-t border-white/[0.08] px-5 py-3.5">
                  {current.phenomenon ? (
                    <div className="flex gap-2 text-[0.85rem] leading-relaxed">
                      <span className="mt-0.5 h-fit shrink-0 rounded-md bg-white/[0.08] px-1.5 py-0.5 text-[0.64rem] font-medium text-slate-300">现象</span>
                      <span className="text-slate-200"><ChemText text={current.phenomenon} /></span>
                    </div>
                  ) : null}
                  {current.principle ? (
                    <div className="flex gap-2 text-[0.85rem] leading-relaxed">
                      <span className="mt-0.5 h-fit shrink-0 rounded-md bg-white/[0.08] px-1.5 py-0.5 text-[0.64rem] font-medium text-slate-300">原理</span>
                      <span className="text-slate-200"><ChemText text={current.principle} /></span>
                    </div>
                  ) : null}
                  {current.pitfall ? (
                    <div className="flex gap-2 text-[0.85rem] leading-relaxed">
                      <span className="mt-0.5 h-fit shrink-0 rounded-md bg-[#B45309]/20 px-1.5 py-0.5 text-[0.64rem] font-medium text-[#F4B860]">易错</span>
                      <span className="text-[#F4B860]"><ChemText text={current.pitfall} /></span>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>

            <div className="mt-1.5 flex items-center justify-between px-1.5">
              <button
                className="py-1 text-[0.74rem] text-slate-400 underline decoration-white/20 underline-offset-4"
                onClick={() => void navigator.clipboard?.writeText(toPlain(current.answer))}
              >
                复制方程式
              </button>
            </div>
          </div>
        ) : null}
      </div>

      <div
        className={`sticky bottom-0 z-20 px-3 pb-[calc(env(safe-area-inset-bottom,0px)+10px)] ${
          revealed ? '' : 'pt-2'
        }`}
      >
        {revealed ? (
          <>
            <div className="mb-1.5 h-4 text-center text-[0.7rem] font-medium text-brand-dark">
              {days ? intervalText(days) : ''}
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              <button
                disabled={locked}
                onClick={() => void onRate(1)}
                className="flex min-h-[64px] flex-col items-center justify-center gap-1 rounded-2xl bg-[#3A1717]/70 py-3 text-[1.02rem] font-semibold text-[#FCA5A5] ring-1 ring-[#7F1D1D] transition active:scale-[0.98] disabled:opacity-50"
              >
                <svg viewBox="0 0 24 24" className="h-[17px] w-[17px]" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round">
                  <path d="M9 14 4.5 9.5 9 5" />
                  <path d="M4.5 9.5h9.2a5.3 5.3 0 0 1 0 10.6H10" />
                </svg>
                忘记
              </button>
              <button
                disabled={locked}
                onClick={() => void onRate(2)}
                className="flex min-h-[64px] flex-col items-center justify-center gap-1 rounded-2xl bg-[#3B2A12]/70 py-3 text-[1.02rem] font-semibold text-[#F4B860] ring-1 ring-[#7C4A12] transition active:scale-[0.98] disabled:opacity-50"
              >
                <svg viewBox="0 0 24 24" className="h-[17px] w-[17px]" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round">
                  <path d="M3 12h3.2l2-5 3.2 10 2.6-7 1.8 4h3.2" />
                </svg>
                模糊
              </button>
              <button
                disabled={locked}
                onClick={() => void onRate(3)}
                className="flex min-h-[64px] flex-col items-center justify-center gap-1 rounded-2xl bg-[#0C2A20]/70 py-3 text-[1.02rem] font-semibold text-[#6EE7B7] ring-1 ring-[#155E43] transition active:scale-[0.98] disabled:opacity-50"
              >
                <svg viewBox="0 0 24 24" className="h-[17px] w-[17px]" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round">
                  <path d="m5 12.5 4.5 4.5L19 7" />
                </svg>
                会了
              </button>
            </div>
          </>
        ) : (
          <div className="surface px-4 py-3.5">
            <button className="action-link" onClick={() => setRevealed(true)}>
              显示答案
            </button>
            <div className="mt-1 text-center text-[0.66rem] text-slate-400">先在草稿纸上写一遍，再对答案</div>
          </div>
        )}
      </div>
    </div>
  )
}
