import { IconAlertTriangle, IconArrowLeft, IconForklift, IconShieldCheck } from '@tabler/icons-react'
import { Link } from 'react-router-dom'
import { BandeauPrototype } from './components/BandeauPrototype'
import { Logo } from './components/Logo'
import { THEMES } from './domain/securite'

/** Les règles de sécurité de l'entrepôt, lisibles par tous, sans compte. */
export function PageSecurite() {
  return (
    <div className="min-h-dvh">
      <BandeauPrototype />
      <header className="bg-nuit px-4 py-3 text-white lg:px-6">
        <Logo />
      </header>
      <main className="mx-auto max-w-2xl space-y-6 px-4 py-8">
        <Link to="/" className="inline-flex min-h-12 items-center gap-2 text-lg font-semibold text-action underline">
          <IconArrowLeft size={24} aria-hidden="true" />
          Accueil
        </Link>
        <div className="flex items-center gap-3">
          <IconShieldCheck size={44} aria-hidden="true" className="shrink-0 text-action" />
          <h1 className="text-3xl font-semibold">Sécurité de l'entrepôt</h1>
        </div>
        <p className="text-lg text-texte-doux">Les règles à respecter par tous, chaque jour.</p>

        <nav aria-label="Thèmes" className="flex flex-wrap gap-2">
          {THEMES.map((t) => (
            <a
              key={t.id}
              href={`#${t.id}`}
              className={`inline-flex min-h-12 items-center rounded-xl border-2 px-4 text-lg font-semibold ${
                t.important ? 'border-alerte bg-alerte-clair text-alerte' : 'border-bord bg-white hover:border-action'
              }`}
            >
              {t.titre}
            </a>
          ))}
        </nav>

        {THEMES.map((t) => (
          <section
            key={t.id}
            id={t.id}
            className={`scroll-mt-4 rounded-xl border-2 bg-white p-5 ${t.important ? 'border-alerte' : 'border-bord'}`}
          >
            <h2 className={`mb-3 flex items-center gap-2 text-2xl font-semibold ${t.important ? 'text-alerte' : ''}`}>
              {t.important && <IconAlertTriangle size={28} aria-hidden="true" />}
              {t.titre}
            </h2>
            <ul className="space-y-3">
              {t.regles.map((r) => (
                <li key={r} className="flex gap-3 text-lg">
                  <span aria-hidden="true" className="mt-2.5 size-2.5 shrink-0 rounded-full bg-action" />
                  <span>{r}</span>
                </li>
              ))}
            </ul>
            {t.avertissement && (
              <div className="mt-5 overflow-hidden rounded-xl border-2 border-alerte bg-alerte-clair">
                <img
                  src={`${import.meta.env.BASE_URL}${t.avertissement.photo}`}
                  alt={t.avertissement.alt}
                  className="w-full"
                  loading="lazy"
                />
                <div className="space-y-2 p-4">
                  <p className="flex items-start gap-2 text-xl font-semibold text-alerte">
                    <IconAlertTriangle size={28} aria-hidden="true" className="shrink-0" />
                    {t.avertissement.titre}
                  </p>
                  {t.avertissement.texte.map((l) => (
                    <p key={l} className="text-lg">
                      {l}
                    </p>
                  ))}
                </div>
              </div>
            )}
          </section>
        ))}

        <Link
          to="/signaler"
          className="flex min-h-16 items-center justify-center gap-3 rounded-xl bg-action px-5 text-xl font-semibold text-white hover:bg-nuit-clair"
        >
          <IconForklift size={28} aria-hidden="true" />
          Signaler une anomalie
        </Link>
      </main>
    </div>
  )
}
