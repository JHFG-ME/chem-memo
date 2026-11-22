// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import App from './App'
import { db } from './db/schema'
import { ensureSeed, clearSession, saveSession } from './db/repo'
import { seedCards } from './data/seed'

function stubMatchMedia() {
  if (typeof window.matchMedia === 'function') return
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia
}

beforeAll(async () => {
  await ensureSeed()
})

beforeEach(() => stubMatchMedia())

afterEach(() => {
  cleanup()
})

describe('应用冒烟（真实渲染 + IndexedDB）', () => {
  it('首启：灌入卡片并进入引导第一步', async () => {
    window.history.pushState({}, '', '/')
    render(<App />)
    await waitFor(() => expect(screen.getByText('高考日期')).toBeTruthy(), { timeout: 10000 })
    expect(await db.cards.count()).toBeGreaterThan(0)
    expect(await db.judgeCards.count()).toBeGreaterThan(0)
  }, 15000)

  it('有未完成会话时进入复习页显示“继续上次”，不再黑屏', async () => {
    await saveSession({
      kind: 'equation',
      queue: [seedCards[0].id, seedCards[1].id],
      index: 1,
      retryIds: [],
      startedAt: Date.now(),
      updatedAt: Date.now(),
    })
    window.history.pushState({}, '', '/review')
    render(<App />)
    await waitFor(() => expect(screen.getByText('继续上次？')).toBeTruthy(), { timeout: 10000 })
    fireEvent.click(screen.getByText('继续'))
    await waitFor(() => expect(screen.getByText('显示答案')).toBeTruthy(), { timeout: 10000 })
    await clearSession()
  }, 20000)

  it('上次会话的卡片已失效时不黑屏，自动开新一组', async () => {
    await saveSession({
      kind: 'equation',
      queue: ['ch1-m1-e99', 'ch1-m1-e98'],
      index: 1,
      retryIds: [],
      startedAt: Date.now(),
      updatedAt: Date.now(),
    })
    window.history.pushState({}, '', '/review')
    render(<App />)
    await waitFor(() => expect(screen.getByText('显示答案')).toBeTruthy(), { timeout: 10000 })
    expect(screen.queryByText('继续上次？')).toBeNull()
    await clearSession()
  }, 20000)

  it('复习草稿板是常驻手写画布，不是输入框', async () => {
    window.history.pushState({}, '', `/review?card=${seedCards[0].id}`)
    render(<App />)
    await waitFor(() => expect(screen.getByText('显示答案')).toBeTruthy(), { timeout: 10000 })
    const canvas = document.querySelector('canvas')
    expect(canvas).toBeTruthy()
    expect(document.querySelector('textarea')).toBeNull()
    expect(screen.getByText('用手指或手写笔在这里写')).toBeTruthy()
    fireEvent.pointerDown(canvas as HTMLCanvasElement, { clientX: 12, clientY: 12, pointerId: 1 })
    fireEvent.pointerMove(canvas as HTMLCanvasElement, { clientX: 40, clientY: 30, pointerId: 1 })
    fireEvent.pointerUp(canvas as HTMLCanvasElement, { clientX: 40, clientY: 30, pointerId: 1 })
    await waitFor(() => expect(screen.queryByText('用手指或手写笔在这里写')).toBeNull())
  }, 20000)

  it('判断题会话：无论对错都给出反馈与解析', async () => {
    window.history.pushState({}, '', '/judge/session?size=2&scope=all')
    render(<App />)
    await waitFor(() => expect(screen.getByRole('button', { name: /正确/ })).toBeTruthy(), { timeout: 10000 })
    // 抽到哪张卡是随机的，所以只断言"一定有反馈 + 一定有解析"；
    // 点「错误」是否判对，由 lib/judge.test.ts 的确定性用例守住
    fireEvent.click(screen.getByRole('button', { name: /错误/ }))
    await waitFor(
      () => expect(screen.getByText(/答对了|答错了/)).toBeTruthy(),
      { timeout: 10000 },
    )
    expect(screen.getByText('解析')).toBeTruthy()
    fireEvent.click(screen.getByText('继续'))
    await waitFor(() => expect(screen.getByRole('button', { name: /正确/ })).toBeTruthy(), { timeout: 10000 })
    fireEvent.click(screen.getByRole('button', { name: /正确/ }))
    await waitFor(
      () => expect(screen.getByText(/答对了|答错了/)).toBeTruthy(),
      { timeout: 10000 },
    )
    expect(screen.getByText('解析')).toBeTruthy()
  }, 20000)

  it('卡片库能列出真实模块与卡片', async () => {
    window.history.pushState({}, '', '/cards')
    render(<App />)
    await waitFor(() => expect(screen.getByText('方程式卡片库')).toBeTruthy(), { timeout: 10000 })
    await waitFor(() => expect(screen.getByText(/钠及其化合物/)).toBeTruthy(), { timeout: 10000 })
    const moduleBtn = screen.getByText(/钠及其化合物/).closest('button')
    expect(moduleBtn).toBeTruthy()
    fireEvent.click(moduleBtn as HTMLButtonElement)
    await waitFor(
      () => expect(screen.getByText('钠与水反应的化学方程式')).toBeTruthy(),
      { timeout: 10000 },
    )
  }, 20000)
})
