# Carnet de Suivi

Application Next.js de gestion des cours de renforcement, des élèves et des paiements mensuels. Le backend est intégré à Next.js avec PostgreSQL; l’authentification utilise email/mot de passe et des sessions JWT dans un cookie `HttpOnly`.

## Prérequis

- Node.js 20.9 ou version ultérieure
- PostgreSQL 14 ou version ultérieure

## Configuration locale avec Docker

1. Copier `.env.example` vers `.env.local`, remplacer `POSTGRES_PASSWORD` et `JWT_SECRET`, puis reporter le même mot de passe dans `DATABASE_URL`.
2. Démarrer PostgreSQL avec `docker compose --env-file .env.local up -d --build db`.
3. Attendre que le conteneur passe à l’état `healthy`, puis lancer Next.js avec `npm run dev`.

Le Dockerfile PostgreSQL est dans `docker/postgres/Dockerfile`. Il reprend `db/schema.sql`, exécuté automatiquement par l’image officielle lors de la création d’un volume vide. Le volume `postgres_data` conserve les données entre les redémarrages. `docker compose --env-file .env.local down` arrête le conteneur sans supprimer ce volume.

Pour réinitialiser complètement la base locale, utiliser `docker compose --env-file .env.local down --volumes`; cette commande supprime aussi les données stockées dans le volume.

## Configuration sans Docker

1. Copier `.env.example` vers `.env.local`.
2. Renseigner `DATABASE_URL` et définir `JWT_SECRET` avec une valeur aléatoire d’au moins 32 caractères.
3. Créer le schéma avec `psql "$DATABASE_URL" -f db/schema.sql`.
4. Installer les dépendances avec `npm install`.
5. Démarrer en développement avec `npm run dev`.

L’application permet de créer un compte depuis l’écran de connexion. Les mots de passe sont stockés sous forme de dérivés scrypt. Le JWT est signé avec `JWT_SECRET`, placé dans un cookie protégé et vérifié à chaque requête backend.

## Déploiement

Configurer `DATABASE_URL` et `JWT_SECRET` dans l’environnement du serveur. Pour une connexion PostgreSQL TLS, définir `DATABASE_SSL=true` et installer la chaîne de certificats nécessaire sur l’hôte. Appliquer `db/schema.sql` avant le premier démarrage.

## Données

Le schéma crée les tables `app_users`, `courses`, `students` et `payments`. Les clés étrangères suppriment en cascade les élèves et reçus associés lors de la suppression d’un cours. Les reçus sont uniques par élève et par mois.
