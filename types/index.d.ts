export type Limits = { five: string; reset?: string; week?: string }

declare module 'claude-code' {
  interface PluginState {
    'plan-limits': { limits: Limits | null; isRefreshing: boolean }
  }
}
