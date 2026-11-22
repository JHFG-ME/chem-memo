/**
 * 判断题的唯一判分口径：把「用户认为这句话是对/错」和「卡里存的真值」对齐比较。
 * 之前把点击的布尔值当成「答得对不对」直接传下去，导致点「错误」永远判错。
 */
export function isJudgeCorrect(chosen: boolean, truth: boolean): boolean {
  return chosen === truth
}
