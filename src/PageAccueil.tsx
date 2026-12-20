import { IconChevronRight, IconClipboardList, IconForklift, IconShieldCheck, type Icon } from '@tabler/icons-react'
import { Link } from 'react-router-dom'
import { BandeauPrototype } from './components/BandeauPrototype'
import { Logo } from './components/Logo'

const CHOIX: { lien: string; titre: string; texte: string; Icone: Icon }[] = [
  { lien: '/signaler', titre: 'Signaler une anomalie', texte: 'Salariés, avec le matricule secret', Icone: IconForklift },
  { lien: '/securite', titre: "Sécurité de l'entrepôt", texte: 'Les règles à respecter par tous', Icone: IconShieldCheck },
  { lien: '/admin', titre: 'Espace hiérarchie', texte: "Chef d'équipe, responsable, directrice, technicien", Icone: IconClipboardList },
]

/** Page d'accueil : on choisit son espace. Les QR codes mènent directement à /signaler. */
export function PageAccueil() {
  return (
    <div className="min-h-dvh">
      <BandeauPrototype />
      <header className="bg-nuit px-4 py-3 text-white lg:px-6">
        <Logo />
      </header>
      <main className="mx-auto max-w-2xl space-y-4 px-4 py-8">
        <h1 className="mb-6 text-3xl font-semibold">Bienvenue</h1>
        {CHOIX.map(({ lien, titre, texte, Icone }) => (
          <Link
            key={lien}
            to={lien}
            className="flex min-h-28 items-center gap-4 rounded-xl border-2 border-bord bg-white p-5 hover:border-action active:bg-glacier"
          >
            <Icone size={40} aria-hidden="true" className="shrink-0 text-action" />
            <span className="flex-1">
              <span className="block text-xl font-semibold">{titre}</span>
              <span className="block text-texte-doux">{texte}</span>
            </span>
            <IconChevronRight size={28} aria-hidden="true" className="shrink-0 text-texte-doux" />
          </Link>
        ))}
      </main>
    </div>
  )
}
