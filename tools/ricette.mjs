// Aggiunge piatti nuovi a Vivelta, solo se superano tutti i controlli.
//   node tools/ricette.mjs prova  nuovi.json   controlla e basta
//   node tools/ricette.mjs metti  nuovi.json   controlla, aggiunge a ricette/piatti.json e aggiorna index.html e sw.js
//   node tools/ricette.mjs rifai               ricostruisce index.html e sw.js da ricette/piatti.json
//   node tools/ricette.mjs foto N img/r-nome.webp "titolo" "autore" "licenza"   foto per un piatto vecchio che non ce l'ha
//   node tools/ricette.mjs elenco              nomi dei piatti e ingredienti che si possono usare
// Formato e regole: ricette/LEGGIMI.md
import fs from"node:fs";import crypto from"node:crypto";import path from"node:path";import{fileURLToPath}from"node:url";
const ROOT=process.env.VV_ROOT||path.join(path.dirname(fileURLToPath(import.meta.url)),"..");process.chdir(ROOT);
const [,,cmd,file]=process.argv,DB="ricette/piatti.json",FT="ricette/foto.json",MAX=+process.env.VV_MAX||6;
const read=f=>fs.readFileSync(f,"utf8"),die=l=>{console.error("NON VA BENE:\n- "+l.join("\n- "));process.exit(1)};
let page=read("index.html");
const cut=(a,b)=>{const i=page.indexOf(a),j=page.indexOf(b,i);if(i<0||j<0)throw Error("non trovo "+a);return page.slice(i,j)};
const BLF=/\/\*FOT\*\/[\s\S]*?\/\*FOT\*\//,BLK=/\/\*PIU\*\/[\s\S]*?\/\*PIU\*\//;if(!BLK.test(page))throw Error("index.html senza il contenitore dei piatti");
const src=(cut("const ING={","const r10=")).replace(BLK,"[]").replace(BLF,"{}");
const{ING,NUT,PIECE,R,OIL,calc}=new Function("PHOTO",src+";return{ING,NUT,PIECE,R,OIL,calc}")({});
const{ACT,LBL}=new Function(cut("const AVOID=","const chk=")+";return{ACT,LBL}")();
const PRICE=new Function(cut("const PRICE=","const PR0=").replace(/\/\*[\s\S]*?\*\//g,"")+";return PRICE")();
const fot=fs.existsSync(FT)?JSON.parse(read(FT)):{};const db=fs.existsSync(DB)?JSON.parse(read(DB)):[];
const nz=x=>x.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim();
const names=()=>new Set([...R,...db].flatMap(r=>r.n.map(nz)));
// parole nei passi -> ingrediente che deve stare nell'elenco (cosi' gli allergeni non restano nascosti)
const HID=[[/\bburro\b|\bbutter\b/,["burro"]],[/\bpanna\b|\bcream\b/,["panna"]],[/\blatte\b|\bmilk\b/,["latte"]],[/\byog/,["yogurt"]],[/\buov[ao]\b|\beggs?\b|\btuorl|\byolk/,["uova"]],[/formaggi|parmigian|pecorin|\bcheese|parmesan|\bgrana\b|cheddar/,["formaggio","feta","mozzarella","ricotta"]],[/\bfeta\b/,["feta"]],[/mozzarell/,["mozzarella"]],[/ricott/,["ricotta"]],[/\bfarina|\bflour/,["farina"]],[/\bpane\b|\bbread|pangratt|crumbs/,["pane"]],[/\bpasta\b|spaghett/,["pasta"]],[/\bsoia\b|\bsoya?\b/,["soia"]],[/noodle/,["noodles"]],[/tofu/,["tofu"]],[/\bnoc[ei]\b(?! moscat)|walnut|\bnuts?\b/,["noci"]],[/mandorl|almond|anacard|cashew|pistacch|pistach|nocciol|hazelnut|pinol|pine nut|arachid|peanut|sesam|senap|mustard|lupin/,[]],[/tahin/,["tahina"]],[/sedan|celery/,["sedano"]],[/\bvin[oi]\b|\bwine|\bbirra|\bbeer|\brum\b|brandy|sherry|sake/,["vino"]],[/aceto|vinegar|\bbrodo|\bstock\b|\bdado\b|worcest/,[]],[/acciug|anchov/,["acciughe"]],[/gamber|prawn|shrimp/,["gamberi"]],[/cozz[ae]|mussel/,["cozze"]],[/vongol|\bclam/,["vongole"]],[/pesce|\bfish/,["tonno","salmone","merluzzo","sgombro"]],[/besciamell|white sauce/,["besciamella"]],[/\bpesto\b/,["pesto"]],[/miele|honey/,[]]];
const RAW=["pollo","manzo","salsicce","maiale","agnello"],LIC=/^(CC0( 1\.0)?|Public domain|CC BY(-SA)? [1-4]\.\d( [a-z]{2})?)$/;
const webp=b=>{if(b.length<40||b.toString("latin1",0,4)!=="RIFF"||b.toString("latin1",8,12)!=="WEBP")return null;const t=b.toString("latin1",12,16);
  if(t==="VP8 ")return[b.readUInt16LE(26)&16383,b.readUInt16LE(28)&16383];if(t==="VP8L"){const v=b.readUInt32LE(21);return[(v&16383)+1,(v>>14&16383)+1]}return[1+b.readUIntLE(24,3),1+b.readUIntLE(27,3)]};
function picture(f,T,p){if(!Array.isArray(f)||f.length!==4||!/^img\/r-[a-z0-9-]{3,40}\.webp$/.test(f[0]||"")){T(false,"f = [img/r-nome.webp, titolo, autore, licenza]");return}
  T(f.slice(1).every(x=>typeof x==="string"&&x.length>1&&x.length<=160&&!/[<>]/.test(x)),"titolo, autore o licenza della foto mancanti");T(LIC.test(f[3]),"licenza non ammessa: "+f[3]);if(!fs.existsSync(f[0]))T(false,"manca il file "+f[0]);else{const b=fs.readFileSync(f[0]),d=webp(b);T(d&&d[0]===d[1]&&d[0]>=420,"la foto deve essere quadrata e di almeno 420 punti: "+d);T(b.length<220000,"foto troppo pesante")}T(!db.some(q=>q!==p&&q.f[0]===f[0])&&!Object.values(fot).some(q=>q!==f&&q[0]===f[0]),"foto gia' usata")}
function check(p,all){const e=[],T=(ok,m)=>{if(!ok)e.push((p&&p.n&&p.n[0]||"?")+": "+m)};
  const KEY=["n","w","z","t","o","nd","i","s","f","d"];T(p&&typeof p==="object"&&Object.keys(p).every(k=>KEY.includes(k)),"campi non previsti");
  T(Array.isArray(p.n)&&p.n.length===2&&p.n.every(x=>typeof x==="string"&&x.length>2&&x.length<=60),"n = [nome italiano, nome inglese], al massimo 60 lettere");if(e.length)return e;
  p.n.forEach(x=>T(!all.has(nz(x)),"esiste gia' un piatto che si chiama \u201c"+x+"\u201d"));
  T(typeof p.w==="string"&&p.w.length<=120,"w = parole per trovarlo");T(p.z==="it"||p.z==="mondo","z = it oppure mondo");T(Number.isInteger(p.t)&&p.t>=5&&p.t<=240,"t = minuti");T(typeof p.o==="number"&&p.o>=0&&p.o<=4,"o = cucchiai d'olio per 2, da 0 a 4");T(p.nd===0||p.nd===1,"nd = 1 se il giorno dopo non e' piu' buono, altrimenti 0");T(/^20\d\d-\d\d-\d\d$/.test(p.d||""),"d = data");
  const I=Array.isArray(p.i)?p.i:[];T(I.length>=2&&I.length<=12,"da 2 a 12 ingredienti");const ids=I.map(x=>x[0]);T(new Set(ids).size===ids.length,"ingrediente ripetuto");
  I.forEach(x=>{const[id,a,b,op]=x;if(!ING[id]||!PRICE[id]&&!(id==="pomodori")){T(false,"ingrediente sconosciuto: "+id);return}T(x.length===3||x.length===4&&op===1,"formato di "+id);const A=/^(\d+ g|[\d\u00bd]+)/;T(typeof a==="string"&&typeof b==="string"&&a.length<=60&&b.length<=60&&A.test(a)&&A.test(b)&&a.match(A)[0]===b.match(A)[0],"dose di "+id+" diversa tra le due lingue o illeggibile");T(/^\d+ g/.test(a)||PIECE[id],id+" va in grammi, per esempio \u201c100 g\u201d")});
  const S=p.s;T(Array.isArray(S)&&S.length===2&&S[0].length===S[1].length&&S[0].length>=3&&S[0].length<=8,"da 3 a 8 passi, gli stessi nelle due lingue");
  const tx=[...p.n,p.w,...I.flatMap(x=>[x[1],x[2]]),...(S||[]).flat()];T(tx.every(x=>typeof x==="string"&&!/[<>{}\\`]|https?:|www\.|@/.test(x)),"caratteri o indirizzi non ammessi");T((S||[]).flat().every(x=>x.length>=15&&x.length<=330),"ogni passo tra 15 e 330 lettere");if(e.length)return e;
  const opt=new Set(I.filter(x=>x[3]).map(x=>x[0]));
  S.forEach((l,n)=>{const z=l.join(" ").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/latte di cocco|coconut milk|acqua di cottura|noce moscata/g," ");HID.forEach(([re,ok])=>{const m=z.match(re);if(m&&!ok.some(k=>ids.includes(k)))T(false,"i passi ("+(n?"inglese":"italiano")+") parlano di \u201c"+m[0]+"\u201d ma non e' tra gli ingredienti")});
    if(ids.some(k=>RAW.includes(k)))T(n?/pink|tender/.test(z):/rosa|tener/.test(z),"manca come capire se la carne e' cotta ("+(n?"inglese":"italiano")+")");
    if(ids.includes("cozze")||ids.includes("vongole"))T(n?/closed/.test(z)&&/(don.?t|do not) close/.test(z):/chius/.test(z)&&/non si chiudono/.test(z),"mancano le regole per scartare i molluschi ("+(n?"inglese":"italiano")+")");
    I.filter(x=>x[3]).forEach(()=>0)});
  if(opt.size)T(/\bse\b/.test(S[0].join(" ").toLowerCase())&&/\bif\b/.test(S[1].join(" ").toLowerCase()),"gli ingredienti facoltativi vanno detti con \u201cse ce l'hai\u201d");
  OIL[p.n[0]]=p.o;const c=calc({n:p.n,i:I},new Set(ids)),[kc,pr,ca,fa]=c.tot;T([kc,pr,ca,fa].every(Number.isFinite),"calorie non calcolabili");T(kc>=250&&kc<=950,"calorie a porzione fuori misura: "+Math.round(kc)+" (devono stare tra 250 e 950)");
  picture(p.f,T,p);
  if(!e.length){const al=k=>Object.keys(ACT).filter(a=>ids.some(x=>ACT[a].includes(x))),po=[...new Set(ids.flatMap(x=>LBL[x]||[]))];console.log("ok  "+p.n[0]+" \u2014 "+Math.round(kc)+" kcal, proteine "+Math.round(pr)+" g, "+p.t+" min; allergeni: "+(al().join(", ")||"nessuno")+(po.length?"; possibili: "+po.join(", "):""))}
  return e}
function build(){const sum=x=>crypto.createHash("sha1").update(x).digest("hex");page=page.replace(BLK,()=>"/*PIU*/"+JSON.stringify(db).replace(/</g,"\\u003c").replace(/\u2028|\u2029/g," ")+"/*PIU*/").replace(BLF,()=>"/*FOT*/"+JSON.stringify(fot).replace(/</g,"\\u003c")+"/*FOT*/");new Function("PHOTO",cut("const ING={","const r10="))({});fs.writeFileSync("index.html",page);
  const v=sum(page).slice(0,8),A=["img","fonts"].flatMap(d=>fs.readdirSync(d).filter(x=>/\.(webp|woff2)$/.test(x)).map(x=>d+"/"+x)).sort();let w=read("sw.js");const w2=w.replace(/const C="mealmind-[0-9a-f]+"/,'const C="mealmind-'+v+'"').replace(/A=\[[^\]]*\]/,"A="+JSON.stringify(A));if(!w2.includes(v)||!w2.includes('A=["'))throw Error("sw.js non aggiornato");fs.writeFileSync("sw.js",w2);console.log("fatto: "+(R.length+db.length)+" piatti, versione "+v)}
if(cmd==="elenco"){console.log("PIATTI SENZA FOTO: "+(()=>{const PH=new Function(cut("const PHOTO=","const SNAP=")+";return PHOTO")();return R.map((r,k)=>PH[k]||fot[k]?0:k+" "+r.n.join(" / ")).filter(Boolean).join("; ")})()+"\n\nPIATTI ("+(R.length+db.length)+"):\n"+[...R,...db].map(r=>r.n.join(" / ")).join("\n")+"\n\nINGREDIENTI (codice: nome; pezzo in grammi se si conta a pezzi):\n"+Object.keys(ING).map(k=>k+": "+ING[k][0]+" / "+ING[k][1]+(PIECE[k]?" ("+PIECE[k]+" g l'uno)":" (in grammi)")).join("\n"))}
else if(cmd==="foto"){const n=+file,f=process.argv.slice(4),e=[],T=(ok,m)=>{if(!ok)e.push(m)},PH=new Function(cut("const PHOTO=","const SNAP=")+";return PHOTO")();T(Number.isInteger(n)&&R[n]&&!PH[n]&&!fot[n],"il piatto "+file+" non esiste o ha gia' una foto");picture(f,T);if(e.length)die(e);fot[n]=f;fs.writeFileSync(FT,JSON.stringify(fot,null,1)+"\n");console.log(R[n].n[0]);build()}
else if(cmd==="rifai"){const s=new Set(R.flatMap(r=>r.n.map(nz))),e=[];db.forEach(p=>{e.push(...check(p,s));p.n&&p.n.forEach(x=>s.add(nz(x)))});if(e.length)die(e);build()}
else if((cmd==="prova"||cmd==="metti")&&file){let a;try{a=JSON.parse(read(file))}catch(x){die(["il file non e' un JSON valido: "+x.message])}if(!Array.isArray(a)||!a.length||a.length>MAX)die(["da 1 a "+MAX+" piatti per volta"]);const s=names(),e=[];a.forEach(p=>{e.push(...check(p,s));p&&p.n&&p.n.forEach(x=>s.add(nz(x)))});if(e.length)die(e);if(cmd==="metti"){db.push(...a);fs.writeFileSync(DB,"[\n"+db.map(x=>JSON.stringify(x)).join(",\n")+"\n]\n");build()}}
else{console.log("uso: node tools/ricette.mjs prova|metti nuovi.json | rifai | elenco");process.exit(2)}
