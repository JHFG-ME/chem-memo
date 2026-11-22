import { describe, expect, it } from 'vitest'
import { autoMark, toPlain, tokens } from './chem'

describe('化学式渲染（PRD §10-7）', () => {
  it('Na2O 的元素后数字变下标', () => {
    const t = tokens('Na2O')
    expect(t.map((x) => `${x.k}:${x.v}`)).toEqual(['t:Na', 'sub:2', 't:O'])
  })

  it('Cu2+ 的电荷变上标', () => {
    const t = tokens('Cu2+')
    expect(t.map((x) => `${x.k}:${x.v}`)).toEqual(['t:Cu', 'sup:2+'])
  })

  it('SO4 2- 的独立电荷变上标', () => {
    const t = tokens('SO4 2-')
    expect(t.map((x) => `${x.k}:${x.v}`)).toEqual(['t:SO', 'sub:4', 't: ', 'sup:2-'])
  })

  it('系数不被吃掉：2Na + Cl2', () => {
    const t = tokens('2Na + Cl2')
    expect(t.map((x) => `${x.k}:${x.v}`)).toEqual(['t:2Na + Cl', 'sub:2'])
  })

  it('括号后的数字是下标：Al(OH)3', () => {
    const t = tokens('Al(OH)3')
    expect(t.map((x) => `${x.k}:${x.v}`)).toEqual(['t:Al(OH)', 'sub:3'])
  })

  it('箭头条件单独成一个 token', () => {
    const t = tokens('2Na + O_{2} —△→ Na_{2}O_{2}')
    const arrow = t.find((x) => x.k === 'arrow')
    expect(arrow?.v).toBe('△')
  })

  it('已带标记的文本不被二次改写', () => {
    expect(autoMark('Cu^{2+}')).toBe('Cu^{2+}')
    expect(tokens('H_{2}O').map((x) => `${x.k}:${x.v}`)).toEqual(['t:H', 'sub:2', 't:O'])
  })

  it('复制文本转 Unicode 上标', () => {
    expect(toPlain('Cu^{2+}')).toBe('Cu²⁺')
    expect(toPlain('H_{2}O')).toBe('H₂O')
  })

  it('多物种方程式整体正确', () => {
    const p = toPlain('2Na + 2H_{2}O = 2NaOH + H_{2}↑')
    expect(p).toBe('2Na + 2H₂O = 2NaOH + H₂↑')
  })

  it('原子实 [Ar] 后的 4s 数字不当下标', () => {
    const t = tokens('[Ar]4s^{2}4p^{5}')
    expect(t.map((x) => `${x.k}:${x.v}`)).toEqual(['t:[Ar]4s', 'sup:2', 't:4p', 'sup:5'])
    expect(toPlain('[Ar]4s^{2}4p^{5}')).toBe('[Ar]4s²4p⁵')
  })
})
