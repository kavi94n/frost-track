import type { ReactNode } from 'react'

export function MessageErreur({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-xl bg-alerte-clair p-4 text-lg font-semibold text-alerte">
      {children}
    </p>
  )
}
