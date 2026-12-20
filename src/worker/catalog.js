const modes = [
  ["Stelle", "Raccogli più stelle possibile."],
  ["Sprint", "Raggiungi i portali nell’ordine indicato."],
  ["Domina", "Resta nella zona luminosa per guadagnare punti."],
  ["Staffetta", "Raccogli una stella e portala al centro."],
  ["Scie", "Raccogli stelle mentre le nuvole accelerano."],
  ["Orbita", "Segui le stelle in movimento e raccoglile."],
  ["Caccia", "Trova la stella dorata tra quelle normali."],
  ["Doppio", "Collega due stelle consecutive per un bonus."],
  ["Sopravvivenza", "Evita le nuvole e guadagna punti ogni secondo."],
  ["Arena 3D", "Muoviti nell’arena e raccogli le stelle dalla tua visuale."]
];
const arenas = [
  ["Nebulosa", "viola"], ["Aurora", "aurora"], ["Tramonto", "tramonto"],
  ["Cometa", "viola"], ["Laguna", "aurora"], ["Vulcano", "tramonto"],
  ["Cristallo", "viola"], ["Oceano", "aurora"], ["Alba", "tramonto"], ["Pulsar", "viola"]
];
export const CATALOG = modes.flatMap(([name, description], mode) =>
  arenas.map(([arena, theme], map) => ({
    id: 'g' + (mode * 10 + map), name: name + ' · ' + arena, description,
    mode, map, theme, split: mode === 9
  })));
export const findGame = id => CATALOG.find(g => g.id === id) || CATALOG[0];
