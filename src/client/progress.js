const KEY="matthew-games-progress";
export function readProgress() {
  try {const d=JSON.parse(localStorage.getItem(KEY)||"[]");return Array.isArray(d)?d:[];}catch{return [];}
}
export function recordProgress(match) {
  const d=readProgress(); if(!d.some(v=>v.id===match.id)){d.push(match);localStorage.setItem(KEY,JSON.stringify(d.slice(-2000)));}
}
export function exportProgress() {
  const url=URL.createObjectURL(new Blob([JSON.stringify(readProgress(),null,2)],{type:"application/json"}));
  const a=document.createElement("a");a.href=url;a.download="matthew-games-progressi.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export async function importProgress(file) {
  if(!file || file.size>2000000) throw new Error("File troppo grande.");
  const d=JSON.parse(await file.text());
  if(!Array.isArray(d)||!d.every(v=>v&&typeof v.id==="string"&&Number.isFinite(v.score))) throw new Error("Salvataggio non valido.");
  for(const item of d.slice(-2000)) recordProgress(item);
}
