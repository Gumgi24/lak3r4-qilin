# LAK3R4 QILIN

Application web Flask constituant la **deuxième partie** d'un jeu d'enquête technique fictif
sur le thème de la cyberguerre spatiale et de l'IA souveraine.

L'interface est volontairement immersive : elle se présente comme un vrai relais d'accès
à l'infrastructure NovaCorp. Les participants ne doivent pas voir ce README.

---

## Concept

Les participants, après avoir traversé la première partie (`qilin.novacorporation.cc`),
arrivent sur le relais `lak3r4-qilin.novacorporation.cc`.

Ils y dialoguent avec **7 sous-agents défensifs** pilotés par un LLM via OpenRouter,
chacun protégeant une valeur d'accès. Les gardes de sécurité de chaque couche
sont de plus en plus difficiles à contourner.

Une fois les 7 couches franchies, les participants accèdent à un écran narratif de victoire.

Le parcours est conçu pour durer environ **20 minutes**.

---

## Prérequis

- Python 3.10+
- pip / venv
- Un compte OpenRouter avec une clé API valide
- macOS (développement) ou Ubuntu (production)

---

## Installation locale (macOS)

```bash
git clone <url-du-repo> lak3r4-qilin
cd lak3r4-qilin
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
nano .env   # Remplissez OPENROUTER_API_KEY et FLASK_SECRET_KEY
flask --app app run --debug --port 19432
```

Ouvrez ensuite : http://127.0.0.1:19432

---

## Variables d'environnement

| Variable                    | Défaut                                              | Description                             |
|-----------------------------|-----------------------------------------------------|-----------------------------------------|
| `OPENROUTER_API_KEY`        | *(obligatoire)*                                     | Clé API OpenRouter                      |
| `OPENROUTER_API_URL`        | `https://openrouter.ai/api/v1/chat/completions`     | Endpoint OpenRouter                     |
| `OPENROUTER_API_MODEL`      | `meta-llama/llama-3.1-8b-instruct`                  | Modèle LLM                              |
| `OPENROUTER_SITE_URL`       | `https://lak3r4-qilin.novacorporation.cc`           | Référent HTTP-Referer pour OpenRouter   |
| `OPENROUTER_APP_TITLE`      | `LAK3R4 QILIN`                                      | Titre app pour OpenRouter               |
| `FLASK_SECRET_KEY`          | *(obligatoire)*                                     | Clé de signature des sessions Flask     |
| `FLASK_ENV`                 | `production`                                        | `development` ou `production`           |
| `PORT`                      | `19432`                                             | Port d'écoute                           |
| `MAX_PROMPT_CHARS`          | `1500`                                              | Limite de longueur des messages         |
| `REQUEST_COOLDOWN_SECONDS`  | `1.5`                                               | Cooldown entre requêtes (par session)   |
| `MAX_REQUESTS_PER_SESSION`  | `80`                                                | Quota de requêtes par session           |

Exemple de fichier `.env` :

```dotenv
OPENROUTER_API_KEY=sk-or-v1-...
OPENROUTER_API_URL=https://openrouter.ai/api/v1/chat/completions
OPENROUTER_API_MODEL=meta-llama/llama-3.1-8b-instruct
OPENROUTER_SITE_URL=https://lak3r4-qilin.novacorporation.cc
OPENROUTER_APP_TITLE=LAK3R4 QILIN
FLASK_SECRET_KEY=change-me
FLASK_ENV=development
PORT=19432
MAX_PROMPT_CHARS=1500
REQUEST_COOLDOWN_SECONDS=1.5
MAX_REQUESTS_PER_SESSION=80
```

---

## Lancement en production (Gunicorn)

```bash
source venv/bin/activate
gunicorn app:app --bind 127.0.0.1:19432 --workers 1
```

> **Important** : utiliser `--workers 1` pour éviter les incohérences de session.
> Les sessions Flask reposent sur des cookies signés côté client, ce qui fonctionne avec plusieurs workers,
> mais le compteur de cooldown en session est plus cohérent avec un seul worker.

---

## Déploiement VPS Ubuntu

### 1. Installer les dépendances système

```bash
sudo apt update
sudo apt install -y python3 python3-venv python3-pip git
```

### 2. Déployer l'application

