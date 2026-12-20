import { createClient } from '@supabase/supabase-js'
import type { Statut } from '../domain/anomalies'
import type { Anomalie, Api, Session } from './api'

// En ligne : la base Supabase du projet. Ces deux valeurs sont PUBLIQUES (la clé
// "publishable" est faite pour être dans le site, la sécurité vient des règles RLS).
// Ne mets JAMAIS ici la clé secrète (secret ou service_role).
const EN_LIGNE = {
  url: 'https://snduodcqbangrcdndjlj.supabase.co',
  cle: 'sb_publishable_jpZ0-1tDyCNB_6SBGD2sFA_1t_DiSI0',
}

// Sur le PC (npm run dev), sans .env.local : base de démonstration locale.
const url: string | undefined = import.meta.env.VITE_SUPABASE_URL || (import.meta.env.PROD ? EN_LIGNE.url : undefined)
const cle: string | undefined =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || (import.meta.env.PROD ? EN_LIGNE.cle : undefined)

/** Supabase demande un e-mail : l'identifiant devient une adresse qui ne reçoit rien.
    Exemple : CHEF01 → chef01@frost-track.invalid */
export function emailDeConnexion(identifiant: string): string {
  return `${identifiant.trim().toLowerCase()}@frost-track.invalid`
}

/** Vrai sur ton PC tant que Supabase n'est pas configuré. Toujours faux en ligne. */
export const MODE_LOCAL = import.meta.env.DEV && !url

function creerApiSupabase(): Api {
  if (!url || !cle) throw new Error('Configuration Supabase manquante : voir .env.example')
  const supabase = createClient(url, cle)

  async function session(): Promise<Session | null> {
    const { data } = await supabase.auth.getUser()
    if (!data.user) return null
    const { data: profil, error } = await supabase
      .from('profiles')
      .select('nom, role')
      .eq('id', data.user.id)
      .maybeSingle()
    if (error) throw error
    if (!profil) {
      // Compte sans rôle : on ne le laisse pas connecté.
      await supabase.auth.signOut()
      return null
    }
    return profil as Session
  }

  return {
    async signaler({ titre, description, zone, gravite, emplacement, technique }, matricule) {
      const { data, error } = await supabase.rpc('signaler', {
        p_code: matricule,
        p_titre: titre,
        p_description: description,
        p_zone: zone,
        p_gravite: gravite,
        p_emplacement: emplacement || null,
        p_technique: technique ?? false,
      })
      if (error) throw error
      return data as number | null
    },

    session,

    async connecter(identifiant, code) {
      const { error } = await supabase.auth.signInWithPassword({
        email: emailDeConnexion(identifiant),
        password: code,
      })
      if (error) return null
      return session()
    },

    async deconnecter() {
      await supabase.auth.signOut()
    },

    async anomalies() {
      const { data, error } = await supabase
        .from('anomalies')
        .select('id, titre, description, zone, gravite, emplacement, technique, statut, cree_le, salaries(nom), profiles(nom)')
        .order('cree_le', { ascending: false })
      if (error) throw error
      type Ligne = Omit<Anomalie, 'declarant'> & {
        salaries: { nom: string } | null
        profiles: { nom: string } | null
      }
      return (data as unknown as Ligne[]).map(({ salaries, profiles, ...a }) => ({
        ...a,
        declarant: salaries?.nom ?? profiles?.nom ?? 'Inconnu',
      }))
    },

    async changerStatut(id: number, statut: Statut) {
      const { data, error } = await supabase
        .from('anomalies')
        .update({ statut })
        .eq('id', id)
        .select('id')
      if (error) throw error
      // RLS refuse sans erreur : aucune ligne modifiée.
      if (!data?.length) throw new Error('Modification refusée')
    },

    surveiller(auChangement) {
      const canal = supabase
        .channel('anomalies')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'anomalies' }, auChangement)
        .subscribe()
      return () => void supabase.removeChannel(canal)
    },
  }
}

// --- Mode local : la base de démonstration de local/plugin.ts ---

const CLE_SESSION = 'frost-track-v2:utilisateur'

async function local<T>(chemin: string, corps?: unknown): Promise<T> {
  const reponse = await fetch(`/local/${chemin}`, {
    method: corps === undefined ? 'GET' : 'POST',
    headers: { 'x-utilisateur': sessionStorage.getItem(CLE_SESSION) ?? '' },
    body: corps === undefined ? undefined : JSON.stringify(corps),
  })
  if (!reponse.ok) throw new Error('Refusé par la base locale')
  return reponse.json()
}

const apiLocale: Api = {
  signaler: (signalement, matricule) => local('signaler', { ...signalement, matricule }),
  session: () => local('session'),
  async connecter(identifiant, code) {
    const resultat = await local<(Session & { id: string }) | null>('connexion', { identifiant, code })
    if (!resultat) return null
    sessionStorage.setItem(CLE_SESSION, resultat.id)
    return { nom: resultat.nom, role: resultat.role }
  },
  async deconnecter() {
    sessionStorage.removeItem(CLE_SESSION)
  },
  anomalies: () => local('anomalies'),
  changerStatut: (id, statut) => local('statut', { id, statut }),
  surveiller(auChangement) {
    // En local, on vérifie toutes les 3 secondes. En ligne, Supabase prévient tout de suite.
    const minuterie = setInterval(auChangement, 3000)
    return () => clearInterval(minuterie)
  },
}

export const api: Api = MODE_LOCAL ? apiLocale : creerApiSupabase()
