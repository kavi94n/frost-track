// Les règles de sécurité affichées sur /securite.
// Règles générales d'un entrepôt frigorifique : à faire valider et compléter par le
// responsable sécurité du site avant tout usage réel. Tout se modifie ici.

export interface Theme {
  id: string
  titre: string
  regles: string[]
  /** Règles vitales, affichées en rouge. */
  important?: boolean
  /** Avertissement illustré, affiché sous les règles (photo dans public/). */
  avertissement?: { titre: string; texte: string[]; photo: string; alt: string }
}

export const THEMES: Theme[] = [
  {
    id: 'urgence',
    titre: 'En cas de danger',
    important: true,
    regles: [
      'Je mets la zone en sécurité, puis je préviens mon chef immédiatement, à voix haute ou par radio.',
      'Blessé ou malaise : j’appelle le 112 (ou le 15), puis le sauveteur secouriste du travail.',
      'Je connais les issues de secours et le point de rassemblement. Je ne les encombre jamais.',
      'Après coup, je signale ici ce qui s’est passé dans l’entrepôt, à l’arrêt et en lieu sûr.',
    ],
  },
  {
    id: 'froid',
    titre: 'Chambres froides',
    important: true,
    regles: [
      'Je porte la tenue grand froid complète : veste, pantalon, bonnet ou cagoule, gants isolants.',
      'Je repère le bouton d’alarme et l’ouverture de la porte depuis l’intérieur avant d’entrer.',
      'Je ne bloque jamais une porte et je ne reste jamais enfermé seul sans prévenir.',
      'Je respecte les temps de travail au froid et je prends mes pauses au chaud, avec une boisson chaude.',
      'Glace au sol, porte qui ferme mal, alarme en panne : je le signale tout de suite.',
    ],
  },
  {
    id: 'chariot',
    titre: 'Conduite des chariots',
    regles: [
      'Je conduis seulement avec mon CACES valide et l’autorisation de conduite de l’entreprise.',
      'Avant de commencer, je vérifie mon chariot : freins, fourches, klaxon, batterie, fuites.',
      'Je mets la ceinture, je roule doucement, fourches basses, et je klaxonne aux croisements.',
      'Jamais de passager, et jamais une personne levée sur les fourches.',
      'Jamais de téléphone en conduisant. Pour signaler, je m’arrête d’abord en lieu sûr.',
    ],
    avertissement: {
      titre: 'Palettier mobile : ne touchez jamais le boîtier jaune',
      texte: [
        'Ce boîtier jaune, au pied du palettier, contient le détecteur qui permet au palettier de bouger en sécurité.',
        'Un choc avec le chariot peut l’abîmer : le palettier ne bouge plus et un technicien doit intervenir.',
        'Gardez vos distances avec le boîtier et le rail, fourches basses, en roulant doucement.',
        'Choc, boîtier abîmé ou voyant anormal : je préviens mon chef et je signale « Palettier / rack », puis « Détecteur en défaut ».',
      ],
      photo: 'securite/capteur-palettier.jpg',
      alt: 'Pied d’un palettier mobile : le boîtier jaune avec son détecteur, entouré en rouge, au-dessus du rail au sol',
    },
  },
  {
    id: 'stockage',
    titre: 'Stockage en hauteur',
    regles: [
      'Je ne dépasse jamais la charge maximale indiquée sur les lisses.',
      'La palette doit être en bon état, bien filmée et centrée sur les lisses.',
      'Palette couchée ou penchée en hauteur : je ne la touche pas seul, je balise et je signale.',
      'Je ne grimpe jamais sur un rack. Un choc sur un rack se signale toujours, même petit.',
    ],
  },
  {
    id: 'pietons',
    titre: 'Circulation à pied',
    regles: [
      'Je marche dans les allées piétonnes et je porte mon gilet haute visibilité.',
      'Je cherche le regard du cariste avant de passer devant un chariot.',
      'Je ne passe jamais sous une charge levée.',
      'Je porte mes chaussures de sécurité en permanence dans l’entrepôt.',
    ],
  },
]
