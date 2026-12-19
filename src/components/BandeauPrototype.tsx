import { CONFIG } from '../config'

/** Rappel permanent : l'application n'est reliée à aucune entreprise. */
export function BandeauPrototype() {
  if (!CONFIG.bandeau) return null
  return (
    <aside className="bg-glacier px-4 py-1.5 text-center text-sm font-medium print:hidden">
      {CONFIG.bandeau}
    </aside>
  )
}
