#!/bin/bash
# Exemple de script de démarrage Gunicorn pour LAK3R4 QILIN
# Utilisation : bash gunicorn-start.example.sh

set -e

APP_DIR="/opt/lak3r4-qilin"
ENV_FILE="/etc/lak3r4-qilin.env"

if [ -f "$ENV_FILE" ]; then
  # Charge les variables (ignore les lignes vides et commentaires)
  set -o allexport
  # shellcheck source=/dev/null
  source "$ENV_FILE"
  set +o allexport
fi

cd "$APP_DIR"
source venv/bin/activate

exec gunicorn app:app \
  --bind "127.0.0.1:${PORT:-19432}" \
  --workers 1 \
  --timeout 120 \
  --log-level info \
  --access-logfile - \
  --error-logfile -
