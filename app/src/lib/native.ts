import { Capacitor } from '@capacitor/core'

export const isNative = () => Capacitor.isNativePlatform()

/** 原生端若 WebView 拿不到 safe-area-inset（部分机型/系统），给顶部一个最小安全边距。 */
export function ensureSafeAreaOffset(min = 28) {
  if (!isNative()) return
  const probe = document.createElement('div')
  probe.style.cssText = 'position:absolute;top:0;left:0;width:0;height:0;padding-top:env(safe-area-inset-top, 0px)'
  document.body.appendChild(probe)
  const inset = Number.parseFloat(getComputedStyle(probe).paddingTop) || 0
  probe.remove()
  if (inset < 6) document.documentElement.style.setProperty('--safe-min', `${min}px`)
}

/** 状态栏图标颜色跟随应用主题，避免深色下图标看不见。 */
export async function applyStatusBar(dark: boolean) {
  if (!isNative()) return
  const { StatusBar, Style } = await import('@capacitor/status-bar')
  await StatusBar.setStyle({ style: dark ? Style.Dark : Style.Light })
}

/** 原生端把备份写到缓存目录并唤起系统分享；Web 端返回 false，由调用方走浏览器下载。 */
export async function shareBackup(name: string, text: string): Promise<boolean> {
  if (!isNative()) return false
  const { Filesystem, Directory, Encoding } = await import('@capacitor/filesystem')
  const { Share } = await import('@capacitor/share')
  await Filesystem.writeFile({ path: name, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 })
  const res = await Filesystem.getUri({ path: name, directory: Directory.Cache })
  await Share.share({ title: '化学给我死 · 备份', url: res.uri })
  return true
}

/** 每天固定时间提醒。enabled=false 时撤销。返回是否真正排上了。 */
export async function scheduleDailyReminder(remindAt: string, enabled: boolean): Promise<boolean> {
  if (!isNative()) return false
  const { LocalNotifications } = await import('@capacitor/local-notifications')
  const id = 1001
  await LocalNotifications.cancel({ notifications: [{ id }] })
  if (!enabled) return true
  const perm = await LocalNotifications.requestPermissions()
  if (perm.display !== 'granted') return false
  const [h, m] = remindAt.split(':').map((v) => Number(v))
  if (!Number.isFinite(h) || !Number.isFinite(m)) return false
  await LocalNotifications.schedule({
    notifications: [
      {
        id,
        title: '化学给我死',
        body: '今天的卡还没刷完，来两分钟？',
        schedule: { on: { hour: h, minute: m }, allowWhileIdle: true },
      },
    ],
  })
  return true
}
