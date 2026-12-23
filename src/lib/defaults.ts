import type { AppData, Settings } from './types'

export const defaultSettings = (): Settings => ({
  weakerSide: null,
  sound: true,
  haptics: true,
  keepAwake: true,
  stage: 'auto',
  theme: 'volt',
  style: 'hud',
  startDay: 1,
  lastBackup: null,
  swaps: {},
})

export const emptyData = (): AppData => ({ v: 1, sessions: {}, weights: [], settings: defaultSettings() })
