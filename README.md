# Matthew Games

Arcade multiplayer per TV e telefoni. La TV mostra l’arena, il telefono funziona da controller.

## Cosa trovi

- 100 modalità dal catalogo, ottenute combinando 10 regole di gioco con 10 arene. Le arene cambiano vento, movimento e ritmo degli ostacoli.
- Da 1 a 12 posti, con ogni numero selezionabile.
- Durata da 10 a 600 secondi, selezionabile al secondo.
- Sessioni con una sequenza di giochi, risultati e classifica totale.
- Dopo un urto si rientra dopo 2 secondi. Nelle modalità Arena 3D la TV mostra visuali prospettiche separate e un impulso luminoso utilizzabile dal controller.
- Progressi locali sul dispositivo del giocatore, esportabili e importabili come file JSON. Il file si può caricare manualmente su Drive.

## Prova locale

Serve Node.js 24 o superiore.

```bash
npm install
npm run dev
```

Apri l’indirizzo indicato nel terminale. Per provare con i telefoni sulla stessa rete, apri la sezione di prova locale nella schermata TV e inserisci l’indirizzo di rete del computer.

## Netlify

Il progetto usa Netlify Server per le partite in tempo reale. La disponibilità dipende dal piano e può comportare consumo di crediti. Il processo deve restare su una sola istanza per condividere le stanze in memoria. Riavvii e nuove pubblicazioni possono cancellare le stanze attive.

```bash
npm install
npx netlify-cli@latest link
npx netlify-cli@latest deploy --prod
```

Seleziona il progetto esistente su Netlify. Carica l’intero progetto con la CLI. La sola cartella dist contiene la parte visiva e non avvia il servizio delle stanze.

## Limiti

I 100 giochi sono varianti di 10 regole su 10 arene, non 100 motori indipendenti. Le visuali 3D sono prospettiche e usano una mappa di movimento bidimensionale. Il salvataggio automatico è locale. L’accesso Google e il salvataggio automatico su Drive non sono disponibili in questa versione.

## Verifiche

```bash
npm test
npm run build
```

## Informazioni per la pubblicazione

Prima di aprire il sito al pubblico, descrivi agli utenti quali dati conserva il gioco e per quanto tempo. I progressi locali rimangono nel browser finché non vengono cancellati. I nomi e le azioni di gioco sono condivisi con gli altri partecipanti alla stanza. I servizi di hosting possono trattare dati tecnici di connessione. Personalizza le informazioni in base al servizio effettivamente utilizzato.
