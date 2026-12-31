# Aggiungere piatti a Vivelta

I piatti nuovi stanno in `ricette/piatti.json`. Non si scrive mai a mano dentro `index.html`: lo fa `tools/ricette.mjs`, che prima controlla tutto. Se un controllo fallisce, si corregge il piatto. Non si toccano i controlli.

## Regole dei contenuti
- Ricette tradizionali e conosciute, scritte con parole nostre. Mai copiare testi o foto da siti, libri o app.
- Solo piatti che una famiglia cucina davvero, con ingredienti che si trovano in un supermercato inglese. Meta' regionali italiani, meta' dal resto del mondo.
- Solo gli ingredienti dell'elenco (`node tools/ricette.mjs elenco`). Spezie ed erbe si nominano nei passi con "se ce l'hai" / "if you have it".
- Dosi per 2 adulti. Frasi corte e semplici, tempi e segnali per capire quando e' pronto. Niente promesse sulla salute, niente giudizi sul peso.
- Sicurezza: carne macinata, pollo, maiale e salsicce mai rosa dentro; cozze e vongole con le regole per scartarle; riso avanzato mai lasciato fuori dal frigo.
- Allergeni: ogni ingrediente citato nei passi deve stare nell'elenco del piatto. Niente brodo o dado (contengono spesso sedano): si usa acqua. Niente aceto, miele, frutta secca o semi che non siano nell'elenco.
- Niente nomi di persone, indirizzi email, marchi o link nei testi.

## Foto
- Una foto vera, da Wikimedia Commons, con licenza CC0, Public domain, CC BY o CC BY-SA. Mai NC o ND. Mai immagini generate o disegni.
- Deve mostrare proprio quel piatto, senza ingredienti che nella ricetta non ci sono, senza marchi o persone in primo piano. Si guarda prima di usarla. Senza una foto giusta il piatto resta in `ricette/in-attesa.json`.
- `python3 tools/foto.py sorgente.jpg nome x0 y0 x1 y1` ritaglia un quadrato (almeno 420 punti) in `img/r-nome.webp`.
- Commons chiede di andare piano: una foto ogni 2 minuti, e se risponde "Too many requests" si aspettano altri 3 minuti.

## Formato di un piatto
```json
{"n":["Nome italiano","English name"],"w":"altre parole per trovarlo","z":"it","t":30,"o":2,"nd":0,
 "i":[["pollo","300 g, petto","300 g, breast"],["cipolla","1","1"],["zenzero","10 g","10 g",1]],
 "s":[["Passo 1.","Passo 2.","Passo 3."],["Step 1.","Step 2.","Step 3."]],
 "f":["img/r-nome.webp","Titolo del file.jpg","Autore","CC BY-SA 4.0"],"d":"2026-12-30"}
```
`z`: `it` oppure `mondo`. `t`: minuti totali; oltre 75 il piano non lo propone da solo. `o`: cucchiai d'olio in tutto. `nd`: 1 se il giorno dopo non e' piu' buono. `i`: codice, dose italiana, dose inglese e 1 se facoltativo. `f`: foto, titolo, autore, licenza. `d`: data di aggiunta.

## Comandi
- `node tools/ricette.mjs prova nuovi.json` controlla
- `node tools/ricette.mjs metti nuovi.json` controlla, aggiunge e ricostruisce `index.html` e `sw.js`
- `node tools/ricette.mjs foto N img/r-nome.webp "titolo" "autore" "licenza"` da' una foto a un piatto vecchio che non ce l'ha

## Provate da noi
`ricette/provate.json` segna i piatti cucinati davvero dai proprietari dell'app. Lo cambiano solo loro. Chi aggiunge ricette, persona o automatismo, non lo tocca mai: una ricetta non cucinata non puo' avere quel segno.
