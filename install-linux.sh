#!/bin/bash

# ============================================
# Quiz Master - Installation Script pour Linux Mint/Ubuntu
# ============================================

set -e

echo "   --- Quiz Master - Installation Linux ---     "

# Couleurs pour l'output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Fonctions pour afficher les messages
info() { echo -e "${BLUE}  $1${NC}"; }
success() { echo -e "${GREEN} $1${NC}"; }
error() { echo -e "${RED} $1${NC}"; exit 1; }
warning() { echo -e "${YELLOW}  $1${NC}"; }

# Vérifier si on est sur Linux
if [[ "$(uname)" != "Linux" ]]; then
    error "Ce script est pour Linux Mint/Ubuntu. Utilisez install-windows.bat pour Windows."
fi

# Étape 1 : Vérifier/Installer Node.js
info "Étape 1/5 : Vérification de Node.js..."
if ! command -v node &> /dev/null; then
    warning "Node.js n'est pas installé."
    read -p "👉 Voulez-vous l'installer maintenant ? (y/N): " choice
    if [[ "$choice" == "y" || "$choice" == "Y" ]]; then
        sudo apt-get update
        sudo apt-get install -y curl
        curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
        sudo apt-get install -y nodejs npm
        success "Node.js installé : $(node -v)"
    else
        error "Installation annulée. Veuillez installer Node.js manuellement."
    fi
else
    NODE_VERSION=$(node -v)
    success "Node.js trouvé : $NODE_VERSION"
fi
echo ""

# Étape 2 : Vérifier/Installer MySQL
info "Étape 2/5 : Vérification de MySQL..."
if ! command -v mysql &> /dev/null; then
    warning "MySQL n'est pas installé."
    read -p "👉 Voulez-vous l'installer maintenant ? (y/N): " choice
    if [[ "$choice" == "y" || "$choice" == "Y" ]]; then
        sudo apt-get update
        sudo apt-get install -y mysql-server
        success "MySQL installé : $(mysql --version)"
    else
        error "Installation annulée. Veuillez installer MySQL manuellement."
    fi
else
    MYSQL_VERSION=$(mysql --version)
    success "MySQL trouvé : $MYSQL_VERSION"
fi
echo ""

# Étape 3 : Installer les dépendances npm
info "Étape 3/5 : Installation des dépendances npm..."
BACKEND_DIR="$(dirname "$0")/quiz-app/backend"
if [[ ! -d "$BACKEND_DIR" ]]; then
    error "Le dossier backend n'existe pas : $BACKEND_DIR"
fi
cd "$BACKEND_DIR"
npm install
success "Dépendances npm installées"
echo ""

# Étape 4 : Configurer la base de données
info "Étape 4/5 : Configuration de la base de données..."
read -p "Entrez votre mot de passe MySQL root (laisser vide si sudo mysql): " -s MYSQL_PASSWORD
echo ""
DB_FILE="$(dirname "$0")/quiz-app/database/quiz_db.sql"
if [[ ! -f "$DB_FILE" ]]; then
    error "Le fichier SQL n'existe pas : $DB_FILE"
fi

if [ -z "$MYSQL_PASSWORD" ]; then
    sudo mysql < "$DB_FILE"
else
    mysql -u root -p"$MYSQL_PASSWORD" < "$DB_FILE"
fi
success "Base de données créée"
echo ""

# Étape 5 : Fin
success "Installation terminée !"