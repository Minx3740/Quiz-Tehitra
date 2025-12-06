# Quiz App — hors-ligne (local) 📝

Projet de **QCM hors-ligne** complet avec frontend statique (HTML/CSS/JS) et backend Node.js + MySQL normalisé.

## 📋 Arborescence

```
quiz-app/
 ├── frontend/
 │   ├── index.html           (Accueil avec liste de thèmes)
 │   ├── quiz.html            (Interface quiz avec navigation)
 │   ├── add-question.html    (Formulaire d'ajout de questions)
 │   ├── edit-question.html   (Formulaire de modification)
 │   ├── style.css            (Design responsive moderne)
 │   └── script.js            (Logique frontend avec retry + timeout)
 ├── backend/
 │   ├── server.js            (API Express normalisée)
 │   ├── package.json
 │   └── test/
 │       └── health.test.js   (Tests unitaires complets)
 └── database/
     ├── quiz_db.sql          (Schéma normalisé + données exemple)
     └── migrate_to_normalized_schema.sql (Migration legacy → normalized)
```

## 🎯 Prérequis

- **Node.js** ≥ 14
- **MySQL** 5.7+ ou 8.0+
- **npm** ou yarn

## 🚀 Installation et exécution

### 1️⃣ Importer la base de données

```bash
# Linux/macOS/WSL
mysql -u root -p < database/quiz_db.sql

# Ou dans un terminal MySQL :
mysql> source /chemin/vers/quiz-app/database/quiz_db.sql;
```

**Utilisateur par défaut** : `quizuser` (adaptez dans les env vars)

### 2️⃣ Lancer le backend

```bash
cd backend
npm install
npm start
```

Le serveur démarre sur **http://localhost:3000** (configurable via `PORT`)

### 3️⃣ Ouvrir le frontend

**Option A** : Accédez directement à `http://localhost:3000` (frontend servi par le backend)

**Option B** : Ouvrez `frontend/index.html` dans un navigateur (avec Live Server VSCode)

## 🔧 Configuration

### Variables d'environnement

```bash
# Base de données
DB_HOST=localhost          # Hôte MySQL
DB_USER=quizuser           # Utilisateur MySQL
DB_PASSWORD=               # Mot de passe (vide par défaut)
DB_NAME=quiz_db            # Nom de la base
DB_PORT=3306               # Port MySQL

# Serveur
PORT=3000                  # Port d'écoute
NODE_ENV=development       # ou "production"
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:5500
```

**Exemple** :
```bash
DB_USER=admin DB_PASSWORD=secret123 npm start
```

## 📱 Utilisation

### 🏠 Page d'accueil (`index.html`)
- **Liste des thèmes** : Créés localement (localStorage) ou depuis la BDD
- **Ajouter un thème** : Bouton "+ Ajouter un thème"
- **Lancer un quiz** : Icône play
- **Renommer/Supprimer** : Icônes edit/delete
- **Afficher sections** : Liste les sous-thèmes disponibles

### 📝 Page quiz (`quiz.html`)
- **Navigation** : Précédent/Suivant entre les questions
- **Sections** : Dropdown pour filtrer par sous-thème (Mixte = toutes)
- **Modifier question** : Bouton "Modifier" → `edit-question.html`
- **Supprimer question** : Bouton "Supprimer" avec confirmation

### ➕ Ajouter une question (`add-question.html`)
- **Sélection du thème** : Dropdown auto-remplie
- **Section** : Autocomplete si thème a des sections
- **4 réponses** : Exactement 1 correcte requise
- **Validation** : Feedback immédiat

### ✏️ Modifier une question (`edit-question.html`)
- **Pré-remplissage** : Tous les champs chargés automatiquement
- **Modification** : Thème, question, réponses
- **Sauvegarde** : Redirection vers le quiz après modification

## 🔌 API REST

| Méthode | Route | Description |
|---------|-------|-------------|
| **GET** | `/api/health` | Health check |
| **GET** | `/api/themes` | Liste tous les thèmes |
| **POST** | `/api/themes` | Crée un thème |
| **PUT** | `/api/themes/:id` | Modifie un thème |
| **DELETE** | `/api/themes/:id` | Supprime un thème |
| **GET** | `/api/sections` | Liste sections (optionnel : `?theme_id=X`) |
| **POST** | `/api/sections` | Crée une section |
| **GET** | `/api/questions/:theme` | Récupère questions par thème/section |
| **GET** | `/api/question/:id` | Récupère une question unique |
| **POST** | `/api/questions` | Crée une question |
| **PUT** | `/api/questions/:id` | Modifie une question |
| **DELETE** | `/api/questions/:id` | Supprime une question |

