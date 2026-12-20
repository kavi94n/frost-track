// Seulement pour "npm run dev" : une base de démonstration en mémoire, avec les vraies
// règles SQL. Elle repart de zéro à chaque lancement et n'existe pas dans la version en ligne.
import type { IncomingMessage } from 'node:http'
import type { Plugin } from 'vite'
import { CHEF, creerBase, DIRECTRICE, RESPONSABLE, TECHNICIEN } from '../tests/base-locale.ts'

/** Comptes de démonstration. En ligne, les vrais comptes sont gérés par Supabase. */
const COMPTES: Record<string, string> = {
  chef01: CHEF,
  resp01: RESPONSABLE,
  dir01: DIRECTRICE,
  tech01: TECHNICIEN,
}
const CODE = 'frost-2026'

type Base = Awaited<ReturnType<typeof creerBase>>

async function preparer() {
  const base = await creerBase()
  await base.admin(`
    select prive.creer_salarie(matricule, nom, code)
    from (values ('S001', 'Alex Martin', 'K7P4QX'), ('S002', 'Samira Petit', 'M3R8TZ'),
                 ('S003', 'Lucas Bernard', 'W5H2NC'))
      as demo (matricule, nom, code)`)
  // Quelques anomalies pour que /admin ne soit pas vide.
  for (const [titre, description, zone, gravite, emplacement] of [
    ['Palette inconnue', "Sur l'emplacement VIP", 'CH-1', 'normale', 'VIP-02'],
    ['Palette couchée / risque de chute', 'Risque de chute au déstockage', 'CH-4', 'critique', '12-03-B'],
    ['Chariot élévateur', 'Batterie faible', 'CH-3', 'normale', null],
  ]) {
    await base.comme(null, 'select public.signaler($1, $2, $3, $4, $5, $6)', [
      'K7P4QX', titre, description, zone, gravite, emplacement,
    ])
  }
  // Une panne pour le technicien (n° 4, toute récente).
  for (const code of ['M3R8TZ']) {
    await base.comme(null, 'select public.signaler($1, $2, $3, $4, $5, $6, true)', [
      code, 'Palettier / rack', 'Palettier bloqué, ne bouge plus', 'CH-3', 'critique', 'ALLÉE 4',
    ])
  }
  await base.comme(CHEF, `update public.anomalies set statut = 'en_cours' where id = 3`)
  // Des dates passées, pour montrer l'escalade : n° 2 (critique, 2 h 30) est remontée à la
  // directrice, n° 3 (5 h) au responsable, n° 1 (20 min) est encore dans les temps.
  await base.admin(`update public.anomalies set cree_le = now() - case id
    when 1 then interval '20 minutes' when 2 then interval '150 minutes'
    when 3 then interval '5 hours' else interval '10 minutes' end`)
  return base
}

async function lireCorps(requete: IncomingMessage): Promise<Record<string, unknown>> {
  let texte = ''
  for await (const morceau of requete) texte += morceau
  return texte ? JSON.parse(texte) : {}
}

const ANOMALIES = `
  select a.id::int, a.titre, a.description, a.zone, a.gravite, a.emplacement, a.technique, a.statut, a.cree_le,
         coalesce(s.nom, p.nom, 'Inconnu') as declarant
  from public.anomalies a
  left join public.salaries s on s.id = a.salarie_id
  left join public.profiles p on p.id = a.profil_id
  order by a.cree_le desc, a.id desc`

type Action = (base: Base, utilisateur: string | null, corps: Record<string, unknown>) => Promise<unknown>

const ACTIONS: Record<string, Action> = {
  async signaler(base, _, s) {
    const [{ numero }] = await base.comme<{ numero: number | null }>(
      null,
      'select public.signaler($1, $2, $3, $4, $5, $6, $7)::int as numero',
      [s.matricule, s.titre, s.description, s.zone, s.gravite, s.emplacement ?? null, s.technique ?? false],
    )
    return numero
  },
  async connexion(base, _, { identifiant, code }) {
    const id = COMPTES[String(identifiant).trim().toLowerCase()]
    if (!id || code !== CODE) return null
    const [profil] = await base.admin('select id, nom, role from public.profiles where id = $1', [id])
    return profil
  },
  async session(base, utilisateur) {
    if (!utilisateur) return null
    const [profil] = await base.comme(utilisateur, 'select nom, role from public.profiles where id = $1', [utilisateur])
    return profil ?? null
  },
  anomalies: (base, utilisateur) => base.comme(utilisateur, ANOMALIES),
  async statut(base, utilisateur, { id, statut }) {
    const lignes = await base.comme(
      utilisateur,
      'update public.anomalies set statut = $2 where id = $1 returning id',
      [id, statut],
    )
    if (lignes.length === 0) throw new Error('Refusé')
    return null
  },
}

export function baseLocale(): Plugin {
  return {
    name: 'frost-track-base-locale',
    apply: 'serve',
    configureServer(serveur) {
      const base = preparer()
      // Une requête à la fois : elles partagent la même connexion.
      let file: Promise<unknown> = base

      serveur.middlewares.use('/local', async (requete, reponse) => {
        const action = ACTIONS[(requete.url ?? '').replace(/^\//, '').split('?')[0]]
        if (!action) {
          reponse.statusCode = 404
          return reponse.end()
        }
        try {
          const corps = await lireCorps(requete)
          const entete = requete.headers['x-utilisateur']
          const utilisateur = typeof entete === 'string' && /^[0-9a-f-]{36}$/.test(entete) ? entete : null
          const travail = file.catch(() => undefined).then(async () => action(await base, utilisateur, corps))
          file = travail
          const resultat = await travail
          reponse.setHeader('Content-Type', 'application/json')
          reponse.end(JSON.stringify(resultat ?? null))
        } catch {
          reponse.statusCode = 403
          reponse.end()
        }
      })
    },
  }
}
