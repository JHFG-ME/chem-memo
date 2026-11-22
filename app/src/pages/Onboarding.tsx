import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { getSettings, saveSettings } from '../db/repo'
import { scheduleDailyReminder } from '../lib/native'

const STEPS = ['高考日期', '每天新卡', '每日提醒']

const fieldStyle = {
  background: 'rgba(255,255,255,0.08)',
  boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.1), inset 0 1px 0 rgba(255,255,255,0.12)',
  backdropFilter: 'blur(20px)',
  WebkitBackdropFilter: 'blur(20px)',
} as const

export default function Onboarding() {
  const nav = useNavigate()
  const settings = useLiveQuery(getSettings, [], undefined)
  const [step, setStep] = useState(0)

  if (!settings) return null

  const patch = (p: Parameters<typeof saveSettings>[0]) => void saveSettings(p)

  const finish = async () => {
    if (settings.remindOn) await scheduleDailyReminder(settings.remindAt, true)
    await saveSettings({ onboarded: true })
    nav('/')
  }

  return (
    <div className="flex min-h-full flex-col px-6 py-8">
      <div className="text-[0.7rem] tracking-wide text-slate-400">
        第 {step + 1} / {STEPS.length} 步
      </div>

      <div className="mt-9">
        <h1 className="text-[1.72rem] font-bold tracking-tight text-white">{STEPS[step]}</h1>

        {step === 0 ? (
          <>
            <div className="mt-2 text-[0.84rem] text-slate-400">首页会用它算倒计时</div>
            <input
              type="date"
              value={settings.examDate}
              onChange={(e) => patch({ examDate: e.target.value })}
              className="mt-7 w-full rounded-card border-0 px-4 py-3.5 text-base text-slate-100 outline-none"
              style={fieldStyle}
            />
          </>
        ) : null}

        {step === 1 ? (
          <>
            <div className="mt-2 text-[0.84rem] text-slate-400">每天先背几张新卡，剩下的按到期复习</div>
            <div className="mt-7 grid grid-cols-3 gap-3">
              {[10, 15, 20].map((n) => (
                <button
                  key={n}
                  onClick={() => patch({ newPerDay: n })}
                  className={`rounded-card py-3.5 text-[1.08rem] font-semibold transition ${
                    settings.newPerDay === n ? 'bg-brand text-[#061019]' : 'text-slate-200'
                  }`}
                  style={
                    settings.newPerDay === n
                      ? undefined
                      : { background: 'rgba(255,255,255,0.07)', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.09)' }
                  }
                >
                  {n}
                </button>
              ))}
            </div>
            <div className="mt-3 text-center text-[0.7rem] text-slate-500">稍后可在「我的」里改</div>
          </>
        ) : null}

        {step === 2 ? (
          <>
            <div className="mt-2 text-[0.84rem] text-slate-400">到点提醒你刷完当天的卡</div>
            <div className="mt-7 flex items-center justify-between rounded-card px-4 py-3.5" style={fieldStyle}>
              <span className="text-[0.9rem] text-slate-100">每日提醒</span>
              <button
                onClick={() => patch({ remindOn: !settings.remindOn })}
                className={`h-7 w-12 rounded-full p-1 transition ${settings.remindOn ? 'bg-brand' : 'bg-white/15'}`}
                aria-label="每日提醒开关"
              >
                <span className={`block h-5 w-5 rounded-full bg-white transition ${settings.remindOn ? 'translate-x-5' : ''}`} />
              </button>
            </div>
            {settings.remindOn ? (
              <input
                type="time"
                value={settings.remindAt}
                onChange={(e) => patch({ remindAt: e.target.value })}
                className="mt-3 w-full rounded-card border-0 px-4 py-3 text-base text-slate-100 outline-none"
                style={fieldStyle}
              />
            ) : null}
          </>
        ) : null}
      </div>

      <div className="flex-1" />

      <div className="glass-bar -mx-6 mt-8 flex gap-3 px-6 pb-[calc(env(safe-area-inset-bottom,0px)+14px)] pt-3">
        {step > 0 ? (
          <button
            className="flex-1 rounded-card py-3 text-[0.9rem] text-slate-200"
            style={{ background: 'rgba(255,255,255,0.08)', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.09)' }}
            onClick={() => setStep(step - 1)}
          >
            上一步
          </button>
        ) : null}
        <button
          className="btn-primary flex-1 py-3 text-[1rem] font-semibold"
          onClick={() => {
            if (step < STEPS.length - 1) setStep(step + 1)
            else void finish()
          }}
        >
          {step < STEPS.length - 1 ? '下一步' : '开始'}
        </button>
      </div>
    </div>
  )
}
