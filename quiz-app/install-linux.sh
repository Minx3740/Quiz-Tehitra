#!/bin/bash

# ============================================
# Quiz Master - Installation Script pour Linux Mint/Ubuntu
# ============================================

set -e

echo "   ---Quiz Master - Installation Linux---     "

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
if [[ ! "$OSTYPE" == "linux-gnu"* ]]; then
    error "Ce script est pour Linux Mint/Ubuntu. Utilisez install-windows.bat pour Windows."
fi

# Étape 1 : Vérifier/Installer Node.js
info "Étape 1/5 : Verification de Node.js..."
if ! command -v node &> /dev/null; then
    warning "Node.js n'est pas installe."
    read -p "👉 Voulez-vous l'installer maintenant ? (y/N): " choice
    if [[ "$choice" == "y" || "$choice" == "Y" ]]; then
        curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
        sudo apt-get install -y nodejs npm
        success "Node.js installe : $(node -v)"
    else
        error "Installation annulee. Veuillez installer Node.js manuellement."
    fi
else
    NODE_VERSION=$(node -v)
    success "Node.js trouve : $NODE_VERSION"
fi
echo ""

# Étape 2 : Vérifier/Installer MySQL
info "Étape 2/5 : Verification de MySQL..."
if ! command -v mysql &> /dev/null; then
    warning "MySQL n'est pas installe."
    read -p "👉 Voulez-vous l'installer maintenant ? (y/N): " choice
    if [[ "$choice" == "y" || "$choice" == "Y" ]]; then
        sudo apt-get update
        sudo apt-get install -y mysql-server
        success "MySQL installé : $(mysql --version)"
    else
        error "Installation annulee. Veuillez installer MySQL manuellement."
    fi
else
    MYSQL_VERSION=$(mysql --version)
    success "MySQL trouve : $MYSQL_VERSION"
fi
echo ""

# Étape 3 : Installer les dépendances npm
info "Étape 3/5 : Installation des dependances npm..."
cd "$(dirname "$0")/quiz-app/backend"
npm install
success "Dépendances npm installees"
echo ""

# Étape 4 : Configurer la base de données
info "Étape 4/5 : Configuration de la base de donnees..."
read -p "Entrez votre mot de passe MySQL (ou appuyez sur Entrée si vide) : " -s MYSQL_PASSWORD
echo ""
if [ -z "$MYSQL_PASSWORD" ]; then
    mysql -u root < "$(dirname "$0")/quiz-app/database/quiz_db.sql"
else
    mysql -u root -p"$MYSQL_PASSWORD" < "$(dirname "$0")/quiz-app/database/quiz_db.sql"
fi
success "Base de donnees creee"
echo ""

success "Installation terminee ! "