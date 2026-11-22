import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { getSettings, saveSettings } from '../db/repo'
import { scheduleDailyReminder } from '../lib/native'

const STEPS = ['高考日期', '每天新卡', '每日提醒']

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
    <div className="flex min-h-full flex-col px-8 py-10">
      <div className="text-xs text-slate-400">
        第 {step + 1} / {STEPS.length} 步
      </div>

      <div className="mt-10">
        <h1 className="text-2xl font-semibold">{STEPS[step]}</h1>

        {step === 0 ? (
          <>
            <div className="mt-2 text-sm text-slate-500">首页会用它算倒计时</div>
            <input
              type="date"
              value={settings.examDate}
              onChange={(e) => patch({ examDate: e.target.value })}
              className="mt-8 w-full rounded-card bg-white px-4 py-4 text-base outline-none ring-1 ring-slate-200 dark:bg-white/5 dark:ring-white/10"
            />
          </>
        ) : null}

        {step === 1 ? (
          <>
            <div className="mt-2 text-sm text-slate-500">每天先背几张新卡，剩下的按到期复习</div>
            <div className="mt-8 grid grid-cols-3 gap-3">
              {[10, 15, 20].map((n) => (
                <button
                  key={n}
                  onClick={() => patch({ newPerDay: n })}
                  className={`rounded-card py-4 text-base font-semibold ${
                    settings.newPerDay === n
                      ? 'bg-brand text-white dark:bg-brand-dark'
                      : 'bg-white text-slate-600 ring-1 ring-slate-200 dark:bg-white/5 dark:text-slate-300 dark:ring-white/10'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
            <div className="mt-3 text-center text-xs text-slate-400">稍后可在「我的」里改</div>
          </>
        ) : null}

        {step === 2 ? (
          <>
            <div className="mt-2 text-sm text-slate-500">到点提醒你刷完当天的卡</div>
            <div className="mt-8 flex items-center justify-between rounded-card bg-white px-4 py-4 ring-1 ring-slate-200 dark:bg-white/5 dark:ring-white/10">
              <span className="text-sm">每日提醒</span>
              <button
                onClick={() => patch({ remindOn: !settings.remindOn })}
                className={`h-7 w-12 rounded-full p-1 transition ${settings.remindOn ? 'bg-brand' : 'bg-slate-200 dark:bg-white/10'}`}
              >
                <span
                  className={`block h-5 w-5 rounded-full bg-white transition ${settings.remindOn ? 'translate-x-5' : ''}`}
                />
              </button>
            </div>
            {settings.remindOn ? (
              <input
                type="time"
                value={settings.remindAt}
                onChange={(e) => patch({ remindAt: e.target.value })}
                className="mt-3 w-full rounded-card bg-white px-4 py-3 text-base outline-none ring-1 ring-slate-200 dark:bg-white/5 dark:ring-white/10"
              />
            ) : null}
          </>
        ) : null}
      </div>

      <div className="flex-1" />

      <div className="flex gap-3">
        {step > 0 ? (
          <button
            className="flex-1 rounded-card bg-white py-3 text-sm text-slate-600 ring-1 ring-slate-200 dark:bg-white/5 dark:text-slate-300 dark:ring-white/10"
            onClick={() => setStep(step - 1)}
          >
            上一步
          </button>
        ) : null}
        <button
          className="flex-1 rounded-card bg-brand py-3 font-semibold text-white dark:bg-brand-dark"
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
