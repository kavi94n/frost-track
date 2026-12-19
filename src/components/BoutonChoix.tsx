import { IconCheck } from '@tabler/icons-react'
import type { ReactNode } from 'react'

interface Props {
  choisi: boolean
  onClick: () => void
  children: ReactNode
}

/** Un choix à toucher. La coche s'ajoute à la couleur pour rester lisible par tous. */
export function BoutonChoix({ choisi, onClick, children }: Props) {
  return (
    <button
      type="button"
      aria-pressed={choisi}
      onClick={onClick}
      className={`flex min-h-16 cursor-pointer items-center gap-3 rounded-xl border-2 px-4 py-2 text-left text-lg font-semibold ${
        choisi ? 'border-action bg-glacier' : 'border-bord bg-white hover:border-action'
      }`}
    >
      {choisi && <IconCheck size={26} aria-hidden="true" className="shrink-0 text-action" />}
      {children}
    </button>
  )
}
