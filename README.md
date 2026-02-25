# Card Quiz Kids

Een eenvoudige, kindvriendelijke quiz-webapp om dieren te leren herkennen.

## Inhoud
- Startscherm met keuzes (`Vogels`, `Safari binnenkort`)
- Vogelquiz met 3 kaarten per vraag
- Nederlandse namen vanuit `Birds/Database Birds.csv`
- Bij correct antwoord speelt vogelgeluid (met fade-out)

## Structuur
- `index.html`
- `styles.css`
- `app.js`
- `Birds/` (afbeeldingen + audio + CSV)
- `UI_Assets/` (achtergronden + fonts)
- `Wild/` (tijgerafbeelding voor komende quiz)

## Lokaal draaien
```bash
python3 -m http.server 8000
```
Open daarna `http://localhost:8000`.

## Publiceren (GitHub Pages)
1. Push deze map naar een GitHub-repo
2. Zet in GitHub `Settings > Pages` de branch op `main` en folder op `/ (root)`
3. Open de gegenereerde URL op telefoon of tablet
