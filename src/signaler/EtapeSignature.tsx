import { IconAlertTriangle, IconEye, IconSend } from '@tabler/icons-react'
import { useRef, useState } from 'react'
import { api } from '../api'
import type { Signalement } from '../api/api'
import { BoutonPrincipal } from '../components/BoutonPrincipal'
import { ChampTexte } from '../components/ChampTexte'
import { MessageErreur } from '../components/MessageErreur'
import { GRAVITES, ZONES } from '../domain/anomalies'

interface Props {
  signalement: Signalement
  onEnvoye: (numero: number) => void
}

/** Écran 3 : matricule secret, puis envoi. */
export function EtapeSignature({ signalement, onEnvoye }: Props) {
  const [matricule, setMatricule] = useState('')
  const [erreur, setErreur] = useState('')
  const [envoi, setEnvoi] = useState(false)
  const enCours = useRef(false)

  async function envoyer() {
    if (enCours.current) return // évite le double envoi
    if (!matricule.trim()) return setErreur('Écrivez votre matricule secret.')
    enCours.current = true
    setEnvoi(true)
    setErreur('')
    try {
      const numero = await api.signaler(signalement, matricule)
      if (numero !== null) return onEnvoye(numero)
      setErreur('Matricule secret incorrect. Vérifiez-le, ou demandez à votre chef.')
    } catch {
      setErreur("Le signalement n'est pas parti. Réessayez, ou prévenez votre chef de vive voix.")
    } finally {
      enCours.current = false
      setEnvoi(false)
    }
  }

  return (
    <div className="space-y-6">
      <p className="rounded-xl border border-bord bg-white p-4 text-lg break-words">
        <strong className="font-semibold">{signalement.titre}</strong>
        <br />
        {signalement.description}
        <br />
        {signalement.emplacement && (
          <>
            Emplacement : {signalement.emplacement}
            <br />
          </>
        )}
        {ZONES[signalement.zone]}, gravité {GRAVITES[signalement.gravite].toLowerCase()}
      </p>
      <ChampTexte
        libelle="Matricule secret"
        type="password"
        value={matricule}
        maxLength={12}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        onChange={(e) => setMatricule(e.target.value)}
      />
      <p className="flex items-center gap-3 rounded-xl bg-glacier p-4 text-lg font-semibold">
        <IconEye size={28} aria-hidden="true" className="shrink-0" />
        Votre nom sera visible par votre hiérarchie.
      </p>
      <p className="flex items-center gap-3 rounded-xl bg-alerte-clair p-4 text-lg font-semibold text-alerte">
        <IconAlertTriangle size={28} aria-hidden="true" className="shrink-0" />
        Toute fausse déclaration est interdite et peut être sanctionnée.
      </p>
      {erreur && <MessageErreur>{erreur}</MessageErreur>}
      <BoutonPrincipal onClick={envoyer}>
        <IconSend size={28} aria-hidden="true" />
        {envoi ? 'Envoi…' : 'Envoyer'}
      </BoutonPrincipal>
    </div>
  )
}
