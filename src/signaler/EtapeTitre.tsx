import {
  IconAlertTriangle,
  IconBox,
  IconBuildingWarehouse,
  IconDots,
  IconForklift,
  IconHelpSquare,
  IconPackageOff,
  IconStackPop,
  type Icon,
} from '@tabler/icons-react'
import { PROPOSITIONS, type Proposition } from '../domain/anomalies'

const ICONES: Record<string, Icon> = {
  'Palette inconnue': IconHelpSquare,
  'Palette endommagée': IconPackageOff,
  'Palette couchée / risque de chute': IconStackPop,
  'Marchandise inconnue': IconBox,
  'Chariot élévateur': IconForklift,
  'Palettier / rack': IconBuildingWarehouse,
  Sécurité: IconAlertTriangle,
}
const AUTRE: Proposition = { titre: '', phrases: [], gravite: 'normale' }

/** Écran 1 : le titre de l'anomalie. */
export function EtapeTitre({ onChoisir }: { onChoisir: (proposition: Proposition) => void }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {[...PROPOSITIONS, AUTRE].map((proposition) => {
        const Icone = ICONES[proposition.titre] ?? IconDots
        const danger = proposition.titre === 'Sécurité'
        return (
          <button
            key={proposition.titre}
            type="button"
            onClick={() => onChoisir(proposition)}
            className={`flex min-h-16 cursor-pointer items-center gap-4 rounded-xl border-2 px-5 text-left text-xl font-semibold ${
              danger
                ? 'border-alerte bg-alerte-clair text-alerte'
                : 'border-bord bg-white hover:border-action active:bg-glacier'
            }`}
          >
            <Icone size={32} aria-hidden="true" className={`shrink-0 ${danger ? '' : 'text-action'}`} />
            {proposition.titre || 'Autre anomalie'}
          </button>
        )
      })}
    </div>
  )
}