### Exemple POST question
```json
{
  "theme_id": 1,
  "section_id": 2,
  "question": "Quelle est la capitale de la France ?",
  "answers": [
    { "reponse": "Paris", "est_correcte": true },
    { "reponse": "Lyon", "est_correcte": false },
    { "reponse": "Marseille", "est_correcte": false },
    { "reponse": "Toulouse", "est_correcte": false }
  ]
}
```

## 🛡️ Améliorations de sécurité & performance

✅ **Schéma normalisé**
- Tables `themes`, `sections`, `questions`, `reponses`
- Clés étrangères + ON DELETE CASCADE
- Indexes sur FK pour performance

✅ **Rate limiting**
- 100 requêtes/15min (lecture)
- 30 requêtes/15min (écriture)
- Prévention des attaques par brute-force

✅ **Validation**
- Payloads JSON validées (max 100kb)
- Au moins 1 réponse correcte requise
- Transactions ACID pour POST/PUT/DELETE

✅ **Erreur handling frontend**
- Retry automatique (3 tentatives) avec exponential backoff
- Timeout 10s pour chaque requête
- Messages d'erreur détaillés utilisateur
- Fallback localStorage si serveur indisponible

✅ **Tests**
- 10+ cas de test (health, themes, questions, CRUD)
- Jest + Supertest
- Lance via `npm test`

## 🧪 Tests

```bash
cd backend
npm install
npm test
```

Tests couverts :
- Endpoints health
- CRUD thèmes
- CRUD questions + validation
- Gestion erreurs

## 📚 Base de données

### Schéma normalisé

```sql
-- Thèmes
themes (id, name, slug, description, created_at)

-- Sections par thème
sections (id, theme_id, name, slug, created_at, UNIQUE(theme_id, name))

-- Questions
questions (id, theme_id, section_id, question, created_at, 
           FOREIGN KEY theme_id, FOREIGN KEY section_id)

-- Réponses
reponses (id, question_id, reponse, est_correcte, 
          FOREIGN KEY question_id)
```

### Migration legacy → normalisé

Si vous avez d'anciennes données en colonnes `theme`/`section` texte :

```bash
mysql -u root -p quiz_db < database/migrate_to_normalized_schema.sql
```

Script :
1. Crée tables normalisées
2. Migre thèmes/sections textes
3. Ajoute indexes pour performance
4. Vérifie intégrité données

Après vérification, supprimez colonnes legacy :
```sql
ALTER TABLE questions DROP COLUMN theme, DROP COLUMN section;
```

## 🔍 Dépannage

### ❌ Erreur "ECONNREFUSED" ou "Can't connect to MySQL"
```bash
# Vérifier MySQL s'exécute
mysql -u root -p -e "SELECT 1;"

# Adapter les credentials
DB_USER=root DB_PASSWORD=votre_mdp npm start
```

### ❌ Erreur CORS au frontend
- Utilisez `http://localhost:3000` (backend sert le frontend)
- Ou ouvrez `frontend/index.html` avec **Live Server** VSCode

### ❌ Requête timeout (>10s)
- Vérifier connexion réseau
- Augmenter `FETCH_TIMEOUT` dans `script.js` (ligne ~5)
- Vérifier load serveur

### ❌ Limite de requêtes atteinte
- Erreur 429 = rate-limiting activé
- Attendre 15 minutes ou redémarrer le serveur

## 📖 Notes

- **Stockage hybrid** : localStorage + MySQL pour résilience hors-ligne
- **Production** : Définissez `NODE_ENV=production` et `ALLOWED_ORIGINS` strictement
- **Authentification** : À ajouter si besoin (JWT, OAuth2)
- **Backup** : Sauvegardez régulièrement votre base MySQL

## 🎓 Exemple complet

```bash
# 1. Import BDD
mysql -u root -p < database/quiz_db.sql

# 2. Démarrer backend
cd backend && npm install && npm start

# 3. Ouvrir http://localhost:3000 dans navigateur
# ✨ Application prête !
```

## 📝 Licence

MIT

---

**Besoin d'aide ?** Consultez les fichiers sources ou relancez l'application avec `NODE_ENV=development` pour logs détaillés.
