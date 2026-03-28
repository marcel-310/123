# Getränkeverwaltung

Eine einfache Web-App zur Verwaltung von Getränkeentnahmen in Verein oder Büro.

## Funktionen

- **Login** mit Rollen (`user` und `admin`)
- **Getränk entnehmen** mit automatischer Bestandsreduzierung (inkl. Storno innerhalb 5 Minuten)
- **Wareneingang** buchen – Lagerbestand wird automatisch erhöht, Stückpreis berechnet
- **Umlagerungen** von Lager → Kühlschrank (und zurück) mit Bestandsprüfung
- **Bestandsübersicht** mit Ampelfarben (rot/gelb/grün)
- **Auswertungen** pro Getränk und pro Benutzer
- **CSV-Export** für Entnahmen und Wareneingänge
- **Benutzerverwaltung** durch Admin
- Mobile-freundliches, deutschsprachiges UI

---

## Voraussetzungen

- [Node.js](https://nodejs.org/) Version 18 oder neuer
- npm (wird mit Node.js mitgeliefert)

---

## Installation und Start

### 1. Repository klonen / Dateien entpacken

```bash
# (Falls via git)
git clone <repo-url>
cd getraenke-verwaltung
```

### 2. Abhängigkeiten installieren

```bash
cd backend
npm install
```

### 3. Konfigurationsdatei anlegen

```bash
# Im backend/-Verzeichnis
cp .env.example .env
```

Öffne `.env` und passe mindestens `JWT_SECRET` auf einen eigenen, langen Zufallsstring an:

```env
JWT_SECRET=mein_sehr_langer_zufaelliger_geheim_schluessel
PORT=3000
DB_PATH=./data/getraenke.db
```

### 4. Server starten

```bash
# Im backend/-Verzeichnis
npm start
```

Der Server startet auf **http://localhost:3000**.

Für Entwicklung mit automatischem Neustart:

```bash
npm run dev
```

---

## Standard-Login (wird beim ersten Start angelegt)

| Rolle | E-Mail               | Passwort  |
|-------|----------------------|-----------|
| Admin | `admin@example.com`  | `admin123` |

> **Wichtig:** Das Passwort nach dem ersten Login im Admin-Bereich unter *Benutzer* ändern!

---

## Projektstruktur

```
getraenke-verwaltung/
├── backend/
│   ├── server.js               # Express-Server, Einstiegspunkt
│   ├── package.json
│   ├── .env.example            # Konfigurationsvorlage
│   ├── db/
│   │   └── database.js         # SQLite-Schema + Initialisierung
│   ├── middleware/
│   │   └── auth.js             # JWT-Authentifizierung
│   └── routes/
│       ├── auth.js             # POST /login, GET /me
│       ├── users.js            # Benutzerverwaltung
│       ├── drinks.js           # Getränkearten
│       ├── stocks.js           # Bestandsabfragen
│       ├── purchases.js        # Wareneingänge
│       ├── movements.js        # Umlagerungen
│       ├── consumptions.js     # Entnahmen
│       └── reports.js          # Auswertungen + CSV-Export
└── frontend/
    ├── index.html              # SPA-Shell
    ├── css/
    │   └── style.css
    └── js/
        ├── api.js              # HTTP-Client
        ├── app.js              # Router + globale Hilfen
        └── pages/
            ├── login.js
            ├── dashboard.js
            ├── stocks.js
            ├── consume.js
            ├── my-history.js
            ├── admin-drinks.js
            ├── admin-purchases.js
            ├── admin-movements.js
            ├── admin-reports.js
            └── admin-users.js
```

---

## API-Übersicht

| Methode | Pfad                                | Berechtigung | Beschreibung                    |
|---------|-------------------------------------|--------------|---------------------------------|
| POST    | `/api/auth/login`                   | –            | Login, gibt JWT zurück          |
| GET     | `/api/auth/me`                      | user         | Eigene Benutzerdaten            |
| GET     | `/api/drinks`                       | user         | Aktive Getränke                 |
| POST    | `/api/drinks`                       | admin        | Neues Getränk anlegen           |
| PUT     | `/api/drinks/:id`                   | admin        | Getränk bearbeiten              |
| DELETE  | `/api/drinks/:id`                   | admin        | Getränk deaktivieren            |
| GET     | `/api/stocks`                       | user         | Aktueller Bestand               |
| PUT     | `/api/stocks/:drink_id/:location`   | admin        | Bestand manuell korrigieren     |
| GET     | `/api/purchases`                    | admin        | Wareneingänge abrufen           |
| POST    | `/api/purchases`                    | admin        | Wareneingang buchen             |
| GET     | `/api/movements`                    | admin        | Umlagerungen abrufen            |
| POST    | `/api/movements`                    | admin        | Umlagerung buchen               |
| GET     | `/api/consumptions`                 | user/admin   | Entnahmen abrufen               |
| POST    | `/api/consumptions`                 | user         | Entnahme buchen                 |
| DELETE  | `/api/consumptions/:id`             | user/admin   | Entnahme stornieren             |
| GET     | `/api/reports/drinks`               | admin        | Auswertung pro Getränk          |
| GET     | `/api/reports/users`                | admin        | Auswertung pro Benutzer         |
| GET     | `/api/reports/export/consumptions`  | admin        | CSV-Export Entnahmen            |
| GET     | `/api/reports/export/purchases`     | admin        | CSV-Export Wareneingänge        |
| GET     | `/api/users`                        | admin        | Alle Benutzer                   |
| POST    | `/api/users`                        | admin        | Benutzer anlegen                |
| PUT     | `/api/users/:id`                    | admin        | Benutzer bearbeiten             |
| DELETE  | `/api/users/:id`                    | admin        | Benutzer löschen                |

---

## Tipps für den Betrieb

- Die SQLite-Datenbank wird als Datei unter `backend/data/getraenke.db` gespeichert. Regelmäßige Sicherungskopie dieser Datei reicht für ein Backup.
- Für dauerhaften Betrieb empfiehlt sich ein Prozessmanager wie [pm2](https://pm2.keymetrics.io/):
  ```bash
  npm install -g pm2
  pm2 start backend/server.js --name getraenke
  pm2 save
  pm2 startup
  ```
- Auf einem Raspberry Pi oder Mini-PC läuft die App ohne Probleme.
