/* nomade-release-511 */
const $=id=>document.getElementById(id),paths={home:'M3 10L12 3 21 10V21H15V14H9V21H3Z',folder:'M2 6Q2 4 4 4H9L12 7H20Q22 7 22 9V18Q22 20 20 20H4Q2 20 2 18Z',star:'M12 2L15 9 22 10 17 15 18 22 12 18 6 22 7 15 2 10 9 9Z',swap:'M3 7H21L16 2M21 17H3L8 22',clock:'M22 12A10 10 0 1 1 2 12 10 10 0 1 1 22 12M12 6V12L16 15',settings:'M3 7H9M13 7H21M3 17H15M19 17H21M9 4V10H13V4ZM15 14V20H19V14Z',plus:'M12 4V20M4 12H20',search:'M18 10A8 8 0 1 1 2 10 8 8 0 1 1 18 10M16 16L22 22',help:'M22 12A10 10 0 1 1 2 12 10 10 0 1 1 22 12M9 9A3 3 0 1 1 13 12L12 14M12 18h.1',upload:'M12 16V3L6 9M12 3L18 9M3 15V21H21V15',download:'M12 3V16L6 10M12 16L18 10M3 16V21H21V16',file:'M5 2H14L20 8V22H5ZM14 2V8H20M9 13H16M9 17H15',image:'M3 3H21V21H3ZM3 17L9 11 14 16 17 13 21 17M15 8h1',video:'M3 5H16V19H3ZM16 10L22 6V18L16 14Z',music:'M9 18V5L21 3V16M9 18A3 3 0 1 1 3 18 3 3 0 1 1 9 18M21 16A3 3 0 1 1 15 16 3 3 0 1 1 21 16',grid:'M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z',list:'M3 5H21M3 12H21M3 19H21',refresh:'M20 10A8 8 0 1 0 19 17M20 4V10H14'};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>',esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),btn=(k,t,fn,cls='')=>{let b=document.createElement('button');b.innerHTML=icon(k)+esc(t);b.className=cls;b.onclick=fn;return b},fmt=n=>{let i=Math.min(4,Math.floor(Math.log(Math.max(1,n))/Math.log(1024)));return (n/1024**i).toLocaleString('fr',{maximumFractionDigits:1})+' '+['o','Ko','Mo','Go','To'][i]},pages={home:'Vue d’ensemble',stats:'Analyse',folder:'Mes fichiers',star:'Favoris',clock:'Récents',swap:'Transferts',tools:'Outils',trash:'Corbeille',settings:'Réglages'},types={file:['Documents','#e8f1ff','#3477df'],image:['Images','#fff0e3','#e07828'],video:['Vidéos','#f1eaff','#8647d6'],music:['Audio','#dcf8f1','#008972']};
function type(h){if(h.kind==='directory')return 'folder';let x=h.name.split('.').pop().toLowerCase();return /^(jpg|jpeg|gif|webp|svg|png|bmp|heic|avif)$/.test(x)?'image':/^(mp4|mov|avi|mkv|webm|m4v)$/.test(x)?'video':/^(wav|flac|mp3|aac|ogg|m4a|opus)$/.test(x)?'music':/^(pdf|docx?|pptx?|xlsx?|txt|csv|odt|md|rtf)$/.test(x)?'file':'other'}
let chosen=new Map(), visible=[], stack=[],items=[],jobs=[],page='home',filter='',sort='az',grid=false,parallel=2,running=0,token=0,timer,stars=[],recent=[],limit=100,root=null;
try{grid=localStorage.grid==='true';parallel=[1,2,4].includes(+localStorage.lanes)?+localStorage.lanes:2}catch{}
function save(){try{localStorage.grid=grid;localStorage.lanes=parallel}catch{}}
function toast(t){$('toast').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('toast').textContent='',6000)}
function fail(e){if(e.name!=='AbortError')toast(e.message||String(e))}
function modal(t,html){if($('modal').open)$('modal').close();$('heading').textContent=t;$('body').innerHTML=html;$('modal').showModal()}
function help(){modal('Accès à distance','<p>1. Sur les deux PC, connectez le même compte à votre application cloud. Créez un dossier privé dans son espace synchronisé.</p><p>2. Ouvrez Nomade dans Edge ou Chrome sur chaque PC et liez ce dossier. Autorisez les modifications si le navigateur le demande.</p><p>3. Ajoutez vos fichiers et attendez la confirmation du service cloud avant d’éteindre le PC. Sur l’autre appareil, actualisez puis choisissez Récupérer.</p><small>La vitesse affichée mesure la copie vers le dossier. Le quota et le débit Internet dépendent du fournisseur. Nomade ne lit pas les autres dossiers du PC distant.</small>')}
function go(p){if(portable)p='home';chosen.clear();page=p;filter='';limit=100;$('q').value='';draw()}
const syncKey=(typeof window.showDirectoryPicker==='function'?'nomade-folder-':'nomade-manual-')+(location.pathname||'/').replace(/index\.html$/,'');
let saved51=null,attached51=false,working51=false,epoch51=0,status51='',last51=0,refresh51=false;
function store51(action,record,key=syncKey){
 return new Promise((resolve,reject)=>{
 const req=indexedDB.open('nomade-local-links-v1',1);
 req.onupgradeneeded=()=>req.result.createObjectStore('folders');
 req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Stockage bloqué'));
 req.onsuccess=()=>{
 const db=req.result,tx=db.transaction('folders',action==='get'?'readonly':'readwrite'),os=tx.objectStore('folders');
 let result;
 tx.oncomplete=()=>{db.close();resolve(result)};tx.onabort=()=>{db.close();reject(tx.error||Error('Écriture impossible'))};
 const read=os.get(key);
 read.onsuccess=()=>{try{const old=read.result;
 if(action==='get'){result=old;return}
 if(action==='set'){os.put(record,key);result=record;return}
 if(!old||old.id!==record.id){result=null;return}
 if(action==='forget'){os.delete(key);result=true;return}
 if(action==='report'){
 if(old.checked>record.started){result=old;return}
 const updated=report51(old,record.files,Date.now());os.put(updated,key);result=updated
 }}catch(e){reject(e);tx.abort()}}
 }
 })
}
function report51(old,files,checked){
 const prev=old.files,changes=[];
 if(prev){
 for(const [path,f] of files){let before=prev.get(path);
 if(!before||before.kind!==f.kind){if(before)changes.push({path,kind:'Retiré',before});changes.push({path,kind:'Ajouté',after:f})}
 else if(before.size!==f.size||before.time!==f.time)changes.push({path,kind:'Modifié',before,after:f})
 }
 for(const [path,before] of prev)if(!files.has(path))changes.push({path,kind:'Retiré',before})
 }
 let history=old.history||[];
 if(changes.length)history=[{at:checked,total:changes.length,changes:changes.slice(0,1000)},...history].slice(0,10);
 return {id:old.id,handle:old.handle,files,checked,history}
}
async function tree51(h,valid){
 const files=new Map(),todo=[[h,'']],jobs=[];
 async function drain(){await Promise.all(jobs.splice(0))}
 while(todo.length){const [dir,prefix]=todo.pop();
 for await(const entry of dir.values()){
 if(!valid())throw Error('Interrompu');
 if(!prefix&&entry.kind==='directory'&&isBin(entry.name))continue;
 const path=prefix+entry.name;
 if(files.size>=30000)throw Error('Limite de 30 000 éléments atteinte. Choisis un sous-dossier.');
 files.set(path,{kind:entry.kind,size:0,time:0});
 if(entry.kind==='directory')todo.push([entry,path+'/']);
 else{jobs.push(entry.getFile().then(f=>files.set(path,{kind:'file',size:f.size,time:f.lastModified}),()=>{files.set(path,null)}));if(jobs.length>=6)await drain()}
 }}
 await drain();for(const f of files.values())if(!f)throw Error('Lecture incomplète. Le dernier relevé complet est conservé.');
 return files
}
function stamp51(t){return new Date(t).toLocaleString('fr',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'})}
const manualPicker51=document.createElement('input');
manualPicker51.type='file';manualPicker51.multiple=true;manualPicker51.webkitdirectory=true;
manualPicker51.onchange=async()=>{
 const entries=Array.from(manualPicker51.files);manualPicker51.value='';
 if(!entries.length||entries.length>30000)return toast('Choisis un dossier non vide de 30 000 fichiers maximum.');
 if(entries.some(f=>!f.webkitRelativePath))return toast('Ce navigateur ne fournit pas les chemins des dossiers.');
 const name=entries[0].webkitRelativePath.split('/')[0];
 const files=new Map();
 for(const f of entries){const parts=f.webkitRelativePath.split('/');if(parts.shift()!==name)return toast('Choisis un seul dossier.');if(parts.length>1&&isBin(parts[0]))continue;
 files.set(parts.join('/'),{kind:'file',size:f.size,time:f.lastModified})}
 if(!files.size)return toast('Aucun fichier à comparer.');
 const previous=saved51;
 if(!confirm((previous?.handle.name===name?'Comparer au relevé précédent ? Vérifie qu’il s’agit bien du même dossier.':previous?'Remplacer les relevés de « '+previous.handle.name+' » ?':'Mémoriser le relevé sur ce navigateur ?')+' Dossier « '+name+' » · '+files.size+' fichiers. Seuls les chemins, dates et tailles sont enregistrés. Les dossiers vides ne sont pas inclus.'))return;
 const initial=previous?.handle.name===name?previous:{id:crypto.randomUUID(),handle:{name},history:[],files:null,checked:0};
 try{const row=report51(initial,files,Date.now());await store51('set',row);saved51=row;bar51();history51()}catch{toast('Enregistrement local indisponible.')}
};

function bar51(){
 $('reportShortcut51').hidden=portable||!saved51;const bar=$('sync51');bar.replaceChildren();
 if(portable){bar.hidden=false;const text=document.createElement('small');text.className='syncText';text.textContent=saved51?'Relevé manuel · '+saved51.handle.name+' · '+stamp51(saved51.checked):'Ce navigateur demande de sélectionner le dossier à chaque comparaison.';bar.append(text,btn('folder',saved51?'Comparer le dossier':'Relever un dossier',()=>manualPicker51.click()));if(saved51)bar.append(btn('clock','Relevés',history51),btn('settings','Oublier',forget51,'flat'));return}bar.hidden=!root&&!saved51&&!status51;if(bar.hidden)return;
 const info=document.createElement('div');info.className='syncText';
 const name=attached51?'Suivi local · '+root.name:root?'Dossier temporaire · '+root.name:saved51?'Dossier mémorisé · '+saved51.handle.name:'Suivi local';
 const label=document.createElement('strong');label.textContent=name;const sub=document.createElement('small');
 sub.textContent=status51||(attached51&&!saved51.checked?'Lien enregistré sur cet appareil.':attached51&&saved51.checked?'Relevé du '+stamp51(saved51.checked)+' · '+saved51.files.size+' éléments':root?'Mémorise le dossier pour le retrouver à la prochaine ouverture.':'Autorisation requise sur cet appareil.');
 info.append(label,sub);bar.append(info);
 if(root&&!attached51)bar.append(btn('star','Mémoriser sur cet appareil',remember51,'primary'));
 if(saved51&&!attached51)bar.append(btn('folder','Reconnecter '+saved51.handle.name,()=>resume51(true),'primary'));
 if(attached51){const b=btn('refresh',working51?'Vérification…':'Actualiser',()=>{poll51();scan51()});b.disabled=working51;bar.append(b)}
 if(saved51){bar.append(btn('clock','Relevés'+(saved51.history.length?' · '+saved51.history.length:''),history51),btn('settings','Oublier',forget51,'flat'))}
}
function switch51(h,linked){
 side51[0]=[];
 epoch51++;working51=false;attached51=linked;status51='';last51=0;clearStats();jobs=[];root=h;stack=[h];stars=[];recent=[];items=[];go('folder');load();bar51();if(linked)scan51()
}
async function pick51(h){
 if(ongoing().length||changing)return toast('Transfert en cours.');
 let match=false;try{match=!!saved51&&await h.isSameEntry(saved51.handle)}catch{}
 switch51(h,match);
 if(!match)await remember51()
}
async function remember51(){
 if(!root||attached51)return;
 const h=root,id=epoch51;
 if(!confirm('Retrouver ce dossier après actualisation ? OK pour mémoriser, Annuler pour cette session seulement.\n\nMémoriser « '+h.name+' » pour ce profil de navigateur ? Le lien, les chemins, les tailles et les dates seront enregistrés sur cet appareil. Nomade parcourra les sous-dossiers lorsque l’onglet est visible. Aucun contenu de fichier ne sera copié.'+(saved51?' Le lien précédent et ses relevés seront remplacés.':'')))return;
 try{const row={id:crypto.randomUUID(),handle:h,history:[],files:null,checked:0};await store51('set',row);saved51=row;if(id===epoch51&&root===h){attached51=true;status51='';bar51();scan51()}}
 catch{status51='Mémorisation indisponible. Le dossier reste lié pour cette session.';bar51()}
}
async function resume51(manual){
 if(!saved51||portable||ongoing().length||changing)return;
 const row=saved51,stamp=epoch51;
 try{const opt={mode:'readwrite'},permission=await (manual?row.handle.requestPermission(opt):row.handle.queryPermission(opt));
 if(stamp!==epoch51||saved51!==row)return;
 if(permission==='granted'){await row.handle.values().next();if(stamp===epoch51&&saved51===row)switch51(row.handle,true)}
 else {status51='Clique sur Reconnecter pour autoriser l’accès au dossier mémorisé.';bar51()}
 }catch{status51='Dossier inaccessible. Vérifie le disque ou choisis un autre dossier.';bar51()}
}
async function forget51(){
 if(!saved51||ongoing().length||changing)return toast('Attends la fin des opérations.');
 if(!confirm('Oublier « '+saved51.handle.name+' » et ses relevés sur ce navigateur ? Les fichiers resteront intacts.'))return;
 const row=saved51;epoch51++;working51=false;
 try{await store51('forget',row);if(saved51!==row)return;saved51=null;status51='';if(attached51)detach51();else bar51()}
 catch{status51='Impossible d’effacer le lien local. Réessaie.';bar51()}
}
function detach51(){
 if(ongoing().length||changing)return toast('Transferts en cours.');
 epoch51++;token++;side51[0]=[];working51=false;attached51=false;clearStats();root=null;stack=[];stars=[];recent=[];items=[];jobs=[];status51='';go('home');bar51()
}
async function scan51(){
 if(!attached51||!root||!saved51||working51||changing||ongoing().length)return;
 const row=saved51,h=root,n=epoch51,started=Date.now();last51=started;working51=true;status51='Lecture des dossiers…';bar51();
 const valid=()=>n===epoch51&&h===root&&attached51&&!changing&&!ongoing().length;
 try{
 const files=await tree51(h,valid);if(!valid())return;
 const next=await store51('report',{id:row.id,files,started});if(n!==epoch51)return;
 if(!next){saved51=null;attached51=false;status51='Lien oublié ou remplacé dans un autre onglet.'}
 else{saved51=next;status51=''}
 }catch(e){if(n===epoch51){if(e.name==='NotAllowedError'&&!ongoing().length&&!changing){detach51();status51='Autorisation perdue. Reconnecte le dossier.';bar51()}else status51=e.message||'Relevé interrompu.'}}
 finally{if(n===epoch51){working51=false;if(status51==='Lecture des dossiers…')status51='Relevé reporté.';bar51()}}
}
async function poll51(){
 if(!root||refresh51||changing||ongoing().length||document.hidden||document.querySelector('dialog[open]')||!['home','folder'].includes(page))return;
 const dir=current(),n=token,old=new Map(items.map(x=>[x.h.name,x]));refresh51=true;
 try{
 let changed=false;
 for await(const h of dir.values()){
 if(n!==token)return;
 if(stack.length===1&&h.kind==='directory'&&isBin(h.name))continue;
 const x=old.get(h.name);if(!x||x.h.kind!==h.kind){changed=true;break}
 old.delete(h.name);
 if(h.kind==='file'){const f=await h.getFile();if(x.bytes!==f.size||x.time!==f.lastModified){changed=true;break}}
 }
 if(n===token&&['home','folder'].includes(page)&&(changed||old.size)&&!changing&&!ongoing().length&&!document.querySelector('dialog[open]')){await load();toast('Dossier actualisé.')}
 }catch(e){if(n===token&&e.name==='NotAllowedError'&&attached51){detach51();status51='Accès suspendu. Reconnecte le dossier mémorisé.';bar51()}
 else if(n===token&&e.name==='NotFoundError'&&stack.length>1)visit([root])}
 finally{refresh51=false}
}
function csv51(report){
 const cell=v=>{let s=String(v??'').replace(/[\r\n\t]/g,' ');return '"'+(/^[\s]*[=+@-]/.test(s)?"'":'')+s.replaceAll('"','""')+'"'};
 const rows=report?[['État','Chemin','Octets avant','Octets après','Date avant','Date après'],...report.changes.map(x=>[x.kind,x.path,x.before?.size,x.after?.size,x.before?.time?new Date(x.before.time).toISOString():'',x.after?.time?new Date(x.after.time).toISOString():''])]:[['Chemin','Type','Octets','Dernière modification'],...[...saved51.files].map(([path,x])=>[path,x.kind==='file'?'Fichier':'Dossier',x.size,x.time?new Date(x.time).toISOString():''])];
 download('\ufeff'+rows.map(row=>row.map(cell).join(';')).join('\r\n'),report?'Nomade-changements-'+report.at+'.csv':'Nomade-inventaire-'+saved51.checked+'.csv')
}
function history51(){
 if(!saved51)return;
 modal('Relevés · '+saved51.handle.name,'<div id="report51"></div>');
 const box=$('report51'),{files,history,checked}=saved51;
 if(!files){box.textContent='Premier relevé en attente. Vérifie que le dossier est accessible.';return}
 const list=[...files.values()].filter(x=>x.kind==='file');
 box.innerHTML='<section class="summary39"><small>Dernière lecture · '+stamp51(checked)+'</small><h2>'+list.length+' fichiers · '+fmt(list.reduce((n,x)=>n+x.size,0))+'</h2><p>'+(files.size-list.length)+' dossiers · Corbeille Nomade exclue</p></section>';
 box.append(btn('download','Inventaire complet CSV',()=>csv51(null),'primary'));
 const tip=document.createElement('p');tip.textContent='Comparaison locale des noms, tailles et dates. Un renommage apparaît comme un retrait et un ajout. Les 10 derniers relevés avec changements sont conservés, avec 1 000 lignes par relevé.';box.append(tip);
 if(!history.length){const p=document.createElement('p');p.textContent='Aucun changement depuis le premier relevé.';box.append(p)}
 for(const [index,entry] of history.entries()){
 const d=document.createElement('details'),head=document.createElement('summary');d.open=index===0;head.textContent=stamp51(entry.at)+' · '+entry.total+' changement(s)';d.append(head);
 d.append(btn('download','Exporter les changements',()=>csv51(entry)));
 if(entry.total>entry.changes.length){const p=document.createElement('p');p.textContent='Seules les 1 000 premières lignes sont disponibles.';d.append(p)}
 const host=document.createElement('div');host.className='diff51';
 for(const x of entry.changes){const line=document.createElement('div'),tag=document.createElement('strong'),path=document.createElement('span'),size=document.createElement('small');tag.textContent=x.kind;path.textContent=x.path;
 const desc=f=>!f?'—':f.kind==='directory'?'Dossier':fmt(f.size);size.textContent=desc(x.before)+' → '+desc(x.after);line.append(tag,path,size);host.append(line)}
 d.append(host);box.append(d)
 }
}
async function boot51(){
 if(!window.indexedDB){status51='Stockage local indisponible sur ce navigateur.';bar51();return}if(portable)bar51();
 const n=epoch51;
 try{const row=await store51('get');if(!row||n!==epoch51||root||saved51)return;saved51=row;bar51();if(portable)return;if(page==='home')await resume51(false)}
 catch{status51='Stockage local indisponible. Liaison possible pour la session.';bar51()}
}
function tick51(){if(document.hidden||!root)return;poll51();if(Date.now()-last51>=120000)scan51()}
$('reportShortcut51').onclick=()=>{if(saved51)history51();else if(root)remember51();else pick()};
setInterval(tick51,20000);
document.addEventListener('visibilitychange',tick51);

function pick(){if(portable)return phonePick();if(!window.showDirectoryPicker)return modal('Accès aux fichiers indisponible','<p>Enregistrez le fichier HTML sur votre ordinateur, puis ouvrez-le directement avec Chrome ou Edge, en dehors de la fenêtre intégrée à ChatGPT.</p>');if(jobs.some(j=>j.active))return toast('Attendez la fin des transferts.');showDirectoryPicker({id:'nomade',mode:'readwrite'}).then(pick51).catch(fail)}
const current=()=>stack.at(-1),keyOf=a=>JSON.stringify(a.map(h=>h.name));
async function load(){if(!root)return;let t=++token,arr=[],base=[...stack];try{for await(let h of current().values()){if(t!==token)return;if(base.length===1&&h.kind==='directory'&&isBin(h.name))continue;let route=[...base,h];arr.push({h,route,id:keyOf(route),kind:type(h)})}if(t===token){items=arr;chosen.clear();draw();let pending=arr.filter(x=>x.h.kind==='file');let worker=async()=>{while(pending.length&&t===token){let x=pending.pop();try{let f=await x.h.getFile();x.bytes=f.size;x.time=f.lastModified}catch{}}};await Promise.all(Array.from({length:4},worker));if(t===token&&['home','folder'].includes(page))render()}}catch(e){if(t===token)fail(e)}}
function visit(route){stack=route;items=[];go('folder');load()}
function remember(a){recent=[a,...recent.filter(x=>x.id!==a.id)].slice(0,40)}
function add(){if(!root)return pick();modal('Ajouter dans '+current().name,'<p>Votre service cloud peut envoyer ces données sur Internet.</p><div class="row" id="choices"></div>');$('choices').append(btn('file','Fichiers',()=>choose(false),'primary'),btn('folder','Dossier',()=>choose(true)))}
async function choose(dir){$('modal').close();try{const d=current(),a=dir?[await showDirectoryPicker({id:'from'})]:await showOpenFilePicker({multiple:true});enqueue(a,d,false)}catch(e){fail(e)}}
async function get(a){try{let d=await showDirectoryPicker({id:'to',mode:'readwrite'});remember(a);enqueue([a.h],d,true)}catch(e){fail(e)}}

const ongoing=()=>jobs.filter(j=>j.active);
function enqueue(arr,d,down){if(changing||arr.some(h=>isBin(h.name)))return toast("Opération indisponible ou nom réservé à la corbeille.");for(let h of arr)jobs.unshift({h,d,down,active:true,state:'En attente',bytes:0,size:0,count:0,ctl:new AbortController()});pump();clearStats();draw();toast('Transfert ajouté • '+d.name)}
function pump(){for(let j of [...jobs].reverse()){if(running>=parallel)break;if(!j.active||j.start)continue;if(jobs.some(k=>k!==j&&k.active&&k.start&&k.h.name.toLowerCase()===j.h.name.toLowerCase()))continue;running++;j.start=performance.now()||1;run(j)}}
function stop(j){j.ctl.abort();if(!j.start){j.active=false;j.state='Annulé';pump()}draw()}
async function run(j){try{j.state='Préparation';let dir=j.h.kind==='directory';if(dir&&await j.h.resolve(j.d)!==null)throw Error('Destination imbriquée dans la source.');
await copy(j,j.h,j.d);j.state='Copie terminée'}catch(e){j.state=j.ctl.signal.aborted?'Arrêté':e.message;j.error=true}finally{j.active=false;j.end=performance.now();running--;pump();draw();if(!ongoing().length){clearStats();load();toast('Copies terminées • Consultez les transferts pour le détail.')}}}
async function copy(j,h,d){
const signal=j.ctl.signal;signal.throwIfAborted();j.label=h.name;
try{await d.getFileHandle(h.name);throw Error('Déjà présent : '+h.name)}catch(e){if(e.name==='TypeMismatchError')throw Error('Dossier déjà présent : '+h.name);if(e.name!=='NotFoundError')throw e}
if(h.kind==='directory'){let child=await d.getDirectoryHandle(h.name,{create:true});for await(let c of h.values())await copy(j,c,child);return}
let f=await h.getFile();j.size+=f.size;signal.throwIfAborted();let target=await d.getFileHandle(h.name,{create:true}),w=await target.createWritable();j.state='Copie en cours';
let meter=new TransformStream({async transform(chunk,c){while(j.paused&&!signal.aborted)await new Promise(r=>setTimeout(r,150));signal.throwIfAborted();j.bytes+=chunk.byteLength;c.enqueue(chunk)}});
await f.stream().pipeThrough(meter).pipeTo(w,{signal});j.count++}
function renderTransfers(){let a=ongoing();if($('badge'))$('badge').textContent=a.length||'';$('live').replaceChildren();if(a.length&&page!=='swap')$('live').append(btn('swap',a.length+' en cours ou en attente  ·  '+fmt(a.reduce((n,j)=>n+j.bytes,0))+' traités',()=>go('swap'),'active'));
if(page!=='swap'||!$('jobs')||!jobs.length)return;
let host=$('jobs');for(let [n,j] of jobs.entries()){let el=host.children[n];if(!el){el=document.createElement('div');el.className='panel pad';host.append(el)}
let speed=j.bytes/Math.max(.1,((j.end||performance.now())-j.start)/1000);
el.innerHTML='<div class="line"><h3>'+esc(j.h.name)+'</h3><span class="'+(j.error?'err':'mut')+'">'+esc(j.paused&&j.active?'En pause':j.state)+'</span></div><small>'+(j.down?'Récupération':'Ajout')+' → '+esc(j.d.name)+' · '+j.count+' fichier(s) copié(s)</small><progress '+(j.active&&(!j.size||j.h.kind==='directory')?'':'max="'+(j.size||1)+'" value="'+(j.bytes||(!j.error&&!j.active&&j.start?1:0))+'"')+'></progress><div class="line"><small>'+fmt(j.bytes)+(j.h.kind==='file'?' / '+fmt(j.size):'')+(j.bytes?' · '+fmt(speed)+'/s en moyenne':'')+(j.active&&!j.paused&&j.h.kind==='file'&&speed>0&&j.bytes<j.size?' · ≈ '+Math.ceil((j.size-j.bytes)/speed)+' s restantes':'')+'</small></div>';
if(j.error&&second51&&root&&!j.ctl.signal.aborted)el.lastChild.append(btn('swap','Essayer l’autre espace',()=>fallback51(j)));if(j.active&&j.start)el.lastChild.append(btn('clock',j.paused?'Reprendre':'Pause',()=>{j.paused=!j.paused;renderTransfers()},'flat'));if(j.active)el.lastChild.append(btn('swap','Arrêter',()=>stop(j),'flat'));else if(j.error)el.lastChild.append('Les fichiers partiels peuvent rester dans la destination.');}}
function empty(k,t,p){return '<div class="empty"><div class="ico">'+icon(k)+'</div><h3>'+esc(t)+'</h3><p>'+esc(p)+'</p></div>'}
Object.assign(paths,{mail:'M3 4H21V20H3ZM3 5L12 12 21 5'});
const mailLimit=18*1024*1024;
function mailB64(bytes){
 let chunks=[];for(let i=0;i<bytes.length;i+=24576)chunks.push(btoa(String.fromCharCode(...bytes.subarray(i,i+24576))));
 return chunks.join('')
}
const encodedText=t=>mailB64(new TextEncoder().encode(t));
function mailSubject(t){
 let part='',lines=[];for(let c of t){if(new TextEncoder().encode(part+c).length>39){lines.push(part);part=''}part+=c}
 if(part)lines.push(part);return lines.map(x=>'=?UTF-8?B?'+encodedText(x)+'?=').join('\r\n ')
}
function validAddr(t){return t.length<=254&&/^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,63}$/i.test(t)}
function checkMail(m){
 if(!validAddr(m.to))throw Error('Indiquez une seule adresse e-mail valide.');
 if(!m.subject.trim()||/[\r\n]/.test(m.subject))throw Error('Ajoutez un objet valide.');
 if(!m.files.length)throw Error('Ajoutez au moins un fichier.');
 if(m.files.length>30||m.files.reduce((n,f)=>n+f.size,0)>mailLimit)throw Error('Limite de 30 fichiers et 18 Mo par message. Retirez des fichiers ou partagez un lien depuis votre cloud.');
}
async function buildMail(m,draft){
 checkMail(m);const boundary='nomade_'+crypto.randomUUID(),fold=s=>s.match(/.{1,76}/g)?.join('\r\n')||'';
 let parts=['To: '+m.to,'Subject: '+mailSubject(m.subject),'Date: '+new Date().toUTCString(),'MIME-Version: 1.0'];
 if(draft)parts.push('X-Unsent: 1');
 parts.push('Content-Type: multipart/mixed; boundary="'+boundary+'"','','--'+boundary,'Content-Type: text/plain; charset=UTF-8','Content-Transfer-Encoding: base64','',fold(encodedText(m.body)));
 for(const f of m.files){
 let name=f.name.replace(/[\x00-\x1f\x7f\\/]/g,'_'),safe=name.replace(/[^a-z0-9._ -]/gi,'_'),encoded=encodeURIComponent(name).replace(/['()*]/g,c=>'%'+c.charCodeAt(0).toString(16));
 let mime=/^[a-z0-9.+-]+\/[a-z0-9.+-]+$/i.test(f.type)?f.type:'application/octet-stream';
 parts.push('--'+boundary,'Content-Type: '+mime,'Content-Transfer-Encoding: base64',"Content-Disposition: attachment;\r\n filename*=UTF-8''"+encoded+';\r\n filename="'+safe+'"','',fold(mailB64(new Uint8Array(await f.arrayBuffer()))))
 }
 parts.push('--'+boundary+'--','');return parts.join('\r\n')
}
function gmailConnect(id,youtube=false){
 return new Promise((resolve,reject)=>{
 const start=()=>{try{window.google.accounts.oauth2.initTokenClient({client_id:id,scope:youtube?'https://www.googleapis.com/auth/youtube.upload':'https://www.googleapis.com/auth/gmail.send',include_granted_scopes:false,prompt:'select_account',callback:r=>r.access_token?resolve(r.access_token):reject(Error('Autorisation Google non accordée.')),error_callback:()=>reject(Error('Connexion Google annulée ou fenêtre bloquée.'))}).requestAccessToken()}catch(e){reject(Error('Connexion Google indisponible.'))}};
 if(window.google?.accounts?.oauth2)return start();
 const lib=document.createElement('script');lib.src='https://accounts.google.com/gsi/client';lib.onload=start;lib.onerror=()=>reject(Error('Impossible de charger la connexion Google.'));document.head.append(lib)
 })
}
async function gmailSend(token,raw){
 const content=encodedText(raw).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
 let res;try{res=await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({raw:content}),redirect:'error',credentials:'omit'})}catch{throw Error('Envoi non confirmé. Vérifiez vos messages envoyés avant de réessayer.')}
 if(!res.ok)throw Error('Envoi refusé par Gmail ('+res.status+'). Vérifiez les autorisations et les pièces jointes.');
 const result=await res.json();if(!result.id)throw Error('Vérifiez votre dossier Envoyés avant de réessayer.');return result.id
}
function mailForm(initial=[],gmail=false){
 let files=initial.slice(),busy=false;
 let d=document.createElement('dialog');d.className='mailDialog';
 d.innerHTML='<form><div class="line"><h2>Envoyer par e-mail</h2><button class="flat exit" type="button" aria-label="Fermer">✕</button></div><label>Destinataire<input name="recipient" required type="email" placeholder="adresse@exemple.fr" maxlength="254"></label><label>Objet<input name="subject" required maxlength="160" placeholder="Objet du message"></label><label>Message<textarea name="message" rows="3" maxlength="12000" placeholder="Votre message…"></textarea></label><div class="line"><strong>Pièces jointes</strong><button class="pick" type="button">+ Ajouter</button><input type="file" multiple hidden></div><div class="attachments"></div><small class="weight"></small><div class="mailStatus" role="status"></div><div class="row"><button type="button" class="draft primary">Créer le brouillon .eml</button><button type="button" class="system">Partager les fichiers</button></div><small>Ouvrez le fichier .eml dans une messagerie compatible pour finaliser l’envoi. Le partage système transmet les fichiers seuls.</small><details><summary>Envoyer directement avec Gmail</summary><p class="config"></p><label>Identifiant client OAuth Web<input name="client" autocomplete="off" placeholder="…apps.googleusercontent.com"></label><button class="send primary" type="button">Autoriser Gmail et envoyer</button></details></form>';
 const el=q=>d.querySelector(q),form=el('form'),status=el('.mailStatus'),picker=el('[type=file]'),dest=el('[name=recipient]'),subject=el('[name=subject]'),client=el('[name=client]');
 form.onsubmit=e=>e.preventDefault();subject.value=files.length===1?files[0].name.slice(0,160):'Envoi de fichiers';
 let online=location.protocol==='https:';
 el('.config').textContent=online?'Configuration requise : API Gmail activée et identifiant OAuth Web dont l’origine autorisée est '+location.origin+'. Utilisez seulement votre identifiant client public. Ne saisissez aucun mot de passe ni secret.':'L’envoi direct nécessite le site HTTPS avec un identifiant OAuth Google configuré. Le brouillon fonctionne ici hors ligne.';
 if(!online){el('.send').hidden=true;client.parentNode.hidden=true}
 function show(){let a=el('.attachments');a.replaceChildren();let total=0;files.forEach((f,i)=>{total+=f.size;let r=document.createElement('div');r.className='line';let n=document.createElement('span');n.className='clip';n.textContent=f.name+' · '+fmt(f.size);let rem=btn('trash','Retirer',()=>{files.splice(i,1);show()},'flat danger');rem.type='button';r.append(n,rem);a.append(r)});el('.weight').textContent=files.length+' / 30 fichiers · '+fmt(total)+' / 18 Mo';el('.system').hidden=!files.length||!navigator.share||!navigator.canShare?.({files});status.textContent=''}
 el('.pick').onclick=()=>picker.click();picker.onchange=()=>{files.push(...picker.files);picker.value='';show()};
 el('.system').onclick=async()=>{try{await navigator.share({files})}catch(e){if(e.name!=='AbortError')status.textContent='Partage système indisponible.'}};
 function lock(on){busy=on;for(let c of form.elements)c.disabled=on}
 async function act(send){
 if(busy||!form.reportValidity())return;
 const m={to:dest.value.trim(),subject:subject.value.trim(),body:el('textarea').value,files:files.slice()};
 try{checkMail(m);let id=client.value.trim();if(send&&(!online||!/^\d+-[a-z0-9-]+\.apps\.googleusercontent\.com$/i.test(id)))throw Error('Configurez votre identifiant OAuth Web pour activer Gmail.');
 if(send&&!confirm('Envoyer maintenant à '+m.to+' ?\nObjet : '+m.subject+'\nPièces jointes :\n'+m.files.map(f=>f.name).join('\n')+'\n\nAprès autorisation, le message sera envoyé avec le compte Google choisi.'))return;
 lock(true);status.textContent=send?'Autorisation Gmail…':'Préparation du brouillon…';
 let token=send?await gmailConnect(id):null;let raw=await buildMail(m,!send);
 if(send){status.textContent='Envoi en cours…';await gmailSend(token,raw);status.textContent='Envoi confirmé par Gmail à '+m.to+'.';el('.send').hidden=true}
 else{let a=document.createElement('a'),url=URL.createObjectURL(new Blob([raw],{type:'message/rfc822'}));a.href=url;a.download='Nomade-brouillon.eml';a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);status.textContent='Brouillon préparé avec les pièces jointes. Aucun e-mail envoyé.'}
 }catch(e){status.textContent=e.message||String(e)}finally{lock(false)}}
 el('.draft').onclick=()=>act(false);el('.send').onclick=()=>act(true);el('.exit').onclick=()=>d.close();d.oncancel=e=>{if(busy)e.preventDefault()};d.onclose=()=>d.remove();document.body.append(d);show();if(gmail){el('details').open=true;el('h2').textContent='Gmail · '+files.length+' pièce(s) jointe(s)'}d.showModal();dest.focus()
}
async function emailSelection(a){try{let files=await Promise.all(a.map(x=>x.h.getFile()));mailForm(files)}catch(e){fail(e)}}

