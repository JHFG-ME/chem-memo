import { describe, expect, it } from 'vitest'
import { isJudgeCorrect } from './judge'

describe('判断题判分口径', () => {
  // 回归：曾经把点击值当成"答得对不对"直接下传，导致点「错误」永远判错
  it('错句点「错误」判对', () => {
    expect(isJudgeCorrect(false, false)).toBe(true)
  })

  it('对句点「正确」判对', () => {
    expect(isJudgeCorrect(true, true)).toBe(true)
  })

  it('对句点「错误」判错', () => {
    expect(isJudgeCorrect(false, true)).toBe(false)
  })

  it('错句点「正确」判错', () => {
    expect(isJudgeCorrect(true, false)).toBe(false)
  })
})
