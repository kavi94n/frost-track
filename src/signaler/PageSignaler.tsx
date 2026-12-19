import { IconAlertTriangle, IconArrowLeft, IconCircleCheck, IconMapPin } from '@tabler/icons-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { MODE_LOCAL } from '../api'
import type { Signalement } from '../api/api'
import { BandeauPrototype } from '../components/BandeauPrototype'
import { BoutonPrincipal } from '../components/BoutonPrincipal'
import { Logo } from '../components/Logo'
import { estZone, ZONES, type Proposition } from '../domain/anomalies'
import { EtapeDetails } from './EtapeDetails'
import { EtapeSignature } from './EtapeSignature'
import { EtapeTitre } from './EtapeTitre'

/** /signaler : titre, détails, signature, confirmation.
    Avec un QR code (/signaler?zone=CH-3), la zone est déjà remplie. */
export function PageSignaler() {
  const [parametres] = useSearchParams()
  const zone = parametres.get('zone')
  const zoneScannee = estZone(zone) ? zone : null

  const [proposition, setProposition] = useState<Proposition | null>(null)
  const [signalement, setSignalement] = useState<Signalement | null>(null)
  const [numero, setNumero] = useState<number | null>(null)

  function recommencer() {
    setProposition(null)
    setSignalement(null)
    setNumero(null)
  }

  const titre =
    numero !== null
      ? 'Signalement envoyé'
      : signalement
        ? 'Signer et envoyer'
        : proposition
          ? proposition.titre || 'Autre anomalie'
          : 'Que voulez-vous signaler ?'

  // À chaque écran : retour en haut, et le titre est annoncé aux lecteurs d'écran.
  const refTitre = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    window.scrollTo(0, 0)
    refTitre.current?.focus({ preventScroll: true })
  }, [titre])

  const enTete = (
    <h1 ref={refTitre} tabIndex={-1} className="text-2xl font-semibold outline-none sm:text-3xl">
      {titre}
    </h1>
  )

  return (
    <div className="min-h-dvh">
      <BandeauPrototype />
      <header className="bg-nuit px-4 py-3 text-white lg:px-6">
        <Logo />
      </header>
      <main className="mx-auto max-w-2xl px-4 py-6">
        {numero !== null ? (
          <div className="pt-8 text-center">
            <IconCircleCheck size={64} aria-hidden="true" className="mx-auto mb-3 text-valide" />
            {enTete}
            <p className="mt-2 mb-6 text-4xl font-semibold">N° {numero}</p>
            <p className="mb-10 rounded-xl bg-glacier p-4 text-lg font-semibold">
              La hiérarchie peut le voir dès maintenant.
            </p>
            <BoutonPrincipal onClick={recommencer}>Nouveau signalement</BoutonPrincipal>
          </div>
        ) : (
          <>
            <p className="mb-5 flex items-center gap-3 rounded-xl bg-alerte-clair p-4 text-lg font-semibold text-alerte">
              <IconAlertTriangle size={28} aria-hidden="true" className="shrink-0" />
              En cas de danger, prévenez directement votre chef.
            </p>
            <div className="mb-4 flex items-center gap-3">
              {proposition && (
                <button
                  type="button"
                  aria-label="Retour"
                  onClick={() => (signalement ? setSignalement(null) : setProposition(null))}
                  className="flex size-14 shrink-0 cursor-pointer items-center justify-center rounded-xl border-2 border-bord bg-white hover:border-action"
                >
                  <IconArrowLeft size={28} aria-hidden="true" />
                </button>
              )}
              {enTete}
            </div>
            {zoneScannee && !signalement && (
              <p className="mb-4 flex items-center gap-2 rounded-xl bg-glacier px-4 py-3 text-lg font-semibold">
                <IconMapPin size={24} aria-hidden="true" className="shrink-0" />
                {ZONES[zoneScannee]}
              </p>
            )}
            {!proposition && <EtapeTitre onChoisir={setProposition} />}
            {/* Reste en place pendant la signature : "Retour" ne fait rien perdre. */}
            {proposition && (
              <div hidden={signalement !== null}>
                <EtapeDetails
                  proposition={proposition}
                  zoneScannee={zoneScannee}
                  onSuite={setSignalement}
                />
              </div>
            )}
            {signalement && <EtapeSignature signalement={signalement} onEnvoye={setNumero} />}
          </>
        )}
        <Link
          to="/admin"
          className="mt-8 flex min-h-14 items-center justify-center text-lg font-semibold text-action underline underline-offset-4"
        >
          Espace hiérarchie
        </Link>
        {MODE_LOCAL && (
          <p className="mt-8 rounded-xl border-2 border-dashed border-bord p-4 text-texte-doux">
            Mode local, base de démonstration. Matricules S001, S002, S003. Ce cadre
            n'existe pas en ligne.
          </p>
        )}
      </main>
    </div>
  )
}
