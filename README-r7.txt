jerm747.games — update r7: Game default finishes (on top of R6, commit 7503968)

Extract into the repo root (the folder that holds jerm747-games/), then:
  cd jerm747-games && npm run build
Upload dist/ to GoDaddy as usual, then commit.

What's in it
- When a player picks "Game default", each game now opens in its own finish:
    Tic-Tac-Steel → Brushed Aluminum      GS Fighter 3 → Black Steel
    GS Fighter 2 → Satin Gold             Big Bowl Smash → Big Bowl Smash
    Sumi Sudoku → Inkwave                 747 GP → 747 GP
    Destination Chess → Chess             Beat Room → Frosted Translucent Smoke
    Pulse Runner → Chameleon              Word Search → Kiwi Green
    Album Match → Pocket Blue             Plugin Twist → Dandelion Yellow
    Encore → Returnity Edition (orange)
  Unchanged: Wave Run 747 → Ice Blue, Returnity → Returnity Edition, Nova Swarm → A.R.C.
  Deep Space, Redleaf → Candy Apple Red, everything else → Classic Gray.
  A finish the player picks on purpose still applies to every game.
- The in-game Theme picker's "Game default" tile shows the current game's finish.
- Game default stays the default until the player picks a finish. Links that advertise a finish
  (?pocket=nova-arc on the homepage chips, the Pocket Player page cards) now show that finish
  for that game during the visit only, without changing the player's saved choice.
- Pocket Player page: while the player is on Game default, cartridge links keep Game default.
- Fixed: ?pocket= links didn't open games whose folder has capitals (747GP).
- pocket.js is now ?v=219, home.js ?v=8.
- Also includes the Pocket Player page character section (crew.json, crew.js, crew/ faces)
  in case the earlier r6 bundle you deployed didn't have it.
