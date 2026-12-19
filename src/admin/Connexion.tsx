import { IconLogin } from '@tabler/icons-react'
import { useState, type FormEvent } from 'react'
import { api, MODE_LOCAL } from '../api'
import type { Session } from '../api/api'
import { BoutonPrincipal } from '../components/BoutonPrincipal'
import { ChampTexte } from '../components/ChampTexte'
import { MessageErreur } from '../components/MessageErreur'

export function Connexion({ onConnecte }: { onConnecte: (session: Session) => void }) {
  const [identifiant, setIdentifiant] = useState('')
  const [code, setCode] = useState('')
  const [erreur, setErreur] = useState('')
  const [envoi, setEnvoi] = useState(false)

  async function connecter(e: FormEvent) {
    e.preventDefault()
    if (envoi) return
    setEnvoi(true)
    setErreur('')
    try {
      const session = await api.connecter(identifiant, code)
      if (session) return onConnecte(session)
      // Même message dans tous les cas : on ne dit pas si le compte existe.
      setErreur('Identifiant ou code incorrect.')
    } catch {
      setErreur('La connexion a échoué. Réessayez dans un instant.')
    } finally {
      setEnvoi(false)
    }
  }

  return (
    <form onSubmit={connecter} className="mx-auto max-w-md space-y-5">
      <h1 className="text-3xl font-semibold">Espace hiérarchie</h1>
      <ChampTexte
        libelle="Identifiant"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        required
        value={identifiant}
        onChange={(e) => setIdentifiant(e.target.value)}
      />
      <ChampTexte
        libelle="Code"
        type="password"
        autoComplete="current-password"
        required
        value={code}
        onChange={(e) => setCode(e.target.value)}
      />
      {erreur && <MessageErreur>{erreur}</MessageErreur>}
      <BoutonPrincipal type="submit">
        <IconLogin size={28} aria-hidden="true" />
        {envoi ? 'Connexion…' : 'Se connecter'}
      </BoutonPrincipal>
      {MODE_LOCAL && (
        <p className="rounded-xl border-2 border-dashed border-bord p-4 text-texte-doux">
          Mode local : identifiants chef01, resp01 ou dir01, code frost-2026. Ce cadre n'existe pas
          en ligne.
        </p>
      )}
    </form>
  )
}
