import { describe, expect, it } from 'vitest'
import { isNative, scheduleDailyReminder, shareBackup } from './native'

describe('原生能力在 Web 端的安全降级', () => {
  it('Web 端识别为非原生平台', () => {
    expect(isNative()).toBe(false)
  })

  it('Web 端导出备份返回 false，交由浏览器下载兜底', async () => {
    await expect(shareBackup('backup.json', '{}')).resolves.toBe(false)
  })

  it('Web 端不排原生提醒，避免误报成功', async () => {
    await expect(scheduleDailyReminder('21:30', true)).resolves.toBe(false)
  })
})
