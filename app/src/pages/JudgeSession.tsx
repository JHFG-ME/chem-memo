import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/schema'
import { answerJudge } from '../db/repo'
import { isJudgeCorrect } from '../lib/judge'
import { ChemText } from '../chem/chem'

type Phase = 'ask' | 'feedback' | 'done'

export default function JudgeSession() {
  const nav = useNavigate()
  const [params] = useSearchParams()
  const cards = useLiveQuery(() => db.judgeCards.toArray(), [], undefined)
  const stats = useLiveQuery(() => db.judgeStats.toArray(), [], undefined)

  const [queue, setQueue] = useState<string[] | null>(null)
  const [idx, setIdx] = useState(0)
  const [phase, setPhase] = useState<Phase>('ask')
  const [lastOk, setLastOk] = useState(false)
  const [lastUnknown, setLastUnknown] = useState(false)
  const [answered, setAnswered] = useState(0)
  const [round, setRound] = useState(1)
  const [allWrongs, setAllWrongs] = useState<string[]>([])
  const queueRef = useRef<string[]>([])
  const idxRef = useRef(0)
  const roundRef = useRef(1)
  const wrongsRef = useRef<string[]>([])

  useEffect(() => {
    if (!cards || !stats || queue !== null) return
    const pool = params.get('pool') === '1'
    const scope = params.get('scope')
    const size = params.get('size') === 'all' ? Infinity : Number(params.get('size') || 10)

    let poolCards = cards
    if (scope && scope !== 'all') poolCards = poolCards.filter((c) => c.module === scope)

    if (pool) {
      const wrongMap = new Map(stats.map((s) => [s.cardId, s.wrongs]))
      poolCards = poolCards
        .filter((c) => (wrongMap.get(c.id) ?? 0) > 0)
        .sort((a, b) => (wrongMap.get(b.id) ?? 0) - (wrongMap.get(a.id) ?? 0))
      if (poolCards.length === 0) poolCards = cards
    } else {
      poolCards = [...poolCards].sort(() => Math.random() - 0.5)
    }

    const ids = poolCards.slice(0, Number.isFinite(size) ? size : poolCards.length).map((c) => c.id)
    queueRef.current = ids
    setQueue(ids)
  }, [cards, stats, queue, params])

  const current = useMemo(() => {
    if (!cards || !queue || phase === 'done') return null
    return cards.find((c) => c.id === queue[idx]) ?? null
  }, [cards, queue, idx, phase])

  const goNext = () => {
    const q = queueRef.current
    const i = idxRef.current
    const r = roundRef.current
    if (i + 1 < q.length) {
      idxRef.current = i + 1
      setIdx(i + 1)
      setPhase('ask')
      return
    }
    if (r === 1 && wrongsRef.current.length > 0) {
      const retry = [...wrongsRef.current]
      wrongsRef.current = []
      queueRef.current = retry
      roundRef.current = 2
      idxRef.current = 0
      setRound(2)
      setQueue(retry)
      setIdx(0)
      setPhase('ask')
      return
    }
    setPhase('done')
  }

  const answer = (chosen: boolean | null) => {
    if (!current || phase !== 'ask') return
    const unknown = chosen === null
    const ok = unknown ? false : isJudgeCorrect(chosen, current.answer)
    setAnswered((n) => n + 1)
    setLastOk(ok)
    setLastUnknown(unknown)
    void answerJudge(current.id, ok)
    if (!ok) {
      wrongsRef.current = [...wrongsRef.current, current.id]
      setAllWrongs((v) => (v.includes(current.id) ? v : [...v, current.id]))
    }
    setPhase('feedback')
  }

  if (!cards || !queue) {
    return (
      <div className="flex min-h-full items-center justify-center">
        <div className="text-sm text-slate-400">正在准备…</div>
      </div>
    )
  }

  if (queue.length === 0) {
    return (
      <div className="flex min-h-full flex-col items-center justify-center gap-3 px-8 pb-10">
        <div className="grid h-16 w-16 place-items-center rounded-full bg-brand-soft text-2xl text-brand dark:bg-brand/15 dark:text-brand-dark">?</div>
        <div className="text-lg font-semibold">没有可练的判断题</div>
        <div className="text-sm text-slate-400">换一个模块试试</div>
        <button className="mt-3 text-sm font-medium text-brand" onClick={() => nav('/judge')}>返回判断题</button>
      </div>
    )
  }

  if (phase === 'done') {
    return (
      <div className="flex min-h-full flex-col px-6 pb-8 pt-6">
        <div className="surface overflow-hidden">
          <div className="h-1 bg-gradient-to-r from-brand to-[#B7E0FF]" />
          <div className="px-6 pb-6 pt-7 text-center">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-brand-soft text-2xl text-brand dark:bg-brand/15 dark:text-brand-dark">
              {allWrongs.length === 0 ? '🎉' : '✓'}
            </div>
            <div className="mt-3 text-xl font-semibold">这组练完了</div>
            <div className="mt-1 text-[0.72rem] text-slate-400">
              {allWrongs.length === 0 ? '全对，状态不错' : '错题已经记进常错池'}
            </div>
            <div className="mt-6 grid grid-cols-2 divide-x divide-slate-900/[0.06] dark:divide-white/[0.08]">
              <div>
                <div className="text-lg font-semibold">{answered}</div>
                <div className="mt-0.5 text-[0.68rem] text-slate-400">作答</div>
              </div>
              <div>
                <div className="text-lg font-semibold">{allWrongs.length}</div>
                <div className="mt-0.5 text-[0.68rem] text-slate-400">错题</div>
              </div>
            </div>
          </div>
        </div>

        {allWrongs.length > 0 ? (
          <div className="mt-5">
            <div className="flex items-center justify-between px-1">
              <span className="label-caps">错题回顾</span>
              <span className="text-[0.7rem] text-slate-400">{allWrongs.length} 条</span>
            </div>
            <div className="mt-2 space-y-2">
              {allWrongs.map((id, i) => {
                const c = cards.find((x) => x.id === id)
                if (!c) return null
                return (
                  <div key={id} className="surface p-4">
                    <div className="flex items-start gap-2.5">
                      <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#FDF0F0] text-[0.66rem] font-semibold text-[#B91C1C] dark:bg-[#3A1717] dark:text-[#FCA5A5]">
                        {i + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-[0.88rem] leading-relaxed">
                          <ChemText text={c.statement} />
                        </div>
                        <div className="mt-2 text-[0.8rem] leading-relaxed text-[#B45309] dark:text-[#F4B860]">
                          正确说法：<ChemText text={c.correction ?? ''} />
                        </div>
                        {c.why ? (
                          <div className="mt-1 text-[0.76rem] leading-relaxed text-slate-500">
                            <ChemText text={c.why} />
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        ) : null}

        {allWrongs.length > 0 ? (
          <button
            className="btn-primary mt-6 w-full py-3.5"
            onClick={() => {
              const retry = [...allWrongs]
              wrongsRef.current = []
              queueRef.current = retry
              roundRef.current = 1
              idxRef.current = 0
              setQueue(retry)
              setIdx(0)
              setRound(1)
              setAllWrongs([])
              setAnswered(0)
              setPhase('ask')
            }}
          >
            再练这 {allWrongs.length} 题
          </button>
        ) : null}
        <button className="btn-quiet mt-3 w-full py-3" onClick={() => nav('/judge')}>返回判断题</button>
      </div>
    )
  }

  if (!current) return null
  const progress = Math.round((idx / queue.length) * 100)

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-3 pt-1.5">
        <button
          className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[0.95rem] text-slate-300"
          style={{ background: 'rgba(255,255,255,0.08)', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.1)' }}
          onClick={() => nav('/judge')}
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

      <div className="flex flex-1 flex-col justify-center px-3 py-4">
        <div className="flex items-center justify-center gap-2">
          <span className="chip">{round === 2 ? '错题重练' : '判断对错'}</span>
          <span className="max-w-[60%] truncate text-[0.7rem] text-slate-400">{current.module}</span>
        </div>

        <div className="surface relative mt-3 overflow-hidden px-6 py-7">
          <div className="pointer-events-none absolute left-3 top-1 select-none font-serif text-[4rem] leading-none text-brand/15" aria-hidden>
            “
          </div>
          <div className="relative text-center text-[1.24rem] font-medium leading-relaxed text-white">
            <ChemText text={current.statement} />
          </div>
          <div className="mt-5 text-center text-[0.68rem] tracking-wide text-slate-400">这句话对，还是错？</div>
        </div>

        {phase === 'feedback' ? (
          <div
            className={`animate-rise mt-3 overflow-hidden rounded-card backdrop-blur-xl ${
              lastUnknown
                ? 'bg-[#1A222E]/60 ring-1 ring-[#3B4A60]'
                : lastOk
                  ? 'bg-[#0C2A20]/55 ring-1 ring-[#155E43]'
                  : 'bg-[#2D1515]/55 ring-1 ring-[#7F1D1D]'
            }`}
          >
            <div className="flex items-center justify-center gap-2 px-4 py-3">
              <span
                className={`grid h-6 w-6 place-items-center rounded-full text-[0.72rem] font-bold ${
                  lastUnknown
                    ? 'bg-[#33415A] text-[#CBD5E1]'
                    : lastOk
                      ? 'bg-[#115E43] text-[#6EE7B7]'
                      : 'bg-[#7F1D1D] text-[#FCA5A5]'
                }`}
              >
                {lastUnknown ? '?' : lastOk ? '✓' : '✗'}
              </span>
              <span
                className={`text-[1.06rem] font-semibold ${
                  lastUnknown ? 'text-[#CBD5E1]' : lastOk ? 'text-[#6EE7B7]' : 'text-[#FCA5A5]'
                }`}
              >
                {lastUnknown ? '不会就先记下来' : lastOk ? '答对了' : '答错了'}
              </span>
            </div>

            <div className="border-t border-white/[0.08] bg-[#040B12]/40 px-4 pb-3.5 pt-3">
              {lastUnknown ? (
                <div className="mb-2 text-[0.86rem] leading-relaxed text-slate-200">
                  这句话本身是
                  <span
                    className={`mx-1 font-semibold ${current.answer ? 'text-[#6EE7B7]' : 'text-[#FCA5A5]'}`}
                  >
                    {current.answer ? '对的' : '错的'}
                  </span>
                </div>
              ) : null}
              {!lastOk ? (
                <div className="text-[0.88rem] leading-relaxed text-slate-100">
                  <span className="text-[0.7rem] font-medium text-slate-400">正确说法 · </span>
                  <ChemText text={current.correction ?? ''} />
                </div>
              ) : null}
              <div className={`flex gap-2 text-[0.82rem] leading-relaxed ${lastOk ? '' : 'mt-2'}`}>
                <span className="mt-0.5 h-fit shrink-0 rounded-md bg-white/[0.08] px-1.5 py-0.5 text-[0.62rem] font-medium text-slate-300">
                  解析
                </span>
                <span className="text-slate-300">
                  <ChemText text={current.why || '这句话本身是正确的，记住这个结论。'} />
                </span>
              </div>
            </div>
          </div>
        ) : null}
      </div>

      <div
        className={`sticky bottom-0 z-20 px-3 pb-[calc(env(safe-area-inset-bottom,0px)+10px)] ${
          phase === 'ask' ? '' : 'pt-2'
        }`}
      >
        {phase === 'ask' ? (
          <div className="grid grid-cols-[1fr_1fr_0.72fr] gap-2.5">
            <button
              className="flex items-center justify-center gap-1.5 rounded-card bg-[#0C2A20] py-4 text-[1.04rem] font-semibold text-[#6EE7B7] ring-1 ring-[#155E43] transition active:scale-[0.98]"
              onClick={() => answer(true)}
            >
              <span className="grid h-5 w-5 place-items-center rounded-full bg-[#115E43] text-[0.66rem]">✓</span>
              正确
            </button>
            <button
              className="flex items-center justify-center gap-1.5 rounded-card bg-[#2D1515] py-4 text-[1.04rem] font-semibold text-[#FCA5A5] ring-1 ring-[#7F1D1D] transition active:scale-[0.98]"
              onClick={() => answer(false)}
            >
              <span className="grid h-5 w-5 place-items-center rounded-full bg-[#7F1D1D] text-[0.66rem]">✗</span>
              错误
            </button>
            <button
              className="flex items-center justify-center rounded-card py-4 text-[0.96rem] font-medium text-slate-200 transition active:scale-[0.98]"
              style={{ background: 'rgba(10,20,28,0.62)', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.16)' }}
              onClick={() => answer(null)}
            >
              不会
            </button>
          </div>
        ) : (
          <div className="surface px-4 py-3.5">
            <button className="action-link" onClick={goNext}>
              继续
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