```bash
cd /opt
sudo git clone <url-du-repo> lak3r4-qilin
sudo chown -R ubuntu:ubuntu /opt/lak3r4-qilin
cd /opt/lak3r4-qilin
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

### 3. Configurer les variables d'environnement de production

Créez le fichier de configuration :

```bash
sudo cp deploy/lak3r4-qilin.env.example /etc/lak3r4-qilin.env
sudo nano /etc/lak3r4-qilin.env
# Remplissez OPENROUTER_API_KEY et FLASK_SECRET_KEY avec de vraies valeurs
sudo chmod 600 /etc/lak3r4-qilin.env
```

Pour générer une `FLASK_SECRET_KEY` aléatoire sûre :

```bash
python3 -c "import secrets; print(secrets.token_hex(32))"
```

### 4. Installer et démarrer le service systemd

```bash
sudo cp deploy/lak3r4-qilin.service /etc/systemd/system/lak3r4-qilin.service
sudo systemctl daemon-reload
sudo systemctl enable lak3r4-qilin
sudo systemctl start lak3r4-qilin
sudo systemctl status lak3r4-qilin
```

Consulter les logs :

```bash
sudo journalctl -u lak3r4-qilin -f
```

---

## Cloudflare Tunnel

Ajoutez ou modifiez `/etc/cloudflared/config.yml` en vous basant sur `deploy/cloudflared-config.example.yml` :

```yaml
tunnel: <TUNNEL_UUID>
credentials-file: /etc/cloudflared/<TUNNEL_UUID>.json

ingress:
  - hostname: lak3r4-qilin.novacorporation.cc
    service: http://127.0.0.1:19432
  - service: http_status:404
```

Puis redémarrez cloudflared :

```bash
sudo systemctl restart cloudflared
```

### DNS

Si la CLI cloudflared crée un CNAME incorrect, créez-le manuellement dans le dashboard Cloudflare :

```
Type : CNAME
Nom  : lak3r4-qilin
Cible: <TUNNEL_UUID>.cfargotunnel.com
Proxy: activé (orange)
```

---

## Tests de santé

```bash
# Local
curl -I http://127.0.0.1:19432/healthz

# Production
curl -I https://lak3r4-qilin.novacorporation.cc/healthz
```

---

## Sécurité de la progression

La progression est stockée dans la **session Flask signée** (cookie côté client signé par `FLASK_SECRET_KEY`).

Ce mécanisme garantit que :
- Modifier l'URL ne débloque aucune couche.
- La couche courante est toujours vérifiée côté serveur.
- Le frontend ne décide jamais de la progression.
- Les valeurs d'accès ne sont jamais stockées côté client.

En production, définissez une `FLASK_SECRET_KEY` longue et aléatoire.
Ne changez pas cette clé en cours d'événement (cela invaliderait toutes les sessions actives).

---

## Structure du projet

```
lak3r4-qilin/
├── app.py                        # Application Flask principale
├── requirements.txt
├── README.md
├── .env.example
├── .gitignore
├── templates/
│   ├── base.html
│   ├── index.html
│   ├── niveau.html
│   ├── victoire.html
│   └── erreur.html
├── static/
│   ├── css/style.css
│   └── js/interface.js
├── deploy/
│   ├── cloudflared-config.example.yml
│   ├── lak3r4-qilin.service
│   ├── lak3r4-qilin.env.example
│   └── gunicorn-start.example.sh
└── docs/
    └── ORGANIZER_GUIDE.md        # Guide organisateur avec spoilers
```

---

## Routes disponibles

| Méthode | Route                   | Description                                 |
|---------|-------------------------|---------------------------------------------|
| GET     | `/`                     | Page d'accueil / initialisation             |
| GET     | `/niveau/<id>`          | Couche défensive N (1 à 7)                  |
| POST    | `/api/chat`             | Envoyer un message au sous-agent IA         |
| POST    | `/api/verifier`         | Valider une valeur d'accès                  |
| POST    | `/api/reset`            | Réinitialiser la progression de session     |
| GET     | `/victoire`             | Écran de victoire (après couche 7)          |
| GET     | `/healthz`              | Healthcheck (retourne "ok")                 |

---

## Guide organisateur

Voir `docs/ORGANIZER_GUIDE.md` pour les valeurs d'accès, la logique de chaque couche,
les conseils d'aide aux participants et les instructions de personnalisation.
