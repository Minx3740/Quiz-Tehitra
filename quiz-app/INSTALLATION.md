# 📚 Quiz Master - Guide d'Installation

## 🚀 Installation Ultra-Facile

Vous n'avez besoin d'**aucune connaissance informatique** ! Suivez simplement ces étapes.

---

## 🖥️ **Pour Windows**

### Étape 1 : Télécharger et Préparer
1. **Téléchargez** le projet depuis GitHub en cliquant sur **Code → Download ZIP**
2. **Décompressez** le fichier ZIP dans un dossier (ex: `C:\Quiz-Master`)

### Étape 2 : Installer Node.js (si nécessaire)
1. Ouvrez une **ligne de commande** (appuyez sur `Win + R`, tapez `cmd`, puis `Entrée`)
2. Tapez : `node -v`
   - Si vous voyez une version (ex: `v18.0.0`) → ✅ Déjà installé, passez à l'étape 3
   - Si erreur → Allez sur **https://nodejs.org/** et installez la version LTS

### Étape 3 : Installer MySQL (si nécessaire)
1. Allez sur **https://www.mysql.com/downloads/**
2. Téléchargez et installez **MySQL Server**
3. Lors de l'installation, gardez les paramètres par défaut

### Étape 4 : Lancer l'Installation
1. **Double-cliquez** sur `install-windows.bat`
2. Une fenêtre noire apparaît et fait tout automatiquement
3. Attendez quelques minutes...
4. **L'application se lance automatiquement** sur http://localhost:3000

✅ **C'est prêt !** Vous pouvez utiliser Quiz Master.

---

## 🐧 **Pour Linux Mint / Ubuntu**

### Étape 1 : Télécharger et Préparer
1. **Téléchargez** le projet depuis GitHub en cliquant sur **Code → Download ZIP**
2. **Décompressez** le fichier ZIP : `unzip Quiz-Tehitra-main.zip`
3. Ouvrez un **terminal** dans le dossier

### Étape 2 : Rendre le script exécutable
Tapez dans le terminal :
```bash
chmod +x install-linux.sh
```

### Étape 3 : Lancer l'Installation
Tapez dans le terminal :
```bash
./install-linux.sh
```

Le script va :
- ✅ Vérifier/installer Node.js
- ✅ Vérifier/installer MySQL
- ✅ Configurer la base de données
- ✅ Lancer l'application

### Étape 4 : Accéder à l'Application
- Ouvrez votre navigateur (Firefox, Chrome, etc.)
- Allez sur : **http://localhost:3000**

✅ **C'est prêt !** Vous pouvez utiliser Quiz Master.

---

## ⚠️ Problèmes Courants

### Windows
**Problème** : "Node.js not found" ou "npm not found"
- Solution : Installez Node.js depuis https://nodejs.org/

**Problème** : "MySQL not found"
- Solution : Installez MySQL ou utilisez XAMPP qui l'inclut

### Linux Mint
**Problème** : Permission denied
- Solution : Utilisez `chmod +x install-linux.sh` d'abord

**Problème** : Mot de passe MySQL demandé
- Solution : Entrez votre mot de passe MySQL (ou appuyez sur Entrée si vide)

---

## 🎯 Premières Étapes

Une fois Quiz Master lancé (http://localhost:3000) :

1. **Créer un thème** : Cliquez sur "Nouveau thème"
2. **Ajouter des questions** : Cliquez sur "Nouvelle question"
3. **Jouer** : Cliquez sur "Jouer" sur une carte de thème

---

## 📞 Support

Si vous avez des problèmes :
1. Vérifiez que **Node.js et MySQL sont bien installés**
2. Relancez le script d'installation
3. Consultez le fichier **server.log** pour les erreurs

---

## 🎓 Qu'est-ce que Quiz Master ?

Quiz Master est une **application d'apprentissage interactive** qui vous permet de :
- 📝 Créer des quiz personnalisés
- 🎮 Tester vos connaissances
- 📊 Suivre vos résultats
- 🌍 Organiser par thèmes et sections

**Facile d'utilisation, aucune installation complexe requise !** 🚀

---

**Bon apprentissage avec Quiz Master ! 📚**
