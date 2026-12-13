# backd

Daily guessing game: a celebrity photographed from behind. Each wrong guess (or skip) unlocks another photo. After two misses you get a hint. 5 tries.

Static site, no build, no database. Progress and stats live in the player's browser (localStorage).

## Deploy on GitHub Pages
1. Push this folder to a GitHub repo.
2. Settings → Pages → deploy from branch `main`, folder `/ (root)`.

## Run locally
`python -m http.server` then open http://localhost:8000 (opening index.html directly can't load the JSON).

## Add puzzles
1. Put photos in `images/<name>/1.jpg`, `2.jpg`, … (1–5 per puzzle, hardest first).
2. Add an entry to `data/puzzles.json`:
   `{ "answer": "Name", "aliases": ["Nickname"], "hint": "Actor", "images": ["images/name/1.jpg"] }`
3. `names` is the autocomplete list. Add decoys there so the answers aren't obvious (answers are added automatically).

The daily puzzle is picked by days since `startDate`, looping through the list in order. Missing images show a silhouette with the expected file path.
