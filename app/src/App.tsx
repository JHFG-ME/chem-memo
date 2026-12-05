import { useEffect, useState } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { ensureSeed, getSettings } from './db/repo'
import { applyStatusBar, ensureSafeAreaOffset, isNative } from './lib/native'
import { TabBar, useIsFullScreen } from './ui'
import Backdrop from './components/Backdrop'
import Today from './pages/Today'
import Cards from './pages/Cards'
import Judge from './pages/Judge'
import JudgeSession from './pages/JudgeSession'
import Me from './pages/Me'
import Review from './pages/Review'
import Onboarding from './pages/Onboarding'

function Shell() {
  const full = useIsFullScreen()
  const [ready, setReady] = useState(false)
  const settings = useLiveQuery(getSettings, [], undefined)

  useEffect(() => {
    void ensureSeed().then(() => setReady(true))
  }, [])

  useEffect(() => {
    if (!isNative()) return
    let dispose: (() => void) | undefined
    void import('@capacitor/app').then(async ({ App: CapApp }) => {
      const handle = await CapApp.addListener('backButton', ({ canGoBack }) => {
        if (canGoBack && window.location.pathname !== '/') window.history.back()
        else void CapApp.minimizeApp()
      })
      dispose = () => void handle.remove()
    })
    return () => dispose?.()
  }, [])

  useEffect(() => {
    ensureSafeAreaOffset()
  }, [])

  useEffect(() => {
    if (!settings) return
    const el = document.documentElement
    // v1 只做深色：不再跟随系统 / 不提供亮色切换
    el.classList.add('dark')
    void applyStatusBar(true)
    el.style.setProperty(
      '--fs-scale',
      settings.fontScale === 'sm' ? '0.9' : settings.fontScale === 'lg' ? '1.12' : '1',
    )
  }, [settings])

  if (!ready) {
    return (
      <div className="safe-top flex h-[100dvh] items-center justify-center">
        <div className="text-sm text-slate-400">正在准备…</div>
      </div>
    )
  }

  return (
    <>
      <Backdrop />
      <div className="safe-top relative z-10 mx-auto flex h-[100dvh] w-full max-w-md flex-col overflow-hidden">
        <main className={`min-h-0 flex-1 ${full ? 'overflow-hidden' : 'overflow-y-auto'}`}>
          <Routes>
            <Route path="/" element={<Today />} />
            <Route path="/cards" element={<Cards />} />
            <Route path="/judge" element={<Judge />} />
            <Route path="/judge/session" element={<JudgeSession />} />
            <Route path="/me" element={<Me />} />
            <Route path="/review" element={<Review />} />
            <Route path="/onboarding" element={<Onboarding />} />
          </Routes>
        </main>
        {full ? null : <TabBar />}
      </div>
    </>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Shell />
    </BrowserRouter>
  )
}
