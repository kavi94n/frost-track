import { useState } from 'react'
import type { Signalement } from '../api/api'
import { BoutonChoix } from '../components/BoutonChoix'
import { BoutonPrincipal } from '../components/BoutonPrincipal'
import { ChampTexte } from '../components/ChampTexte'
import { MessageErreur } from '../components/MessageErreur'
import {
  assemblerDescription,
  GRAVITES,
  ZONES,
  type Gravite,
  type Proposition,
  type Zone,
} from '../domain/anomalies'

interface Props {
  proposition: Proposition
  /** Connue si la personne a scanné un QR code. */
  zoneScannee: Zone | null
  onSuite: (signalement: Signalement) => void
}

const TITRE = 'mb-2 text-lg text-texte-doux'

/** Écran 2 : description, zone et gravité. */
export function EtapeDetails({ proposition, zoneScannee, onSuite }: Props) {
  const [titreLibre, setTitreLibre] = useState('')
  const [phrase, setPhrase] = useState('')
  const [texte, setTexte] = useState('')
  const [emplacement, setEmplacement] = useState('')
  const [zone, setZone] = useState(zoneScannee)
  const [gravite, setGravite] = useState<Gravite>(proposition.gravite)
  const [verifier, setVerifier] = useState(false)

  const autre = proposition.titre === ''
  const titre = proposition.titre || titreLibre.trim()
  const description = assemblerDescription(phrase, texte)
  const manque = !titre
    ? 'Écrivez un titre.'
    : !description
      ? autre
        ? 'Décrivez le problème en quelques mots.'
        : 'Choisissez une phrase ou écrivez quelques mots.'
      : !zone
        ? 'Choisissez la zone.'
        : null

  function continuer() {
    setVerifier(true)
    if (!manque && zone) onSuite({ titre, description, zone, gravite, emplacement: emplacement.trim() || null, technique: proposition.technique ?? false })
  }

  return (
    <div className="space-y-6">
      {autre && (
        <ChampTexte
          libelle="Titre"
          value={titreLibre}
          maxLength={80}
          onChange={(e) => setTitreLibre(e.target.value)}
        />
      )}
      <section>
        <h2 className={TITRE}>Description</h2>
        {proposition.phrases.length > 0 && (
          <div className="mb-3 grid gap-3 sm:grid-cols-2">
            {proposition.phrases.map((p) => (
              <BoutonChoix key={p} choisi={p === phrase} onClick={() => setPhrase(p === phrase ? '' : p)}>
                {p}
              </BoutonChoix>
            ))}
          </div>
        )}
        <ChampTexte
          libelle={autre ? 'Que se passe-t-il ?' : 'Préciser (facultatif)'}
          value={texte}
          maxLength={400}
          onChange={(e) => setTexte(e.target.value)}
        />
      </section>

      <ChampTexte
        libelle="Adresse de l'emplacement (facultatif)"
        placeholder="Ex. 12-03-B"
        value={emplacement}
        maxLength={30}
        autoCapitalize="characters"
        autoComplete="off"
        spellCheck={false}
        onChange={(e) => setEmplacement(e.target.value)}
      />

      {!zoneScannee && (
        <section>
          <h2 className={TITRE}>Zone</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {(Object.keys(ZONES) as Zone[]).map((z) => (
              <BoutonChoix key={z} choisi={z === zone} onClick={() => setZone(z)}>
                {ZONES[z]}
              </BoutonChoix>
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className={TITRE}>Gravité</h2>
        <div className="grid grid-cols-2 gap-3">
          {(Object.keys(GRAVITES) as Gravite[]).map((g) => (
            <BoutonChoix key={g} choisi={g === gravite} onClick={() => setGravite(g)}>
              {GRAVITES[g]}
            </BoutonChoix>
          ))}
        </div>
      </section>

      {verifier && manque && <MessageErreur>{manque}</MessageErreur>}
      <BoutonPrincipal onClick={continuer}>Continuer</BoutonPrincipal>
    </div>
  )
}
