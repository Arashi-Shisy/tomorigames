export type MaterialActionResult = 'done' | 'failed' | 'cancelled' | 'busy'
export type MaterialStart = () => void | boolean | Promise<void | boolean>

// A dismissed dialog may still have a local transaction in progress. Keep one
// gate across dialogs so reopening it cannot enqueue the same purchase twice.
export function createMaterialActionGate() {
  let pending = false
  return {
    get pending() { return pending },
    async run(action: () => Promise<boolean>, start?: MaterialStart, cancelled = () => false): Promise<MaterialActionResult> {
      if (pending) return 'busy'
      pending = true
      try {
        if (cancelled()) return 'cancelled'
        const ok = await action()
        if (cancelled()) return 'cancelled'
        if (!ok) return 'failed'
        // An explicit false keeps the dialog open, including failed assembly.
        if (start && await start() === false) return 'failed'
        return cancelled() ? 'cancelled' : 'done'
      } catch {
        return cancelled() ? 'cancelled' : 'failed'
      } finally {
        pending = false
      }
    },
  }
}
