#!/bin/bash
# ============================================
# Quiz Master - Script de lancement Linux/Mac
# ============================================

# Aller dans le dossier backend
cd "$(dirname "$0")/backend" || {
  echo " Dossier backend introuvable."
  exit 1
}

echo "Demarrage du serveur..."

# Lancer npm start en arrière-plan
npm start &

# Attendre quelques secondes pour que le serveur démarre
sleep 3

# Ouvrir automatiquement le navigateur par défaut
if command -v xdg-open >/dev/null; then
  xdg-open http://localhost:3000
elif command -v gnome-open >/dev/null; then
  gnome-open http://localhost:3000
elif command -v open >/dev/null; then
  open http://localhost:3000
else
  echo " Veuillez ouvrir manuellement : http://localhost:3000"
fi

# Garder le terminal actif pour suivre les logs
wait