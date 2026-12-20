# FROST TRACK v2

Signalement et suivi d'anomalies en entrepôt frigorifique. Démo personnelle et indépendante, données fictives.

- `/signaler` : salariés, sans compte, avec leur matricule secret.
- `/admin` : chef d'équipe, responsable et directrice, avec un identifiant et un code.

## Lancer l’application

```bash
npm install
npm run dev
```

Ouvrir http://localhost:5173/signaler. Sans Supabase, une base de démonstration tourne sur le PC :
matricule secret `K7P4QX` (Alex Martin), `M3R8TZ` (Samira Petit) ou `W5H2NC` (Lucas Bernard).
Elle est vidée à chaque arrêt.

Pour /admin en local : identifiant `chef01`, `resp01` ou `dir01`, code `frost-2026`.

## Tester la base

```bash
npm install
npm test
```

Les tests créent une vraie base PostgreSQL en mémoire. Rien n'est envoyé en ligne.

## Avancement

- [x] 1. Base de données, droits et sécurité
- [x] 2. Page /signaler
- [x] 3. Page /admin : connexion, liste, filtres, compteur
- [ ] 4. QR code et PWA
- [x] 5a. Base Supabase en ligne (projet `frost-track`, Paris)
- [ ] 5b. Site sur Cloudflare Pages

## Qui peut faire quoi

| Action | Salarié | Chef d'équipe | Responsable | Directrice |
|---|:-:|:-:|:-:|:-:|
| Signaler | avec son matricule secret | avec son compte | avec son compte | non |
| Voir les anomalies | non | oui | oui | oui |
| Changer le statut | non | oui | oui | non |

Seul l'administrateur crée les salariés et les comptes. Un compte `/admin` = un identifiant
et un code d'au moins 8 caractères. En cas d'oubli, l'administrateur change le code.

## Techniciens

Le compte technicien (`tech01` en démo) voit seulement les signalements **Palettier / rack**
(palettier bloqué, détecteur en défaut, lisse déformée…) et peut changer leur statut. Il ne voit pas les
autres anomalies et ne signale pas avec son compte. La hiérarchie voit aussi les pannes,
avec un badge « Technicien ».

## Matricule secret

Chaque salarié a un code secret de 6 caractères, connu de lui seul : sans ce code, impossible
de signaler à sa place. Le code n'est jamais gardé en clair (seule son empreinte est enregistrée)
et la hiérarchie ne peut pas le lire. Garde-fou : 10 signalements par heure au plus par salarié.

Dans Supabase > SQL Editor :

```sql
-- Nouveau salarié : affiche son code secret, à lui remettre en main propre.
select prive.creer_salarie('S004', 'Prénom Nom');

-- Code oublié ou divulgué : nouveau code, l'ancien ne marche plus.
select prive.nouveau_code('S004');
```

Le code ne s'affiche qu'une fois : note-le avant de fermer la page.

## Mise en ligne (0 €)

### 1. Supabase : déjà fait

- Projet `frost-track`, région Paris, offre gratuite.
- Tables, droits et 3 salariés fictifs (S001, S002, S003) installés, chacun avec son matricule secret.
- Adresse : `https://snduodcqbangrcdndjlj.supabase.co`
- Clé publique : `sb_publishable_jpZ0-1tDyCNB_6SBGD2sFA_1t_DiSI0`
  (elle peut être dans le site ; ne mets jamais la clé secrète)

### 2. Supabase : à faire par toi (5 min)

1. **Fermer les inscriptions** : Authentication > Sign In / Providers > désactiver « Allow new users to sign up ».
2. **Créer les 3 comptes** : Authentication > Users > Add user > Create new user,
   e-mail `chef01@frost-track.invalid`, `resp01@frost-track.invalid`, `dir01@frost-track.invalid`,
   un code de 8 caractères au moins pour chacun, cocher « Auto Confirm User ».
3. **Donner les rôles** : SQL Editor, coller `supabase/comptes.sql`, Run. Il doit afficher 3 lignes.

### 3. GitHub

```bash
git init
git add .
git commit -m "FROST TRACK v2"
git branch -M main
git remote add origin https://github.com/TON-COMPTE/frost-track.git
git push -u origin main
```

Crée d'abord un dépôt **privé** vide nommé `frost-track` sur github.com.

### 4. Cloudflare Pages

Workers & Pages > Create > Pages > Connect to Git > choisir `frost-track`, puis :

| Réglage | Valeur |
|---|---|
| Framework preset | React (Vite) |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Variable `VITE_SUPABASE_URL` | `https://snduodcqbangrcdndjlj.supabase.co` |
| Variable `VITE_SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_jpZ0-1tDyCNB_6SBGD2sFA_1t_DiSI0` |
| Variable `NODE_VERSION` | `22` |

Le site sera à une adresse du type `https://frost-track.pages.dev`. Chaque `git push` le met à jour.

### Attention

- Supabase gratuit **se met en pause après 1 semaine sans activité** : ouvre `/admin` au moins une fois par semaine, ou relance le projet depuis supabase.com.
- Site public : n'y mets que des données fictives tant que la direction n'a pas donné son accord.
