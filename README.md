# Job Tracker (JobTrack)

Application de suivi de candidatures avec authentification JWT et isolation des donnees par utilisateur.

## Fonctionnalites

- Inscription et connexion utilisateur
- Authentification avec JSON Web Token (JWT)
- Tableau de bord avec statistiques personnelles
- Creation, modification, suppression et recherche de candidatures
- Gestion des categories personnelles
- Isolation des donnees : chaque utilisateur voit uniquement ses propres candidatures et categories
- Documentation Swagger disponible

## Structure du projet

```text
JOB-TRACKER/
├── Backend/
│   ├── src/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── tests/
│   │   └── validators/
│   ├── swagger.js
│   ├── package.json
│   └── package-lock.json
├── Frontend/
│   ├── index.html
│   ├── app.js
│   └── style.css
├── package.json
├── package-lock.json
└── .gitignore
```

## Technologies

- Node.js
- Express.js
- SQLite avec better-sqlite3
- JWT avec jsonwebtoken
- Hashage des mots de passe avec bcryptjs
- HTML, CSS et JavaScript
- Jest pour les tests
- Swagger pour la documentation API

## Prerequis

- Node.js 18 ou plus recent
- npm

## Installation

Depuis le dossier du projet :

```bash
cd JOB-TRACKER
npm install
```

## Lancement

Pour lancer l'application :

```bash
npm start
```

Pour lancer en mode developpement avec nodemon :

```bash
npm run dev
```

L'application sera disponible ici :

| Service | URL |
|---|---|
| Application | http://localhost:3000 |
| API | http://localhost:3000/api |
| Swagger | http://localhost:3000/api-docs |

## Utilisation

1. Ouvrir http://localhost:3000
2. Creer un compte avec l'ecran Register
3. Se connecter avec l'ecran Login
4. Ajouter et gerer ses candidatures

Les donnees sont separees par utilisateur. Par exemple, les candidatures creees par user1 ne sont pas visibles par user2.

## Authentification JWT

Les routes d'authentification sont :

```text
POST /api/auth/register
POST /api/auth/login
GET  /api/auth/me
```

Apres connexion, le frontend sauvegarde le token JWT dans le navigateur et l'envoie dans les requetes protegees avec l'en-tete :

```text
Authorization: Bearer <token>
```

Les routes des candidatures, categories et statistiques sont protegees. Le backend recupere l'identifiant de l'utilisateur depuis le token JWT et filtre toutes les requetes SQL avec `user_id`.

## Tests

Pour lancer les tests :

```bash
npm test
```

Les tests verifient aussi que les donnees d'un utilisateur ne sont pas retournees ou supprimees par un autre utilisateur.

## Notes

Le dossier `node_modules/` n'est pas inclus dans le projet. Il doit etre genere avec :

```bash
npm install
```
