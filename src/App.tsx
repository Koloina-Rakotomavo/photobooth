import { useEffect, useRef, useState } from "react";
type Modele = { nom: string; fond: string; motif?: "pois" | "lignes"; grille?: boolean; evenement?: "portrait" | "panorama" };
const modeles: Modele[] = [
  { nom: "Photomaton", fond: "#E8E2D9" },
  { nom: "Papier bleu", fond: "#789AB1" },
  { nom: "Papier rouge", fond: "#A33D36" },
  { nom: "Pois vintage", fond: "#F3EFE7", motif: "pois" },
  { nom: "Collage olive", fond: "#626B4F", motif: "lignes" },
  { nom: "Quatre poses", fond: "#B49A7B", grille: true },
  { nom: "Fête rétro", fond: "#A92427", evenement: "portrait" },
  { nom: "Bande souvenir", fond: "#A5CDE6", evenement: "panorama" },
];
const pause = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));
const image = (src: string) => new Promise<HTMLImageElement>((resolve, reject) => {
  const im = new Image(); im.onload = () => resolve(im); im.onerror = reject; im.src = src;
});
function photoCadree(ctx: CanvasRenderingContext2D, im: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const ratio = Math.max(w / im.width, h / im.height);
  const iw = w / ratio, ih = h / ratio;
  ctx.drawImage(im, (im.width - iw) / 2, (im.height - ih) / 2, iw, ih, x, y, w, h);
}
function dessinerFond(ctx: CanvasRenderingContext2D, m: Modele, taille: number) {
  ctx.fillStyle = m.fond; ctx.fillRect(0, 0, taille, taille);
  if (m.motif === "pois") {
    ctx.fillStyle = "rgba(65,54,44,.19)";
    for (let y = 18; y < taille; y += 44) for (let x = 18; x < taille; x += 44) {
      ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (m.motif === "lignes") {
    ctx.strokeStyle = "rgba(255,255,255,.10)";
    for (let x = 0; x < taille; x += 24) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, taille); ctx.stroke(); }
  }
}
const renduFiltre = (filtre: string) => filtre === "nb" ? "grayscale(1) contrast(1.14)" : filtre === "sepia" ? "sepia(.78) contrast(1.13) brightness(.92)" : filtre === "retro" ? "sepia(.25) saturate(1.2) contrast(1.13) brightness(.96)" : "contrast(1.06) saturate(.82)";
const datePhoto = () => new Date().toLocaleDateString("fr-FR").replaceAll("/", "-");
const heurePhoto = () => new Date().toLocaleTimeString("fr-FR", {hour:"2-digit", minute:"2-digit"});
function vignette(ctx: CanvasRenderingContext2D, w:number, h:number) {
  const g=ctx.createRadialGradient(w/2,h/2,Math.min(w,h)*.18,w/2,h/2,Math.hypot(w,h)*.53);
  g.addColorStop(0,"transparent");g.addColorStop(1,"rgba(35,12,4,.48)");ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
}
function texteCentre(ctx:CanvasRenderingContext2D, texte:string, x:number, y:number, max:number, taille:number) {
  ctx.textAlign="center";ctx.font="bold "+taille+"px Arial, sans-serif";ctx.fillText(texte,x,y,max);ctx.textAlign="left";
}
async function composer(photos: string[], modele: Modele, ombre: number, filtre: string, titre: string, lieu: string, date: string): Promise<HTMLCanvasElement> {
  const taille = 1200, canvas = document.createElement("canvas");
  canvas.width = taille; canvas.height = taille;
  const ctx = canvas.getContext("2d"); if (!ctx) throw new Error("Canvas indisponible");
  const images = await Promise.all(photos.map(image));
  if (modele.evenement) {
    const portrait=modele.evenement==="portrait";
    const W=portrait?1080:1600,H=portrait?1920:680;
    canvas.width=W;canvas.height=H;
    ctx.fillStyle=portrait?"#A92427":"#181512";ctx.fillRect(0,0,W,H);
    if(portrait){
      ctx.save();ctx.translate(W/2,H/2);ctx.rotate(Math.PI/4);
      const d=Math.hypot(W,H), couleurs=["#A92427","#247B58","#EF8794"];
      for(let i=0;i<Math.ceil(d/54);i++){ctx.fillStyle=couleurs[i%3];ctx.fillRect(-d/2+i*54,-d/2,55,d);}
      ctx.restore();
    }
    const x=portrait?84:16,y=portrait?264:16,w=portrait?912:1568,h=portrait?1392:648;
    ctx.fillStyle=portrait?"#A92427":"#181512";ctx.fillRect(x,y,w,h);
    const pad=portrait?24:0,gap=portrait?16:12,top=portrait?72:0,bottom=portrait?76:94,cols=portrait?2:4,rows=portrait?2:1;
    const pw=(w-pad*2-gap*(cols-1))/cols,ph=(h-top-bottom-gap*(rows-1))/rows;
    for(let i=0;i<4;i++){
      const px=x+pad+(i%cols)*(pw+gap),py=y+top+Math.floor(i/cols)*(ph+gap);
      ctx.fillStyle="#61574E";ctx.fillRect(px,py,pw,ph);
      if(images[i]){ctx.save();ctx.filter=renduFiltre(filtre);photoCadree(ctx,images[i],px,py,pw,ph);ctx.restore();}
    }
    if(portrait){
      ctx.fillStyle="#fff";ctx.font="bold 34px monospace";ctx.fillText(date,x+pad,y+49,380);
      ctx.textAlign="right";ctx.fillText("PHOTOMATON",x+w-pad,y+49,440);ctx.textAlign="left";
      if(lieu.trim())ctx.fillText(lieu.toUpperCase(),x+pad,y+h-24,w-pad*2);
      if(titre.trim()){ctx.save();ctx.translate(W/2,H/2);ctx.rotate(-.045);ctx.fillStyle="#1B1917";ctx.fillRect(-250,-47,500,94);ctx.strokeStyle="#fff";ctx.lineWidth=3;ctx.strokeRect(-250,-47,500,94);ctx.fillStyle="#fff";texteCentre(ctx,titre.toUpperCase(),0,17,460,49);ctx.restore();}
    }else{
      ctx.fillStyle="#A5CDE6";ctx.fillRect(x,y+h-bottom+10,w,bottom-10);ctx.fillStyle="#1B1917";
      texteCentre(ctx,[titre,lieu].filter(t=>t.trim()).join(" · ")||"PHOTOMATON",W/2,y+h-30,w-220,51);
      ctx.font="20px monospace";ctx.fillText(date,x+15,y+h-12,170);
    }
    return canvas;
  }
  dessinerFond(ctx, modele, taille);
  if (!images.length) return canvas;
  const grille = modele.grille || images.length > 1;
  const cols = grille ? 2 : 1, lignes = Math.ceil(Math.min(images.length, 4) / cols);
  const cadreW = grille ? 580 : 560, cadreH = grille ? 350 * lignes + 72 : 760;
  const x = (taille - cadreW) / 2, y = (taille - cadreH) / 2;
  ctx.save();
  ctx.translate(taille / 2, taille / 2); ctx.rotate(-0.045); ctx.translate(-taille / 2, -taille / 2);
  ctx.shadowColor = "rgba(28,21,15,.65)"; ctx.shadowBlur = ombre * 1.7;
  ctx.shadowOffsetX = ombre * .6; ctx.shadowOffsetY = ombre * .9;
  ctx.fillStyle = "#F8F5EE"; ctx.fillRect(x, y, cadreW, cadreH);
  ctx.shadowColor = "transparent"; ctx.shadowBlur = 0; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0;
  const pad = 24, gap = 12, innerW = cadreW - pad * 2;
  const colsEffectifs = grille ? 2 : 1;
  const w = (innerW - gap * (colsEffectifs - 1)) / colsEffectifs;
  const h = grille ? 325 : 680;
  images.slice(0, 4).forEach((im, i) => {
    const px = x + pad + (i % colsEffectifs) * (w + gap);
    const py = y + pad + Math.floor(i / colsEffectifs) * (h + gap);
    ctx.save(); ctx.beginPath(); ctx.rect(px, py, w, h); ctx.clip();
    ctx.filter = renduFiltre(filtre);
    photoCadree(ctx, im, px, py, w, h); ctx.restore();
  });
  ctx.restore();
  return canvas;
}
export default function App() {
  const [choix, setChoix] = useState(1);
  const [ombre, setOmbre] = useState(38);
  const [filtre, setFiltre] = useState("nb");
  const [nombre, setNombre] = useState(4);
  const [titre, setTitre] = useState("Jolis souvenirs");
  const [lieu, setLieu] = useState("");
  const [date, setDate] = useState(datePhoto);
  const [enregistrement, setEnregistrement] = useState(false);
  const [clip, setClip] = useState<Blob|null>(null);
  const [clipUrl, setClipUrl] = useState("");
  const [instant, setInstant] = useState(() => datePhoto()+" "+heurePhoto());
  useEffect(()=>{const t=window.setInterval(()=>setInstant(datePhoto()+" "+heurePhoto()),1000);return()=>window.clearInterval(t);},[]);
  useEffect(()=>{if(!clip){setClipUrl("");return;}const url=URL.createObjectURL(clip);setClipUrl(url);return()=>URL.revokeObjectURL(url);},[clip]);
  const [photos, setPhotos] = useState<string[]>([]);
  const [compte, setCompte] = useState<number | null>(null);
  const [camera, setCamera] = useState(false);
  const [erreur, setErreur] = useState("");
  const [apercu, setApercu] = useState("");
  const video = useRef<HTMLVideoElement>(null);
  const flux = useRef<MediaStream | null>(null);
  const captureEnCours = useRef(false);
  useEffect(() => () => { flux.current?.getTracks().forEach(t => t.stop()); }, []);
  useEffect(() => {
    let actif = true;
    composer(photos, modeles[choix], ombre, filtre, titre, lieu, date).then(c => { if (actif) setApercu(c.toDataURL("image/png")); }).catch(() => {});
    return () => { actif = false; };
  }, [photos, choix, ombre, filtre, titre, lieu, date]);
  async function demarrer() {
    try {
      setErreur("");
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("Caméra non disponible dans ce navigateur.");
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
      flux.current?.getTracks().forEach(t => t.stop()); flux.current = stream;
      setCamera(true);
      // React mounts the video after the state update.
      requestAnimationFrame(() => { if (video.current) { video.current.srcObject = stream; void video.current.play(); } });
    } catch { setErreur("Impossible d’ouvrir la caméra. Autorisez son accès ou importez vos photos."); }
  }
  function arreter() { flux.current?.getTracks().forEach(t => t.stop()); flux.current = null; setCamera(false); }
  function choisirModele(i:number) {
    setChoix(i);
    if(modeles[i].evenement){setFiltre("sepia");setNombre(4);}
  }
  async function enregistrerVideo(){
    const v=video.current;
    if(!v||v.readyState<2||enregistrement||captureEnCours.current)return;
    const c=document.createElement("canvas");c.width=720;c.height=960;
    const ctx=c.getContext("2d");
    if(!ctx||!c.captureStream||typeof MediaRecorder==="undefined"){setErreur("L’enregistrement vidéo n’est pas disponible sur ce navigateur.");return;}
    setErreur("");setClip(null);setEnregistrement(true);
    let stream:MediaStream|undefined, raf=0, timer=0, recorder:MediaRecorder|undefined;
    const nettoyer=()=>{cancelAnimationFrame(raf);window.clearTimeout(timer);stream?.getTracks().forEach(t=>t.stop());setEnregistrement(false);};
    try {
      stream=c.captureStream(24);
      const formats=["video/mp4","video/webm;codecs=vp8","video/webm"];
      const mimeType=formats.find(t=>MediaRecorder.isTypeSupported(t));
      recorder=new MediaRecorder(stream,mimeType?{mimeType}:undefined);
      const morceaux:Blob[]=[];
      recorder.ondataavailable=e=>{if(e.data.size)morceaux.push(e.data);};
      recorder.onstop=()=>{if(morceaux.length)setClip(new Blob(morceaux,{type:recorder?.mimeType||morceaux[0].type}));else setErreur("Aucune vidéo enregistrée.");nettoyer();};
      recorder.onerror=()=>{setErreur("L’enregistrement vidéo a échoué.");nettoyer();};
      const stamp=datePhoto()+" "+heurePhoto();
      const dessiner=()=>{
        if(v.readyState>=2&&v.videoWidth){
          const W=c.width,H=c.height,r=Math.max(W/v.videoWidth,H/v.videoHeight),sw=W/r,sh=H/r;
          ctx.save();ctx.translate(W,0);ctx.scale(-1,1);ctx.filter=renduFiltre(filtre);
          ctx.drawImage(v,(v.videoWidth-sw)/2,(v.videoHeight-sh)/2,sw,sh,0,0,W,H);ctx.restore();
          vignette(ctx,W,H);
          ctx.fillStyle="#FFF4DB";ctx.font="bold 23px monospace";ctx.save();ctx.translate(38,292);ctx.rotate(-Math.PI/2);ctx.fillText(stamp,0,0,280);ctx.restore();
          ctx.font="bold 29px monospace";ctx.fillText((titre.trim()||"PHOTOMATON").toUpperCase(),35,H-55,W-70);
        }
        raf=requestAnimationFrame(dessiner);
      };
      dessiner();recorder.start(250);timer=window.setTimeout(()=>{if(recorder?.state==="recording")recorder.stop();},6000);
    }catch{nettoyer();setErreur("Impossible d’enregistrer la vidéo sur ce navigateur.");}
  }
  function telechargerVideo(){
    if(!clip||!clipUrl)return;
    const a=document.createElement("a");a.href=clipUrl;a.download="souvenir-photomaton."+ (clip.type.includes("mp4")?"mp4":"webm");a.click();
  }
  async function prendrePhotos() {
    if (captureEnCours.current || !video.current || video.current.readyState < 2) return;
    captureEnCours.current = true; setPhotos([]); setErreur("");
    const resultats: string[] = [];
    try {
      for (let n = 0; n < nombre; n++) {
        for (let s = 3; s >= 1; s--) { setCompte(s); await pause(950); }
        setCompte(null);
        const v = video.current; if (!v || !v.videoWidth) throw new Error("Vidéo indisponible");
        const c = document.createElement("canvas"); c.width = v.videoWidth; c.height = v.videoHeight;
        const ctx = c.getContext("2d"); if (!ctx) throw new Error("Canvas indisponible");
        ctx.translate(c.width, 0); ctx.scale(-1, 1); ctx.drawImage(v, 0, 0);
        resultats.push(c.toDataURL("image/jpeg", .92)); setPhotos([...resultats]); await pause(350);
      }
    } catch { setErreur("La prise de vue a été interrompue. Réessayez."); }
    finally { setCompte(null); captureEnCours.current = false; }
  }
  function importer(e: React.ChangeEvent<HTMLInputElement>) {
    const fichiers = Array.from(e.target.files || []).slice(0, 4);
    if (!fichiers.length) return;
    Promise.all(fichiers.map(f => new Promise<string>((resolve, reject) => {
      if (!f.type.startsWith("image/")) { reject(new Error("Format non reconnu")); return; }
      const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = reject; reader.readAsDataURL(f);
    }))).then(setPhotos).catch(() => setErreur("Choisissez des images compatibles."));
    e.target.value = "";
  }
  async function telecharger() {
    if (!photos.length) return;
    try {
      const canvas = await composer(photos, modeles[choix], ombre, filtre, titre, lieu, date);
      const lien = document.createElement("a"); lien.href = canvas.toDataURL("image/png"); lien.download = "photobooth-studio.png"; lien.click();
    } catch { setErreur("L’export a échoué. Essayez avec des images plus petites."); }
  }
  return <div className="site">
    <main id="accueil">
      <style>{`
        .video-retro{aspect-ratio:3/4;max-width:380px;margin:auto}
        .video-vignette{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at center,transparent 35%,rgba(35,12,4,.45) 100%)}
        .video-date,.video-titre,.video-rec{position:absolute;color:#fff4db;font:600 12px monospace;text-shadow:0 1px 5px #312214;pointer-events:none}
        .video-date{top:14px;left:13px;writing-mode:vertical-rl;transform:rotate(180deg)}
        .video-titre{bottom:18px;left:15px;right:15px;text-transform:uppercase;overflow-wrap:anywhere}
        .video-rec{right:13px;top:14px;color:#ff6666}.compte{z-index:2}
        .clip-souvenir{grid-column:1/-1;width:min(100%,300px);margin:auto}.clip-souvenir video{width:100%;display:block}
        .champ-souvenir{width:100%;padding:12px;border:1px solid #d9d6d0;margin-top:8px;font-size:12px}
        .miniature.portrait{background:repeating-linear-gradient(135deg,#a92427 0 7px,#247b58 7px 14px,#ef8794 14px 21px)!important}
        .miniature.portrait:after{inset:13% 13%;width:auto;height:auto;transform:none;border:4px solid #a92427;background:linear-gradient(90deg,transparent 48%,#a92427 48% 52%,transparent 52%),linear-gradient(0deg,#675e55 48%,#a92427 48% 52%,#a49786 52%)}
        .miniature.panorama:after{inset:25% 7%;width:auto;height:auto;transform:none;border:3px solid #181512;border-bottom:8px solid #a5cde6;background:repeating-linear-gradient(90deg,#7d7265 0 21%,#181512 21% 25%)}
        .scene .rendu{max-height:680px;object-fit:contain;box-shadow:none}
      `}</style>
      <section className="photomaton-home" aria-labelledby="photomaton-title">
        <style>{"@import url(\"https://fonts.googleapis.com/css2?family=Open+Sans:wght@400;600&display=swap\");\n.photomaton-home{min-height:100vh;min-height:100svh;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:35px 24px 44px;background:#fff;color:#1e1d19;font-family:\"Open Sans\",Arial,sans-serif}\n.photomaton-home h1{margin:0;width:min(85vw,540px);line-height:0}\n.photomaton-home h1 img{display:block;width:100%;height:auto}\n.photomaton-home .ornament{margin-top:12px;font-size:16px;line-height:1.2;white-space:nowrap}\n.photomaton-home .subtitle{font-size:clamp(15px,2.4vw,20px);font-weight:400;margin:6px 0 0;text-align:center}\n.photomaton-home .booth{width:auto;height:auto;max-height:min(51svh,440px);max-width:min(76vw,370px);object-fit:contain;display:block;margin:35px 0 31px}\n.photomaton-home .start{display:block;background:#1e1d19;color:#fff;font:600 15px \"Open Sans\",Arial,sans-serif;padding:14px 40px;min-width:170px;text-align:center;transition:opacity .15s}\n.photomaton-home .start:hover{opacity:.8}\n.photomaton-home .start:focus-visible{outline:2px solid #d71920;outline-offset:5px}\n@media(max-height:650px){.photomaton-home{padding:24px}.photomaton-home .booth{margin:24px 0;max-height:43svh}}\n@media(max-width:480px){.photomaton-home{padding:32px 18px 44px}.photomaton-home .booth{margin:40px 0 35px;max-width:70vw}}\n@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}.photomaton-home .start{transition:none}}"}</style>
        <h1 id="photomaton-title"><img src="data:image/png;base64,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" alt="photomaton" width={650} height={125} /></h1>
        <div className="ornament" aria-hidden="true">────୨ৎ────</div>
        <p className="subtitle">capturez de jolis moments de vie</p>
        <img className="booth" src="data:image/png;base64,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" alt="Cabine de photomaton dessinée à la main" width={462} height={650} />
        <a className="start" href="#studio">Commencer</a>
      </section>
      <section className="atelier" id="studio"><div className="atelier-titre"><span>01 / LE STUDIO</span><h2>Composez votre souvenir.</h2><p>Prenez vos photos ou importez-les, choisissez un modèle, puis téléchargez votre création.</p></div>
        <div className="capture"><div className="camera-zone">{camera ? <div className="video-box video-retro"><video style={{filter:renduFiltre(filtre)}} ref={el => { video.current = el; if (el && flux.current && el.srcObject !== flux.current) { el.srcObject = flux.current; void el.play(); } }} autoPlay muted playsInline /><div className="video-vignette" aria-hidden="true"/><div className="video-date">{instant}</div><div className="video-titre">{titre || "PHOTOMATON"}</div>{enregistrement&&<span className="video-rec">● REC</span>}{compte !== null && <strong className="compte">{compte}</strong>}</div> : <div className="camera-vide"><span>Votre séance commence ici</span></div>}</div>
          <div className="capture-actions"><label>Nombre de poses <select value={nombre} onChange={e => setNombre(Number(e.target.value))}>{[1,2,3,4].map(n => <option key={n} value={n}>{n}</option>)}</select></label>{camera ? <><button onClick={prendrePhotos} disabled={compte !== null||enregistrement}>Prendre les photos</button><button onClick={enregistrerVideo} disabled={compte!==null||enregistrement}>{enregistrement?"Enregistrement…":"Filmer 6 secondes"}</button><button className="secondaire" onClick={arreter} disabled={enregistrement||compte!==null}>Fermer la caméra</button></> : <button onClick={demarrer}>Activer la caméra</button>}<label className="importer">Importer des photos<input type="file" accept="image/*" multiple onChange={importer} /></label></div>
          {clipUrl && <div className="clip-souvenir"><video src={clipUrl} controls playsInline loop/><button onClick={telechargerVideo} className="telecharger">Télécharger la vidéo ↓</button></div>}
          {erreur && <p role="alert" className="erreur">{erreur}</p>}
        </div>
        <div className="editeur"><aside id="modeles"><h3>Modèles</h3><div className="modeles">{modeles.map((m,i)=><button key={m.nom} aria-pressed={choix===i} className={choix===i?"modele actif":"modele"} onClick={()=>choisirModele(i)}><span className={"miniature "+(m.evenement||"")} style={{background:m.fond}}/><span>{m.nom}</span></button>)}</div></aside>
          <div className="scene" style={{background:modeles[choix].fond}}>{apercu && <img className="rendu" src={apercu} alt="Aperçu de votre composition" />}{!photos.length && <span className="indice">Ajoutez une photo pour commencer</span>}</div>
          <aside className="reglages"><h3>Personnalisation</h3><label htmlFor="filtre">Filtre</label><select id="filtre" value={filtre} onChange={e=>setFiltre(e.target.value)}><option value="nb">Noir et blanc</option><option value="sepia">Sépia</option><option value="couleur">Couleur vintage</option><option value="retro">Vidéo rétro chaude</option></select><label htmlFor="titre-souvenir">Titre du souvenir</label><input id="titre-souvenir" className="champ-souvenir" value={titre} maxLength={40} onChange={e=>setTitre(e.target.value)}/>{modeles[choix].evenement&&<><label htmlFor="lieu-souvenir">Lieu / événement</label><input id="lieu-souvenir" className="champ-souvenir" value={lieu} maxLength={36} placeholder="Ex. Amiens" onChange={e=>setLieu(e.target.value)}/><label htmlFor="date-souvenir">Date</label><input id="date-souvenir" className="champ-souvenir" value={date} maxLength={20} onChange={e=>setDate(e.target.value)}/></>}<label htmlFor="ombre">Intensité de l’ombre <strong>{ombre}%</strong></label><input id="ombre" type="range" min="0" max="90" value={ombre} onChange={e=>setOmbre(Number(e.target.value))}/><p>{photos.length} photo{photos.length>1?"s":""} sélectionnée{photos.length>1?"s":""}</p><button className="telecharger" disabled={!photos.length} onClick={telecharger}>Télécharger en PNG ↓</button><button className="effacer" disabled={!photos.length} onClick={()=>setPhotos([])}>Recommencer</button></aside>
        </div>
      </section></main><footer>PHOTOBOOTH STUDIO · FABRIQUEZ VOS SOUVENIRS</footer>
  </div>;
}