$('compose').innerHTML=icon('mail')+'E-mail';$('compose').onclick=()=>mailForm();
$('quickShare').innerHTML=icon('share')+'Partager';
$('quickShare').onclick=()=>{
 const pick=document.createElement('input');pick.type='file';pick.multiple=true;
 pick.onchange=()=>{if(pick.files.length)shareGroup(Array.from(pick.files,f=>({h:{kind:'file',name:f.name,getFile:async()=>f}})))};
 pick.click()
};
let saved50=[];
function filter50(x,q){
 const size=x.bytes??x.size,when=x.time,words=[];
 for(const raw of q.toLowerCase().trim().split(/\s+/)){
 const m=raw.match(/^(min|max|jours):(\d+(?:[.,]\d+)?)$/);
 if(m){let val=Number(m[2].replace(',','.'));if(m[1]==='jours'){if(when==null||when<Date.now()-val*86400000)return false}
 else if(size==null||(m[1]==='min'?size<val*1048576:size>val*1048576))return false}
 else if(raw==='vide:oui'){if(size!==0)return false}
 else if(raw.startsWith('type:')){if(raw.slice(5)!==x.kind)return false}
 else words.push(raw)
 }
 return matchName(x.h.name,words.join(' '))
}
function filters50(){
 const q=$('q'),source=q.value;
 modal('Filtrer les fichiers','<form id="filters50" class="form50"><label class="wide50">Nom ou recherche<input id="name50" placeholder="Ex. vacances -copie"></label><label>Catégorie<select id="kind50"><option value="">Toutes</option><option value="image">Images</option><option value="video">Vidéos</option><option value="music">Audio</option><option value="file">Documents</option><option value="folder">Dossiers</option><option value="other">Autres</option></select></label><label>Extensions<input id="ext50" placeholder="jpg,png"></label><label>Minimum (Mo)<input type="number" step="any" min="0" id="min50"></label><label>Maximum (Mo)<input type="number" step="any" min="0" id="max50"></label><label>Modifiés depuis (jours)<input type="number" min="1" id="jours50" placeholder="7"></label><label><input id="zero50" type="checkbox"> Fichiers vides</label><div id="presets50" class="row wide50"></div><small class="wide50">Les recherches enregistrées restent dans cet onglet jusqu’au rechargement.</small><div class="row wide50"><button class="primary">Appliquer</button><button type="button" id="save50">Mémoriser</button><button type="button" id="reset50">Effacer</button></div><div id="error50" class="wide50" role="status"></div></form>');
 const fields={ext:'ext50',type:'kind50',min:'min50',max:'max50',jours:'jours50'};
 const fill=value=>{let words=[];for(let id of Object.values(fields))$(id).value='';$('zero50').checked=false;
 for(let t of value.split(/\s+/)){let [k,v]=t.split(':');if(Object.hasOwn(fields,k)&&v)$(fields[k]).value=v.replace(k==='ext'?/ /g:/,/,'.');else if(t==='vide:oui')$('zero50').checked=true;else words.push(t)}$('name50').value=words.join(' ')};
 fill(source);
 const apply=t=>{q.value=t;$('modal').close();q.oninput();q.focus()};
 const read=()=>{let terms=[$('name50').value.trim()];for(let [k,id] of Object.entries(fields)){let v=$(id).value.trim();if(k==='ext')v=v.replace(/[.\s]/g,'');if(v)terms.push(k+':'+v)}if($('zero50').checked)terms.push('vide:oui');return terms.join(' ').trim()};
 const presets=()=>{let host=$('presets50');host.replaceChildren();
 for(const [label,v] of [['7 jours','jours:7'],['Plus de 100 Mo','min:100'],['PDF','ext:pdf'],...saved50.map(s=>[s,s])]){
 let b=btn('search',label,()=>fill(v),'flat');b.type='button';host.append(b)}
 if(saved50.length){let clear=btn('trash','Oublier les recherches',()=>{saved50=[];presets()},'flat');clear.type='button';host.append(clear)}};
 presets();$('save50').onclick=()=>{const v=read();if(v){saved50=[v,...saved50.filter(x=>x!==v)].slice(0,6);presets()}};
 $('reset50').onclick=()=>apply('');$('filters50').onsubmit=e=>{e.preventDefault();if($('max50').value&&+$('min50').value>+$('max50').value){$('error50').textContent='Le maximum doit être au moins égal au minimum.';return}apply(read())}
}
async function clip50(text,b){
 try{await navigator.clipboard.writeText(text);b.textContent='Copié ✓'}catch{b.textContent='Copie indisponible'}
}
function extraPreview50(f,p){
 const bar=$('details'),img=p.querySelector('img'),media=p.querySelector('video,audio'),pre=p.querySelector('pre');
 function add(k,t,fn){const b=btn(k,t,()=>fn(b),'flat');bar.append(b);return b}
 add('file','Copier le nom',b=>clip50(f.name,b));
 if(img){
 let angle=0,zoom=1;const update=()=>{img.style.transform='rotate('+angle+'deg) scale('+zoom+')';img.style.transformOrigin='center';p.style.overflow='auto';p.style.padding=Math.round(Math.max(img.clientWidth,img.clientHeight)*(zoom-1)/2+12)+'px'};
 add('image','Zoom +',()=>{zoom=Math.min(3,zoom+.5);update()});add('image','Zoom −',()=>{zoom=Math.max(.5,zoom-.5);update()});
 add('refresh','Pivoter',()=>{angle=(angle+90)%360;update()});add('image','Réinitialiser',()=>{angle=0;zoom=1;update()});
 const label=document.createElement('small');bar.prepend(label);const dimensions=()=>label.textContent=img.naturalWidth+' × '+img.naturalHeight+' px';if(img.naturalWidth)dimensions();else img.addEventListener('load',dimensions)
 }
 if(media){let speed=document.createElement('select');speed.setAttribute('aria-label','Vitesse de lecture');for(let v of [.5,.75,1,1.25,1.5,2])speed.add(new Option(v+' ×',v,false,v===1));speed.onchange=()=>media.playbackRate=Number(speed.value);bar.append(speed);
 add('clock','− 10 s',()=>media.currentTime=Math.max(0,media.currentTime-10));add('clock','+ 10 s',()=>media.currentTime=Math.min(media.duration||0,media.currentTime+10));
 if(media.tagName==='VIDEO'&&document.pictureInPictureEnabled)add('video','Mini-lecteur',async b=>{try{if(document.pictureInPictureElement===media)await document.exitPictureInPicture();else await media.requestPictureInPicture()}catch{b.textContent='Lecteur indisponible'}})
 }
 if(pre){let original=pre.textContent,source=original;
 const query=document.createElement('input'),label=document.createElement('small');query.type='search';query.placeholder='Rechercher dans l’aperçu';query.setAttribute('aria-label',query.placeholder);query.className='field50';bar.append(query,label);
 query.oninput=()=>{const key=query.value;pre.replaceChildren();let n=0,pos=0;
 if(key){const re=new RegExp(key.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'gi');for(const m of source.matchAll(re)){if(n++>=300)break;const tag=document.createElement('mark');tag.textContent=m[0];pre.append(source.slice(pos,m.index),tag);pos=m.index+m[0].length}}
 pre.append(source.slice(pos));label.textContent=key?(n>300?'300+':n)+' résultat(s)':source.length+' caractères · '+source.split('\n').length+' lignes';pre.querySelector('mark')?.scrollIntoView({block:'nearest'})};query.oninput();
 add('file','Copier l’aperçu',b=>clip50(source,b));add('list','Retour à la ligne',()=>pre.style.whiteSpace=pre.style.whiteSpace==='pre-wrap'?'pre':'pre-wrap');
 if(/\.json$/i.test(f.name)&&f.size<=32000)add('file','Formater le JSON',b=>{try{source=source===original?JSON.stringify(JSON.parse(original),null,2):original;query.oninput();b.textContent=source===original?'Formater le JSON':'Texte original'}catch{b.textContent='JSON invalide'}})
 }
}
function packs50(files){
 const groups=[],big=[];let current=[],size=0;
 for(const f of files){if(f.size>mailLimit){big.push(f);continue}
 if(current.length===30||size+f.size>mailLimit){groups.push(current);current=[];size=0}current.push(f);size+=f.size}
 if(current.length)groups.push(current);return {groups,big}
}
function tools50(files,rebuild,undo){
 const actions=$('packActions50');
 const action=(k,t,fn)=>actions.append(btn(k,t,fn,'flat'));
 if(undo)action('refresh','Annuler la modification',()=>shareGroup(fromFiles(undo)));
 if(files.length>1){action('list','Trier par nom',()=>rebuild([...files].sort((a,b)=>a.name.localeCompare(b.name,'fr',{numeric:true}))));
 action('stats','Plus lourds en premier',()=>rebuild([...files].sort((a,b)=>b.size-a.size)))}
 let names=btn('file','Copier la liste',()=>clip50(files.map(f=>f.name+' · '+fmt(f.size)).join('\n'),names),'flat');actions.append(names);
 const total=files.reduce((n,f)=>n+f.size,0),rate=$('rate50'),eta=$('eta50');
 if(rate51?.up)rate.value=rate51.up.toFixed(3);rate.oninput=()=>{let seconds=total*8/(Number(rate.value)*1000000);eta.textContent=rate.value>0?'Durée théorique · '+(seconds<60?Math.ceil(seconds)+' s':seconds<3600?Math.ceil(seconds/60)+' min':(seconds/3600).toFixed(1)+' h'):'Indique un débit positif'};rate.oninput();
 const {groups,big}=packs50(files);
 if(groups.length>1||big.length){const host=$('packs50');host.hidden=false;host.innerHTML='<strong>Préparer les e-mails séparément</strong><p>Chaque bouton ouvre un message avec ses pièces jointes. Aucun envoi automatique.</p>';
 if(big.length){const p=document.createElement('p');p.className='danger';p.textContent='Hors limite, exclus des messages · '+big.map(f=>f.name).join(', ');host.append(p)}
 for(let [i,group] of groups.entries()){host.append(btn('mail','Message '+(i+1)+' · '+group.length+' fichier(s) · '+fmt(group.reduce((n,f)=>n+f.size,0)),()=>{$('modal').close();mailForm(group,true)}))}
 }
}

