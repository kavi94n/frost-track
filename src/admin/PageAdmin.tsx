import { useEffect, useState } from 'react'
import { api } from '../api'
import type { Session } from '../api/api'
import { BandeauPrototype } from '../components/BandeauPrototype'
import { Link } from 'react-router-dom'
import { Logo } from '../components/Logo'
import { Connexion } from './Connexion'
import { TableauAdmin } from './TableauAdmin'

/** /admin : connexion, puis tableau des anomalies. */
export function PageAdmin() {
  // undefined : on vérifie encore si une session existe.
  const [session, setSession] = useState<Session | null | undefined>(undefined)

  useEffect(() => {
    api.session().then(setSession, () => setSession(null))
  }, [])

  return (
    <div className="min-h-dvh">
      <BandeauPrototype />
      <header className="bg-nuit px-4 py-3 text-white lg:px-6">
        <Logo />
      </header>
      <main className="mx-auto max-w-4xl px-4 py-6 lg:py-8">
        {session === undefined ? (
          <p className="text-lg">Chargement…</p>
        ) : session === null ? (
          <>
            <Connexion onConnecte={setSession} />
            <Link
              to="/signaler"
              className="mx-auto mt-6 flex min-h-14 max-w-md items-center justify-center text-lg font-semibold text-action underline underline-offset-4"
            >
              Signaler une anomalie
            </Link>
          </>
        ) : (
          <TableauAdmin session={session} onDeconnecte={() => setSession(null)} />
        )}
      </main>
    </div>
  )
}
