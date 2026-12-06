/** Adaptateur Yoroi Chat : le mode panique est propre à INRO. Dans YOROI il n'existe pas. */
export function usePanic(): { isPanicOpen: boolean; isPanicActive: boolean } {
  return { isPanicOpen: false, isPanicActive: false };
}