$('filter50').onclick=filters50;
let lastPack=[];
function keepPack(files){lastPack=files.slice();$('resume41').hidden=false}
function fromFiles(files){return files.map(f=>({h:{name:f.name,kind:'file',getFile:async()=>f}}))}
$('resume41').onclick=()=>shareGroup(fromFiles(lastPack));
function display41(k,on){document.body.classList.toggle(k,on);try{localStorage[k]=on?'1':'0'}catch{}}
for(const k of ['dense41','contrast41'])try{display41(k,localStorage[k]==='1')}catch{}
function command41(){
 modal('Actions rapides','<input id="find41" type="search" placeholder="Chercher une action…" aria-label="Chercher une action"><div id="commands41"></div><small>Alt + J ouvre les actions dans Nomade. Colle des fichiers avec Ctrl + V hors des champs de texte pour préparer un partage.</small>');
 const commands=[['Partager des fichiers',()=>$('quickShare').click()],['Écrire un e-mail',()=>mailForm()],['Changer de thème',()=>$('night').click()]];
 if(lastPack.length)commands.push(['Reprendre le dernier partage',()=>$('resume41').click()],['Oublier la dernière sélection',()=>{lastPack=[];$('resume41').hidden=true;toast('Sélection oubliée. Originaux conservés.')}]);
 for(const [k,t] of [['dense41','Affichage compact'],['contrast41','Contraste renforcé']]){const on=document.body.classList.contains(k);commands.push([(on?'Désactiver':'Activer')+' · '+t,()=>display41(k,!on)])}
 commands.push(['Mes deux espaces',spaces51],['Tâches programmées',tasks51],['Mesurer la connexion',net51]);if(!$('filter50').hidden)commands.push(['Filtrer les fichiers',filters50]);if(!portable)for(const [k,t] of Object.entries(pages))commands.push([t,()=>go(k)]);
 const input=$('find41'),host=$('commands41');
 input.oninput=()=>{host.replaceChildren();for(const [name,fn] of commands)if(matchName(name,input.value))host.append(btn('list',name,()=>{$('modal').close();fn()},'flat'));if(!host.childElementCount)host.textContent='Aucune action trouvée.'};
 input.oninput();input.focus()
}
$('commandsBtn').onclick=command41;
document.addEventListener('keydown',e=>{if(e.altKey&&e.key.toLowerCase()==='j'&&!document.querySelector('dialog[open]')){e.preventDefault();command41()}});
document.addEventListener('paste',e=>{
 if(e.target.closest?.('input,textarea,[contenteditable],dialog')||document.querySelector('dialog[open]'))return;
 const fs=Array.from(e.clipboardData?.files||[]);if(fs.length){e.preventDefault();shareGroup(fromFiles(fs))}
});
async function youtubeUpload(file,title,token,signal){
 const mime=/^video\/[a-z0-9.+-]+$/i.test(file.type)?file.type:'application/octet-stream';
 const auth='Bearer '+token;
 const first=await fetch('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status',{method:'POST',signal,credentials:'omit',redirect:'error',headers:{Authorization:auth,'Content-Type':'application/json; charset=UTF-8','X-Upload-Content-Length':String(file.size),'X-Upload-Content-Type':mime},body:JSON.stringify({snippet:{title},status:{privacyStatus:'private'}})});
 const url=first.headers.get('Location');
 if(!first.ok||!url||!/^https:\/\/(?:[a-z0-9-]+\.)*googleapis\.com\//i.test(url))throw Error('Session YouTube indisponible ('+first.status+'). Vérifie la chaîne et les droits du projet Google.');
 const res=await fetch(url,{method:'PUT',body:file,signal,credentials:'omit',redirect:'error',headers:{Authorization:auth,'Content-Type':mime}});
 if(!res.ok)throw Error('Envoi non confirmé ('+res.status+'). Vérifie YouTube Studio avant de réessayer.');
 const result=await res.json();if(!result.id)throw Error('Vérifie YouTube Studio avant de réessayer.');return result.id
}
function youtube41(files){
 const file=files[0];
 modal('YouTube · Vidéo privée','<div class="yt41"><strong>'+esc(file.name)+' · '+fmt(file.size)+'</strong><label>Titre<input id="ytTitle" maxlength="100"></label><label>Identifiant client OAuth Web Google<input id="ytClient" placeholder="…apps.googleusercontent.com" autocomplete="off"></label><small>Active YouTube Data API v3 et autorise cette origine dans ton projet Google — '+esc(location.origin)+'. Aucun secret client ici.</small><button class="primary" id="ytSend">Autoriser et envoyer en privé</button><div role="status" id="ytStatus"></div><a href="https://www.youtube.com/upload" target="_blank" rel="noopener noreferrer">Importer manuellement sur YouTube ↗</a></div>');
 $('ytTitle').value=file.name.replace(/\.[^.]+$/,'').slice(0,100);
 const b=$('ytSend'),status=$('ytStatus'),controller=new AbortController();
 $('modal').addEventListener('close',()=>{if(!$('modal').open)controller.abort()},{once:true});
 b.onclick=async()=>{
 const title=$('ytTitle').value.trim(),id=$('ytClient').value.trim();
 if(!title||/[<>]/.test(title)||!file.size){status.textContent='Choisis une vidéo non vide et un titre valide.';return}
 if(location.protocol!=='https:'||!/^\d+-[a-z0-9-]+\.apps\.googleusercontent\.com$/i.test(id)){status.textContent='Utilise le site HTTPS et un identifiant OAuth Web valide.';return}
 if(!confirm('Envoyer « '+file.name+' » en privé sur la chaîne Google choisie avec le titre « '+title+' » ?'))return;
 b.disabled=true;status.textContent='Autorisation Google…';
 try{const t=await gmailConnect(id,true);if(!status.isConnected||!$('modal').open||controller.signal.aborted)return;
 status.textContent='Envoi en cours… Garde cette fenêtre ouverte.';await youtubeUpload(file,title,t,controller.signal);status.textContent='Vidéo reçue par YouTube. Retrouve-la dans YouTube Studio.';b.hidden=true}
 catch(e){status.textContent=e.name==='TypeError'?'Connexion interrompue. Vérifie YouTube Studio avant de réessayer.':e.message}finally{b.disabled=false}
 }
}

const modes40=['auto','phone','pc'];
function layout40(mode){
 if(!modes40.includes(mode))mode='auto';
 for(const key of modes40){
 const on=mode===key;
 document.body.classList.toggle('view-'+key,on);
 $('view-'+key).setAttribute('aria-pressed',String(on))
 }
 $('rail').classList.remove('expanded');$('menuToggle').setAttribute('aria-expanded','false');
 try{localStorage.nomadeLayout=mode}catch{}
}
for(const key of modes40)$('view-'+key).onclick=()=>layout40(key);
try{layout40(localStorage.nomadeLayout)}catch{layout40('auto')}

const portable=typeof window.showDirectoryPicker!=='function';
let pocket=[],marked=new Set();
$('menuToggle').onclick=()=>{let on=$('rail').classList.toggle('expanded');$('menuToggle').setAttribute('aria-expanded',String(on))};
function phonePick(){
 const input=document.createElement('input');input.type='file';input.multiple=true;
 input.onchange=()=>{if(!input.files.length)return;for(const f of input.files){const h={name:f.name,kind:'file',getFile:async()=>f};const x={h,kind:type(h),mobile:true,size:f.size,time:f.lastModified,parts:[f.name],route:[h]};pocket.push(x);marked.add(x)}go(portable?'home':'selection')};input.click()
}
function phoneView(){
 $('title').textContent=portable?'Mes fichiers':'Ma sélection';$('q').placeholder='Recherche · ext:pdf -copie';$('q').disabled=false;
 $('view').innerHTML=(!pocket.length?'<section class="banner"><div><div class="over">NOMADE 5.1.1</div><h2>Partager depuis cet appareil</h2><p>Choisissez vos photos, vidéos ou documents pour les consulter et les envoyer.</p><button class="primary" id="phonePick">＋ Choisir des fichiers</button></div></section>':'<button class="primary" id="phonePick">＋ Ajouter des fichiers</button>')+'<p class="phoneHint">La sélection reste disponible jusqu’au rechargement. Retirer un fichier conserve l’original.'+(portable?' Pour gérer des dossiers, ouvrez ce site dans Chrome ou Edge sur PC.':'')+'</p><div id="phoneBulk" class="row"></div><div id="phoneList"></div>';
 $('phonePick').onclick=phonePick;if(typeof window.showDirectoryPicker==='function')$('actions').append(btn('folder','Mode dossiers',()=>{go(root?'folder':'home')}));phoneRows()
}
function matchName(name,query){
 const clean=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),n=clean(name);
 return clean(query).split(/\s+/).every(t=>t.startsWith('ext:')?t.slice(4).split(',').some(e=>n.endsWith('.'+e)):t.startsWith('-')&&t.length>1?!n.includes(t.slice(1)):n.includes(t))
}
function inventoryCSV(files){
 const cell=v=>{let s=String(v).replace(/[\r\n\t]/g,' ');return '"'+(/^[\s]*[=+@-]/.test(s)?"'":'')+s.replaceAll('"','""')+'"'};
 return '\ufeffNom;Octets;Type;Modification UTC\r\n'+files.map(f=>[f.name,f.size,f.type||'Inconnu',new Date(f.lastModified).toISOString()].map(cell).join(';')).join('\r\n')
}
async function sameData(a,b,active){
 if(a.size!==b.size)return false;
 for(let i=0;i<a.size;i+=1048576){
 if(!active())throw Error('Analyse arrêtée');
 const [x,y]=await Promise.all([a,b].map(async f=>new Uint8Array(await f.slice(i,i+1048576).arrayBuffer())));
 if(x.length!==y.length||!x.every((v,k)=>v===y[k]))return false
 }return true
}
async function duplicates(files,active,progress){
 const sizes=new Map(),groups=[];
 for(const f of files){if(!sizes.has(f.size))sizes.set(f.size,[]);sizes.get(f.size).push(f)}
 for(const batch of sizes.values()){if(batch.length<2)continue;
 const sets=[];for(const f of batch){if(!active())throw Error('Analyse arrêtée');progress(f);
 let found=false;for(const group of sets){if(await sameData(group[0],f,active)){group.push(f);found=true;break}}
 if(!found)sets.push([f])}
 for(const g of sets)if(g.length>1)groups.push(g)
 }return groups
}
async function reviewFiles(rows){
 modal('Bilan de la sélection','<div id="reviewBox" aria-live="polite">Lecture des propriétés…</div>');
 const box=$('reviewBox'),active=()=>box.isConnected&&$('modal').open;
 try{
 const files=[];for(const x of rows){if(!active())return;files.push(await x.h.getFile())}
 if(!active())return;
 files.sort((a,b)=>b.size-a.size);let sum=files.reduce((s,f)=>s+f.size,0);
 box.innerHTML='<section class="summary39"><small>'+files.length+' fichier(s) sélectionné(s)</small><h2>'+esc(fmt(sum))+'</h2><p>'+(sum>18*1024*1024||files.length>30?'Limite e-mail de Nomade dépassée. Réduisez la sélection.':'Sélection compatible avec la limite de taille de Nomade.')+'</p></section><h3>Les plus volumineux</h3>';
 for(const f of files.slice(0,5)){let r=document.createElement('div');r.className='metric39';r.innerHTML='<span>'+esc(f.name)+'</span><strong>'+esc(fmt(f.size))+'</strong><progress max="'+(sum||1)+'" value="'+f.size+'"></progress>';box.append(r)}
 const actions=document.createElement('div'),out=document.createElement('div');actions.className='row';box.append(actions,out);
 const scanBtn=btn('search','Trouver les doublons',async()=>{
 scanBtn.disabled=true;let stop=false;const cancel=btn('trash','Arrêter',()=>{stop=true});actions.append(cancel);
 try{const sets=await duplicates(files,()=>active()&&!stop,f=>out.textContent='Comparaison locale de '+f.name);if(!active())return;
 out.textContent=sets.length?sets.length+' groupe(s) identique(s) · '+fmt(sets.reduce((n,g)=>n+g[0].size*(g.length-1),0))+' de copies supplémentaires. Aucun fichier supprimé.':'Aucun doublon dans la sélection.';
 for(const g of sets){const p=document.createElement('p');p.textContent=fmt(g[0].size)+' par fichier · '+g.map(f=>f.name).join(' • ');out.append(p)}
 }catch(e){out.textContent=e.message}finally{cancel.remove();scanBtn.disabled=false}
 },'primary');
 scanBtn.disabled=files.length<2;
 actions.append(scanBtn,btn('download','Exporter en CSV',()=>{const a=document.createElement('a'),url=URL.createObjectURL(new Blob([inventoryCSV(files)],{type:'text/csv;charset=utf-8'}));a.href=url;a.download='Nomade-inventaire.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),60000)}));
 out.textContent='Comparaison octet par octet sur cet appareil. Aucun envoi en ligne.'
 }catch(e){box.textContent='Lecture impossible. Vérifiez l’accès aux fichiers et recommencez.'}
}

function phoneRows(){
 const list=$('phoneList'),bar=$('phoneBulk'),q=$('q').value.trim().toLowerCase(),rows=pocket.filter(x=>filter50(x,q));
 list.replaceChildren();bar.replaceChildren();
 if(!pocket.length)return;
 let selected=[...marked],all=rows.length&&rows.every(x=>marked.has(x));
 const total=document.createElement('strong');total.textContent=selected.length+' sélectionné(s) · '+fmt(selected.reduce((n,x)=>n+x.size,0));bar.append(total);
 if(rows.length)bar.append(btn('list','Inverser',()=>{for(const x of rows)marked.has(x)?marked.delete(x):marked.add(x);phoneRows()}));if(rows.length)bar.append(btn('file',all?'Désélectionner':'Tout sélectionner',()=>{for(const x of rows)all?marked.delete(x):marked.add(x);phoneRows()}));
 if(selected.length)bar.append(btn('stats','Bilan et doublons',()=>reviewFiles(selected)),btn('share','Partager',()=>shareGroup(selected),'primary'),btn('mail','E-mail',()=>emailSelection(selected)));
 if(!rows.length)list.textContent='Aucun résultat';
 for(const x of rows){const row=document.createElement('article'),check=document.createElement('input');check.type='checkbox';check.checked=marked.has(x);check.setAttribute('aria-label','Sélectionner '+x.h.name);check.onchange=()=>{check.checked?marked.add(x):marked.delete(x);phoneRows()};
 const open=btn(types[x.kind]?x.kind:'file',x.h.name,()=>info(x),'flat phoneName');const size=document.createElement('small');size.textContent=fmt(x.size);open.append(size);
 row.append(check,open,btn('trash','Retirer',()=>{marked.delete(x);pocket=pocket.filter(y=>y!==x);draw()},'flat danger'));list.append(row)}
}

function draw(){
updateSpaces51();
$('filter50').hidden=!portable&&!['home','folder','selection','star','clock'].includes(page);
$('q').title='Combinez des mots, ext:jpg,png et -copie pour exclure un terme.';
$("rail").classList.remove("expanded");$("menuToggle").setAttribute("aria-expanded","false");
$('nav').replaceChildren();if(!portable&&pocket.length)$('nav').append(btn('file','Sélection ('+pocket.length+')',()=>go('selection'),page==='selection'?'active':''));for(let [k,t] of Object.entries(pages)){if(k==='settings'||(portable&&k!=='home'))continue;let b=btn(k,t,()=>go(k),page===k?'active':'');if(k==='swap')b.innerHTML+='<span id="badge"></span>';$('nav').append(b)}
$('settings').hidden=portable;$('menuToggle').hidden=portable;$('settings').className=page==='settings'?'active':'';$('title').textContent=pages[page];$('account').innerHTML='<small>Dossier lié</small><br><strong>'+esc(root?root.name:'Aucun dossier')+'</strong><br>';$('account').append(btn('folder',root?'Changer':'Choisir',pick,'flat'));
let v=$('view'),a=$('actions');v.replaceChildren();a.replaceChildren();$('q').disabled=['settings','swap','tools','stats','trash'].includes(page);$('q').placeholder=page==='star'?'Chercher dans les favoris…':page==='clock'?'Chercher dans les récents…':'Rechercher… ex. vacances ext:jpg,png -copie';
renderTransfers();
if(portable||page==='selection')return phoneView();
if(page==='trash'){binPage(v,a);return}if(page==='stats'){analysisPage(v,a);return}if(page==='tools'){tools(v);return}if(page==='swap'){a.append(btn('download','Rapport',exportJobs));a.append(btn('refresh','Masquer les terminés',()=>{jobs=ongoing();draw()}));v.innerHTML='<p>Débit moyen de la copie locale. Vérifiez l’envoi Internet dans votre service cloud.</p><div id="jobs"></div>';if(!jobs.length)$('jobs').innerHTML='<div class="panel">'+empty('swap','Aucun transfert','Les copies de cette session apparaîtront ici.')+'</div>';renderTransfers();return}
if(page==='settings'){v.innerHTML='<div class="panel pad"><h2>Dossier synchronisé</h2><p>'+esc(root?root.name:'Aucun dossier lié')+'</p><div id="manage" class="row"></div></div><div class="panel pad"><h2>Copies simultanées</h2><p>Plusieurs fichiers indépendants peuvent être copiés en parallèle. Un dossier compte comme une seule tâche. Testez selon votre disque et votre connexion.</p><select aria-label="Copies simultanées" id="lanes"><option value="1">1 · Économie</option><option value="2">2 · Équilibré</option><option value="4">4 · Intensif</option></select></div><div class="panel pad"><h2>Vie privée</h2><p>Les favoris et les récents sont temporaires. Le dossier mémorisé et ses relevés restent dans ce profil de navigateur jusqu’à leur oubli ou à la suppression des données du site. La liste se rafraîchit toutes les 20 secondes et les sous-dossiers sont comparés toutes les 2 minutes tant que la page est visible. Aucun transfert entre appareils par Nomade. Le thème, la vue et le nombre de copies sont mémorisés localement. Les fichiers et dossiers restent dans les emplacements choisis.</p><button id="guide">Guide de connexion</button></div>';$('manage').append(btn('folder','Lier un dossier',pick,'primary'));if(root)$('manage').append(btn('refresh',attached51?'Oublier ce dossier':'Délier',()=>attached51?forget51():detach51()));$('lanes').value=parallel;$('lanes').onchange=e=>{parallel=+e.target.value;save();pump()};$('guide').onclick=help;return}
if(!root&&['home','folder'].includes(page)){v.append($('hero').content.cloneNode(true));$('connect').onclick=pick;$('connect').parentNode.append(btn('file','Choisir des fichiers',phonePick))}else if(root){a.append(btn('refresh','Actualiser',()=>{clearStats();load()}),btn('upload','Ajouter',add,'primary'));if(page==='folder')a.append(btn('folder','Nouveau dossier',mkdir));if(page==='folder'||page==='home'){let c=document.createElement('div');c.id='crumbs';c.className='row';stack.forEach((h,i)=>{if(i)c.append(' / ');c.append(btn('folder',h.name,()=>visit(stack.slice(0,i+1)),'flat crumb'))});v.append(c)}}
if(page==='home'){if(root)overview(v);let cats=document.createElement('div');cats.className='tile';for(let [k,[t,b,f]] of Object.entries(types)){let c=btn(k,t,()=>{if(!root)return pick();chosen.clear();filter=filter===k?'':k;limit=100;draw()},filter===k?'active':'');c.innerHTML='<span class="ico" style="--bg:'+b+';--ink:'+f+'">'+icon(k)+'</span>'+t+'<small>'+(root?items.filter(x=>x.kind===k).length:'')+'</small>';cats.append(c)}v.append(cats);if(!root){intro(v);return}}
if(root&&['folder','home'].includes(page)){let expl=document.createElement('p');expl.textContent='Ouvrez un dossier pour voir ses fichiers. Supprimer déplace les fichiers dans la corbeille. Utilisez Taille pour inspecter un dossier et Supprimer le dossier pour le placer dans la corbeille.';v.append(expl)}let box=document.createElement('div');box.innerHTML='<div class="line"><h2 id="subtitle"></h2><div class="row"><select id="sort" aria-label="Tri"><option value="az">Nom croissant</option><option value="za">Nom décroissant</option><option value="type">Type</option><option value="size">Plus lourds</option><option value="date">Plus récents</option></select><button class="flat" id="layout" title="Changer de vue">'+icon(grid?'list':'grid')+'</button></div></div><div id="bulk" class="row"></div><div class="panel" id="files"></div><div id="more"></div>';v.append(box);
$('sort').hidden=page==='clock';$('sort').style.display=page==='clock'?'none':'';$('sort').value=sort;$('sort').onchange=e=>{sort=e.target.value;render()};$('layout').onclick=()=>{grid=!grid;save();draw()};render();
if(root&&['folder','home'].includes(page)){let drop=document.createElement('div');drop.className='drop';drop.innerHTML=icon('upload')+' Déposez ici vos fichiers ou dossiers';drop.ondragover=e=>{e.preventDefault();drop.classList.add('drag')};drop.ondragleave=()=>drop.classList.remove('drag');drop.ondrop=async e=>{e.preventDefault();drop.classList.remove('drag');try{let d=current(),arr=(await Promise.all([...e.dataTransfer.items].map(i=>i.getAsFileSystemHandle()))).filter(Boolean);if(arr.length&&confirm('Copier dans '+d.name+' ? Le service cloud peut envoyer ces données sur Internet.'))enqueue(arr,d,false)}catch(e){toast('Utilisez le bouton Ajouter pour ces fichiers.')}};v.append(drop)}}
function render(){
if(!$('files'))return;let query=$('q').value.trim().toLowerCase(),arr=(page==='star'?stars:page==='clock'?recent:items).filter(x=>(!filter||x.kind===filter)&&filter50(x,query));
if(page!=='clock'&&['date','size'].includes(sort)){let k=sort==='date'?'time':'bytes';arr.sort((a,b)=>(b[k]??-1)-(a[k]??-1))}else if(page!=='clock')arr.sort((a,b)=>(sort==='type'?a.kind.localeCompare(b.kind):Number(b.kind==='folder')-Number(a.kind==='folder'))||(sort==='za'?-1:1)*a.h.name.localeCompare(b.h.name,'fr',{numeric:true}));
visible=arr.slice(0,limit);for(let id of chosen.keys())if(!visible.some(x=>x.id===id))chosen.delete(id);bulk();let files=$('files');files.className='panel'+(grid&&arr.length?' grid':'');$('subtitle').textContent=(filter?types[filter][0]:page==='clock'?'Consultés récemment':page==='star'?'Éléments suivis':'Tous les fichiers')+(root?' · '+arr.length:'');files.replaceChildren();$('more').replaceChildren();
if(!arr.length){let [t,p]=!root?['Prêt à accueillir vos fichiers','Liez un dossier pour afficher son contenu ici.']:query||filter?['Aucun résultat','Essayez un autre nom ou retirez le filtre.']:page==='star'?['Aucun favori','Cliquez sur une étoile pour retrouver un élément ici.']:page==='clock'?['Aucun élément récent','Les dossiers ouverts et les fichiers récupérés apparaîtront ici.']:['Ce dossier est vide','Ajoutez des fichiers ou déposez-les dans la zone ci-dessous.'];files.innerHTML=empty(page,t,p);if(query||filter)files.firstChild.append(btn('refresh','Tout afficher',()=>go(page)));return}
for(let x of arr.slice(0,limit)){let h=x.h,r=document.createElement('article'),fav=stars.some(a=>a.id===x.id),dir=x.kind==='folder',palette=types[x.kind]||[dir?'Dossier':'Fichier',dir?'#fff2d6':'#eef1fa',dir?'#cd8611':'#536283'];
r.innerHTML='<span class="ico" style="--bg:'+palette[1]+';--ink:'+palette[2]+'">'+icon(x.kind==='other'?'file':x.kind)+'</span>';
let name=btn('file','',()=>{if(dir){remember(x);visit(x.route)}else info(x)},'name flat');name.title=h.name;name.innerHTML=esc(h.name)+'<span>'+esc(['star','clock'].includes(page)?x.route.slice(0,-1).map(h=>h.name).join(' / '):palette[0])+'</span>';
let star=btn('star','',()=>{stars=fav?stars.filter(z=>z.id!==x.id):[x,...stars];render()},fav?'flat gold':'flat');star.title=fav?'Retirer des favoris':'Ajouter aux favoris';let dl=btn('download','',()=>get(x),'flat');dl.title='Récupérer une copie';let ch=document.createElement('input');ch.type='checkbox';ch.checked=chosen.has(x.id);ch.setAttribute('aria-label','Sélectionner '+h.name);ch.onchange=()=>{if(ch.checked)chosen.set(x.id,x);else chosen.delete(x.id);bulk()};r.prepend(ch);if(x.bytes!=null){let note=document.createElement('small');note.textContent=fmt(x.bytes)+' · '+new Date(x.time).toLocaleDateString('fr');name.append(note)}r.append(name,star,dl);if(dir)r.append(action('stats','Taille',()=>measureFolder(x)));if(!dir)r.append(action('mail','Envoyer par e-mail',()=>emailSelection([x]),true),action('share','Partager',()=>shareGroup([x])));r.append(action('trash',dir?'Supprimer le dossier':'Supprimer',()=>confirmFiles([x],'trash')));files.append(r)}
if(arr.length>limit)$('more').append(btn('plus','Afficher la suite',()=>{limit+=100;render()}))}
$('help').innerHTML=icon('help');$('help').onclick=help;$('settings').innerHTML=icon('settings')+'Réglages';$('settings').onclick=()=>go('settings');$('new').innerHTML=icon('plus')+'Ajouter';$('new').onclick=add;$('q').oninput=()=>{limit=100;if((portable||page==='selection')&&$('phoneList'))phoneRows();else render()};document.querySelector('.search i').innerHTML=icon('search');
Object.assign(paths,{stats:'M3 20V12H7V20ZM10 20V4H14V20ZM17 20V8H21V20Z',tools:'M3 12H21M12 3V21M3 3H21V21H3Z',moon:'M20 15A9 9 0 0 1 9 3A9 9 0 1 0 20 15Z'});
let report=null,scanToken=0,objectURL='',installEvent,db;
const palette={folder:'#ecb14d',image:'#ea9462',video:'#8269cb',music:'#27ac99',file:'#428dd8',other:'#8d9f9e'},category=k=>types[k]?.[0]||'Autres';
const binName='Corbeille Nomade',isBin=n=>n.toLowerCase()===binName.toLowerCase();
let changing=false;
Object.assign(paths,{trash:'M3 6H21M9 6V3H15V6M5 6L6 21H18L19 6M10 10V17M14 10V17',share:'M8 11L16 6M8 13L16 18M8 12A3 3 0 1 1 2 12 3 3 0 1 1 8 12M22 5A3 3 0 1 1 16 5 3 3 0 1 1 22 5M22 19A3 3 0 1 1 16 19 3 3 0 1 1 22 19'});
function action(k,title,fn,compact=false){let b=btn(k,compact?'':title,fn,k==='trash'?'flat danger':'flat');b.title=title;b.setAttribute('aria-label',title);return b}
function namesOf(a){return '<ul class="names">'+a.map(x=>'<li>'+esc(x.parts?x.parts.join('/'):x.route.slice(1).map(z=>z.name).join('/'))+'</li>').join('')+'</ul>'}
async function shareGroup(a,undo=null){
 if(!a.length||a.some(x=>x.h.kind!=='file'))return toast('Choisissez uniquement des fichiers.');
 modal('Partager des fichiers','<div id="sendBox">Préparation des fichiers…</div>');
 const box=$('sendBox');
 try{
  const files=await Promise.all(a.map(x=>x.h.getFile()));if(!box.isConnected)return;
  const data={files},native=!!navigator.share&&(!navigator.canShare||navigator.canShare(data));
  keepPack(files);const total=files.reduce((s,f)=>s+f.size,0),weight=fmt(total);
  box.innerHTML='<section class="parcel"><div class="line"><div><small>SÉLECTION</small><h3>'+files.length+' fichier'+(files.length>1?'s':'')+' · '+weight+'</h3></div><button id="plus40">＋ Ajouter</button><input id="extra40" type="file" multiple hidden></div><div id="pack40"></div><details class="prep50"><summary>Organiser et estimer la durée</summary><div id="packActions50" class="row"></div><label>Débit montant en Mbit/s <input id="rate50" type="number" min="0.01" step="any" value="10"></label><p id="eta50"></p></details></section><div id="packs50" hidden></div><h3>Destination</h3><div id="direct41"></div><div id="sendNative"></div><p id="sendNote" role="status"></p><details id="services40" class="services40"><summary>Autres sites · ajout manuel</summary><p>Joins les fichiers sur le site choisi. Ces liens ouvrent un nouvel onglet sans transmettre ta sélection.</p><div id="destinations"></div></details><details class="services40"><summary>Enregistrer une copie</summary><div id="copies"></div></details>';
  const rebuild=next=>shareGroup(next.map(f=>({h:{kind:'file',name:f.name,getFile:async()=>f}})),files);tools50(files,rebuild,undo);
  const input=$('extra40');$('plus40').onclick=()=>input.click();
  input.onchange=()=>{if(input.files.length)return rebuild(files.concat(Array.from(input.files)))};
  files.forEach((f,i)=>{
   const row=document.createElement('div');row.className='packRow';
   const ext=f.name.includes('.')?f.name.split('.').pop().toUpperCase().slice(0,5):'FIC';
   row.innerHTML='<b>'+esc(ext)+'</b><span>'+esc(f.name)+'<small>'+fmt(f.size)+'</small></span>';
   if(files.length>1){let remove=btn('trash','',()=>rebuild(files.filter((_,j)=>i!==j)),'flat danger');remove.setAttribute('aria-label','Retirer '+f.name+' du partage');remove.title='Retirer du partage';row.append(remove)}
   $('pack40').append(row)
  });
  const note=$('sendNote'),email=btn('mail','Brouillon',()=>{$('modal').close();mailForm(files)},'channel40');
  email.innerHTML+='<small>Fichier e-mail .eml</small>';
  $('sendNative').append(email);
  const large=total>18*1024*1024||files.length>30;
  if(large){email.disabled=true;email.title='Maximum 18 Mo et 30 fichiers'}
  note.textContent=(large?'E-mail limité à 30 fichiers et 18 Mo. Réduis la sélection. ':'')+(native?'Choisis une application compatible sur ton appareil.':'Le partage système est indisponible pour ces fichiers. Les plateformes ci-dessous restent accessibles.');
  if(native){let b=btn('share','Applications',async()=>{try{b.disabled=true;await navigator.share(data);if(box.isConnected)$('modal').close()}catch(e){if(e.name!=='AbortError')note.textContent='Partage refusé. Essaie un fichier à la fois.'}finally{b.disabled=false}},'channel40 primary');b.innerHTML+='<small>Menu de partage de l’appareil</small>';$('sendNative').append(b)}
  if(large)$('services40').open=true;
  const videos=files.every(f=>f.type.startsWith('video/')||/\.(mp4|mov|avi|mkv|webm|m4v)$/i.test(f.name));
  const media=files.every(f=>/^(image|video)\//.test(f.type)||/\.(jpg|jpeg|png|mp4|mov|webp)$/i.test(f.name));
  const hub=$('direct41');
  const service=(name,tip,code,fn,enabled=true)=>{
   const b=btn('share',name,fn,'service41 '+code);b.disabled=!enabled;
   b.innerHTML='<b aria-hidden="true">'+({gm:'M',yt:'▶',ig:'◎'})[code]+'</b><span>'+esc(name)+'<small>'+esc(tip)+'</small></span>';hub.append(b)
  };
  service('Gmail',large?'Limite de 30 fichiers et 18 Mo':'Pièces jointes déjà ajoutées','gm',()=>{$('modal').close();mailForm(files,true)},!large);
  service('YouTube',videos&&files.length===1?'Vidéo privée · Compte Google':'Choisis une seule vidéo','yt',()=>youtube41(files),videos&&files.length===1);
  service('Instagram',!media?'Photos et vidéos uniquement':native?'Choisir Instagram dans le menu':'Importer sur le site Instagram','ig',async()=>{
   if(!native){window.open('https://www.instagram.com/','_blank','noopener,noreferrer');note.textContent='Sur Instagram, choisis Créer puis sélectionne tes médias manuellement.';return}
   try{await navigator.share({files})}catch(e){if(e.name!=='AbortError')note.textContent='Partage indisponible. Essaie une seule photo ou vidéo.'}
  },media);
  const choices=[

   ['WhatsApp','https://web.whatsapp.com/','Choisir une conversation'],
   ['Outlook','https://outlook.live.com/mail/0/deeplink/compose','Joindre au message'],
   ['Google Drive','https://drive.google.com/drive/my-drive','Importer puis partager']];
  for(const [name,url,tip,enabled=true] of choices){
   let link=document.createElement(enabled?'a':'div');link.className='platform';
   if(enabled){link.href=url;link.target='_blank';link.rel='noopener noreferrer';link.referrerPolicy='no-referrer'}else link.setAttribute('aria-disabled','true');
   link.innerHTML='<strong>'+esc(name)+'</strong><small>'+esc(tip)+'</small>';$('destinations').append(link)
  }
  for(const f of files)$('copies').append(btn('download',f.name,()=>{let link=document.createElement('a'),url=URL.createObjectURL(f);link.href=url;link.download=f.name;link.click();setTimeout(()=>URL.revokeObjectURL(url),60000)}))
 }catch(e){box.textContent='Fichier inaccessible. Actualisez le dossier puis réessayez.'}
}
async function noConflict(dir,n){try{await dir.getFileHandle(n);throw Error('Un fichier du même nom existe déjà. Aucun remplacement.')}catch(e){if(e.name!=='NotFoundError')throw e}}
async function equalFiles(f,g){
 if(f.size!==g.size)return false;
 const step=1048576;
 for(let pos=0;pos<f.size;pos+=step){let a=new Uint8Array(await f.slice(pos,pos+step).arrayBuffer()),b=new Uint8Array(await g.slice(pos,pos+step).arrayBuffer());if(a.length!==b.length)return false;for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false}
 return true
}
async function moveChecked(handle,from,to){
 let n=handle.name,f=await handle.getFile();await noConflict(to,n);
 let dest=await to.getFileHandle(n,{create:true});let stream=await dest.createWritable({mode:'exclusive'});await f.stream().pipeTo(stream);
 let written=await dest.getFile();if(!await equalFiles(f,written))throw Error('Vérification de la copie impossible. Original conservé.');
 let now=await from.getFileHandle(n),fresh=await now.getFile(),saved=await dest.getFile();
 if(!await handle.isSameEntry(now)||fresh.lastModified!==f.lastModified||fresh.size!==f.size||saved.size!==written.size||saved.lastModified!==written.lastModified)throw Error('Fichier modifié pendant la copie. Original conservé.');
 await from.removeEntry(n)
}
async function inventory(dir){
 const dirs=[{src:dir,parent:null}],files=[];let bytes=0;
 for(let node of dirs){
  for await(let h of node.src.values()){
   if(h.kind==='directory')dirs.push({src:h,parent:node});
   else{const f=await h.getFile();files.push({h,node,size:f.size,stamp:f.lastModified});bytes+=f.size}
  }
 }
 return {dirs,files,bytes}
}
async function sameSnapshot(parent,h,size,stamp){
 let live=await parent.getFileHandle(h.name),f=await live.getFile();
 if(!await live.isSameEntry(h)||f.size!==size||f.lastModified!==stamp)throw Error('Un fichier a changé. Vérifiez le dossier avant de réessayer.');
 return f
}
async function transferTree(handle,from,to,progress=()=>{}){
 if(!await handle.isSameEntry(await from.getDirectoryHandle(handle.name)))throw Error('Dossier déplacé ou modifié.');
 if(to&&await handle.resolve(to)!==null)throw Error('Destination imbriquée.');
 const {dirs,files}=await inventory(handle);
 if(to){
  await noConflict(to,handle.name);
  for(const node of dirs){
   const parent=node.parent?node.parent.dest:to;
   await noConflict(parent,node.src.name);
   node.dest=await parent.getDirectoryHandle(node.src.name,{create:true})
  }
  let i=0;
  for(const x of files){
   progress('Copie et vérification '+(++i)+' / '+files.length+' · '+x.h.name);
   let f=await sameSnapshot(x.node.src,x.h,x.size,x.stamp);
   await noConflict(x.node.dest,x.h.name);
   x.copy=await x.node.dest.getFileHandle(x.h.name,{create:true});
   const stream=await x.copy.createWritable({mode:'exclusive'});await f.stream().pipeTo(stream);
   let saved=await x.copy.getFile();x.savedAt=saved.lastModified;
   if(!await equalFiles(f,saved))throw Error('Vérification impossible. Les originaux sont conservés.')
  }
 }
 for(const x of files)await sameSnapshot(x.node.src,x.h,x.size,x.stamp);
 for(const x of files){
  if(to)await sameSnapshot(x.node.dest,x.copy,x.size,x.savedAt);
  await sameSnapshot(x.node.src,x.h,x.size,x.stamp);
  await x.node.src.removeEntry(x.h.name)
 }
 for(const node of dirs.reverse()){
  let parent=node.parent?node.parent.src:from;
  if(!await node.src.isSameEntry(await parent.getDirectoryHandle(node.src.name)))throw Error('Le dossier a changé.');
  await parent.removeEntry(node.src.name)
 }
}
async function treeRow(bin,sub,depth){
 let chain=[bin,sub],parts=[];
 for(let i=0;i<depth;i++){
  const children=[];for await(const h of chain.at(-1).values())children.push(h);
  if(children.length!==1||children[0].kind!=='directory')return null;
  let dir=children[0];parts.push(dir.name);
  if(i===depth-1)return {h:dir,chain,parts,date:Number(sub.name.slice(0,13))};
  chain.push(dir)
 }
}
function containsItem(x,y){return x.route.length<=y.route.length&&x.route.every((h,i)=>h.name===y.route[i].name)}

async function binOne(x,base,progress){
 let parts=x.route.slice(1,-1).map(z=>z.name);if(x.route[0]!==base||isBin(parts[0]||x.h.name))throw Error('Sélection invalide.');
 let d=await base.getDirectoryHandle(binName,{create:true});
 d=await d.getDirectoryHandle(Date.now()+'-'+crypto.randomUUID()+(x.h.kind==='directory'?'-d'+(parts.length+1):''),{create:true});
 for(let part of parts)d=await d.getDirectoryHandle(part,{create:true});
 if(x.h.kind==='directory')return transferTree(x.h,x.route.at(-2),d,progress);await moveChecked(x.h,x.route.at(-2),d)
}
async function restoreOne(x,base,progress){
 let d=base;for(let n of x.parts.slice(0,-1)){if(n==='.'||n==='..'||isBin(n))throw Error('Chemin non valide.');d=await d.getDirectoryHandle(n,{create:true})}
 if(x.h.kind==='directory')await transferTree(x.h,x.chain.at(-1),d,progress);else await moveChecked(x.h,x.chain.at(-1),d);await cleanupBin(x)
}
async function cleanupBin(x){for(let i=x.chain.length-1;i>0;i--){try{await x.chain[i-1].removeEntry(x.chain[i].name)}catch{break}}}
async function purgeOne(x){if(x.h.kind==='directory'){await transferTree(x.h,x.chain.at(-1),null);await cleanupBin(x);return}
 let parent=x.chain.at(-1),h=await parent.getFileHandle(x.h.name),f=await h.getFile();
 if(!await h.isSameEntry(x.h)||f.size!==x.bytes||f.lastModified!==x.stamp)throw Error('Ce fichier a changé. Actualisez la corbeille.');
 await parent.removeEntry(x.h.name);await cleanupBin(x)
}
function confirmFiles(a,op){
 if(changing||ongoing().length)return toast('Attendez la fin des opérations en cours.');
 if(!a.length)return;if(op==='trash')a=a.filter(x=>!a.some(y=>y!==x&&y.route.length<x.route.length&&containsItem(y,x)));const folders=a.filter(x=>x.h.kind==='directory').length;
 let base=root,del=op==='trash',restore=op==='restore',title=del?'Déplacer dans la corbeille ?':restore?'Restaurer cet élément ?':'Supprimer définitivement ?';
 modal(title,namesOf(a)+(folders?'<p class="treeWarning">Cette action inclut le contenu complet de chaque dossier sélectionné, y compris les sous-dossiers.</p>':'')+'<p>'+(del?'Nomade copiera puis vérifiera chaque fichier dans « Corbeille Nomade » avant de supprimer l’original. Cette action se synchronise sur vos autres appareils si le dossier est partagé.':restore?'Restauration à son emplacement initial. Un fichier existant ne sera jamais remplacé.':'Cette action est irréversible. Elle peut aussi supprimer la copie sur vos appareils synchronisés.')+'</p><div class="row" id="decision"></div>');
 let cancel=btn('refresh','Annuler',()=>$('modal').close()),ok=btn(restore?'refresh':'trash',del?'Mettre à la corbeille':restore?'Restaurer':'Supprimer définitivement',async()=>{
 if(changing||root!==base||ongoing().length)return toast('Une autre opération est en cours.');
 changing=true;let done=0,reason='';$('close').disabled=true;let box=$('decision');box.replaceChildren();
 try{if(base.requestPermission&&await base.requestPermission({mode:'readwrite'})!=='granted')throw Error('Écriture refusée. Liez de nouveau le dossier et autorisez les modifications.');for(let x of a){box.textContent='Traitement '+(done+1)+' / '+a.length+' · '+x.h.name;
 let progress=t=>box.textContent=t;if(del){await binOne(x,base,progress);stars=stars.filter(y=>!containsItem(x,y));recent=recent.filter(y=>!containsItem(x,y));if(x.h.kind==='directory'&&containsItem(x,{route:stack}))stack=[base]}else if(restore)await restoreOne(x,base,progress);else await purgeOne(x);done++}}
 catch(e){reason=e.name==='NotAllowedError'?'Accès en écriture refusé. Liez de nouveau le dossier et autorisez les modifications.':e.message||String(e)}
 finally{changing=false;$('close').disabled=false;clearStats();chosen.clear();$('modal').close();await load();if(reason)modal('Opération interrompue','<p>'+done+' sur '+a.length+' terminés. '+esc(reason)+'</p><p>Vérifiez les deux dossiers avant de réessayer. Une copie partielle peut subsister.</p>');else toast(del?done+' élément(s) dans la corbeille.':restore?'Élément restauré.':'Élément supprimé définitivement.')}
 },restore?'primary':'dangerSolid');$('decision').append(cancel,ok);cancel.focus()
}
async function binPage(v,a){
 let base=root;a.append(btn('refresh','Actualiser',draw));v.innerHTML='<p>Les fichiers restent dans « Corbeille Nomade » dans le dossier lié. Ils occupent de la place jusqu’à leur suppression définitive.</p><div class="panel" id="binlist"></div>';
 let host=$('binlist');if(!base){host.innerHTML=empty('trash','Aucun dossier lié','Liez le dossier utilisé lors de la suppression.');host.append(btn('folder','Lier un dossier',pick,'primary'));return}
 host.textContent='Lecture de la corbeille…';
 try{let bin=await base.getDirectoryHandle(binName),rows=[];
 for await(let sub of bin.values()){if(!host.isConnected)return;const match=sub.name.match(/^\d{13}-[0-9a-f-]{36}-d(\d+)$/);if(sub.kind==='directory'&&match){let item=await treeRow(bin,sub,Number(match[1]));if(item)rows.push(item);continue}if(sub.kind!=='directory'||!/^\d{13}-[0-9a-f-]{36}$/.test(sub.name))continue;
 let todo=[{chain:[bin,sub],parts:[]}];while(todo.length){let {chain,parts}=todo.pop();for await(let h of chain.at(-1).values()){if(!host.isConnected)return;if(h.kind==='directory')todo.push({chain:[...chain,h],parts:[...parts,h.name]});else{let f=await h.getFile();rows.push({h,chain,parts:[...parts,h.name],bytes:f.size,stamp:f.lastModified,date:Number(sub.name.slice(0,13))})}}}}
 host.replaceChildren();for(let x of rows.sort((a,b)=>b.date-a.date)){let r=document.createElement('article'),label=document.createElement('div');label.className='clip';label.innerHTML='<strong>'+esc(x.parts.join('/'))+'</strong><br><small>'+(x.h.kind==='directory'?'Dossier':fmt(x.bytes))+' · '+new Date(x.date).toLocaleString('fr')+'</small>';r.append(label,action('refresh','Restaurer',()=>confirmFiles([x],'restore')),action('trash','Supprimer définitivement',()=>confirmFiles([x],'purge')));host.append(r)}
 if(!rows.length)host.innerHTML=empty('trash','Corbeille vide','Aucun fichier à restaurer.')
 }catch(e){host.innerHTML=e.name==='NotFoundError'?empty('trash','Corbeille vide','Aucun fichier à restaurer.'):empty('trash','Lecture impossible',e.message)}
}
$('modal').addEventListener('cancel',e=>{if(changing)e.preventDefault()});

async function measureFolder(x){
 modal('Taille du dossier','<p class="clip">'+esc(x.h.name)+'</p><p id="measure">Lecture des sous-dossiers…</p><div id="measureActions" class="row"></div>');
 const out=$('measure'),actions=$('measureActions');let todo=[x.h],count=0,bytes=0,skip=0,folders=0,largest=null;
 while(todo.length&&out.isConnected){let d=todo.pop();try{for await(let h of d.values()){
 if(!out.isConnected)return;if(h.kind==='directory'){todo.push(h);folders++;continue}
 try{let f=await h.getFile();bytes+=f.size;count++;if(!largest||f.size>largest.size)largest={name:h.name,size:f.size};if(count%30===0)out.textContent=count+' fichiers · '+fmt(bytes)}catch{skip++}
 }}catch{skip++}}
 if(!out.isConnected)return;
 out.textContent=fmt(bytes)+' · '+count+' fichier(s) · '+folders+' sous-dossier(s)'+(skip?' · '+skip+' élément(s) illisible(s)':'');
 if(largest){let p=document.createElement('p');p.className='clip';p.textContent='Plus grand fichier · '+largest.name+' ('+fmt(largest.size)+')';out.after(p)}
 actions.append(btn('folder','Ouvrir',()=>{$('modal').close();visit(x.route)}),action('trash','Supprimer le dossier',()=>{$('modal').close();confirmFiles([x],'trash')}))
}
document.addEventListener('keydown',e=>{if(e.key==='Delete'&&!e.repeat&&!$('modal').open&&chosen.size&&!e.target.matches('input,textarea,select,[contenteditable]')&&['home','folder','star','clock'].includes(page)){e.preventDefault();confirmFiles([...chosen.values()],'trash')}});
function bulk(){
const b=$('bulk');if(!b)return;b.replaceChildren();if(!visible.length)return;
let all=chosen.size===visible.length;b.append(btn('list','Inverser la page',()=>{for(const x of visible)chosen.has(x.id)?chosen.delete(x.id):chosen.set(x.id,x);render()},'flat'));
b.append(btn('list',all?'Désélectionner':'Sélectionner la page',()=>{chosen.clear();if(!all)for(let x of visible)chosen.set(x.id,x);render()},'flat'));
if(visible.some(x=>x.h.kind==='file'))b.append(btn('file','Fichiers seuls',()=>{chosen.clear();for(let x of visible)if(x.h.kind==='file')chosen.set(x.id,x);render()},'flat'));if(!chosen.size)return;
let group=Array.from(chosen.values());const ready=group.filter(x=>x.h.kind==='file');if(ready.length)b.append(btn('stats','Bilan des fichiers et doublons',()=>reviewFiles(ready)));b.append(action('trash','Supprimer la sélection',()=>confirmFiles(group,'trash')));if(group.every(x=>x.h.kind==='file'))b.append(action('mail','E-mail',()=>emailSelection(group)),action('share','Partager',()=>shareGroup(group)));let label=document.createElement('small');
label.textContent=group.length+' sélectionné(s) · '+fmt(group.reduce((sum,x)=>sum+(x.bytes||0),0))+' hors dossiers';
b.append(label,btn('download','Copier vers…',async()=>{try{let d=await showDirectoryPicker({id:'group',mode:'readwrite'});if(confirm('Copier '+group.length+' élément(s) vers '+d.name+' ? Le dossier peut être synchronisé en ligne.')){chosen.clear();enqueue(group.map(x=>x.h),d,true);go('swap')}}catch(e){fail(e)}},'primary'),btn('star','Ajouter aux favoris',()=>{for(let x of group)if(!stars.some(f=>f.id===x.id))stars.push(x);chosen.clear();render()}));
}
function intro(v){let quick=document.createElement('section');quick.className='panel pad line';quick.innerHTML='<div class="clip"><h2>Supprimer ou partager</h2><p>Supprimez des fichiers ou des dossiers. Partagez des fichiers via le menu système ou ouvrez Gmail, YouTube et Instagram.</p></div>';quick.append(btn('folder','Choisir le dossier',pick,'primary'));v.prepend(quick);v.insertAdjacentHTML('beforeend','<div class="line"><h2>Accès rapide</h2><small>Outils du quotidien</small></div><div class="cols" id="short"></div>');for(let [k,h,p,t] of [['stats','Analyser un dossier','Visualisez les volumes par type et repérez les fichiers lourds.','Analyse'],['tools','Estimer une durée','Calculez le temps de transfert selon la taille et le débit.','Outils'],['swap','Suivre les copies','Consultez la progression et mettez vos copies en pause.','Transferts']]){let c=document.createElement('section');c.className='panel';c.innerHTML='<span class="ticon">'+icon(k)+'</span><h3>'+h+'</h3><p>'+p+'</p>';c.append(btn('swap',t,()=>go(k),'flat'));$('short').append(c)}}
function overview(v){let block=document.createElement('section');block.className='panel pad line';block.innerHTML='<div><small>Dossier actif</small><h2 class="clip">'+esc(current().name)+'</h2><small>'+items.length+' éléments · '+items.filter(x=>x.kind==='folder').length+' dossiers</small></div>';block.append(btn('stats','Analyser le volume',()=>go('stats'),'primary'),btn('folder','Nouveau dossier',mkdir));v.append(block)}
async function mkdir(){let n=prompt('Nom du nouveau dossier');if(!n)return;if(isBin(n))return toast("Ce nom est réservé à la corbeille.");try{if(/[\\/:*?"<>|]/.test(n)||n.trim()!==n||n.endsWith('.'))throw Error('Nom incorrect');let d=current();try{await d.getDirectoryHandle(n);throw Error('Ce nom existe déjà.')}catch(e){if(e.name!=='NotFoundError')throw e}await d.getDirectoryHandle(n,{create:true});load()}catch(e){fail(e)}}
function clearStats(){scanToken++;report=null}
function download(t,n){let url=URL.createObjectURL(new Blob([t],{type:'text/plain;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(url),4000)}
function exportJobs(){if(!jobs.length)return toast('Aucun transfert à exporter.');download(jobs.map(j=>[j.h.name,j.state,fmt(j.bytes),j.count+' fichier(s)'].join(' · ')).join('\n'),'nomade-transferts.txt')}
function tools(v){v.innerHTML='<section class="panel pad"><h2>Temps de transfert</h2><p>Indiquez le débit montant pour un envoi ou descendant pour une réception.</p><div class="calc"><label>Taille<input id="amount" type="number" min="0" value="1" step="any"></label><label>Unité<br><select id="unit"><option>Mo</option><option selected>Go</option><option>To</option></select></label><label>Débit en Mbit/s<input id="speed" type="number" min="0.01" value="50" step="any"></label></div><p>Durée théorique minimale</p><strong class="big" id="eta"></strong><small>Estimation en unités décimales, hors temps de traitement du fournisseur.</small></section><section class="panel pad"><h2>Comparer deux fichiers</h2><p>Vérifiez localement si deux copies ont la même empreinte SHA-256. Limite de 128 Mo par fichier.</p><button id="compare">Choisir deux fichiers</button><p class="hash" id="result"></p></section><section class="panel pad"><h2>Accès sur un deuxième PC</h2><p>Pour les transferts à distance, choisissez un dossier synchronisé par votre service cloud sur les deux ordinateurs.</p><button id="remote">Voir le guide</button></section>';
function calc(){let t=Math.ceil(Number($('amount').value)*8*1000**$('unit').selectedIndex/Number($('speed').value));$('eta').textContent=Number.isFinite(t)&&t>0?Math.floor(t/3600)+' h '+Math.floor(t/60)%60+' min '+t%60+' s':'Vérifiez les valeurs.'}
for(let id of ['amount','unit','speed'])$(id).oninput=calc;calc();$('remote').onclick=help;$('compare').onclick=async()=>{let r=$('result');try{let handles=await showOpenFilePicker({multiple:true});if(handles.length!==2)throw Error('Choisissez exactement deux fichiers.');r.textContent='Calcul en cours…';let files=await Promise.all(handles.map(h=>h.getFile()));let a=await hash(files[0]),b=await hash(files[1]);r.textContent=(a===b?'Empreintes identiques':'Contenus différents')+'\n'+files[0].name+' · '+a+'\n'+files[1].name+' · '+b}catch(e){r.textContent='';fail(e)}}}
async function hash(f){if(f.size>134217728)throw Error('Limite de 128 Mo dépassée.');return [...new Uint8Array(await crypto.subtle.digest('SHA-256',await f.arrayBuffer()))].map(x=>x.toString(16).padStart(2,'0')).join('')}
function analysisPage(v,a){if(!report){v.innerHTML='<div class="panel">'+empty('stats','Qu’est-ce qui prend de la place ?','Choisissez un dossier en lecture seule. Nomade parcourt les sous-dossiers et classe vos fichiers par volume. Une analyse du cloud peut déclencher des téléchargements.')+'<div style="text-align:center;padding:0 20px 36px"><button class="primary" id="scan">Analyser un dossier</button><p id="count"></p></div></div>';$('scan').onclick=scan;return}
let r=report;a.append(btn('refresh','Nouvelle analyse',scan),btn('download','Inventaire',()=>download(JSON.stringify(r.files.map(x=>({nom:x.path,taille:x.size,type:category(x.kind)})),null,2),'inventaire-nomade.json')));
let sum=0,rows='',stops=[];for(let [k,n] of Object.entries(r.sizes)){let start=sum;sum+=n/Math.max(r.total,1)*100;stops.push(palette[k]+' '+start+'% '+sum+'%');rows+='<div class="line"><span><i class="dot" style="background:'+palette[k]+'"></i>'+category(k)+'</span><b>'+fmt(n)+'</b></div>'}
v.innerHTML='<p class="clip">'+esc(r.name)+' · '+r.files.length+' fichiers analysés · '+r.skip+' éléments inaccessibles'+(r.limited?' · Analyse partielle (30 000 fichiers)':'')+'</p><div class="panel stats pad"><div class="ring" id="ring"><strong>'+fmt(r.total)+'</strong></div><div>'+rows+'</div></div><div class="line"><h2>Les 12 fichiers les plus lourds</h2><button id="dup">Chercher les doublons</button></div><p id="matches"></p><div class="panel" id="largest"></div>';
$('ring').style.background=r.total?'conic-gradient('+stops.join(',')+')':'#aecac2';
for(let x of r.files.slice(0,12)){let b=btn(types[x.kind]?x.kind:'file',x.path,()=>info(x),'flat name');b.title=x.path;let row=document.createElement('article');row.append(b,fmt(x.size));$('largest').append(row)}
$('dup').onclick=async()=>{let out=$('matches'),group=new Map(),same=new Map(),used=0,skipped=0;for(let x of r.files){if(!x.size)continue;if(!group.has(x.size))group.set(x.size,[]);group.get(x.size).push(x)}
$('dup').disabled=true;out.textContent='Comparaison SHA-256…';for(let g of group.values())if(g.length>1)for(let x of g){if(!out.isConnected)return;if(x.size>33554432||used+x.size>268435456){skipped++;continue}try{used+=x.size;let k=await hash(await x.h.getFile());if(!same.has(k))same.set(k,[]);same.get(k).push(x.path)}catch{skipped++}}
let found=[...same.values()].filter(g=>g.length>1);out.style.whiteSpace='pre-wrap';out.style.overflowWrap='anywhere';out.textContent=found.length+' groupe(s) identique(s). '+skipped+' candidat(s) ignoré(s). Limites de 32 Mo par fichier et 256 Mo au total. Aucune suppression.\n'+found.map(g=>g.join(' = ')).join('\n');if($('dup'))$('dup').disabled=false}}
async function scan(){try{let d=await showDirectoryPicker({id:'analyse',mode:'read'}),n=++scanToken,r={name:d.name,total:0,sizes:{},files:[],skip:0},todo=[[d,'']];report=null;go('stats');$('scan').textContent='Arrêter';$('scan').onclick=()=>{clearStats();draw()};while(todo.length&&r.files.length<30000){let [folder,prefix]=todo.pop();try{for await(let h of folder.values()){if(n!==scanToken)return;let path=prefix+h.name;if(h.kind==='directory'){todo.push([h,path+'/']);continue}try{let f=await h.getFile(),kind=type(h);r.files.push({path,kind,h,size:f.size,analysis:true});r.sizes[kind]=(r.sizes[kind]||0)+f.size;r.total+=f.size;if($('count')&&r.files.length%25===0)$('count').textContent=r.files.length+' fichiers · '+fmt(r.total);if(r.files.length===30000){r.limited=true;break}}catch{r.skip++}}}catch{r.skip++}}
if(n===scanToken){r.files.sort((a,b)=>b.size-a.size);report=r;if(page==='stats')draw();else toast('Analyse disponible.')}}catch(e){fail(e)}}
async function info(x){try{let f=await x.h.getFile();if(!x.analysis)remember(x);modal(f.name,'<p>'+esc(f.type||category(x.kind))+' · '+fmt(f.size)+' · '+new Date(f.lastModified).toLocaleString('fr')+'</p><div id="preview"></div><div id="details" class="row"></div><div id="digest" class="hash"></div>');let p=$('preview'),kind=x.kind;
if((kind==='image'&&/\.(jpe?g|png|gif|webp|avif|bmp)$/i.test(f.name)&&f.size<33554432)||kind==='music'||kind==='video'){let media=document.createElement(kind==='image'?'img':kind==='music'?'audio':'video');media.controls=true;media.preload='metadata';media.onerror=()=>p.textContent='Ce format ne peut pas être lu ici.';media.src=objectURL=URL.createObjectURL(f);p.append(media)}
else if(/\.(txt|log|csv|json|md|js|ts|css|html|py|xml|ini|yml|cs|sql|srt)$/i.test(f.name)){let pre=document.createElement('pre');p.append(pre);pre.textContent=await f.slice(0,32000).text()+(f.size>32000?'\n[…]':'')}else p.textContent='Aperçu limité aux propriétés pour ce fichier.';
if(!p.isConnected)return;extraPreview50(f,p);if(x.mobile){$('details').append(btn('share','Partager',()=>shareGroup([x])),btn('mail','E-mail',()=>{$('modal').close();mailForm([f])},'primary'));return}if(x.analysis){$('details').append(btn('folder','Lier le dossier pour modifier',()=>{$('modal').close();pick()}))}if(!x.analysis)$('details').append(action('share','Partager',()=>{$('modal').close();shareGroup([x])}),action('trash','Supprimer',()=>{$('modal').close();confirmFiles([x],'trash')}));$('details').append(btn('download','Récupérer',()=>{$('modal').close();if(x.analysis)showDirectoryPicker({mode:'readwrite'}).then(d=>enqueue([x.h],d,true)).catch(fail);else get(x)},'primary'));if(f.size<=134217728)$('details').append(btn('file','SHA-256',async()=>{let t=$('digest');try{t.textContent=await hash(f)}catch(e){fail(e)}}))}catch(e){fail(e)}}
$('close').onclick=()=>$('modal').close();$('modal').onclose=()=>{if($('modal').open){if(objectURL){URL.revokeObjectURL(objectURL);objectURL=''}return;}if(objectURL)URL.revokeObjectURL(objectURL);objectURL='';$('body').replaceChildren()};
$('night').innerHTML=icon('moon');$('night').onclick=()=>{document.body.classList.toggle('dark');localStorage.night=document.body.classList.contains('dark')};if(localStorage.night==='true')document.body.classList.add('dark');
document.addEventListener('click',e=>{if(e.target.closest('.how'))help()});document.addEventListener('keydown',e=>{if(e.ctrlKey&&e.key.toLowerCase()==='k'&&!$('q').disabled){e.preventDefault();$('q').focus()}});

addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;$('install').hidden=false});
$('install').onclick=async()=>{if(installEvent){await installEvent.prompt();installEvent=null;$('install').hidden=true}};
addEventListener('appinstalled',()=>$('install').hidden=true);
let tab=new URLSearchParams(location.search).get('tab');if(!portable&&['stats','tools'].includes(tab))page=tab;

let rate51=null,testing51=null;
function grade51(rate){return rate>=50?'Très bon':rate>=15?'Bon':rate>=5?'Moyen':'Faible'}
function seconds51(size,rate){
 const n=Math.ceil(size*8/(rate*1e6));return n>=3600?Math.floor(n/3600)+' h '+Math.ceil(n%3600/60)+' min':n>=60?Math.floor(n/60)+' min '+n%60+' s':n+' s'
}
function net51(){
 modal('Test de connexion','<p>Mesure indicative avec Cloudflare. Le test utilise jusqu’à 10 Mo de données artificielles. Cloudflare reçoit ton adresse IP. Aucun fichier personnel n’est utilisé.</p><div class="rates51"><div>Réception<strong id="down51">—</strong><small id="downNote51"></small></div><div>Envoi<strong id="up51">—</strong><small id="upNote51"></small></div><div>Latence<strong id="ping51">—</strong><small>Aller-retour HTTP</small></div></div><p id="step51" role="status"></p><div class="row"><button id="run51" class="primary">Lancer le test</button><button id="abort51" hidden>Arrêter</button></div><label class="netSize51">Taille à transférer (Mo)<input type="number" id="amount51" min="0" value="1000"></label><p id="estimate51"></p><small>Le débit réel varie selon le service, le réseau et le disque. Ce test ne mesure pas une copie locale.</small>');
 const box=$('step51'),start=$('run51'),cancel=$('abort51'),size=$('amount51'),est=$('estimate51');
 const show=r=>{for(const k of ['up','down']){$(k+'51').textContent=r[k]?r[k].toFixed(r[k]<1?3:1)+' Mbit/s':'—';$(k+'Note51').textContent=r[k]?grade51(r[k]):'Non mesuré'}
 $('ping51').textContent=r.ping!=null?r.ping+' ms':'—';est.textContent=+size.value>0?['down','up'].filter(k=>r[k]).map(k=>(k==='up'?'Envoi':'Réception')+' ≈ '+seconds51(+size.value*1e6,r[k])).join(' · '):''};
 if(rate51){show(rate51);box.textContent='Dernière mesure · '+stamp51(rate51.at)}
 size.oninput=()=>{if(rate51)show(rate51)};
 start.onclick=async()=>{
 if(testing51)return;const ctl=new AbortController();testing51=ctl;const r={at:Date.now()};
 const alive=()=>!ctl.signal.aborted&&box.isConnected&&$('modal').open;
 const timer=setInterval(()=>{if(!alive())ctl.abort()},400);
 const run=async(bytes,up=false)=>{
 const payload=up?new Uint8Array(bytes):null,url='https://speed.cloudflare.com/'+(up?'__up':'__down?bytes='+bytes),t=performance.now();
 const response=await fetch(url,{method:up?'POST':'GET',body:payload,signal:AbortSignal.any([ctl.signal,AbortSignal.timeout(20000)]),cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
 if(!response.ok)throw Error();const data=await response.arrayBuffer();if(!up&&data.byteLength!==bytes)throw Error();return Math.max(1,performance.now()-t)};
 start.disabled=true;cancel.hidden=false;cancel.onclick=()=>ctl.abort();show(r);
 try{
 box.textContent='Mesure de latence…';const p=[];for(let i=0;i<3;i++)p.push(await run(1));r.ping=Math.round(p.sort((a,b)=>a-b)[1]);if(alive())show(r)
 }catch{}
 for(const k of ['down','up']){
 if(!alive())break;box.textContent=k==='up'?'Test de téléversement…':'Test de téléchargement…';
 try{const up=k==='up';for(const bytes of up?[32768,250000,2000000]:[250000,1000000,6000000]){
 if(!alive())break;const ms=await run(bytes,up);r[k]=bytes*8/ms/1000;if(alive())show(r);
 if(ms>950)break}
 }catch{}if(alive())show(r)
 }
 clearInterval(timer);testing51=null;cancel.hidden=true;start.disabled=false;
 if(alive()){rate51=r;show(r);box.textContent=r.up&&r.down?'Mesure terminée. Les estimations de partage utilisent ce débit montant.':'Mesure incomplète. Le réseau ou le navigateur peut bloquer le test.';if(r.up&&$('speed')){$('speed').value=r.up.toFixed(3);$('speed').oninput()}}
 else if(box.isConnected)box.textContent='Test arrêté.'
 };
}
const planKey51='nomade-tasks-'+(location.pathname||'/').replace(/index\.html$/,'');
let due51=false;
function planDB51(op,value){
 return new Promise((ok,bad)=>{
 const req=indexedDB.open(planKey51,1);req.onupgradeneeded=()=>req.result.createObjectStore('list',{keyPath:'id'});req.onerror=()=>bad(req.error);
 req.onsuccess=()=>{const db=req.result,tx=db.transaction('list',op==='getAll'||op==='get'?'readonly':'readwrite');let result;
 tx.oncomplete=()=>{db.close();ok(result)};tx.onabort=()=>{db.close();bad(tx.error)};
 try{let store=tx.objectStore('list'),r=op==='getAll'?store.getAll():store[op](value);r.onsuccess=()=>result=r.result}catch(e){db.close();bad(e)}
 }
 })
}
const taskLock51=(id,fn)=>navigator.locks?navigator.locks.request(planKey51+id,{ifAvailable:true},lock=>lock?fn():null):Promise.resolve(null);
function badge51(rows){let n=rows.filter(t=>!t.done).length;$('planner51').textContent='Tâches'+(n?' · '+n:'')}
async function tasks51(){
 modal('Tâches programmées','<div id="cloud51"><strong>Sans navigateur · Windows</strong><p>Copie vers un dossier local ou synchronisé à une date précise. Import dans Windows nécessaire.</p><button class="primary" id="win51">Créer une tâche Windows</button><p>Pour un envoi par e-mail même PC éteint, ajoute tes pièces jointes dans <a href="https://mail.google.com/mail/?view=cm&fs=1" target="_blank" rel="noopener noreferrer">Gmail ↗</a>, puis choisis « Programmer l’envoi » dans le menu du bouton Envoyer.</p></div><h3>Dans le navigateur</h3><div class="row"><button id="newTask51">＋ Programmer</button><button id="checkTask51">Actualiser</button></div><p>Horaires locaux. Garde Nomade ouvert et l’appareil éveillé. Une tâche manquée est proposée à la prochaine ouverture. Les autorisations peuvent être redemandées.</p><div id="taskList51">Chargement…</div>');
 $('win51').onclick=windows51;$('newTask51').onclick=()=>create51();$('checkTask51').onclick=tasks51;
 const host=$('taskList51');try{const rows=await planDB51('getAll');if(!host.isConnected)return;badge51(rows);host.replaceChildren();
 if(!rows.length)host.textContent='Aucune tâche dans ce navigateur. Les tâches Windows se consultent dans le Planificateur de tâches.';
 for(const t of rows.sort((a,b)=>a.at-b.at)){
 const d=document.createElement('section');d.className='task51';
 d.innerHTML='<strong>'+esc(new Date(t.at).toLocaleString('fr'))+' · '+esc(t.mode==='mail'?'E-mail à préparer':'Copie vers '+t.dest.name)+'</strong><p>'+esc(t.files.map(x=>x.name).join(' · '))+'</p><small>'+esc(t.state)+'</small><div class="row"></div>';
 const actions=d.querySelector('.row');
 if(!t.done)actions.append(btn('clock',t.mode==='mail'?'Ouvrir le brouillon':'Lancer maintenant',()=>manual51(t)));
 actions.append(btn('trash',t.done?'Effacer la ligne':'Annuler la tâche',async()=>{if(!confirm('Retirer cette tâche de la liste ? Les originaux ne seront pas modifiés.'))return;await taskLock51(t.id,()=>planDB51('delete',t.id));tasks51()},'flat danger'));host.append(d)
 }
 }catch{host.textContent='Stockage local des tâches indisponible.'}
}
function create51(){
 const handles=typeof window.showOpenFilePicker==='function'&&typeof window.showDirectoryPicker==='function';
 modal('Programmer une tâche','<div class="yt41"><label>Opération<select id="op51">'+(handles?'<option value="copy">Copie vers un dossier</option>':'')+'<option value="mail">Préparer un e-mail</option></select></label><label>Date et heure sur cet appareil<input type="datetime-local" id="when51"></label><button id="select51">Choisir les fichiers</button><small id="picked51"></small><input type="file" id="fallback51" multiple hidden><div class="row" id="destination51"><button id="dest51">Dossier de destination</button><button id="linked51">Dossier lié</button></div><strong id="destName51"></strong><p id="explain51"></p><button class="primary" id="plan51">Programmer</button><small role="status" id="planStatus51"></small></div>');
 let files=[],dest=null;
 const op=$('op51'),status=$('planStatus51'),save=$('plan51'),date=$('when51'),n=new Date(Date.now()+600000);
 date.value=new Date(n.getTime()-n.getTimezoneOffset()*60000).toISOString().slice(0,16);
 const update=()=>{$('destination51').hidden=op.value==='mail';$('linked51').hidden=!root;$('destName51').textContent=op.value==='copy'&&dest?'Destination · '+dest.name:'';
 $('picked51').textContent=files.map(x=>x.name+' ('+fmt(x.size)+')').join(' · ');
 $('explain51').textContent=op.value==='mail'?'Un rappel ouvrira la préparation des pièces jointes à ta demande. Aucun envoi sans confirmation.'+(handles?'':' Sur cet appareil, une copie des pièces jointes est conservée localement jusqu’au retrait de la tâche.'):'Choisis un dossier OneDrive déjà synchronisé pour déclencher son envoi par OneDrive après la copie. Nomade contrôle la copie locale uniquement. Aucun remplacement.'};
 op.onchange=update;update();
 const capture=async arr=>{files=await Promise.all(arr.map(async h=>{const f=handles?await h.getFile():h;return {h,name:f.name,size:f.size,time:f.lastModified}}));if(save.isConnected)update()};
 $('select51').onclick=async()=>{try{if(handles)await capture(await showOpenFilePicker({multiple:true}));else $('fallback51').click()}catch(e){if(e.name!=='AbortError')status.textContent=e.message}};
 $('fallback51').onchange=e=>capture([...e.target.files]);$('linked51').onclick=()=>{dest=root;update()};
 $('dest51').onclick=async()=>{try{dest=await showDirectoryPicker({mode:'readwrite'});if(save.isConnected)update()}catch(e){if(e.name!=='AbortError')status.textContent=e.message}};
 save.onclick=async()=>{
 const at=new Date(date.value).getTime(),mode=op.value;
 if(!files.length||!(at>Date.now())||(mode==='copy'&&!dest)){status.textContent='Vérifie les fichiers, la destination et la date future.';return}
 if(mode==='mail'&&(files.length>30||files.reduce((s,f)=>s+f.size,0)>mailLimit)){status.textContent='Limite de 30 pièces jointes et 18 Mo.';return}
 if(mode==='copy'&&(files.some(x=>isBin(x.name))||new Set(files.map(x=>x.name.toLowerCase())).size!==files.length)){status.textContent='Vérifie les noms réservés ou en double.';return}
 if(!navigator.locks){status.textContent='Planification non prise en charge par ce navigateur.';return}
 if(!confirm((mode==='copy'?'Copier vers « '+dest.name+' » ? Ce dossier peut être partagé en ligne.':'Préparer un e-mail ?')+'\n'+new Date(at).toLocaleString('fr')+'\n'+files.map(x=>x.name).join('\n')+'\nNomade mémorisera la tâche sur ce profil.'))return;
 save.disabled=true;try{await planDB51('put',{id:crypto.randomUUID(),mode,files,dest:mode==='copy'?dest:null,at,state:'Prévue',next:0,done:false,held:false});if(save.isConnected)tasks51();tickTasks51()}catch{save.disabled=false;status.textContent='Impossible de mémoriser cette tâche.'}
 }
}
async function getFiles51(t){
 const list=[];for(const x of t.files.slice(t.next)){
 const f=x.h.kind==='file'?await x.h.getFile():x.h;
 if(f.name!==x.name||f.size!==x.size||f.lastModified!==x.time)throw Error('Source modifiée. Reprogramme la tâche.');
 list.push(f)
 }return list
}
async function run51(id,manual=false){
 return taskLock51(id,async()=>{
 const t=await planDB51('get',id);if(!t||t.done||(!manual&&(t.at>Date.now()||t.held)))return;
 try{
 if(!manual&&t.mode==='mail')throw Error('E-mail à préparer. Ouvre Tâches.');
 if(!manual&&Date.now()-t.at>60000)throw Error('Heure dépassée. Validation requise.');
 if(ongoing().length||changing)throw Error('Transfert en cours. Relance après sa fin.');
 t.held=true;t.state='En cours ou interrompue · vérifier avant de relancer';await planDB51('put',t);
 const list=await getFiles51(t);
 if(t.mode==='mail'){if(!$('taskList51')||!$('modal').open)throw Error('Rouvre la tâche.');$('modal').close();mailForm(list,true);t.state='Brouillon ouvert · envoi non vérifié';await planDB51('put',t);return}
 if(await t.dest.queryPermission({mode:'readwrite'})!=='granted')throw Error('Autorisation de destination requise.');
 for(const file of list){
 await noConflict(t.dest,file.name);
 const h=await t.dest.getFileHandle(file.name,{create:true}),out=await h.createWritable();
 await file.stream().pipeTo(out);
 if((await h.getFile()).size!==file.size)throw Error('Taille incorrecte. Vérifie la destination.');
 t.next++;await planDB51('put',t)
 }
 t.done=true;t.state='Copie locale terminée · '+stamp51(Date.now())+'. Synchronisation cloud à vérifier.';t.files=t.files.map(({name})=>({name}));t.dest={name:t.dest.name};
 }catch(e){t.held=true;t.state=e.message||'Autorisation nécessaire.'}
 await planDB51('put',t);toast(t.state);if($('taskList51')&&$('modal').open)tasks51();poll51()
 })
}
async function manual51(t){
 try{if(t.mode==='copy'&&!confirm('Lancer maintenant vers « '+t.dest.name+' » ?'))return;
 const handles=t.files.slice(t.next).map(x=>[x.h,'read']);if(t.dest)handles.unshift([t.dest,'readwrite']);
 for(const [h,mode] of handles)if(h.requestPermission&&await h.requestPermission({mode})!=='granted')throw Error('Autorisation requise. Relance depuis Tâches.');
 await run51(t.id,true)}catch(e){alert(e.message)}
}
async function tickTasks51(){
 if(due51||!window.indexedDB||!navigator.locks)return;due51=true;
 try{const rows=await planDB51('getAll');badge51(rows);for(const t of rows)if(!t.held&&!t.done&&t.at<=Date.now())await run51(t.id)}
 catch{}finally{due51=false}
}
function validWin51(s){
 return /^[a-z]:\\[^\\]/i.test(s)&&!/[<>:"|?*%\x00-\x1f]/.test(s.slice(2))&&!s.slice(3).split('\\').some(part=>!part||/[. ]$/.test(part)||/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(part))
}
function xml51(source,dest,names,date){
 if(!validWin51(source)||!validWin51(dest)||source.toLowerCase()===dest.toLowerCase()||!names.length||names.some(n=>!validWin51('C:\\'+n)||n.includes('\\'))||!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(date))throw Error('Vérifie les chemins Windows, la date et les fichiers.');
 const args=[source,dest,...names].map(s=>'"'+s+'"').join(' ')+' /XC /XN /XO /Z /R:2 /W:10 /XJ /COPY:DAT';
 if(args.length>7000)throw Error('Réduis le nombre de fichiers.');
 const encode=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 return '<?xml version="1.0" encoding="UTF-16"?>\r\n<Task version="1.2" xmlns="http://schemas.microsoft.com/windows/2004/02/mit/task"><RegistrationInfo><Description>Nomade · Copie des fichiers choisis sans remplacer les fichiers existants. Vérifier la synchronisation du fournisseur après la copie.</Description></RegistrationInfo><Triggers><TimeTrigger><StartBoundary>'+date+':00</StartBoundary><Enabled>true</Enabled></TimeTrigger></Triggers><Principals><Principal id="User"><LogonType>InteractiveToken</LogonType><RunLevel>LeastPrivilege</RunLevel></Principal></Principals><Settings><MultipleInstancesPolicy>IgnoreNew</MultipleInstancesPolicy><DisallowStartIfOnBatteries>false</DisallowStartIfOnBatteries><StopIfGoingOnBatteries>false</StopIfGoingOnBatteries><StartWhenAvailable>true</StartWhenAvailable><Enabled>true</Enabled><ExecutionTimeLimit>PT24H</ExecutionTimeLimit></Settings><Actions Context="User"><Exec><Command>%SystemRoot%\\System32\\robocopy.exe</Command><Arguments>'+encode(args)+'</Arguments></Exec></Actions></Task>'
}
function windows51(){
 modal('Navigateur fermé · Windows','<div class="yt41"><p>Programme une copie ponctuelle. Pour téléverser, choisis un dossier OneDrive déjà synchronisé. Le PC doit être allumé, ta session ouverte et OneDrive actif pour l’envoi en ligne.</p><label>1. Fichiers d’un même dossier<input type="file" id="winFiles51" multiple></label><small id="winList51"></small><label>2. Chemin du dossier source<input id="winSrc51" placeholder="C:\\Users\\Moi\\Documents"></label><label>3. Chemin du dossier de destination<input id="winDst51" placeholder="C:\\Users\\Moi\\OneDrive\\Dépôt"></label><small>Copie les chemins depuis l’Explorateur Windows. Le navigateur masque le chemin réel. Vérifie les deux dossiers.</small><label>4. Heure locale<input id="winTime51" type="datetime-local"></label><button class="primary" id="winCreate51">Télécharger la tâche Windows (.xml)</button><div id="winStatus51" role="status"></div><p>5. Ouvre le Planificateur de tâches Windows, sélectionne « Importer une tâche », choisis ce XML puis vérifie la date, ton compte et l’action avant de valider. Le fichier XML seul ne lance rien. Ne change pas le compte et ne coche pas les privilèges élevés.</p><small>Le XML contient les chemins et noms, pas les fichiers. Garde-le privé. La tâche copie les versions présentes à l’heure prévue et ignore les noms déjà présents à destination. Gère ou annule cette tâche dans Windows.</small></div>');
 const pick=$('winFiles51');pick.onchange=()=>$('winList51').textContent=Array.from(pick.files,f=>f.name).join(' · ');
 $('winCreate51').onclick=()=>{try{
 const path=id=>$(id).value.trim().replace(/^"|"$/g,'').replace(/\\+$/,''),date=$('winTime51').value;
 if(!(new Date(date).getTime()>Date.now()))throw Error('Choisis une date future.');
 const xml=xml51(path('winSrc51'),path('winDst51'),Array.from(pick.files,f=>f.name),date);
 const bytes=new Uint8Array(2+2*xml.length);bytes.set([255,254]);const v=new DataView(bytes.buffer);for(let i=0;i<xml.length;i++)v.setUint16(2+i*2,xml.charCodeAt(i),true);
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([bytes],{type:'application/xml'}));a.href=url;a.download='Nomade-'+date.replace(':','h')+'.xml';a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);$('winStatus51').textContent='XML préparé. Importe-le dans Windows pour activer la tâche.'
 }catch(e){$('winStatus51').textContent=e.message}}
}
$('netTest51').onclick=net51;$('planner51').onclick=tasks51;
setInterval(tickTasks51,15000);tickTasks51();

let second51=null,otherSaved51=null,side51=[[],[]],listing51=0;
const otherDB51=(op,value)=>store51(op,value,syncKey+'-second');
async function loadOther51(){
 if(portable||!window.indexedDB)return;
 try{const row=await otherDB51('get');if(!row||second51)return;otherSaved51=row;
 if(await row.handle.queryPermission({mode:'readwrite'})==='granted'&&!second51)second51=row.handle;
 updateSpaces51()}catch{}
}
function updateSpaces51(){$('spaces51').textContent='Espaces'+(root&&second51?' · 2':'')}
async function selectOther51(reconnect=false){
 try{const h=reconnect?otherSaved51.handle:await showDirectoryPicker({id:'nomade-secondary',mode:'readwrite'});
 if(reconnect&&await h.requestPermission({mode:'readwrite'})!=='granted')throw Error('Accès au second dossier refusé.');
 if(root&&await root.isSameEntry(h))throw Error('Choisis deux emplacements différents.');
 if(!reconnect){
 if(otherSaved51&&!confirm('Remplacer le deuxième lien mémorisé ? Les fichiers resteront en place.'))return;
 const prev=otherSaved51;
 if(confirm('Mémoriser le lien vers « '+h.name+' » dans ce profil de navigateur ?')){
 const saved={id:crypto.randomUUID(),handle:h};await otherDB51('set',saved);otherSaved51=saved
 }else if(prev){await otherDB51('forget',prev);otherSaved51=null}
 }
 second51=h;side51[1]=[];updateSpaces51();spaces51()
 }catch(e){if(e.name!=='AbortError')alert(e.message)}
}
function spaces51(){
 modal('Mes deux espaces','<p>Choisis deux dossiers locaux ou déjà synchronisés par tes fournisseurs cloud. Les copies conservent les originaux et ignorent le remplacement des fichiers existants.</p><div id="twins51"></div><small>La capacité cloud dépend du fournisseur. Nomade ne peut pas mesurer le quota en ligne ni confirmer la fin du téléversement.</small>');
 const box=$('twins51');const turn=++listing51;
 if(portable){box.innerHTML='<p>Ce navigateur ne permet pas de garder deux dossiers ouverts. Utilise Chrome ou Edge sur PC. Sur mobile, choisis tes fichiers et partage-les via l’application de stockage.</p>';return}
 const spaces=[root,second51];
 spaces.forEach((base,i)=>{
 const d=document.createElement('section');d.className='space51';
 if(side51[i][0]!==base)side51[i]=base?[base]:[];
 const path=side51[i],dir=path.at(-1),dest=spaces[1-i];
 d.innerHTML='<small>Espace '+(i+1)+'</small><h3>'+esc(dir?path.map(h=>h.name).join(' / '):'Non connecté')+'</h3><div class="row"></div><div class="spaceFiles51"></div>';box.append(d);
 const bar=d.querySelector('.row'),host=d.lastChild;
 bar.append(btn('folder',base?'Changer':'Lier',()=>{if(i)selectOther51();else{$('modal').close();pick()}}));
 if(!base&&i&&otherSaved51)bar.append(btn('refresh','Reconnecter '+otherSaved51.handle.name,()=>selectOther51(true)));
 if(!base&&!i&&saved51)bar.append(btn('refresh','Reconnecter',()=>{$('modal').close();resume51(true)}));
 if(i&&(base||otherSaved51))bar.append(btn('trash','Délier',async()=>{if(!confirm('Oublier le deuxième lien ? Les fichiers resteront intacts.'))return;try{if(otherSaved51)await otherDB51('forget',otherSaved51);second51=null;otherSaved51=null;updateSpaces51();spaces51()}catch(e){alert(e.message)}},'flat'));
 if(!dir)return;
 if(path.length>1)bar.append(btn('folder','Remonter',()=>{path.pop();spaces51()},'flat'));
 const chosen=new Set();
 const copyTo=btn('swap','Copier vers '+(i?'1':'2'),async()=>{
 const to=side51[1-i].at(-1);if(!to||!chosen.size||turn!==listing51)return;
 if(!confirm('Copier '+chosen.size+' élément(s) vers « '+side51[1-i].map(h=>h.name).join(' / ')+' » ? Ce dossier peut être partagé en ligne.'))return;
 try{if(await to.requestPermission({mode:'readwrite'})!=='granted')throw Error('Accès refusé.');
 if(await dir.isSameEntry(to))throw Error('Source et destination identiques.');
 $('modal').close();enqueue([...chosen],to,!!i);go('swap')}catch(e){alert(e.message)}
 },'primary');bar.append(copyTo);copyTo.disabled=true;
 const reload=btn('refresh','Actualiser',spaces51,'flat');bar.append(reload);
 host.textContent='Lecture…';
 (async()=>{let rows=[];for await(const h of dir.values()){if(!box.isConnected||turn!==listing51)return;if(!isBin(h.name))rows.push(h)}
 rows.sort((a,b)=>a.name.localeCompare(b.name,'fr',{numeric:true}));host.replaceChildren();
 const input=document.createElement('input');input.type='search';input.placeholder='Filtrer '+rows.length+' éléments';input.setAttribute('aria-label','Rechercher dans '+dir.name);host.append(input);
 const list=document.createElement('div');host.append(list);
 const show=()=>{list.replaceChildren();let visible=rows.filter(h=>matchName(h.name,input.value));if(!visible.length)list.textContent='Aucun élément';
 for(const h of visible.slice(0,300)){const line=document.createElement('div'),c=document.createElement('input');c.type='checkbox';c.checked=chosen.has(h);c.disabled=!dest;c.setAttribute('aria-label','Sélectionner '+h.name);c.onchange=()=>{c.checked?chosen.add(h):chosen.delete(h);copyTo.disabled=!chosen.size;copyTo.textContent='Copier vers '+(i?'1':'2')+' ('+chosen.size+')'};
 const label=btn(h.kind==='directory'?'folder':'file',h.name,()=>{if(h.kind==='directory'){path.push(h);spaces51()}else c.click()},'flat');line.append(c,label);list.append(line)}
 if(visible.length>300)list.append('Affichage limité aux 300 premiers résultats. Affine le filtre.')};
 input.oninput=show;show()
 })().catch(e=>{host.textContent='Accès indisponible. Reconnecte ce dossier.'})
 })
}
async function fallback51(j){
 try{const to=await second51.resolve(j.d)!==null?root:second51;if(!to||await j.d.isSameEntry(to))return alert('Choisis une autre destination dans Espaces.');
 if(!confirm('Réessayer la copie de « '+j.h.name+' » vers « '+to.name+' » ? Cette destination peut être partagée en ligne.'))return;
 if(await to.requestPermission({mode:'readwrite'})!=='granted')throw Error('Accès refusé.');enqueue([j.h],to,false)
 }catch(e){alert(e.message)}
}
$('spaces51').onclick=spaces51;loadOther51();

function online(){$('net').textContent=navigator.onLine?'Réseau disponible':'Hors connexion'}online();addEventListener('online',online);addEventListener('offline',online);addEventListener('beforeunload',e=>{if(changing||ongoing().length){e.preventDefault();e.returnValue=''}});addEventListener('dragover',e=>e.preventDefault());addEventListener('drop',e=>e.preventDefault());setInterval(()=>{if(ongoing().length)renderTransfers()},650);draw();boot51();



if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(fail);