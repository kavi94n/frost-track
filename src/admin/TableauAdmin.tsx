import { IconBellRinging, IconLogout } from '@tabler/icons-react'
import { useCallback, useEffect, useState } from 'react'
import { api } from '../api'
import type { Anomalie, Session } from '../api/api'
import { BoutonChoix } from '../components/BoutonChoix'
import { GRAVITES, STATUTS, ZONES, type Gravite, type Statut, type Zone } from '../domain/anomalies'
import { escalade, estAlertePour } from '../domain/escalade'
import { ListeAnomalies } from './ListeAnomalies'

const ROLES = {
  chef: "chef d'équipe",
  responsable: 'responsable',
  directrice: 'directrice (lecture seule)',
  technicien: 'technicien (palettiers)',
}

const formatHeure = new Intl.DateTimeFormat('fr-FR', { timeStyle: 'medium' })

interface Props {
  session: Session
  onDeconnecte: () => void
}

export function TableauAdmin({ session, onDeconnecte }: Props) {
  const [anomalies, setAnomalies] = useState<Anomalie[] | null>(null)
  const [majLe, setMajLe] = useState<Date | null>(null)
  const [erreur, setErreur] = useState(false)
  const [statut, setStatut] = useState<Statut | null>(null)
  const [zone, setZone] = useState<Zone | null>(null)
  const [gravite, setGravite] = useState<Gravite | null>(null)
  const [enAlerte, setEnAlerte] = useState(false)
  // Les délais avancent même sans changement dans la base : on recalcule toutes les 30 s.
  const [maintenant, setMaintenant] = useState(() => new Date())
  useEffect(() => {
    const minuterie = setInterval(() => setMaintenant(new Date()), 30_000)
    return () => clearInterval(minuterie)
  }, [])
  // Chef, responsable et technicien changent les statuts (le technicien, sur les pannes
  // seulement : la base filtre) ; la directrice lit seulement.
  const chef = session.role !== 'directrice'

  const charger = useCallback(async () => {
    try {
      setAnomalies(await api.anomalies())
      setMajLe(new Date())
      setErreur(false)
    } catch {
      setErreur(true)
    }
  }, [])

  // Compteur en direct : on recharge à chaque changement dans la base.
  useEffect(() => {
    const recharger = () => void charger()
    const premier = setTimeout(recharger, 0)
    const arreter = api.surveiller(recharger)
    return () => {
      clearTimeout(premier)
      arreter()
    }
  }, [charger])

  async function deconnecter() {
    await api.deconnecter()
    onDeconnecte()
  }

  const alertes = (anomalies ?? []).filter((a) => estAlertePour(session.role, escalade(a, maintenant)))
  const liste = (enAlerte ? alertes : (anomalies ?? [])).filter(
    (a) => (!statut || a.statut === statut) && (!zone || a.zone === zone) && (!gravite || a.gravite === gravite),
  )
  const compter = (s: Statut) => (anomalies ?? []).filter((a) => a.statut === s).length
  const critiques = (anomalies ?? []).filter((a) => a.gravite === 'critique' && a.statut !== 'resolu').length

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold">Anomalies</h1>
          <p className="text-lg text-texte-doux">
            {session.nom}, {ROLES[session.role]}
          </p>
        </div>
        <button
          type="button"
          onClick={deconnecter}
          className="flex min-h-14 cursor-pointer items-center gap-2 rounded-xl border-2 border-bord bg-white px-4 text-lg font-semibold hover:border-action"
        >
          <IconLogout size={24} aria-hidden="true" />
          Se déconnecter
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <button
          type="button"
          aria-pressed={statut === null}
          onClick={() => setStatut(null)}
          className={`min-h-24 cursor-pointer rounded-xl border-2 px-4 py-3 text-left ${statut === null ? 'border-action bg-glacier' : 'border-bord bg-white'}`}
        >
          <span className="block text-4xl font-semibold">{anomalies?.length ?? '…'}</span>
          <span className="block text-lg">Total</span>
        </button>
        {(Object.keys(STATUTS) as Statut[]).map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={statut === s}
            onClick={() => setStatut(statut === s ? null : s)}
            className={`min-h-24 cursor-pointer rounded-xl border-2 px-4 py-3 text-left ${statut === s ? 'border-action bg-glacier' : 'border-bord bg-white hover:border-action'}`}
          >
            <span className="block text-4xl font-semibold">{anomalies ? compter(s) : '…'}</span>
            <span className="block text-lg">{STATUTS[s]}</span>
          </button>
        ))}
      </div>

      {alertes.length > 0 && (
        <button
          type="button"
          aria-pressed={enAlerte}
          onClick={() => setEnAlerte(!enAlerte)}
          className={`flex w-full cursor-pointer items-start gap-3 rounded-xl border-2 p-4 text-left ${
            enAlerte ? 'border-alerte bg-alerte text-white' : 'border-alerte bg-alerte-clair text-alerte'
          }`}
        >
          <IconBellRinging size={32} className="shrink-0" aria-hidden="true" />
          <span>
            <span className="block text-xl font-semibold">
              {alertes.length} alerte{alertes.length > 1 && 's'} :{' '}
              {session.role === 'directrice'
                ? `non résolue${alertes.length > 1 ? 's' : ''} après le délai du responsable`
                : "délai du chef d'équipe dépassé"}
            </span>
            <span className="block text-lg">{enAlerte ? 'Toucher pour revoir toute la liste' : 'Toucher pour les afficher'}</span>
          </span>
        </button>
      )}

      <p aria-live="polite" className="text-texte-doux">
        {critiques > 0 && <strong className="mr-3 font-semibold text-alerte">{critiques} critique{critiques > 1 && 's'} non résolue{critiques > 1 && 's'}</strong>}
        {majLe && `En direct, mis à jour à ${formatHeure.format(majLe)}`}
      </p>
      {erreur && (
        <p role="alert" className="text-lg font-semibold text-alerte">
          La liste ne se met plus à jour. Vérifiez la connexion.
        </p>
      )}

      <details className="rounded-xl border border-bord bg-white p-4">
        <summary className="min-h-10 cursor-pointer text-lg font-semibold">Filtrer par zone ou gravité</summary>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <BoutonChoix choisi={zone === null} onClick={() => setZone(null)}>Toutes zones</BoutonChoix>
          {(Object.keys(ZONES) as Zone[]).map((z) => (
            <BoutonChoix key={z} choisi={zone === z} onClick={() => setZone(z)}>{ZONES[z]}</BoutonChoix>
          ))}
        </div>
        <div className="mt-2 grid grid-cols-3 gap-2">
          <BoutonChoix choisi={gravite === null} onClick={() => setGravite(null)}>Toutes</BoutonChoix>
          {(Object.keys(GRAVITES) as Gravite[]).map((g) => (
            <BoutonChoix key={g} choisi={gravite === g} onClick={() => setGravite(g)}>{GRAVITES[g]}</BoutonChoix>
          ))}
        </div>
      </details>

      <h2 className="text-xl font-semibold">
        {enAlerte ? 'Alertes' : statut ? STATUTS[statut] : 'Toutes les anomalies'} ({liste.length})
      </h2>
      {anomalies === null ? (
        <p className="text-lg">Chargement…</p>
      ) : (
        <ListeAnomalies anomalies={liste} modifiable={chef} maintenant={maintenant} onChange={charger} />
      )}

    </div>
  )
}
