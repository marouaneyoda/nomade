/* nomade-release-700 */
if(/(?:^#|&)access_token=/.test(location.hash))history.replaceState(null,'',location.pathname+location.search);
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
 $('view').innerHTML=(!pocket.length?'<section class="banner"><div><div class="over">NOMADE 7.0.0</div><h2>Tes fichiers en déplacement</h2><p>Prépare un envoi ou garde des copies dans Hors ligne.</p><button class="primary" id="phonePick">＋ Choisir des fichiers</button></div><svg class="art60" aria-hidden="true" viewBox="0 0 400 300"><circle cx="210" cy="150" r="141" fill="#ffffff0c"/><circle cx="210" cy="150" r="119" stroke="#ffffff40" stroke-dasharray="3 7"/><g transform="rotate(-10 200 150)"><path fill="#f3a448" d="M75 91Q75 72 94 72H156L184 99H309Q326 99 326 119V230H75Z"/><rect x="119" y="61" width="172" height="153" rx="14" fill="#b9c9ff" transform="rotate(16 205 138)"/><rect x="104" y="80" width="174" height="134" rx="11" fill="white" transform="rotate(6 190 135)"/><path d="M133 103L216 112M131 118L248 132" stroke="#b9c5eb" stroke-width="7" stroke-linecap="round"/><path d="M67 131Q65 118 81 118H164L186 136H330Q344 136 341 152L327 223Q324 238 307 238H103Q88 238 85 223Z" fill="#ffcf75"/><path d="M89 151H320" stroke="#ffe0a2" stroke-width="3"/><circle cx="204" cy="190" r="26" fill="#fff4dd"/><path d="M204 204V177M193 188L204 177L215 188" stroke="#cf743a" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></g><circle cx="306" cy="210" r="35" fill="#91ebd8"/><path d="M290 211L301 222L322 199" fill="none" stroke="#14554d" stroke-width="7" stroke-linecap="round"/><path fill="#ffe1a3" d="M70 39L75 55L91 60L75 65L70 81L65 65L49 60L65 55Z"/><circle cx="337" cy="74" r="8" fill="#ccd6ff"/></svg></section>':'<button class="primary" id="phonePick">＋ Ajouter des fichiers</button>')+'<p class="phoneHint">La sélection reste disponible jusqu’au rechargement. Retirer un fichier conserve l’original.'+(portable?' Pour gérer des dossiers, ouvrez ce site dans Chrome ou Edge sur PC.':'')+'</p><div id="phoneBulk" class="row"></div><div id="phoneList"></div>';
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
if(page==='home'){if(root)overview(v);let cats=document.createElement('div');cats.className='tile';for(let [k,[t,b,f]] of Object.entries(types)){let c=btn(k,t,()=>{if(!root){pick();return}chosen.clear();filter=filter===k?'':k;limit=100;draw()},filter===k?'active':'');c.innerHTML='<span class="ico" style="--bg:'+b+';--ink:'+f+'">'+icon(k)+'</span>'+t+'<small>'+(root?items.filter(x=>x.kind===k).length:'')+'</small>';cats.append(c)}if(root)v.append(cats);else{let cards=document.createElement('div');cards.className='cards60';for(let [id,k,t,d] of [['offline60','download','Hors ligne','Retrouve tes copies et leurs versions.'],['studio52','image','Atelier','Renomme, convertis et crée un ZIP.'],['spaces51','folder','Espaces','Copie entre deux dossiers liés.'],['planner51','clock','Tâches','Organise tes prochains transferts.']]){let n=btn(k,t,()=>$(id).click());let p=document.createElement('small');p.textContent=d;n.append(p);cards.append(n)}v.append(cards);return}}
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


// Service Worker désactivé
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations()
    .then(registrations => registrations.forEach(registration => registration.unregister()))
    .catch(() => {});
}
;/*JSZip is dual licensed. At your choice you may use it under the MIT license *or* the GPLv3
license.

The MIT License
===============

Copyright (c) 2009-2016 Stuart Knightley, David Duponchel, Franz Buchinger, António Afonso

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.


*/
/*!

JSZip v3.10.1 - A JavaScript class for generating and reading zip files
<http://stuartk.com/jszip>

(c) 2009-2016 Stuart Knightley <stuart [at] stuartk.com>
Dual licenced under the MIT license or GPLv3. See https://raw.github.com/Stuk/jszip/main/LICENSE.markdown.

JSZip uses the library pako released under the MIT license :
https://github.com/nodeca/pako/blob/main/LICENSE
*/

!function(e){if("object"==typeof exports&&"undefined"!=typeof module)module.exports=e();else if("function"==typeof define&&define.amd)define([],e);else{("undefined"!=typeof window?window:"undefined"!=typeof global?global:"undefined"!=typeof self?self:this).JSZip=e()}}(function(){return function s(a,o,h){function u(r,e){if(!o[r]){if(!a[r]){var t="function"==typeof require&&require;if(!e&&t)return t(r,!0);if(l)return l(r,!0);var n=new Error("Cannot find module '"+r+"'");throw n.code="MODULE_NOT_FOUND",n}var i=o[r]={exports:{}};a[r][0].call(i.exports,function(e){var t=a[r][1][e];return u(t||e)},i,i.exports,s,a,o,h)}return o[r].exports}for(var l="function"==typeof require&&require,e=0;e<h.length;e++)u(h[e]);return u}({1:[function(e,t,r){"use strict";var d=e("./utils"),c=e("./support"),p="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=";r.encode=function(e){for(var t,r,n,i,s,a,o,h=[],u=0,l=e.length,f=l,c="string"!==d.getTypeOf(e);u<e.length;)f=l-u,n=c?(t=e[u++],r=u<l?e[u++]:0,u<l?e[u++]:0):(t=e.charCodeAt(u++),r=u<l?e.charCodeAt(u++):0,u<l?e.charCodeAt(u++):0),i=t>>2,s=(3&t)<<4|r>>4,a=1<f?(15&r)<<2|n>>6:64,o=2<f?63&n:64,h.push(p.charAt(i)+p.charAt(s)+p.charAt(a)+p.charAt(o));return h.join("")},r.decode=function(e){var t,r,n,i,s,a,o=0,h=0,u="data:";if(e.substr(0,u.length)===u)throw new Error("Invalid base64 input, it looks like a data url.");var l,f=3*(e=e.replace(/[^A-Za-z0-9+/=]/g,"")).length/4;if(e.charAt(e.length-1)===p.charAt(64)&&f--,e.charAt(e.length-2)===p.charAt(64)&&f--,f%1!=0)throw new Error("Invalid base64 input, bad content length.");for(l=c.uint8array?new Uint8Array(0|f):new Array(0|f);o<e.length;)t=p.indexOf(e.charAt(o++))<<2|(i=p.indexOf(e.charAt(o++)))>>4,r=(15&i)<<4|(s=p.indexOf(e.charAt(o++)))>>2,n=(3&s)<<6|(a=p.indexOf(e.charAt(o++))),l[h++]=t,64!==s&&(l[h++]=r),64!==a&&(l[h++]=n);return l}},{"./support":30,"./utils":32}],2:[function(e,t,r){"use strict";var n=e("./external"),i=e("./stream/DataWorker"),s=e("./stream/Crc32Probe"),a=e("./stream/DataLengthProbe");function o(e,t,r,n,i){this.compressedSize=e,this.uncompressedSize=t,this.crc32=r,this.compression=n,this.compressedContent=i}o.prototype={getContentWorker:function(){var e=new i(n.Promise.resolve(this.compressedContent)).pipe(this.compression.uncompressWorker()).pipe(new a("data_length")),t=this;return e.on("end",function(){if(this.streamInfo.data_length!==t.uncompressedSize)throw new Error("Bug : uncompressed data size mismatch")}),e},getCompressedWorker:function(){return new i(n.Promise.resolve(this.compressedContent)).withStreamInfo("compressedSize",this.compressedSize).withStreamInfo("uncompressedSize",this.uncompressedSize).withStreamInfo("crc32",this.crc32).withStreamInfo("compression",this.compression)}},o.createWorkerFrom=function(e,t,r){return e.pipe(new s).pipe(new a("uncompressedSize")).pipe(t.compressWorker(r)).pipe(new a("compressedSize")).withStreamInfo("compression",t)},t.exports=o},{"./external":6,"./stream/Crc32Probe":25,"./stream/DataLengthProbe":26,"./stream/DataWorker":27}],3:[function(e,t,r){"use strict";var n=e("./stream/GenericWorker");r.STORE={magic:"\0\0",compressWorker:function(){return new n("STORE compression")},uncompressWorker:function(){return new n("STORE decompression")}},r.DEFLATE=e("./flate")},{"./flate":7,"./stream/GenericWorker":28}],4:[function(e,t,r){"use strict";var n=e("./utils");var o=function(){for(var e,t=[],r=0;r<256;r++){e=r;for(var n=0;n<8;n++)e=1&e?3988292384^e>>>1:e>>>1;t[r]=e}return t}();t.exports=function(e,t){return void 0!==e&&e.length?"string"!==n.getTypeOf(e)?function(e,t,r,n){var i=o,s=n+r;e^=-1;for(var a=n;a<s;a++)e=e>>>8^i[255&(e^t[a])];return-1^e}(0|t,e,e.length,0):function(e,t,r,n){var i=o,s=n+r;e^=-1;for(var a=n;a<s;a++)e=e>>>8^i[255&(e^t.charCodeAt(a))];return-1^e}(0|t,e,e.length,0):0}},{"./utils":32}],5:[function(e,t,r){"use strict";r.base64=!1,r.binary=!1,r.dir=!1,r.createFolders=!0,r.date=null,r.compression=null,r.compressionOptions=null,r.comment=null,r.unixPermissions=null,r.dosPermissions=null},{}],6:[function(e,t,r){"use strict";var n=null;n="undefined"!=typeof Promise?Promise:e("lie"),t.exports={Promise:n}},{lie:37}],7:[function(e,t,r){"use strict";var n="undefined"!=typeof Uint8Array&&"undefined"!=typeof Uint16Array&&"undefined"!=typeof Uint32Array,i=e("pako"),s=e("./utils"),a=e("./stream/GenericWorker"),o=n?"uint8array":"array";function h(e,t){a.call(this,"FlateWorker/"+e),this._pako=null,this._pakoAction=e,this._pakoOptions=t,this.meta={}}r.magic="\b\0",s.inherits(h,a),h.prototype.processChunk=function(e){this.meta=e.meta,null===this._pako&&this._createPako(),this._pako.push(s.transformTo(o,e.data),!1)},h.prototype.flush=function(){a.prototype.flush.call(this),null===this._pako&&this._createPako(),this._pako.push([],!0)},h.prototype.cleanUp=function(){a.prototype.cleanUp.call(this),this._pako=null},h.prototype._createPako=function(){this._pako=new i[this._pakoAction]({raw:!0,level:this._pakoOptions.level||-1});var t=this;this._pako.onData=function(e){t.push({data:e,meta:t.meta})}},r.compressWorker=function(e){return new h("Deflate",e)},r.uncompressWorker=function(){return new h("Inflate",{})}},{"./stream/GenericWorker":28,"./utils":32,pako:38}],8:[function(e,t,r){"use strict";function A(e,t){var r,n="";for(r=0;r<t;r++)n+=String.fromCharCode(255&e),e>>>=8;return n}function n(e,t,r,n,i,s){var a,o,h=e.file,u=e.compression,l=s!==O.utf8encode,f=I.transformTo("string",s(h.name)),c=I.transformTo("string",O.utf8encode(h.name)),d=h.comment,p=I.transformTo("string",s(d)),m=I.transformTo("string",O.utf8encode(d)),_=c.length!==h.name.length,g=m.length!==d.length,b="",v="",y="",w=h.dir,k=h.date,x={crc32:0,compressedSize:0,uncompressedSize:0};t&&!r||(x.crc32=e.crc32,x.compressedSize=e.compressedSize,x.uncompressedSize=e.uncompressedSize);var S=0;t&&(S|=8),l||!_&&!g||(S|=2048);var z=0,C=0;w&&(z|=16),"UNIX"===i?(C=798,z|=function(e,t){var r=e;return e||(r=t?16893:33204),(65535&r)<<16}(h.unixPermissions,w)):(C=20,z|=function(e){return 63&(e||0)}(h.dosPermissions)),a=k.getUTCHours(),a<<=6,a|=k.getUTCMinutes(),a<<=5,a|=k.getUTCSeconds()/2,o=k.getUTCFullYear()-1980,o<<=4,o|=k.getUTCMonth()+1,o<<=5,o|=k.getUTCDate(),_&&(v=A(1,1)+A(B(f),4)+c,b+="up"+A(v.length,2)+v),g&&(y=A(1,1)+A(B(p),4)+m,b+="uc"+A(y.length,2)+y);var E="";return E+="\n\0",E+=A(S,2),E+=u.magic,E+=A(a,2),E+=A(o,2),E+=A(x.crc32,4),E+=A(x.compressedSize,4),E+=A(x.uncompressedSize,4),E+=A(f.length,2),E+=A(b.length,2),{fileRecord:R.LOCAL_FILE_HEADER+E+f+b,dirRecord:R.CENTRAL_FILE_HEADER+A(C,2)+E+A(p.length,2)+"\0\0\0\0"+A(z,4)+A(n,4)+f+b+p}}var I=e("../utils"),i=e("../stream/GenericWorker"),O=e("../utf8"),B=e("../crc32"),R=e("../signature");function s(e,t,r,n){i.call(this,"ZipFileWorker"),this.bytesWritten=0,this.zipComment=t,this.zipPlatform=r,this.encodeFileName=n,this.streamFiles=e,this.accumulate=!1,this.contentBuffer=[],this.dirRecords=[],this.currentSourceOffset=0,this.entriesCount=0,this.currentFile=null,this._sources=[]}I.inherits(s,i),s.prototype.push=function(e){var t=e.meta.percent||0,r=this.entriesCount,n=this._sources.length;this.accumulate?this.contentBuffer.push(e):(this.bytesWritten+=e.data.length,i.prototype.push.call(this,{data:e.data,meta:{currentFile:this.currentFile,percent:r?(t+100*(r-n-1))/r:100}}))},s.prototype.openedSource=function(e){this.currentSourceOffset=this.bytesWritten,this.currentFile=e.file.name;var t=this.streamFiles&&!e.file.dir;if(t){var r=n(e,t,!1,this.currentSourceOffset,this.zipPlatform,this.encodeFileName);this.push({data:r.fileRecord,meta:{percent:0}})}else this.accumulate=!0},s.prototype.closedSource=function(e){this.accumulate=!1;var t=this.streamFiles&&!e.file.dir,r=n(e,t,!0,this.currentSourceOffset,this.zipPlatform,this.encodeFileName);if(this.dirRecords.push(r.dirRecord),t)this.push({data:function(e){return R.DATA_DESCRIPTOR+A(e.crc32,4)+A(e.compressedSize,4)+A(e.uncompressedSize,4)}(e),meta:{percent:100}});else for(this.push({data:r.fileRecord,meta:{percent:0}});this.contentBuffer.length;)this.push(this.contentBuffer.shift());this.currentFile=null},s.prototype.flush=function(){for(var e=this.bytesWritten,t=0;t<this.dirRecords.length;t++)this.push({data:this.dirRecords[t],meta:{percent:100}});var r=this.bytesWritten-e,n=function(e,t,r,n,i){var s=I.transformTo("string",i(n));return R.CENTRAL_DIRECTORY_END+"\0\0\0\0"+A(e,2)+A(e,2)+A(t,4)+A(r,4)+A(s.length,2)+s}(this.dirRecords.length,r,e,this.zipComment,this.encodeFileName);this.push({data:n,meta:{percent:100}})},s.prototype.prepareNextSource=function(){this.previous=this._sources.shift(),this.openedSource(this.previous.streamInfo),this.isPaused?this.previous.pause():this.previous.resume()},s.prototype.registerPrevious=function(e){this._sources.push(e);var t=this;return e.on("data",function(e){t.processChunk(e)}),e.on("end",function(){t.closedSource(t.previous.streamInfo),t._sources.length?t.prepareNextSource():t.end()}),e.on("error",function(e){t.error(e)}),this},s.prototype.resume=function(){return!!i.prototype.resume.call(this)&&(!this.previous&&this._sources.length?(this.prepareNextSource(),!0):this.previous||this._sources.length||this.generatedError?void 0:(this.end(),!0))},s.prototype.error=function(e){var t=this._sources;if(!i.prototype.error.call(this,e))return!1;for(var r=0;r<t.length;r++)try{t[r].error(e)}catch(e){}return!0},s.prototype.lock=function(){i.prototype.lock.call(this);for(var e=this._sources,t=0;t<e.length;t++)e[t].lock()},t.exports=s},{"../crc32":4,"../signature":23,"../stream/GenericWorker":28,"../utf8":31,"../utils":32}],9:[function(e,t,r){"use strict";var u=e("../compressions"),n=e("./ZipFileWorker");r.generateWorker=function(e,a,t){var o=new n(a.streamFiles,t,a.platform,a.encodeFileName),h=0;try{e.forEach(function(e,t){h++;var r=function(e,t){var r=e||t,n=u[r];if(!n)throw new Error(r+" is not a valid compression method !");return n}(t.options.compression,a.compression),n=t.options.compressionOptions||a.compressionOptions||{},i=t.dir,s=t.date;t._compressWorker(r,n).withStreamInfo("file",{name:e,dir:i,date:s,comment:t.comment||"",unixPermissions:t.unixPermissions,dosPermissions:t.dosPermissions}).pipe(o)}),o.entriesCount=h}catch(e){o.error(e)}return o}},{"../compressions":3,"./ZipFileWorker":8}],10:[function(e,t,r){"use strict";function n(){if(!(this instanceof n))return new n;if(arguments.length)throw new Error("The constructor with parameters has been removed in JSZip 3.0, please check the upgrade guide.");this.files=Object.create(null),this.comment=null,this.root="",this.clone=function(){var e=new n;for(var t in this)"function"!=typeof this[t]&&(e[t]=this[t]);return e}}(n.prototype=e("./object")).loadAsync=e("./load"),n.support=e("./support"),n.defaults=e("./defaults"),n.version="3.10.1",n.loadAsync=function(e,t){return(new n).loadAsync(e,t)},n.external=e("./external"),t.exports=n},{"./defaults":5,"./external":6,"./load":11,"./object":15,"./support":30}],11:[function(e,t,r){"use strict";var u=e("./utils"),i=e("./external"),n=e("./utf8"),s=e("./zipEntries"),a=e("./stream/Crc32Probe"),l=e("./nodejsUtils");function f(n){return new i.Promise(function(e,t){var r=n.decompressed.getContentWorker().pipe(new a);r.on("error",function(e){t(e)}).on("end",function(){r.streamInfo.crc32!==n.decompressed.crc32?t(new Error("Corrupted zip : CRC32 mismatch")):e()}).resume()})}t.exports=function(e,o){var h=this;return o=u.extend(o||{},{base64:!1,checkCRC32:!1,optimizedBinaryString:!1,createFolders:!1,decodeFileName:n.utf8decode}),l.isNode&&l.isStream(e)?i.Promise.reject(new Error("JSZip can't accept a stream when loading a zip file.")):u.prepareContent("the loaded zip file",e,!0,o.optimizedBinaryString,o.base64).then(function(e){var t=new s(o);return t.load(e),t}).then(function(e){var t=[i.Promise.resolve(e)],r=e.files;if(o.checkCRC32)for(var n=0;n<r.length;n++)t.push(f(r[n]));return i.Promise.all(t)}).then(function(e){for(var t=e.shift(),r=t.files,n=0;n<r.length;n++){var i=r[n],s=i.fileNameStr,a=u.resolve(i.fileNameStr);h.file(a,i.decompressed,{binary:!0,optimizedBinaryString:!0,date:i.date,dir:i.dir,comment:i.fileCommentStr.length?i.fileCommentStr:null,unixPermissions:i.unixPermissions,dosPermissions:i.dosPermissions,createFolders:o.createFolders}),i.dir||(h.file(a).unsafeOriginalName=s)}return t.zipComment.length&&(h.comment=t.zipComment),h})}},{"./external":6,"./nodejsUtils":14,"./stream/Crc32Probe":25,"./utf8":31,"./utils":32,"./zipEntries":33}],12:[function(e,t,r){"use strict";var n=e("../utils"),i=e("../stream/GenericWorker");function s(e,t){i.call(this,"Nodejs stream input adapter for "+e),this._upstreamEnded=!1,this._bindStream(t)}n.inherits(s,i),s.prototype._bindStream=function(e){var t=this;(this._stream=e).pause(),e.on("data",function(e){t.push({data:e,meta:{percent:0}})}).on("error",function(e){t.isPaused?this.generatedError=e:t.error(e)}).on("end",function(){t.isPaused?t._upstreamEnded=!0:t.end()})},s.prototype.pause=function(){return!!i.prototype.pause.call(this)&&(this._stream.pause(),!0)},s.prototype.resume=function(){return!!i.prototype.resume.call(this)&&(this._upstreamEnded?this.end():this._stream.resume(),!0)},t.exports=s},{"../stream/GenericWorker":28,"../utils":32}],13:[function(e,t,r){"use strict";var i=e("readable-stream").Readable;function n(e,t,r){i.call(this,t),this._helper=e;var n=this;e.on("data",function(e,t){n.push(e)||n._helper.pause(),r&&r(t)}).on("error",function(e){n.emit("error",e)}).on("end",function(){n.push(null)})}e("../utils").inherits(n,i),n.prototype._read=function(){this._helper.resume()},t.exports=n},{"../utils":32,"readable-stream":16}],14:[function(e,t,r){"use strict";t.exports={isNode:"undefined"!=typeof Buffer,newBufferFrom:function(e,t){if(Buffer.from&&Buffer.from!==Uint8Array.from)return Buffer.from(e,t);if("number"==typeof e)throw new Error('The "data" argument must not be a number');return new Buffer(e,t)},allocBuffer:function(e){if(Buffer.alloc)return Buffer.alloc(e);var t=new Buffer(e);return t.fill(0),t},isBuffer:function(e){return Buffer.isBuffer(e)},isStream:function(e){return e&&"function"==typeof e.on&&"function"==typeof e.pause&&"function"==typeof e.resume}}},{}],15:[function(e,t,r){"use strict";function s(e,t,r){var n,i=u.getTypeOf(t),s=u.extend(r||{},f);s.date=s.date||new Date,null!==s.compression&&(s.compression=s.compression.toUpperCase()),"string"==typeof s.unixPermissions&&(s.unixPermissions=parseInt(s.unixPermissions,8)),s.unixPermissions&&16384&s.unixPermissions&&(s.dir=!0),s.dosPermissions&&16&s.dosPermissions&&(s.dir=!0),s.dir&&(e=g(e)),s.createFolders&&(n=_(e))&&b.call(this,n,!0);var a="string"===i&&!1===s.binary&&!1===s.base64;r&&void 0!==r.binary||(s.binary=!a),(t instanceof c&&0===t.uncompressedSize||s.dir||!t||0===t.length)&&(s.base64=!1,s.binary=!0,t="",s.compression="STORE",i="string");var o=null;o=t instanceof c||t instanceof l?t:p.isNode&&p.isStream(t)?new m(e,t):u.prepareContent(e,t,s.binary,s.optimizedBinaryString,s.base64);var h=new d(e,o,s);this.files[e]=h}var i=e("./utf8"),u=e("./utils"),l=e("./stream/GenericWorker"),a=e("./stream/StreamHelper"),f=e("./defaults"),c=e("./compressedObject"),d=e("./zipObject"),o=e("./generate"),p=e("./nodejsUtils"),m=e("./nodejs/NodejsStreamInputAdapter"),_=function(e){"/"===e.slice(-1)&&(e=e.substring(0,e.length-1));var t=e.lastIndexOf("/");return 0<t?e.substring(0,t):""},g=function(e){return"/"!==e.slice(-1)&&(e+="/"),e},b=function(e,t){return t=void 0!==t?t:f.createFolders,e=g(e),this.files[e]||s.call(this,e,null,{dir:!0,createFolders:t}),this.files[e]};function h(e){return"[object RegExp]"===Object.prototype.toString.call(e)}var n={load:function(){throw new Error("This method has been removed in JSZip 3.0, please check the upgrade guide.")},forEach:function(e){var t,r,n;for(t in this.files)n=this.files[t],(r=t.slice(this.root.length,t.length))&&t.slice(0,this.root.length)===this.root&&e(r,n)},filter:function(r){var n=[];return this.forEach(function(e,t){r(e,t)&&n.push(t)}),n},file:function(e,t,r){if(1!==arguments.length)return e=this.root+e,s.call(this,e,t,r),this;if(h(e)){var n=e;return this.filter(function(e,t){return!t.dir&&n.test(e)})}var i=this.files[this.root+e];return i&&!i.dir?i:null},folder:function(r){if(!r)return this;if(h(r))return this.filter(function(e,t){return t.dir&&r.test(e)});var e=this.root+r,t=b.call(this,e),n=this.clone();return n.root=t.name,n},remove:function(r){r=this.root+r;var e=this.files[r];if(e||("/"!==r.slice(-1)&&(r+="/"),e=this.files[r]),e&&!e.dir)delete this.files[r];else for(var t=this.filter(function(e,t){return t.name.slice(0,r.length)===r}),n=0;n<t.length;n++)delete this.files[t[n].name];return this},generate:function(){throw new Error("This method has been removed in JSZip 3.0, please check the upgrade guide.")},generateInternalStream:function(e){var t,r={};try{if((r=u.extend(e||{},{streamFiles:!1,compression:"STORE",compressionOptions:null,type:"",platform:"DOS",comment:null,mimeType:"application/zip",encodeFileName:i.utf8encode})).type=r.type.toLowerCase(),r.compression=r.compression.toUpperCase(),"binarystring"===r.type&&(r.type="string"),!r.type)throw new Error("No output type specified.");u.checkSupport(r.type),"darwin"!==r.platform&&"freebsd"!==r.platform&&"linux"!==r.platform&&"sunos"!==r.platform||(r.platform="UNIX"),"win32"===r.platform&&(r.platform="DOS");var n=r.comment||this.comment||"";t=o.generateWorker(this,r,n)}catch(e){(t=new l("error")).error(e)}return new a(t,r.type||"string",r.mimeType)},generateAsync:function(e,t){return this.generateInternalStream(e).accumulate(t)},generateNodeStream:function(e,t){return(e=e||{}).type||(e.type="nodebuffer"),this.generateInternalStream(e).toNodejsStream(t)}};t.exports=n},{"./compressedObject":2,"./defaults":5,"./generate":9,"./nodejs/NodejsStreamInputAdapter":12,"./nodejsUtils":14,"./stream/GenericWorker":28,"./stream/StreamHelper":29,"./utf8":31,"./utils":32,"./zipObject":35}],16:[function(e,t,r){"use strict";t.exports=e("stream")},{stream:void 0}],17:[function(e,t,r){"use strict";var n=e("./DataReader");function i(e){n.call(this,e);for(var t=0;t<this.data.length;t++)e[t]=255&e[t]}e("../utils").inherits(i,n),i.prototype.byteAt=function(e){return this.data[this.zero+e]},i.prototype.lastIndexOfSignature=function(e){for(var t=e.charCodeAt(0),r=e.charCodeAt(1),n=e.charCodeAt(2),i=e.charCodeAt(3),s=this.length-4;0<=s;--s)if(this.data[s]===t&&this.data[s+1]===r&&this.data[s+2]===n&&this.data[s+3]===i)return s-this.zero;return-1},i.prototype.readAndCheckSignature=function(e){var t=e.charCodeAt(0),r=e.charCodeAt(1),n=e.charCodeAt(2),i=e.charCodeAt(3),s=this.readData(4);return t===s[0]&&r===s[1]&&n===s[2]&&i===s[3]},i.prototype.readData=function(e){if(this.checkOffset(e),0===e)return[];var t=this.data.slice(this.zero+this.index,this.zero+this.index+e);return this.index+=e,t},t.exports=i},{"../utils":32,"./DataReader":18}],18:[function(e,t,r){"use strict";var n=e("../utils");function i(e){this.data=e,this.length=e.length,this.index=0,this.zero=0}i.prototype={checkOffset:function(e){this.checkIndex(this.index+e)},checkIndex:function(e){if(this.length<this.zero+e||e<0)throw new Error("End of data reached (data length = "+this.length+", asked index = "+e+"). Corrupted zip ?")},setIndex:function(e){this.checkIndex(e),this.index=e},skip:function(e){this.setIndex(this.index+e)},byteAt:function(){},readInt:function(e){var t,r=0;for(this.checkOffset(e),t=this.index+e-1;t>=this.index;t--)r=(r<<8)+this.byteAt(t);return this.index+=e,r},readString:function(e){return n.transformTo("string",this.readData(e))},readData:function(){},lastIndexOfSignature:function(){},readAndCheckSignature:function(){},readDate:function(){var e=this.readInt(4);return new Date(Date.UTC(1980+(e>>25&127),(e>>21&15)-1,e>>16&31,e>>11&31,e>>5&63,(31&e)<<1))}},t.exports=i},{"../utils":32}],19:[function(e,t,r){"use strict";var n=e("./Uint8ArrayReader");function i(e){n.call(this,e)}e("../utils").inherits(i,n),i.prototype.readData=function(e){this.checkOffset(e);var t=this.data.slice(this.zero+this.index,this.zero+this.index+e);return this.index+=e,t},t.exports=i},{"../utils":32,"./Uint8ArrayReader":21}],20:[function(e,t,r){"use strict";var n=e("./DataReader");function i(e){n.call(this,e)}e("../utils").inherits(i,n),i.prototype.byteAt=function(e){return this.data.charCodeAt(this.zero+e)},i.prototype.lastIndexOfSignature=function(e){return this.data.lastIndexOf(e)-this.zero},i.prototype.readAndCheckSignature=function(e){return e===this.readData(4)},i.prototype.readData=function(e){this.checkOffset(e);var t=this.data.slice(this.zero+this.index,this.zero+this.index+e);return this.index+=e,t},t.exports=i},{"../utils":32,"./DataReader":18}],21:[function(e,t,r){"use strict";var n=e("./ArrayReader");function i(e){n.call(this,e)}e("../utils").inherits(i,n),i.prototype.readData=function(e){if(this.checkOffset(e),0===e)return new Uint8Array(0);var t=this.data.subarray(this.zero+this.index,this.zero+this.index+e);return this.index+=e,t},t.exports=i},{"../utils":32,"./ArrayReader":17}],22:[function(e,t,r){"use strict";var n=e("../utils"),i=e("../support"),s=e("./ArrayReader"),a=e("./StringReader"),o=e("./NodeBufferReader"),h=e("./Uint8ArrayReader");t.exports=function(e){var t=n.getTypeOf(e);return n.checkSupport(t),"string"!==t||i.uint8array?"nodebuffer"===t?new o(e):i.uint8array?new h(n.transformTo("uint8array",e)):new s(n.transformTo("array",e)):new a(e)}},{"../support":30,"../utils":32,"./ArrayReader":17,"./NodeBufferReader":19,"./StringReader":20,"./Uint8ArrayReader":21}],23:[function(e,t,r){"use strict";r.LOCAL_FILE_HEADER="PK",r.CENTRAL_FILE_HEADER="PK",r.CENTRAL_DIRECTORY_END="PK",r.ZIP64_CENTRAL_DIRECTORY_LOCATOR="PK",r.ZIP64_CENTRAL_DIRECTORY_END="PK",r.DATA_DESCRIPTOR="PK\b"},{}],24:[function(e,t,r){"use strict";var n=e("./GenericWorker"),i=e("../utils");function s(e){n.call(this,"ConvertWorker to "+e),this.destType=e}i.inherits(s,n),s.prototype.processChunk=function(e){this.push({data:i.transformTo(this.destType,e.data),meta:e.meta})},t.exports=s},{"../utils":32,"./GenericWorker":28}],25:[function(e,t,r){"use strict";var n=e("./GenericWorker"),i=e("../crc32");function s(){n.call(this,"Crc32Probe"),this.withStreamInfo("crc32",0)}e("../utils").inherits(s,n),s.prototype.processChunk=function(e){this.streamInfo.crc32=i(e.data,this.streamInfo.crc32||0),this.push(e)},t.exports=s},{"../crc32":4,"../utils":32,"./GenericWorker":28}],26:[function(e,t,r){"use strict";var n=e("../utils"),i=e("./GenericWorker");function s(e){i.call(this,"DataLengthProbe for "+e),this.propName=e,this.withStreamInfo(e,0)}n.inherits(s,i),s.prototype.processChunk=function(e){if(e){var t=this.streamInfo[this.propName]||0;this.streamInfo[this.propName]=t+e.data.length}i.prototype.processChunk.call(this,e)},t.exports=s},{"../utils":32,"./GenericWorker":28}],27:[function(e,t,r){"use strict";var n=e("../utils"),i=e("./GenericWorker");function s(e){i.call(this,"DataWorker");var t=this;this.dataIsReady=!1,this.index=0,this.max=0,this.data=null,this.type="",this._tickScheduled=!1,e.then(function(e){t.dataIsReady=!0,t.data=e,t.max=e&&e.length||0,t.type=n.getTypeOf(e),t.isPaused||t._tickAndRepeat()},function(e){t.error(e)})}n.inherits(s,i),s.prototype.cleanUp=function(){i.prototype.cleanUp.call(this),this.data=null},s.prototype.resume=function(){return!!i.prototype.resume.call(this)&&(!this._tickScheduled&&this.dataIsReady&&(this._tickScheduled=!0,n.delay(this._tickAndRepeat,[],this)),!0)},s.prototype._tickAndRepeat=function(){this._tickScheduled=!1,this.isPaused||this.isFinished||(this._tick(),this.isFinished||(n.delay(this._tickAndRepeat,[],this),this._tickScheduled=!0))},s.prototype._tick=function(){if(this.isPaused||this.isFinished)return!1;var e=null,t=Math.min(this.max,this.index+16384);if(this.index>=this.max)return this.end();switch(this.type){case"string":e=this.data.substring(this.index,t);break;case"uint8array":e=this.data.subarray(this.index,t);break;case"array":case"nodebuffer":e=this.data.slice(this.index,t)}return this.index=t,this.push({data:e,meta:{percent:this.max?this.index/this.max*100:0}})},t.exports=s},{"../utils":32,"./GenericWorker":28}],28:[function(e,t,r){"use strict";function n(e){this.name=e||"default",this.streamInfo={},this.generatedError=null,this.extraStreamInfo={},this.isPaused=!0,this.isFinished=!1,this.isLocked=!1,this._listeners={data:[],end:[],error:[]},this.previous=null}n.prototype={push:function(e){this.emit("data",e)},end:function(){if(this.isFinished)return!1;this.flush();try{this.emit("end"),this.cleanUp(),this.isFinished=!0}catch(e){this.emit("error",e)}return!0},error:function(e){return!this.isFinished&&(this.isPaused?this.generatedError=e:(this.isFinished=!0,this.emit("error",e),this.previous&&this.previous.error(e),this.cleanUp()),!0)},on:function(e,t){return this._listeners[e].push(t),this},cleanUp:function(){this.streamInfo=this.generatedError=this.extraStreamInfo=null,this._listeners=[]},emit:function(e,t){if(this._listeners[e])for(var r=0;r<this._listeners[e].length;r++)this._listeners[e][r].call(this,t)},pipe:function(e){return e.registerPrevious(this)},registerPrevious:function(e){if(this.isLocked)throw new Error("The stream '"+this+"' has already been used.");this.streamInfo=e.streamInfo,this.mergeStreamInfo(),this.previous=e;var t=this;return e.on("data",function(e){t.processChunk(e)}),e.on("end",function(){t.end()}),e.on("error",function(e){t.error(e)}),this},pause:function(){return!this.isPaused&&!this.isFinished&&(this.isPaused=!0,this.previous&&this.previous.pause(),!0)},resume:function(){if(!this.isPaused||this.isFinished)return!1;var e=this.isPaused=!1;return this.generatedError&&(this.error(this.generatedError),e=!0),this.previous&&this.previous.resume(),!e},flush:function(){},processChunk:function(e){this.push(e)},withStreamInfo:function(e,t){return this.extraStreamInfo[e]=t,this.mergeStreamInfo(),this},mergeStreamInfo:function(){for(var e in this.extraStreamInfo)Object.prototype.hasOwnProperty.call(this.extraStreamInfo,e)&&(this.streamInfo[e]=this.extraStreamInfo[e])},lock:function(){if(this.isLocked)throw new Error("The stream '"+this+"' has already been used.");this.isLocked=!0,this.previous&&this.previous.lock()},toString:function(){var e="Worker "+this.name;return this.previous?this.previous+" -> "+e:e}},t.exports=n},{}],29:[function(e,t,r){"use strict";var h=e("../utils"),i=e("./ConvertWorker"),s=e("./GenericWorker"),u=e("../base64"),n=e("../support"),a=e("../external"),o=null;if(n.nodestream)try{o=e("../nodejs/NodejsStreamOutputAdapter")}catch(e){}function l(e,o){return new a.Promise(function(t,r){var n=[],i=e._internalType,s=e._outputType,a=e._mimeType;e.on("data",function(e,t){n.push(e),o&&o(t)}).on("error",function(e){n=[],r(e)}).on("end",function(){try{var e=function(e,t,r){switch(e){case"blob":return h.newBlob(h.transformTo("arraybuffer",t),r);case"base64":return u.encode(t);default:return h.transformTo(e,t)}}(s,function(e,t){var r,n=0,i=null,s=0;for(r=0;r<t.length;r++)s+=t[r].length;switch(e){case"string":return t.join("");case"array":return Array.prototype.concat.apply([],t);case"uint8array":for(i=new Uint8Array(s),r=0;r<t.length;r++)i.set(t[r],n),n+=t[r].length;return i;case"nodebuffer":return Buffer.concat(t);default:throw new Error("concat : unsupported type '"+e+"'")}}(i,n),a);t(e)}catch(e){r(e)}n=[]}).resume()})}function f(e,t,r){var n=t;switch(t){case"blob":case"arraybuffer":n="uint8array";break;case"base64":n="string"}try{this._internalType=n,this._outputType=t,this._mimeType=r,h.checkSupport(n),this._worker=e.pipe(new i(n)),e.lock()}catch(e){this._worker=new s("error"),this._worker.error(e)}}f.prototype={accumulate:function(e){return l(this,e)},on:function(e,t){var r=this;return"data"===e?this._worker.on(e,function(e){t.call(r,e.data,e.meta)}):this._worker.on(e,function(){h.delay(t,arguments,r)}),this},resume:function(){return h.delay(this._worker.resume,[],this._worker),this},pause:function(){return this._worker.pause(),this},toNodejsStream:function(e){if(h.checkSupport("nodestream"),"nodebuffer"!==this._outputType)throw new Error(this._outputType+" is not supported by this method");return new o(this,{objectMode:"nodebuffer"!==this._outputType},e)}},t.exports=f},{"../base64":1,"../external":6,"../nodejs/NodejsStreamOutputAdapter":13,"../support":30,"../utils":32,"./ConvertWorker":24,"./GenericWorker":28}],30:[function(e,t,r){"use strict";if(r.base64=!0,r.array=!0,r.string=!0,r.arraybuffer="undefined"!=typeof ArrayBuffer&&"undefined"!=typeof Uint8Array,r.nodebuffer="undefined"!=typeof Buffer,r.uint8array="undefined"!=typeof Uint8Array,"undefined"==typeof ArrayBuffer)r.blob=!1;else{var n=new ArrayBuffer(0);try{r.blob=0===new Blob([n],{type:"application/zip"}).size}catch(e){try{var i=new(self.BlobBuilder||self.WebKitBlobBuilder||self.MozBlobBuilder||self.MSBlobBuilder);i.append(n),r.blob=0===i.getBlob("application/zip").size}catch(e){r.blob=!1}}}try{r.nodestream=!!e("readable-stream").Readable}catch(e){r.nodestream=!1}},{"readable-stream":16}],31:[function(e,t,s){"use strict";for(var o=e("./utils"),h=e("./support"),r=e("./nodejsUtils"),n=e("./stream/GenericWorker"),u=new Array(256),i=0;i<256;i++)u[i]=252<=i?6:248<=i?5:240<=i?4:224<=i?3:192<=i?2:1;u[254]=u[254]=1;function a(){n.call(this,"utf-8 decode"),this.leftOver=null}function l(){n.call(this,"utf-8 encode")}s.utf8encode=function(e){return h.nodebuffer?r.newBufferFrom(e,"utf-8"):function(e){var t,r,n,i,s,a=e.length,o=0;for(i=0;i<a;i++)55296==(64512&(r=e.charCodeAt(i)))&&i+1<a&&56320==(64512&(n=e.charCodeAt(i+1)))&&(r=65536+(r-55296<<10)+(n-56320),i++),o+=r<128?1:r<2048?2:r<65536?3:4;for(t=h.uint8array?new Uint8Array(o):new Array(o),i=s=0;s<o;i++)55296==(64512&(r=e.charCodeAt(i)))&&i+1<a&&56320==(64512&(n=e.charCodeAt(i+1)))&&(r=65536+(r-55296<<10)+(n-56320),i++),r<128?t[s++]=r:(r<2048?t[s++]=192|r>>>6:(r<65536?t[s++]=224|r>>>12:(t[s++]=240|r>>>18,t[s++]=128|r>>>12&63),t[s++]=128|r>>>6&63),t[s++]=128|63&r);return t}(e)},s.utf8decode=function(e){return h.nodebuffer?o.transformTo("nodebuffer",e).toString("utf-8"):function(e){var t,r,n,i,s=e.length,a=new Array(2*s);for(t=r=0;t<s;)if((n=e[t++])<128)a[r++]=n;else if(4<(i=u[n]))a[r++]=65533,t+=i-1;else{for(n&=2===i?31:3===i?15:7;1<i&&t<s;)n=n<<6|63&e[t++],i--;1<i?a[r++]=65533:n<65536?a[r++]=n:(n-=65536,a[r++]=55296|n>>10&1023,a[r++]=56320|1023&n)}return a.length!==r&&(a.subarray?a=a.subarray(0,r):a.length=r),o.applyFromCharCode(a)}(e=o.transformTo(h.uint8array?"uint8array":"array",e))},o.inherits(a,n),a.prototype.processChunk=function(e){var t=o.transformTo(h.uint8array?"uint8array":"array",e.data);if(this.leftOver&&this.leftOver.length){if(h.uint8array){var r=t;(t=new Uint8Array(r.length+this.leftOver.length)).set(this.leftOver,0),t.set(r,this.leftOver.length)}else t=this.leftOver.concat(t);this.leftOver=null}var n=function(e,t){var r;for((t=t||e.length)>e.length&&(t=e.length),r=t-1;0<=r&&128==(192&e[r]);)r--;return r<0?t:0===r?t:r+u[e[r]]>t?r:t}(t),i=t;n!==t.length&&(h.uint8array?(i=t.subarray(0,n),this.leftOver=t.subarray(n,t.length)):(i=t.slice(0,n),this.leftOver=t.slice(n,t.length))),this.push({data:s.utf8decode(i),meta:e.meta})},a.prototype.flush=function(){this.leftOver&&this.leftOver.length&&(this.push({data:s.utf8decode(this.leftOver),meta:{}}),this.leftOver=null)},s.Utf8DecodeWorker=a,o.inherits(l,n),l.prototype.processChunk=function(e){this.push({data:s.utf8encode(e.data),meta:e.meta})},s.Utf8EncodeWorker=l},{"./nodejsUtils":14,"./stream/GenericWorker":28,"./support":30,"./utils":32}],32:[function(e,t,a){"use strict";var o=e("./support"),h=e("./base64"),r=e("./nodejsUtils"),u=e("./external");function n(e){return e}function l(e,t){for(var r=0;r<e.length;++r)t[r]=255&e.charCodeAt(r);return t}e("setimmediate"),a.newBlob=function(t,r){a.checkSupport("blob");try{return new Blob([t],{type:r})}catch(e){try{var n=new(self.BlobBuilder||self.WebKitBlobBuilder||self.MozBlobBuilder||self.MSBlobBuilder);return n.append(t),n.getBlob(r)}catch(e){throw new Error("Bug : can't construct the Blob.")}}};var i={stringifyByChunk:function(e,t,r){var n=[],i=0,s=e.length;if(s<=r)return String.fromCharCode.apply(null,e);for(;i<s;)"array"===t||"nodebuffer"===t?n.push(String.fromCharCode.apply(null,e.slice(i,Math.min(i+r,s)))):n.push(String.fromCharCode.apply(null,e.subarray(i,Math.min(i+r,s)))),i+=r;return n.join("")},stringifyByChar:function(e){for(var t="",r=0;r<e.length;r++)t+=String.fromCharCode(e[r]);return t},applyCanBeUsed:{uint8array:function(){try{return o.uint8array&&1===String.fromCharCode.apply(null,new Uint8Array(1)).length}catch(e){return!1}}(),nodebuffer:function(){try{return o.nodebuffer&&1===String.fromCharCode.apply(null,r.allocBuffer(1)).length}catch(e){return!1}}()}};function s(e){var t=65536,r=a.getTypeOf(e),n=!0;if("uint8array"===r?n=i.applyCanBeUsed.uint8array:"nodebuffer"===r&&(n=i.applyCanBeUsed.nodebuffer),n)for(;1<t;)try{return i.stringifyByChunk(e,r,t)}catch(e){t=Math.floor(t/2)}return i.stringifyByChar(e)}function f(e,t){for(var r=0;r<e.length;r++)t[r]=e[r];return t}a.applyFromCharCode=s;var c={};c.string={string:n,array:function(e){return l(e,new Array(e.length))},arraybuffer:function(e){return c.string.uint8array(e).buffer},uint8array:function(e){return l(e,new Uint8Array(e.length))},nodebuffer:function(e){return l(e,r.allocBuffer(e.length))}},c.array={string:s,array:n,arraybuffer:function(e){return new Uint8Array(e).buffer},uint8array:function(e){return new Uint8Array(e)},nodebuffer:function(e){return r.newBufferFrom(e)}},c.arraybuffer={string:function(e){return s(new Uint8Array(e))},array:function(e){return f(new Uint8Array(e),new Array(e.byteLength))},arraybuffer:n,uint8array:function(e){return new Uint8Array(e)},nodebuffer:function(e){return r.newBufferFrom(new Uint8Array(e))}},c.uint8array={string:s,array:function(e){return f(e,new Array(e.length))},arraybuffer:function(e){return e.buffer},uint8array:n,nodebuffer:function(e){return r.newBufferFrom(e)}},c.nodebuffer={string:s,array:function(e){return f(e,new Array(e.length))},arraybuffer:function(e){return c.nodebuffer.uint8array(e).buffer},uint8array:function(e){return f(e,new Uint8Array(e.length))},nodebuffer:n},a.transformTo=function(e,t){if(t=t||"",!e)return t;a.checkSupport(e);var r=a.getTypeOf(t);return c[r][e](t)},a.resolve=function(e){for(var t=e.split("/"),r=[],n=0;n<t.length;n++){var i=t[n];"."===i||""===i&&0!==n&&n!==t.length-1||(".."===i?r.pop():r.push(i))}return r.join("/")},a.getTypeOf=function(e){return"string"==typeof e?"string":"[object Array]"===Object.prototype.toString.call(e)?"array":o.nodebuffer&&r.isBuffer(e)?"nodebuffer":o.uint8array&&e instanceof Uint8Array?"uint8array":o.arraybuffer&&e instanceof ArrayBuffer?"arraybuffer":void 0},a.checkSupport=function(e){if(!o[e.toLowerCase()])throw new Error(e+" is not supported by this platform")},a.MAX_VALUE_16BITS=65535,a.MAX_VALUE_32BITS=-1,a.pretty=function(e){var t,r,n="";for(r=0;r<(e||"").length;r++)n+="\\x"+((t=e.charCodeAt(r))<16?"0":"")+t.toString(16).toUpperCase();return n},a.delay=function(e,t,r){setImmediate(function(){e.apply(r||null,t||[])})},a.inherits=function(e,t){function r(){}r.prototype=t.prototype,e.prototype=new r},a.extend=function(){var e,t,r={};for(e=0;e<arguments.length;e++)for(t in arguments[e])Object.prototype.hasOwnProperty.call(arguments[e],t)&&void 0===r[t]&&(r[t]=arguments[e][t]);return r},a.prepareContent=function(r,e,n,i,s){return u.Promise.resolve(e).then(function(n){return o.blob&&(n instanceof Blob||-1!==["[object File]","[object Blob]"].indexOf(Object.prototype.toString.call(n)))&&"undefined"!=typeof FileReader?new u.Promise(function(t,r){var e=new FileReader;e.onload=function(e){t(e.target.result)},e.onerror=function(e){r(e.target.error)},e.readAsArrayBuffer(n)}):n}).then(function(e){var t=a.getTypeOf(e);return t?("arraybuffer"===t?e=a.transformTo("uint8array",e):"string"===t&&(s?e=h.decode(e):n&&!0!==i&&(e=function(e){return l(e,o.uint8array?new Uint8Array(e.length):new Array(e.length))}(e))),e):u.Promise.reject(new Error("Can't read the data of '"+r+"'. Is it in a supported JavaScript type (String, Blob, ArrayBuffer, etc) ?"))})}},{"./base64":1,"./external":6,"./nodejsUtils":14,"./support":30,setimmediate:54}],33:[function(e,t,r){"use strict";var n=e("./reader/readerFor"),i=e("./utils"),s=e("./signature"),a=e("./zipEntry"),o=e("./support");function h(e){this.files=[],this.loadOptions=e}h.prototype={checkSignature:function(e){if(!this.reader.readAndCheckSignature(e)){this.reader.index-=4;var t=this.reader.readString(4);throw new Error("Corrupted zip or bug: unexpected signature ("+i.pretty(t)+", expected "+i.pretty(e)+")")}},isSignature:function(e,t){var r=this.reader.index;this.reader.setIndex(e);var n=this.reader.readString(4)===t;return this.reader.setIndex(r),n},readBlockEndOfCentral:function(){this.diskNumber=this.reader.readInt(2),this.diskWithCentralDirStart=this.reader.readInt(2),this.centralDirRecordsOnThisDisk=this.reader.readInt(2),this.centralDirRecords=this.reader.readInt(2),this.centralDirSize=this.reader.readInt(4),this.centralDirOffset=this.reader.readInt(4),this.zipCommentLength=this.reader.readInt(2);var e=this.reader.readData(this.zipCommentLength),t=o.uint8array?"uint8array":"array",r=i.transformTo(t,e);this.zipComment=this.loadOptions.decodeFileName(r)},readBlockZip64EndOfCentral:function(){this.zip64EndOfCentralSize=this.reader.readInt(8),this.reader.skip(4),this.diskNumber=this.reader.readInt(4),this.diskWithCentralDirStart=this.reader.readInt(4),this.centralDirRecordsOnThisDisk=this.reader.readInt(8),this.centralDirRecords=this.reader.readInt(8),this.centralDirSize=this.reader.readInt(8),this.centralDirOffset=this.reader.readInt(8),this.zip64ExtensibleData={};for(var e,t,r,n=this.zip64EndOfCentralSize-44;0<n;)e=this.reader.readInt(2),t=this.reader.readInt(4),r=this.reader.readData(t),this.zip64ExtensibleData[e]={id:e,length:t,value:r}},readBlockZip64EndOfCentralLocator:function(){if(this.diskWithZip64CentralDirStart=this.reader.readInt(4),this.relativeOffsetEndOfZip64CentralDir=this.reader.readInt(8),this.disksCount=this.reader.readInt(4),1<this.disksCount)throw new Error("Multi-volumes zip are not supported")},readLocalFiles:function(){var e,t;for(e=0;e<this.files.length;e++)t=this.files[e],this.reader.setIndex(t.localHeaderOffset),this.checkSignature(s.LOCAL_FILE_HEADER),t.readLocalPart(this.reader),t.handleUTF8(),t.processAttributes()},readCentralDir:function(){var e;for(this.reader.setIndex(this.centralDirOffset);this.reader.readAndCheckSignature(s.CENTRAL_FILE_HEADER);)(e=new a({zip64:this.zip64},this.loadOptions)).readCentralPart(this.reader),this.files.push(e);if(this.centralDirRecords!==this.files.length&&0!==this.centralDirRecords&&0===this.files.length)throw new Error("Corrupted zip or bug: expected "+this.centralDirRecords+" records in central dir, got "+this.files.length)},readEndOfCentral:function(){var e=this.reader.lastIndexOfSignature(s.CENTRAL_DIRECTORY_END);if(e<0)throw!this.isSignature(0,s.LOCAL_FILE_HEADER)?new Error("Can't find end of central directory : is this a zip file ? If it is, see https://stuk.github.io/jszip/documentation/howto/read_zip.html"):new Error("Corrupted zip: can't find end of central directory");this.reader.setIndex(e);var t=e;if(this.checkSignature(s.CENTRAL_DIRECTORY_END),this.readBlockEndOfCentral(),this.diskNumber===i.MAX_VALUE_16BITS||this.diskWithCentralDirStart===i.MAX_VALUE_16BITS||this.centralDirRecordsOnThisDisk===i.MAX_VALUE_16BITS||this.centralDirRecords===i.MAX_VALUE_16BITS||this.centralDirSize===i.MAX_VALUE_32BITS||this.centralDirOffset===i.MAX_VALUE_32BITS){if(this.zip64=!0,(e=this.reader.lastIndexOfSignature(s.ZIP64_CENTRAL_DIRECTORY_LOCATOR))<0)throw new Error("Corrupted zip: can't find the ZIP64 end of central directory locator");if(this.reader.setIndex(e),this.checkSignature(s.ZIP64_CENTRAL_DIRECTORY_LOCATOR),this.readBlockZip64EndOfCentralLocator(),!this.isSignature(this.relativeOffsetEndOfZip64CentralDir,s.ZIP64_CENTRAL_DIRECTORY_END)&&(this.relativeOffsetEndOfZip64CentralDir=this.reader.lastIndexOfSignature(s.ZIP64_CENTRAL_DIRECTORY_END),this.relativeOffsetEndOfZip64CentralDir<0))throw new Error("Corrupted zip: can't find the ZIP64 end of central directory");this.reader.setIndex(this.relativeOffsetEndOfZip64CentralDir),this.checkSignature(s.ZIP64_CENTRAL_DIRECTORY_END),this.readBlockZip64EndOfCentral()}var r=this.centralDirOffset+this.centralDirSize;this.zip64&&(r+=20,r+=12+this.zip64EndOfCentralSize);var n=t-r;if(0<n)this.isSignature(t,s.CENTRAL_FILE_HEADER)||(this.reader.zero=n);else if(n<0)throw new Error("Corrupted zip: missing "+Math.abs(n)+" bytes.")},prepareReader:function(e){this.reader=n(e)},load:function(e){this.prepareReader(e),this.readEndOfCentral(),this.readCentralDir(),this.readLocalFiles()}},t.exports=h},{"./reader/readerFor":22,"./signature":23,"./support":30,"./utils":32,"./zipEntry":34}],34:[function(e,t,r){"use strict";var n=e("./reader/readerFor"),s=e("./utils"),i=e("./compressedObject"),a=e("./crc32"),o=e("./utf8"),h=e("./compressions"),u=e("./support");function l(e,t){this.options=e,this.loadOptions=t}l.prototype={isEncrypted:function(){return 1==(1&this.bitFlag)},useUTF8:function(){return 2048==(2048&this.bitFlag)},readLocalPart:function(e){var t,r;if(e.skip(22),this.fileNameLength=e.readInt(2),r=e.readInt(2),this.fileName=e.readData(this.fileNameLength),e.skip(r),-1===this.compressedSize||-1===this.uncompressedSize)throw new Error("Bug or corrupted zip : didn't get enough information from the central directory (compressedSize === -1 || uncompressedSize === -1)");if(null===(t=function(e){for(var t in h)if(Object.prototype.hasOwnProperty.call(h,t)&&h[t].magic===e)return h[t];return null}(this.compressionMethod)))throw new Error("Corrupted zip : compression "+s.pretty(this.compressionMethod)+" unknown (inner file : "+s.transformTo("string",this.fileName)+")");this.decompressed=new i(this.compressedSize,this.uncompressedSize,this.crc32,t,e.readData(this.compressedSize))},readCentralPart:function(e){this.versionMadeBy=e.readInt(2),e.skip(2),this.bitFlag=e.readInt(2),this.compressionMethod=e.readString(2),this.date=e.readDate(),this.crc32=e.readInt(4),this.compressedSize=e.readInt(4),this.uncompressedSize=e.readInt(4);var t=e.readInt(2);if(this.extraFieldsLength=e.readInt(2),this.fileCommentLength=e.readInt(2),this.diskNumberStart=e.readInt(2),this.internalFileAttributes=e.readInt(2),this.externalFileAttributes=e.readInt(4),this.localHeaderOffset=e.readInt(4),this.isEncrypted())throw new Error("Encrypted zip are not supported");e.skip(t),this.readExtraFields(e),this.parseZIP64ExtraField(e),this.fileComment=e.readData(this.fileCommentLength)},processAttributes:function(){this.unixPermissions=null,this.dosPermissions=null;var e=this.versionMadeBy>>8;this.dir=!!(16&this.externalFileAttributes),0==e&&(this.dosPermissions=63&this.externalFileAttributes),3==e&&(this.unixPermissions=this.externalFileAttributes>>16&65535),this.dir||"/"!==this.fileNameStr.slice(-1)||(this.dir=!0)},parseZIP64ExtraField:function(){if(this.extraFields[1]){var e=n(this.extraFields[1].value);this.uncompressedSize===s.MAX_VALUE_32BITS&&(this.uncompressedSize=e.readInt(8)),this.compressedSize===s.MAX_VALUE_32BITS&&(this.compressedSize=e.readInt(8)),this.localHeaderOffset===s.MAX_VALUE_32BITS&&(this.localHeaderOffset=e.readInt(8)),this.diskNumberStart===s.MAX_VALUE_32BITS&&(this.diskNumberStart=e.readInt(4))}},readExtraFields:function(e){var t,r,n,i=e.index+this.extraFieldsLength;for(this.extraFields||(this.extraFields={});e.index+4<i;)t=e.readInt(2),r=e.readInt(2),n=e.readData(r),this.extraFields[t]={id:t,length:r,value:n};e.setIndex(i)},handleUTF8:function(){var e=u.uint8array?"uint8array":"array";if(this.useUTF8())this.fileNameStr=o.utf8decode(this.fileName),this.fileCommentStr=o.utf8decode(this.fileComment);else{var t=this.findExtraFieldUnicodePath();if(null!==t)this.fileNameStr=t;else{var r=s.transformTo(e,this.fileName);this.fileNameStr=this.loadOptions.decodeFileName(r)}var n=this.findExtraFieldUnicodeComment();if(null!==n)this.fileCommentStr=n;else{var i=s.transformTo(e,this.fileComment);this.fileCommentStr=this.loadOptions.decodeFileName(i)}}},findExtraFieldUnicodePath:function(){var e=this.extraFields[28789];if(e){var t=n(e.value);return 1!==t.readInt(1)?null:a(this.fileName)!==t.readInt(4)?null:o.utf8decode(t.readData(e.length-5))}return null},findExtraFieldUnicodeComment:function(){var e=this.extraFields[25461];if(e){var t=n(e.value);return 1!==t.readInt(1)?null:a(this.fileComment)!==t.readInt(4)?null:o.utf8decode(t.readData(e.length-5))}return null}},t.exports=l},{"./compressedObject":2,"./compressions":3,"./crc32":4,"./reader/readerFor":22,"./support":30,"./utf8":31,"./utils":32}],35:[function(e,t,r){"use strict";function n(e,t,r){this.name=e,this.dir=r.dir,this.date=r.date,this.comment=r.comment,this.unixPermissions=r.unixPermissions,this.dosPermissions=r.dosPermissions,this._data=t,this._dataBinary=r.binary,this.options={compression:r.compression,compressionOptions:r.compressionOptions}}var s=e("./stream/StreamHelper"),i=e("./stream/DataWorker"),a=e("./utf8"),o=e("./compressedObject"),h=e("./stream/GenericWorker");n.prototype={internalStream:function(e){var t=null,r="string";try{if(!e)throw new Error("No output type specified.");var n="string"===(r=e.toLowerCase())||"text"===r;"binarystring"!==r&&"text"!==r||(r="string"),t=this._decompressWorker();var i=!this._dataBinary;i&&!n&&(t=t.pipe(new a.Utf8EncodeWorker)),!i&&n&&(t=t.pipe(new a.Utf8DecodeWorker))}catch(e){(t=new h("error")).error(e)}return new s(t,r,"")},async:function(e,t){return this.internalStream(e).accumulate(t)},nodeStream:function(e,t){return this.internalStream(e||"nodebuffer").toNodejsStream(t)},_compressWorker:function(e,t){if(this._data instanceof o&&this._data.compression.magic===e.magic)return this._data.getCompressedWorker();var r=this._decompressWorker();return this._dataBinary||(r=r.pipe(new a.Utf8EncodeWorker)),o.createWorkerFrom(r,e,t)},_decompressWorker:function(){return this._data instanceof o?this._data.getContentWorker():this._data instanceof h?this._data:new i(this._data)}};for(var u=["asText","asBinary","asNodeBuffer","asUint8Array","asArrayBuffer"],l=function(){throw new Error("This method has been removed in JSZip 3.0, please check the upgrade guide.")},f=0;f<u.length;f++)n.prototype[u[f]]=l;t.exports=n},{"./compressedObject":2,"./stream/DataWorker":27,"./stream/GenericWorker":28,"./stream/StreamHelper":29,"./utf8":31}],36:[function(e,l,t){(function(t){"use strict";var r,n,e=t.MutationObserver||t.WebKitMutationObserver;if(e){var i=0,s=new e(u),a=t.document.createTextNode("");s.observe(a,{characterData:!0}),r=function(){a.data=i=++i%2}}else if(t.setImmediate||void 0===t.MessageChannel)r="document"in t&&"onreadystatechange"in t.document.createElement("script")?function(){var e=t.document.createElement("script");e.onreadystatechange=function(){u(),e.onreadystatechange=null,e.parentNode.removeChild(e),e=null},t.document.documentElement.appendChild(e)}:function(){setTimeout(u,0)};else{var o=new t.MessageChannel;o.port1.onmessage=u,r=function(){o.port2.postMessage(0)}}var h=[];function u(){var e,t;n=!0;for(var r=h.length;r;){for(t=h,h=[],e=-1;++e<r;)t[e]();r=h.length}n=!1}l.exports=function(e){1!==h.push(e)||n||r()}}).call(this,"undefined"!=typeof global?global:"undefined"!=typeof self?self:"undefined"!=typeof window?window:{})},{}],37:[function(e,t,r){"use strict";var i=e("immediate");function u(){}var l={},s=["REJECTED"],a=["FULFILLED"],n=["PENDING"];function o(e){if("function"!=typeof e)throw new TypeError("resolver must be a function");this.state=n,this.queue=[],this.outcome=void 0,e!==u&&d(this,e)}function h(e,t,r){this.promise=e,"function"==typeof t&&(this.onFulfilled=t,this.callFulfilled=this.otherCallFulfilled),"function"==typeof r&&(this.onRejected=r,this.callRejected=this.otherCallRejected)}function f(t,r,n){i(function(){var e;try{e=r(n)}catch(e){return l.reject(t,e)}e===t?l.reject(t,new TypeError("Cannot resolve promise with itself")):l.resolve(t,e)})}function c(e){var t=e&&e.then;if(e&&("object"==typeof e||"function"==typeof e)&&"function"==typeof t)return function(){t.apply(e,arguments)}}function d(t,e){var r=!1;function n(e){r||(r=!0,l.reject(t,e))}function i(e){r||(r=!0,l.resolve(t,e))}var s=p(function(){e(i,n)});"error"===s.status&&n(s.value)}function p(e,t){var r={};try{r.value=e(t),r.status="success"}catch(e){r.status="error",r.value=e}return r}(t.exports=o).prototype.finally=function(t){if("function"!=typeof t)return this;var r=this.constructor;return this.then(function(e){return r.resolve(t()).then(function(){return e})},function(e){return r.resolve(t()).then(function(){throw e})})},o.prototype.catch=function(e){return this.then(null,e)},o.prototype.then=function(e,t){if("function"!=typeof e&&this.state===a||"function"!=typeof t&&this.state===s)return this;var r=new this.constructor(u);this.state!==n?f(r,this.state===a?e:t,this.outcome):this.queue.push(new h(r,e,t));return r},h.prototype.callFulfilled=function(e){l.resolve(this.promise,e)},h.prototype.otherCallFulfilled=function(e){f(this.promise,this.onFulfilled,e)},h.prototype.callRejected=function(e){l.reject(this.promise,e)},h.prototype.otherCallRejected=function(e){f(this.promise,this.onRejected,e)},l.resolve=function(e,t){var r=p(c,t);if("error"===r.status)return l.reject(e,r.value);var n=r.value;if(n)d(e,n);else{e.state=a,e.outcome=t;for(var i=-1,s=e.queue.length;++i<s;)e.queue[i].callFulfilled(t)}return e},l.reject=function(e,t){e.state=s,e.outcome=t;for(var r=-1,n=e.queue.length;++r<n;)e.queue[r].callRejected(t);return e},o.resolve=function(e){if(e instanceof this)return e;return l.resolve(new this(u),e)},o.reject=function(e){var t=new this(u);return l.reject(t,e)},o.all=function(e){var r=this;if("[object Array]"!==Object.prototype.toString.call(e))return this.reject(new TypeError("must be an array"));var n=e.length,i=!1;if(!n)return this.resolve([]);var s=new Array(n),a=0,t=-1,o=new this(u);for(;++t<n;)h(e[t],t);return o;function h(e,t){r.resolve(e).then(function(e){s[t]=e,++a!==n||i||(i=!0,l.resolve(o,s))},function(e){i||(i=!0,l.reject(o,e))})}},o.race=function(e){var t=this;if("[object Array]"!==Object.prototype.toString.call(e))return this.reject(new TypeError("must be an array"));var r=e.length,n=!1;if(!r)return this.resolve([]);var i=-1,s=new this(u);for(;++i<r;)a=e[i],t.resolve(a).then(function(e){n||(n=!0,l.resolve(s,e))},function(e){n||(n=!0,l.reject(s,e))});var a;return s}},{immediate:36}],38:[function(e,t,r){"use strict";var n={};(0,e("./lib/utils/common").assign)(n,e("./lib/deflate"),e("./lib/inflate"),e("./lib/zlib/constants")),t.exports=n},{"./lib/deflate":39,"./lib/inflate":40,"./lib/utils/common":41,"./lib/zlib/constants":44}],39:[function(e,t,r){"use strict";var a=e("./zlib/deflate"),o=e("./utils/common"),h=e("./utils/strings"),i=e("./zlib/messages"),s=e("./zlib/zstream"),u=Object.prototype.toString,l=0,f=-1,c=0,d=8;function p(e){if(!(this instanceof p))return new p(e);this.options=o.assign({level:f,method:d,chunkSize:16384,windowBits:15,memLevel:8,strategy:c,to:""},e||{});var t=this.options;t.raw&&0<t.windowBits?t.windowBits=-t.windowBits:t.gzip&&0<t.windowBits&&t.windowBits<16&&(t.windowBits+=16),this.err=0,this.msg="",this.ended=!1,this.chunks=[],this.strm=new s,this.strm.avail_out=0;var r=a.deflateInit2(this.strm,t.level,t.method,t.windowBits,t.memLevel,t.strategy);if(r!==l)throw new Error(i[r]);if(t.header&&a.deflateSetHeader(this.strm,t.header),t.dictionary){var n;if(n="string"==typeof t.dictionary?h.string2buf(t.dictionary):"[object ArrayBuffer]"===u.call(t.dictionary)?new Uint8Array(t.dictionary):t.dictionary,(r=a.deflateSetDictionary(this.strm,n))!==l)throw new Error(i[r]);this._dict_set=!0}}function n(e,t){var r=new p(t);if(r.push(e,!0),r.err)throw r.msg||i[r.err];return r.result}p.prototype.push=function(e,t){var r,n,i=this.strm,s=this.options.chunkSize;if(this.ended)return!1;n=t===~~t?t:!0===t?4:0,"string"==typeof e?i.input=h.string2buf(e):"[object ArrayBuffer]"===u.call(e)?i.input=new Uint8Array(e):i.input=e,i.next_in=0,i.avail_in=i.input.length;do{if(0===i.avail_out&&(i.output=new o.Buf8(s),i.next_out=0,i.avail_out=s),1!==(r=a.deflate(i,n))&&r!==l)return this.onEnd(r),!(this.ended=!0);0!==i.avail_out&&(0!==i.avail_in||4!==n&&2!==n)||("string"===this.options.to?this.onData(h.buf2binstring(o.shrinkBuf(i.output,i.next_out))):this.onData(o.shrinkBuf(i.output,i.next_out)))}while((0<i.avail_in||0===i.avail_out)&&1!==r);return 4===n?(r=a.deflateEnd(this.strm),this.onEnd(r),this.ended=!0,r===l):2!==n||(this.onEnd(l),!(i.avail_out=0))},p.prototype.onData=function(e){this.chunks.push(e)},p.prototype.onEnd=function(e){e===l&&("string"===this.options.to?this.result=this.chunks.join(""):this.result=o.flattenChunks(this.chunks)),this.chunks=[],this.err=e,this.msg=this.strm.msg},r.Deflate=p,r.deflate=n,r.deflateRaw=function(e,t){return(t=t||{}).raw=!0,n(e,t)},r.gzip=function(e,t){return(t=t||{}).gzip=!0,n(e,t)}},{"./utils/common":41,"./utils/strings":42,"./zlib/deflate":46,"./zlib/messages":51,"./zlib/zstream":53}],40:[function(e,t,r){"use strict";var c=e("./zlib/inflate"),d=e("./utils/common"),p=e("./utils/strings"),m=e("./zlib/constants"),n=e("./zlib/messages"),i=e("./zlib/zstream"),s=e("./zlib/gzheader"),_=Object.prototype.toString;function a(e){if(!(this instanceof a))return new a(e);this.options=d.assign({chunkSize:16384,windowBits:0,to:""},e||{});var t=this.options;t.raw&&0<=t.windowBits&&t.windowBits<16&&(t.windowBits=-t.windowBits,0===t.windowBits&&(t.windowBits=-15)),!(0<=t.windowBits&&t.windowBits<16)||e&&e.windowBits||(t.windowBits+=32),15<t.windowBits&&t.windowBits<48&&0==(15&t.windowBits)&&(t.windowBits|=15),this.err=0,this.msg="",this.ended=!1,this.chunks=[],this.strm=new i,this.strm.avail_out=0;var r=c.inflateInit2(this.strm,t.windowBits);if(r!==m.Z_OK)throw new Error(n[r]);this.header=new s,c.inflateGetHeader(this.strm,this.header)}function o(e,t){var r=new a(t);if(r.push(e,!0),r.err)throw r.msg||n[r.err];return r.result}a.prototype.push=function(e,t){var r,n,i,s,a,o,h=this.strm,u=this.options.chunkSize,l=this.options.dictionary,f=!1;if(this.ended)return!1;n=t===~~t?t:!0===t?m.Z_FINISH:m.Z_NO_FLUSH,"string"==typeof e?h.input=p.binstring2buf(e):"[object ArrayBuffer]"===_.call(e)?h.input=new Uint8Array(e):h.input=e,h.next_in=0,h.avail_in=h.input.length;do{if(0===h.avail_out&&(h.output=new d.Buf8(u),h.next_out=0,h.avail_out=u),(r=c.inflate(h,m.Z_NO_FLUSH))===m.Z_NEED_DICT&&l&&(o="string"==typeof l?p.string2buf(l):"[object ArrayBuffer]"===_.call(l)?new Uint8Array(l):l,r=c.inflateSetDictionary(this.strm,o)),r===m.Z_BUF_ERROR&&!0===f&&(r=m.Z_OK,f=!1),r!==m.Z_STREAM_END&&r!==m.Z_OK)return this.onEnd(r),!(this.ended=!0);h.next_out&&(0!==h.avail_out&&r!==m.Z_STREAM_END&&(0!==h.avail_in||n!==m.Z_FINISH&&n!==m.Z_SYNC_FLUSH)||("string"===this.options.to?(i=p.utf8border(h.output,h.next_out),s=h.next_out-i,a=p.buf2string(h.output,i),h.next_out=s,h.avail_out=u-s,s&&d.arraySet(h.output,h.output,i,s,0),this.onData(a)):this.onData(d.shrinkBuf(h.output,h.next_out)))),0===h.avail_in&&0===h.avail_out&&(f=!0)}while((0<h.avail_in||0===h.avail_out)&&r!==m.Z_STREAM_END);return r===m.Z_STREAM_END&&(n=m.Z_FINISH),n===m.Z_FINISH?(r=c.inflateEnd(this.strm),this.onEnd(r),this.ended=!0,r===m.Z_OK):n!==m.Z_SYNC_FLUSH||(this.onEnd(m.Z_OK),!(h.avail_out=0))},a.prototype.onData=function(e){this.chunks.push(e)},a.prototype.onEnd=function(e){e===m.Z_OK&&("string"===this.options.to?this.result=this.chunks.join(""):this.result=d.flattenChunks(this.chunks)),this.chunks=[],this.err=e,this.msg=this.strm.msg},r.Inflate=a,r.inflate=o,r.inflateRaw=function(e,t){return(t=t||{}).raw=!0,o(e,t)},r.ungzip=o},{"./utils/common":41,"./utils/strings":42,"./zlib/constants":44,"./zlib/gzheader":47,"./zlib/inflate":49,"./zlib/messages":51,"./zlib/zstream":53}],41:[function(e,t,r){"use strict";var n="undefined"!=typeof Uint8Array&&"undefined"!=typeof Uint16Array&&"undefined"!=typeof Int32Array;r.assign=function(e){for(var t=Array.prototype.slice.call(arguments,1);t.length;){var r=t.shift();if(r){if("object"!=typeof r)throw new TypeError(r+"must be non-object");for(var n in r)r.hasOwnProperty(n)&&(e[n]=r[n])}}return e},r.shrinkBuf=function(e,t){return e.length===t?e:e.subarray?e.subarray(0,t):(e.length=t,e)};var i={arraySet:function(e,t,r,n,i){if(t.subarray&&e.subarray)e.set(t.subarray(r,r+n),i);else for(var s=0;s<n;s++)e[i+s]=t[r+s]},flattenChunks:function(e){var t,r,n,i,s,a;for(t=n=0,r=e.length;t<r;t++)n+=e[t].length;for(a=new Uint8Array(n),t=i=0,r=e.length;t<r;t++)s=e[t],a.set(s,i),i+=s.length;return a}},s={arraySet:function(e,t,r,n,i){for(var s=0;s<n;s++)e[i+s]=t[r+s]},flattenChunks:function(e){return[].concat.apply([],e)}};r.setTyped=function(e){e?(r.Buf8=Uint8Array,r.Buf16=Uint16Array,r.Buf32=Int32Array,r.assign(r,i)):(r.Buf8=Array,r.Buf16=Array,r.Buf32=Array,r.assign(r,s))},r.setTyped(n)},{}],42:[function(e,t,r){"use strict";var h=e("./common"),i=!0,s=!0;try{String.fromCharCode.apply(null,[0])}catch(e){i=!1}try{String.fromCharCode.apply(null,new Uint8Array(1))}catch(e){s=!1}for(var u=new h.Buf8(256),n=0;n<256;n++)u[n]=252<=n?6:248<=n?5:240<=n?4:224<=n?3:192<=n?2:1;function l(e,t){if(t<65537&&(e.subarray&&s||!e.subarray&&i))return String.fromCharCode.apply(null,h.shrinkBuf(e,t));for(var r="",n=0;n<t;n++)r+=String.fromCharCode(e[n]);return r}u[254]=u[254]=1,r.string2buf=function(e){var t,r,n,i,s,a=e.length,o=0;for(i=0;i<a;i++)55296==(64512&(r=e.charCodeAt(i)))&&i+1<a&&56320==(64512&(n=e.charCodeAt(i+1)))&&(r=65536+(r-55296<<10)+(n-56320),i++),o+=r<128?1:r<2048?2:r<65536?3:4;for(t=new h.Buf8(o),i=s=0;s<o;i++)55296==(64512&(r=e.charCodeAt(i)))&&i+1<a&&56320==(64512&(n=e.charCodeAt(i+1)))&&(r=65536+(r-55296<<10)+(n-56320),i++),r<128?t[s++]=r:(r<2048?t[s++]=192|r>>>6:(r<65536?t[s++]=224|r>>>12:(t[s++]=240|r>>>18,t[s++]=128|r>>>12&63),t[s++]=128|r>>>6&63),t[s++]=128|63&r);return t},r.buf2binstring=function(e){return l(e,e.length)},r.binstring2buf=function(e){for(var t=new h.Buf8(e.length),r=0,n=t.length;r<n;r++)t[r]=e.charCodeAt(r);return t},r.buf2string=function(e,t){var r,n,i,s,a=t||e.length,o=new Array(2*a);for(r=n=0;r<a;)if((i=e[r++])<128)o[n++]=i;else if(4<(s=u[i]))o[n++]=65533,r+=s-1;else{for(i&=2===s?31:3===s?15:7;1<s&&r<a;)i=i<<6|63&e[r++],s--;1<s?o[n++]=65533:i<65536?o[n++]=i:(i-=65536,o[n++]=55296|i>>10&1023,o[n++]=56320|1023&i)}return l(o,n)},r.utf8border=function(e,t){var r;for((t=t||e.length)>e.length&&(t=e.length),r=t-1;0<=r&&128==(192&e[r]);)r--;return r<0?t:0===r?t:r+u[e[r]]>t?r:t}},{"./common":41}],43:[function(e,t,r){"use strict";t.exports=function(e,t,r,n){for(var i=65535&e|0,s=e>>>16&65535|0,a=0;0!==r;){for(r-=a=2e3<r?2e3:r;s=s+(i=i+t[n++]|0)|0,--a;);i%=65521,s%=65521}return i|s<<16|0}},{}],44:[function(e,t,r){"use strict";t.exports={Z_NO_FLUSH:0,Z_PARTIAL_FLUSH:1,Z_SYNC_FLUSH:2,Z_FULL_FLUSH:3,Z_FINISH:4,Z_BLOCK:5,Z_TREES:6,Z_OK:0,Z_STREAM_END:1,Z_NEED_DICT:2,Z_ERRNO:-1,Z_STREAM_ERROR:-2,Z_DATA_ERROR:-3,Z_BUF_ERROR:-5,Z_NO_COMPRESSION:0,Z_BEST_SPEED:1,Z_BEST_COMPRESSION:9,Z_DEFAULT_COMPRESSION:-1,Z_FILTERED:1,Z_HUFFMAN_ONLY:2,Z_RLE:3,Z_FIXED:4,Z_DEFAULT_STRATEGY:0,Z_BINARY:0,Z_TEXT:1,Z_UNKNOWN:2,Z_DEFLATED:8}},{}],45:[function(e,t,r){"use strict";var o=function(){for(var e,t=[],r=0;r<256;r++){e=r;for(var n=0;n<8;n++)e=1&e?3988292384^e>>>1:e>>>1;t[r]=e}return t}();t.exports=function(e,t,r,n){var i=o,s=n+r;e^=-1;for(var a=n;a<s;a++)e=e>>>8^i[255&(e^t[a])];return-1^e}},{}],46:[function(e,t,r){"use strict";var h,c=e("../utils/common"),u=e("./trees"),d=e("./adler32"),p=e("./crc32"),n=e("./messages"),l=0,f=4,m=0,_=-2,g=-1,b=4,i=2,v=8,y=9,s=286,a=30,o=19,w=2*s+1,k=15,x=3,S=258,z=S+x+1,C=42,E=113,A=1,I=2,O=3,B=4;function R(e,t){return e.msg=n[t],t}function T(e){return(e<<1)-(4<e?9:0)}function D(e){for(var t=e.length;0<=--t;)e[t]=0}function F(e){var t=e.state,r=t.pending;r>e.avail_out&&(r=e.avail_out),0!==r&&(c.arraySet(e.output,t.pending_buf,t.pending_out,r,e.next_out),e.next_out+=r,t.pending_out+=r,e.total_out+=r,e.avail_out-=r,t.pending-=r,0===t.pending&&(t.pending_out=0))}function N(e,t){u._tr_flush_block(e,0<=e.block_start?e.block_start:-1,e.strstart-e.block_start,t),e.block_start=e.strstart,F(e.strm)}function U(e,t){e.pending_buf[e.pending++]=t}function P(e,t){e.pending_buf[e.pending++]=t>>>8&255,e.pending_buf[e.pending++]=255&t}function L(e,t){var r,n,i=e.max_chain_length,s=e.strstart,a=e.prev_length,o=e.nice_match,h=e.strstart>e.w_size-z?e.strstart-(e.w_size-z):0,u=e.window,l=e.w_mask,f=e.prev,c=e.strstart+S,d=u[s+a-1],p=u[s+a];e.prev_length>=e.good_match&&(i>>=2),o>e.lookahead&&(o=e.lookahead);do{if(u[(r=t)+a]===p&&u[r+a-1]===d&&u[r]===u[s]&&u[++r]===u[s+1]){s+=2,r++;do{}while(u[++s]===u[++r]&&u[++s]===u[++r]&&u[++s]===u[++r]&&u[++s]===u[++r]&&u[++s]===u[++r]&&u[++s]===u[++r]&&u[++s]===u[++r]&&u[++s]===u[++r]&&s<c);if(n=S-(c-s),s=c-S,a<n){if(e.match_start=t,o<=(a=n))break;d=u[s+a-1],p=u[s+a]}}}while((t=f[t&l])>h&&0!=--i);return a<=e.lookahead?a:e.lookahead}function j(e){var t,r,n,i,s,a,o,h,u,l,f=e.w_size;do{if(i=e.window_size-e.lookahead-e.strstart,e.strstart>=f+(f-z)){for(c.arraySet(e.window,e.window,f,f,0),e.match_start-=f,e.strstart-=f,e.block_start-=f,t=r=e.hash_size;n=e.head[--t],e.head[t]=f<=n?n-f:0,--r;);for(t=r=f;n=e.prev[--t],e.prev[t]=f<=n?n-f:0,--r;);i+=f}if(0===e.strm.avail_in)break;if(a=e.strm,o=e.window,h=e.strstart+e.lookahead,u=i,l=void 0,l=a.avail_in,u<l&&(l=u),r=0===l?0:(a.avail_in-=l,c.arraySet(o,a.input,a.next_in,l,h),1===a.state.wrap?a.adler=d(a.adler,o,l,h):2===a.state.wrap&&(a.adler=p(a.adler,o,l,h)),a.next_in+=l,a.total_in+=l,l),e.lookahead+=r,e.lookahead+e.insert>=x)for(s=e.strstart-e.insert,e.ins_h=e.window[s],e.ins_h=(e.ins_h<<e.hash_shift^e.window[s+1])&e.hash_mask;e.insert&&(e.ins_h=(e.ins_h<<e.hash_shift^e.window[s+x-1])&e.hash_mask,e.prev[s&e.w_mask]=e.head[e.ins_h],e.head[e.ins_h]=s,s++,e.insert--,!(e.lookahead+e.insert<x)););}while(e.lookahead<z&&0!==e.strm.avail_in)}function Z(e,t){for(var r,n;;){if(e.lookahead<z){if(j(e),e.lookahead<z&&t===l)return A;if(0===e.lookahead)break}if(r=0,e.lookahead>=x&&(e.ins_h=(e.ins_h<<e.hash_shift^e.window[e.strstart+x-1])&e.hash_mask,r=e.prev[e.strstart&e.w_mask]=e.head[e.ins_h],e.head[e.ins_h]=e.strstart),0!==r&&e.strstart-r<=e.w_size-z&&(e.match_length=L(e,r)),e.match_length>=x)if(n=u._tr_tally(e,e.strstart-e.match_start,e.match_length-x),e.lookahead-=e.match_length,e.match_length<=e.max_lazy_match&&e.lookahead>=x){for(e.match_length--;e.strstart++,e.ins_h=(e.ins_h<<e.hash_shift^e.window[e.strstart+x-1])&e.hash_mask,r=e.prev[e.strstart&e.w_mask]=e.head[e.ins_h],e.head[e.ins_h]=e.strstart,0!=--e.match_length;);e.strstart++}else e.strstart+=e.match_length,e.match_length=0,e.ins_h=e.window[e.strstart],e.ins_h=(e.ins_h<<e.hash_shift^e.window[e.strstart+1])&e.hash_mask;else n=u._tr_tally(e,0,e.window[e.strstart]),e.lookahead--,e.strstart++;if(n&&(N(e,!1),0===e.strm.avail_out))return A}return e.insert=e.strstart<x-1?e.strstart:x-1,t===f?(N(e,!0),0===e.strm.avail_out?O:B):e.last_lit&&(N(e,!1),0===e.strm.avail_out)?A:I}function W(e,t){for(var r,n,i;;){if(e.lookahead<z){if(j(e),e.lookahead<z&&t===l)return A;if(0===e.lookahead)break}if(r=0,e.lookahead>=x&&(e.ins_h=(e.ins_h<<e.hash_shift^e.window[e.strstart+x-1])&e.hash_mask,r=e.prev[e.strstart&e.w_mask]=e.head[e.ins_h],e.head[e.ins_h]=e.strstart),e.prev_length=e.match_length,e.prev_match=e.match_start,e.match_length=x-1,0!==r&&e.prev_length<e.max_lazy_match&&e.strstart-r<=e.w_size-z&&(e.match_length=L(e,r),e.match_length<=5&&(1===e.strategy||e.match_length===x&&4096<e.strstart-e.match_start)&&(e.match_length=x-1)),e.prev_length>=x&&e.match_length<=e.prev_length){for(i=e.strstart+e.lookahead-x,n=u._tr_tally(e,e.strstart-1-e.prev_match,e.prev_length-x),e.lookahead-=e.prev_length-1,e.prev_length-=2;++e.strstart<=i&&(e.ins_h=(e.ins_h<<e.hash_shift^e.window[e.strstart+x-1])&e.hash_mask,r=e.prev[e.strstart&e.w_mask]=e.head[e.ins_h],e.head[e.ins_h]=e.strstart),0!=--e.prev_length;);if(e.match_available=0,e.match_length=x-1,e.strstart++,n&&(N(e,!1),0===e.strm.avail_out))return A}else if(e.match_available){if((n=u._tr_tally(e,0,e.window[e.strstart-1]))&&N(e,!1),e.strstart++,e.lookahead--,0===e.strm.avail_out)return A}else e.match_available=1,e.strstart++,e.lookahead--}return e.match_available&&(n=u._tr_tally(e,0,e.window[e.strstart-1]),e.match_available=0),e.insert=e.strstart<x-1?e.strstart:x-1,t===f?(N(e,!0),0===e.strm.avail_out?O:B):e.last_lit&&(N(e,!1),0===e.strm.avail_out)?A:I}function M(e,t,r,n,i){this.good_length=e,this.max_lazy=t,this.nice_length=r,this.max_chain=n,this.func=i}function H(){this.strm=null,this.status=0,this.pending_buf=null,this.pending_buf_size=0,this.pending_out=0,this.pending=0,this.wrap=0,this.gzhead=null,this.gzindex=0,this.method=v,this.last_flush=-1,this.w_size=0,this.w_bits=0,this.w_mask=0,this.window=null,this.window_size=0,this.prev=null,this.head=null,this.ins_h=0,this.hash_size=0,this.hash_bits=0,this.hash_mask=0,this.hash_shift=0,this.block_start=0,this.match_length=0,this.prev_match=0,this.match_available=0,this.strstart=0,this.match_start=0,this.lookahead=0,this.prev_length=0,this.max_chain_length=0,this.max_lazy_match=0,this.level=0,this.strategy=0,this.good_match=0,this.nice_match=0,this.dyn_ltree=new c.Buf16(2*w),this.dyn_dtree=new c.Buf16(2*(2*a+1)),this.bl_tree=new c.Buf16(2*(2*o+1)),D(this.dyn_ltree),D(this.dyn_dtree),D(this.bl_tree),this.l_desc=null,this.d_desc=null,this.bl_desc=null,this.bl_count=new c.Buf16(k+1),this.heap=new c.Buf16(2*s+1),D(this.heap),this.heap_len=0,this.heap_max=0,this.depth=new c.Buf16(2*s+1),D(this.depth),this.l_buf=0,this.lit_bufsize=0,this.last_lit=0,this.d_buf=0,this.opt_len=0,this.static_len=0,this.matches=0,this.insert=0,this.bi_buf=0,this.bi_valid=0}function G(e){var t;return e&&e.state?(e.total_in=e.total_out=0,e.data_type=i,(t=e.state).pending=0,t.pending_out=0,t.wrap<0&&(t.wrap=-t.wrap),t.status=t.wrap?C:E,e.adler=2===t.wrap?0:1,t.last_flush=l,u._tr_init(t),m):R(e,_)}function K(e){var t=G(e);return t===m&&function(e){e.window_size=2*e.w_size,D(e.head),e.max_lazy_match=h[e.level].max_lazy,e.good_match=h[e.level].good_length,e.nice_match=h[e.level].nice_length,e.max_chain_length=h[e.level].max_chain,e.strstart=0,e.block_start=0,e.lookahead=0,e.insert=0,e.match_length=e.prev_length=x-1,e.match_available=0,e.ins_h=0}(e.state),t}function Y(e,t,r,n,i,s){if(!e)return _;var a=1;if(t===g&&(t=6),n<0?(a=0,n=-n):15<n&&(a=2,n-=16),i<1||y<i||r!==v||n<8||15<n||t<0||9<t||s<0||b<s)return R(e,_);8===n&&(n=9);var o=new H;return(e.state=o).strm=e,o.wrap=a,o.gzhead=null,o.w_bits=n,o.w_size=1<<o.w_bits,o.w_mask=o.w_size-1,o.hash_bits=i+7,o.hash_size=1<<o.hash_bits,o.hash_mask=o.hash_size-1,o.hash_shift=~~((o.hash_bits+x-1)/x),o.window=new c.Buf8(2*o.w_size),o.head=new c.Buf16(o.hash_size),o.prev=new c.Buf16(o.w_size),o.lit_bufsize=1<<i+6,o.pending_buf_size=4*o.lit_bufsize,o.pending_buf=new c.Buf8(o.pending_buf_size),o.d_buf=1*o.lit_bufsize,o.l_buf=3*o.lit_bufsize,o.level=t,o.strategy=s,o.method=r,K(e)}h=[new M(0,0,0,0,function(e,t){var r=65535;for(r>e.pending_buf_size-5&&(r=e.pending_buf_size-5);;){if(e.lookahead<=1){if(j(e),0===e.lookahead&&t===l)return A;if(0===e.lookahead)break}e.strstart+=e.lookahead,e.lookahead=0;var n=e.block_start+r;if((0===e.strstart||e.strstart>=n)&&(e.lookahead=e.strstart-n,e.strstart=n,N(e,!1),0===e.strm.avail_out))return A;if(e.strstart-e.block_start>=e.w_size-z&&(N(e,!1),0===e.strm.avail_out))return A}return e.insert=0,t===f?(N(e,!0),0===e.strm.avail_out?O:B):(e.strstart>e.block_start&&(N(e,!1),e.strm.avail_out),A)}),new M(4,4,8,4,Z),new M(4,5,16,8,Z),new M(4,6,32,32,Z),new M(4,4,16,16,W),new M(8,16,32,32,W),new M(8,16,128,128,W),new M(8,32,128,256,W),new M(32,128,258,1024,W),new M(32,258,258,4096,W)],r.deflateInit=function(e,t){return Y(e,t,v,15,8,0)},r.deflateInit2=Y,r.deflateReset=K,r.deflateResetKeep=G,r.deflateSetHeader=function(e,t){return e&&e.state?2!==e.state.wrap?_:(e.state.gzhead=t,m):_},r.deflate=function(e,t){var r,n,i,s;if(!e||!e.state||5<t||t<0)return e?R(e,_):_;if(n=e.state,!e.output||!e.input&&0!==e.avail_in||666===n.status&&t!==f)return R(e,0===e.avail_out?-5:_);if(n.strm=e,r=n.last_flush,n.last_flush=t,n.status===C)if(2===n.wrap)e.adler=0,U(n,31),U(n,139),U(n,8),n.gzhead?(U(n,(n.gzhead.text?1:0)+(n.gzhead.hcrc?2:0)+(n.gzhead.extra?4:0)+(n.gzhead.name?8:0)+(n.gzhead.comment?16:0)),U(n,255&n.gzhead.time),U(n,n.gzhead.time>>8&255),U(n,n.gzhead.time>>16&255),U(n,n.gzhead.time>>24&255),U(n,9===n.level?2:2<=n.strategy||n.level<2?4:0),U(n,255&n.gzhead.os),n.gzhead.extra&&n.gzhead.extra.length&&(U(n,255&n.gzhead.extra.length),U(n,n.gzhead.extra.length>>8&255)),n.gzhead.hcrc&&(e.adler=p(e.adler,n.pending_buf,n.pending,0)),n.gzindex=0,n.status=69):(U(n,0),U(n,0),U(n,0),U(n,0),U(n,0),U(n,9===n.level?2:2<=n.strategy||n.level<2?4:0),U(n,3),n.status=E);else{var a=v+(n.w_bits-8<<4)<<8;a|=(2<=n.strategy||n.level<2?0:n.level<6?1:6===n.level?2:3)<<6,0!==n.strstart&&(a|=32),a+=31-a%31,n.status=E,P(n,a),0!==n.strstart&&(P(n,e.adler>>>16),P(n,65535&e.adler)),e.adler=1}if(69===n.status)if(n.gzhead.extra){for(i=n.pending;n.gzindex<(65535&n.gzhead.extra.length)&&(n.pending!==n.pending_buf_size||(n.gzhead.hcrc&&n.pending>i&&(e.adler=p(e.adler,n.pending_buf,n.pending-i,i)),F(e),i=n.pending,n.pending!==n.pending_buf_size));)U(n,255&n.gzhead.extra[n.gzindex]),n.gzindex++;n.gzhead.hcrc&&n.pending>i&&(e.adler=p(e.adler,n.pending_buf,n.pending-i,i)),n.gzindex===n.gzhead.extra.length&&(n.gzindex=0,n.status=73)}else n.status=73;if(73===n.status)if(n.gzhead.name){i=n.pending;do{if(n.pending===n.pending_buf_size&&(n.gzhead.hcrc&&n.pending>i&&(e.adler=p(e.adler,n.pending_buf,n.pending-i,i)),F(e),i=n.pending,n.pending===n.pending_buf_size)){s=1;break}s=n.gzindex<n.gzhead.name.length?255&n.gzhead.name.charCodeAt(n.gzindex++):0,U(n,s)}while(0!==s);n.gzhead.hcrc&&n.pending>i&&(e.adler=p(e.adler,n.pending_buf,n.pending-i,i)),0===s&&(n.gzindex=0,n.status=91)}else n.status=91;if(91===n.status)if(n.gzhead.comment){i=n.pending;do{if(n.pending===n.pending_buf_size&&(n.gzhead.hcrc&&n.pending>i&&(e.adler=p(e.adler,n.pending_buf,n.pending-i,i)),F(e),i=n.pending,n.pending===n.pending_buf_size)){s=1;break}s=n.gzindex<n.gzhead.comment.length?255&n.gzhead.comment.charCodeAt(n.gzindex++):0,U(n,s)}while(0!==s);n.gzhead.hcrc&&n.pending>i&&(e.adler=p(e.adler,n.pending_buf,n.pending-i,i)),0===s&&(n.status=103)}else n.status=103;if(103===n.status&&(n.gzhead.hcrc?(n.pending+2>n.pending_buf_size&&F(e),n.pending+2<=n.pending_buf_size&&(U(n,255&e.adler),U(n,e.adler>>8&255),e.adler=0,n.status=E)):n.status=E),0!==n.pending){if(F(e),0===e.avail_out)return n.last_flush=-1,m}else if(0===e.avail_in&&T(t)<=T(r)&&t!==f)return R(e,-5);if(666===n.status&&0!==e.avail_in)return R(e,-5);if(0!==e.avail_in||0!==n.lookahead||t!==l&&666!==n.status){var o=2===n.strategy?function(e,t){for(var r;;){if(0===e.lookahead&&(j(e),0===e.lookahead)){if(t===l)return A;break}if(e.match_length=0,r=u._tr_tally(e,0,e.window[e.strstart]),e.lookahead--,e.strstart++,r&&(N(e,!1),0===e.strm.avail_out))return A}return e.insert=0,t===f?(N(e,!0),0===e.strm.avail_out?O:B):e.last_lit&&(N(e,!1),0===e.strm.avail_out)?A:I}(n,t):3===n.strategy?function(e,t){for(var r,n,i,s,a=e.window;;){if(e.lookahead<=S){if(j(e),e.lookahead<=S&&t===l)return A;if(0===e.lookahead)break}if(e.match_length=0,e.lookahead>=x&&0<e.strstart&&(n=a[i=e.strstart-1])===a[++i]&&n===a[++i]&&n===a[++i]){s=e.strstart+S;do{}while(n===a[++i]&&n===a[++i]&&n===a[++i]&&n===a[++i]&&n===a[++i]&&n===a[++i]&&n===a[++i]&&n===a[++i]&&i<s);e.match_length=S-(s-i),e.match_length>e.lookahead&&(e.match_length=e.lookahead)}if(e.match_length>=x?(r=u._tr_tally(e,1,e.match_length-x),e.lookahead-=e.match_length,e.strstart+=e.match_length,e.match_length=0):(r=u._tr_tally(e,0,e.window[e.strstart]),e.lookahead--,e.strstart++),r&&(N(e,!1),0===e.strm.avail_out))return A}return e.insert=0,t===f?(N(e,!0),0===e.strm.avail_out?O:B):e.last_lit&&(N(e,!1),0===e.strm.avail_out)?A:I}(n,t):h[n.level].func(n,t);if(o!==O&&o!==B||(n.status=666),o===A||o===O)return 0===e.avail_out&&(n.last_flush=-1),m;if(o===I&&(1===t?u._tr_align(n):5!==t&&(u._tr_stored_block(n,0,0,!1),3===t&&(D(n.head),0===n.lookahead&&(n.strstart=0,n.block_start=0,n.insert=0))),F(e),0===e.avail_out))return n.last_flush=-1,m}return t!==f?m:n.wrap<=0?1:(2===n.wrap?(U(n,255&e.adler),U(n,e.adler>>8&255),U(n,e.adler>>16&255),U(n,e.adler>>24&255),U(n,255&e.total_in),U(n,e.total_in>>8&255),U(n,e.total_in>>16&255),U(n,e.total_in>>24&255)):(P(n,e.adler>>>16),P(n,65535&e.adler)),F(e),0<n.wrap&&(n.wrap=-n.wrap),0!==n.pending?m:1)},r.deflateEnd=function(e){var t;return e&&e.state?(t=e.state.status)!==C&&69!==t&&73!==t&&91!==t&&103!==t&&t!==E&&666!==t?R(e,_):(e.state=null,t===E?R(e,-3):m):_},r.deflateSetDictionary=function(e,t){var r,n,i,s,a,o,h,u,l=t.length;if(!e||!e.state)return _;if(2===(s=(r=e.state).wrap)||1===s&&r.status!==C||r.lookahead)return _;for(1===s&&(e.adler=d(e.adler,t,l,0)),r.wrap=0,l>=r.w_size&&(0===s&&(D(r.head),r.strstart=0,r.block_start=0,r.insert=0),u=new c.Buf8(r.w_size),c.arraySet(u,t,l-r.w_size,r.w_size,0),t=u,l=r.w_size),a=e.avail_in,o=e.next_in,h=e.input,e.avail_in=l,e.next_in=0,e.input=t,j(r);r.lookahead>=x;){for(n=r.strstart,i=r.lookahead-(x-1);r.ins_h=(r.ins_h<<r.hash_shift^r.window[n+x-1])&r.hash_mask,r.prev[n&r.w_mask]=r.head[r.ins_h],r.head[r.ins_h]=n,n++,--i;);r.strstart=n,r.lookahead=x-1,j(r)}return r.strstart+=r.lookahead,r.block_start=r.strstart,r.insert=r.lookahead,r.lookahead=0,r.match_length=r.prev_length=x-1,r.match_available=0,e.next_in=o,e.input=h,e.avail_in=a,r.wrap=s,m},r.deflateInfo="pako deflate (from Nodeca project)"},{"../utils/common":41,"./adler32":43,"./crc32":45,"./messages":51,"./trees":52}],47:[function(e,t,r){"use strict";t.exports=function(){this.text=0,this.time=0,this.xflags=0,this.os=0,this.extra=null,this.extra_len=0,this.name="",this.comment="",this.hcrc=0,this.done=!1}},{}],48:[function(e,t,r){"use strict";t.exports=function(e,t){var r,n,i,s,a,o,h,u,l,f,c,d,p,m,_,g,b,v,y,w,k,x,S,z,C;r=e.state,n=e.next_in,z=e.input,i=n+(e.avail_in-5),s=e.next_out,C=e.output,a=s-(t-e.avail_out),o=s+(e.avail_out-257),h=r.dmax,u=r.wsize,l=r.whave,f=r.wnext,c=r.window,d=r.hold,p=r.bits,m=r.lencode,_=r.distcode,g=(1<<r.lenbits)-1,b=(1<<r.distbits)-1;e:do{p<15&&(d+=z[n++]<<p,p+=8,d+=z[n++]<<p,p+=8),v=m[d&g];t:for(;;){if(d>>>=y=v>>>24,p-=y,0===(y=v>>>16&255))C[s++]=65535&v;else{if(!(16&y)){if(0==(64&y)){v=m[(65535&v)+(d&(1<<y)-1)];continue t}if(32&y){r.mode=12;break e}e.msg="invalid literal/length code",r.mode=30;break e}w=65535&v,(y&=15)&&(p<y&&(d+=z[n++]<<p,p+=8),w+=d&(1<<y)-1,d>>>=y,p-=y),p<15&&(d+=z[n++]<<p,p+=8,d+=z[n++]<<p,p+=8),v=_[d&b];r:for(;;){if(d>>>=y=v>>>24,p-=y,!(16&(y=v>>>16&255))){if(0==(64&y)){v=_[(65535&v)+(d&(1<<y)-1)];continue r}e.msg="invalid distance code",r.mode=30;break e}if(k=65535&v,p<(y&=15)&&(d+=z[n++]<<p,(p+=8)<y&&(d+=z[n++]<<p,p+=8)),h<(k+=d&(1<<y)-1)){e.msg="invalid distance too far back",r.mode=30;break e}if(d>>>=y,p-=y,(y=s-a)<k){if(l<(y=k-y)&&r.sane){e.msg="invalid distance too far back",r.mode=30;break e}if(S=c,(x=0)===f){if(x+=u-y,y<w){for(w-=y;C[s++]=c[x++],--y;);x=s-k,S=C}}else if(f<y){if(x+=u+f-y,(y-=f)<w){for(w-=y;C[s++]=c[x++],--y;);if(x=0,f<w){for(w-=y=f;C[s++]=c[x++],--y;);x=s-k,S=C}}}else if(x+=f-y,y<w){for(w-=y;C[s++]=c[x++],--y;);x=s-k,S=C}for(;2<w;)C[s++]=S[x++],C[s++]=S[x++],C[s++]=S[x++],w-=3;w&&(C[s++]=S[x++],1<w&&(C[s++]=S[x++]))}else{for(x=s-k;C[s++]=C[x++],C[s++]=C[x++],C[s++]=C[x++],2<(w-=3););w&&(C[s++]=C[x++],1<w&&(C[s++]=C[x++]))}break}}break}}while(n<i&&s<o);n-=w=p>>3,d&=(1<<(p-=w<<3))-1,e.next_in=n,e.next_out=s,e.avail_in=n<i?i-n+5:5-(n-i),e.avail_out=s<o?o-s+257:257-(s-o),r.hold=d,r.bits=p}},{}],49:[function(e,t,r){"use strict";var I=e("../utils/common"),O=e("./adler32"),B=e("./crc32"),R=e("./inffast"),T=e("./inftrees"),D=1,F=2,N=0,U=-2,P=1,n=852,i=592;function L(e){return(e>>>24&255)+(e>>>8&65280)+((65280&e)<<8)+((255&e)<<24)}function s(){this.mode=0,this.last=!1,this.wrap=0,this.havedict=!1,this.flags=0,this.dmax=0,this.check=0,this.total=0,this.head=null,this.wbits=0,this.wsize=0,this.whave=0,this.wnext=0,this.window=null,this.hold=0,this.bits=0,this.length=0,this.offset=0,this.extra=0,this.lencode=null,this.distcode=null,this.lenbits=0,this.distbits=0,this.ncode=0,this.nlen=0,this.ndist=0,this.have=0,this.next=null,this.lens=new I.Buf16(320),this.work=new I.Buf16(288),this.lendyn=null,this.distdyn=null,this.sane=0,this.back=0,this.was=0}function a(e){var t;return e&&e.state?(t=e.state,e.total_in=e.total_out=t.total=0,e.msg="",t.wrap&&(e.adler=1&t.wrap),t.mode=P,t.last=0,t.havedict=0,t.dmax=32768,t.head=null,t.hold=0,t.bits=0,t.lencode=t.lendyn=new I.Buf32(n),t.distcode=t.distdyn=new I.Buf32(i),t.sane=1,t.back=-1,N):U}function o(e){var t;return e&&e.state?((t=e.state).wsize=0,t.whave=0,t.wnext=0,a(e)):U}function h(e,t){var r,n;return e&&e.state?(n=e.state,t<0?(r=0,t=-t):(r=1+(t>>4),t<48&&(t&=15)),t&&(t<8||15<t)?U:(null!==n.window&&n.wbits!==t&&(n.window=null),n.wrap=r,n.wbits=t,o(e))):U}function u(e,t){var r,n;return e?(n=new s,(e.state=n).window=null,(r=h(e,t))!==N&&(e.state=null),r):U}var l,f,c=!0;function j(e){if(c){var t;for(l=new I.Buf32(512),f=new I.Buf32(32),t=0;t<144;)e.lens[t++]=8;for(;t<256;)e.lens[t++]=9;for(;t<280;)e.lens[t++]=7;for(;t<288;)e.lens[t++]=8;for(T(D,e.lens,0,288,l,0,e.work,{bits:9}),t=0;t<32;)e.lens[t++]=5;T(F,e.lens,0,32,f,0,e.work,{bits:5}),c=!1}e.lencode=l,e.lenbits=9,e.distcode=f,e.distbits=5}function Z(e,t,r,n){var i,s=e.state;return null===s.window&&(s.wsize=1<<s.wbits,s.wnext=0,s.whave=0,s.window=new I.Buf8(s.wsize)),n>=s.wsize?(I.arraySet(s.window,t,r-s.wsize,s.wsize,0),s.wnext=0,s.whave=s.wsize):(n<(i=s.wsize-s.wnext)&&(i=n),I.arraySet(s.window,t,r-n,i,s.wnext),(n-=i)?(I.arraySet(s.window,t,r-n,n,0),s.wnext=n,s.whave=s.wsize):(s.wnext+=i,s.wnext===s.wsize&&(s.wnext=0),s.whave<s.wsize&&(s.whave+=i))),0}r.inflateReset=o,r.inflateReset2=h,r.inflateResetKeep=a,r.inflateInit=function(e){return u(e,15)},r.inflateInit2=u,r.inflate=function(e,t){var r,n,i,s,a,o,h,u,l,f,c,d,p,m,_,g,b,v,y,w,k,x,S,z,C=0,E=new I.Buf8(4),A=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];if(!e||!e.state||!e.output||!e.input&&0!==e.avail_in)return U;12===(r=e.state).mode&&(r.mode=13),a=e.next_out,i=e.output,h=e.avail_out,s=e.next_in,n=e.input,o=e.avail_in,u=r.hold,l=r.bits,f=o,c=h,x=N;e:for(;;)switch(r.mode){case P:if(0===r.wrap){r.mode=13;break}for(;l<16;){if(0===o)break e;o--,u+=n[s++]<<l,l+=8}if(2&r.wrap&&35615===u){E[r.check=0]=255&u,E[1]=u>>>8&255,r.check=B(r.check,E,2,0),l=u=0,r.mode=2;break}if(r.flags=0,r.head&&(r.head.done=!1),!(1&r.wrap)||(((255&u)<<8)+(u>>8))%31){e.msg="incorrect header check",r.mode=30;break}if(8!=(15&u)){e.msg="unknown compression method",r.mode=30;break}if(l-=4,k=8+(15&(u>>>=4)),0===r.wbits)r.wbits=k;else if(k>r.wbits){e.msg="invalid window size",r.mode=30;break}r.dmax=1<<k,e.adler=r.check=1,r.mode=512&u?10:12,l=u=0;break;case 2:for(;l<16;){if(0===o)break e;o--,u+=n[s++]<<l,l+=8}if(r.flags=u,8!=(255&r.flags)){e.msg="unknown compression method",r.mode=30;break}if(57344&r.flags){e.msg="unknown header flags set",r.mode=30;break}r.head&&(r.head.text=u>>8&1),512&r.flags&&(E[0]=255&u,E[1]=u>>>8&255,r.check=B(r.check,E,2,0)),l=u=0,r.mode=3;case 3:for(;l<32;){if(0===o)break e;o--,u+=n[s++]<<l,l+=8}r.head&&(r.head.time=u),512&r.flags&&(E[0]=255&u,E[1]=u>>>8&255,E[2]=u>>>16&255,E[3]=u>>>24&255,r.check=B(r.check,E,4,0)),l=u=0,r.mode=4;case 4:for(;l<16;){if(0===o)break e;o--,u+=n[s++]<<l,l+=8}r.head&&(r.head.xflags=255&u,r.head.os=u>>8),512&r.flags&&(E[0]=255&u,E[1]=u>>>8&255,r.check=B(r.check,E,2,0)),l=u=0,r.mode=5;case 5:if(1024&r.flags){for(;l<16;){if(0===o)break e;o--,u+=n[s++]<<l,l+=8}r.length=u,r.head&&(r.head.extra_len=u),512&r.flags&&(E[0]=255&u,E[1]=u>>>8&255,r.check=B(r.check,E,2,0)),l=u=0}else r.head&&(r.head.extra=null);r.mode=6;case 6:if(1024&r.flags&&(o<(d=r.length)&&(d=o),d&&(r.head&&(k=r.head.extra_len-r.length,r.head.extra||(r.head.extra=new Array(r.head.extra_len)),I.arraySet(r.head.extra,n,s,d,k)),512&r.flags&&(r.check=B(r.check,n,d,s)),o-=d,s+=d,r.length-=d),r.length))break e;r.length=0,r.mode=7;case 7:if(2048&r.flags){if(0===o)break e;for(d=0;k=n[s+d++],r.head&&k&&r.length<65536&&(r.head.name+=String.fromCharCode(k)),k&&d<o;);if(512&r.flags&&(r.check=B(r.check,n,d,s)),o-=d,s+=d,k)break e}else r.head&&(r.head.name=null);r.length=0,r.mode=8;case 8:if(4096&r.flags){if(0===o)break e;for(d=0;k=n[s+d++],r.head&&k&&r.length<65536&&(r.head.comment+=String.fromCharCode(k)),k&&d<o;);if(512&r.flags&&(r.check=B(r.check,n,d,s)),o-=d,s+=d,k)break e}else r.head&&(r.head.comment=null);r.mode=9;case 9:if(512&r.flags){for(;l<16;){if(0===o)break e;o--,u+=n[s++]<<l,l+=8}if(u!==(65535&r.check)){e.msg="header crc mismatch",r.mode=30;break}l=u=0}r.head&&(r.head.hcrc=r.flags>>9&1,r.head.done=!0),e.adler=r.check=0,r.mode=12;break;case 10:for(;l<32;){if(0===o)break e;o--,u+=n[s++]<<l,l+=8}e.adler=r.check=L(u),l=u=0,r.mode=11;case 11:if(0===r.havedict)return e.next_out=a,e.avail_out=h,e.next_in=s,e.avail_in=o,r.hold=u,r.bits=l,2;e.adler=r.check=1,r.mode=12;case 12:if(5===t||6===t)break e;case 13:if(r.last){u>>>=7&l,l-=7&l,r.mode=27;break}for(;l<3;){if(0===o)break e;o--,u+=n[s++]<<l,l+=8}switch(r.last=1&u,l-=1,3&(u>>>=1)){case 0:r.mode=14;break;case 1:if(j(r),r.mode=20,6!==t)break;u>>>=2,l-=2;break e;case 2:r.mode=17;break;case 3:e.msg="invalid block type",r.mode=30}u>>>=2,l-=2;break;case 14:for(u>>>=7&l,l-=7&l;l<32;){if(0===o)break e;o--,u+=n[s++]<<l,l+=8}if((65535&u)!=(u>>>16^65535)){e.msg="invalid stored block lengths",r.mode=30;break}if(r.length=65535&u,l=u=0,r.mode=15,6===t)break e;case 15:r.mode=16;case 16:if(d=r.length){if(o<d&&(d=o),h<d&&(d=h),0===d)break e;I.arraySet(i,n,s,d,a),o-=d,s+=d,h-=d,a+=d,r.length-=d;break}r.mode=12;break;case 17:for(;l<14;){if(0===o)break e;o--,u+=n[s++]<<l,l+=8}if(r.nlen=257+(31&u),u>>>=5,l-=5,r.ndist=1+(31&u),u>>>=5,l-=5,r.ncode=4+(15&u),u>>>=4,l-=4,286<r.nlen||30<r.ndist){e.msg="too many length or distance symbols",r.mode=30;break}r.have=0,r.mode=18;case 18:for(;r.have<r.ncode;){for(;l<3;){if(0===o)break e;o--,u+=n[s++]<<l,l+=8}r.lens[A[r.have++]]=7&u,u>>>=3,l-=3}for(;r.have<19;)r.lens[A[r.have++]]=0;if(r.lencode=r.lendyn,r.lenbits=7,S={bits:r.lenbits},x=T(0,r.lens,0,19,r.lencode,0,r.work,S),r.lenbits=S.bits,x){e.msg="invalid code lengths set",r.mode=30;break}r.have=0,r.mode=19;case 19:for(;r.have<r.nlen+r.ndist;){for(;g=(C=r.lencode[u&(1<<r.lenbits)-1])>>>16&255,b=65535&C,!((_=C>>>24)<=l);){if(0===o)break e;o--,u+=n[s++]<<l,l+=8}if(b<16)u>>>=_,l-=_,r.lens[r.have++]=b;else{if(16===b){for(z=_+2;l<z;){if(0===o)break e;o--,u+=n[s++]<<l,l+=8}if(u>>>=_,l-=_,0===r.have){e.msg="invalid bit length repeat",r.mode=30;break}k=r.lens[r.have-1],d=3+(3&u),u>>>=2,l-=2}else if(17===b){for(z=_+3;l<z;){if(0===o)break e;o--,u+=n[s++]<<l,l+=8}l-=_,k=0,d=3+(7&(u>>>=_)),u>>>=3,l-=3}else{for(z=_+7;l<z;){if(0===o)break e;o--,u+=n[s++]<<l,l+=8}l-=_,k=0,d=11+(127&(u>>>=_)),u>>>=7,l-=7}if(r.have+d>r.nlen+r.ndist){e.msg="invalid bit length repeat",r.mode=30;break}for(;d--;)r.lens[r.have++]=k}}if(30===r.mode)break;if(0===r.lens[256]){e.msg="invalid code -- missing end-of-block",r.mode=30;break}if(r.lenbits=9,S={bits:r.lenbits},x=T(D,r.lens,0,r.nlen,r.lencode,0,r.work,S),r.lenbits=S.bits,x){e.msg="invalid literal/lengths set",r.mode=30;break}if(r.distbits=6,r.distcode=r.distdyn,S={bits:r.distbits},x=T(F,r.lens,r.nlen,r.ndist,r.distcode,0,r.work,S),r.distbits=S.bits,x){e.msg="invalid distances set",r.mode=30;break}if(r.mode=20,6===t)break e;case 20:r.mode=21;case 21:if(6<=o&&258<=h){e.next_out=a,e.avail_out=h,e.next_in=s,e.avail_in=o,r.hold=u,r.bits=l,R(e,c),a=e.next_out,i=e.output,h=e.avail_out,s=e.next_in,n=e.input,o=e.avail_in,u=r.hold,l=r.bits,12===r.mode&&(r.back=-1);break}for(r.back=0;g=(C=r.lencode[u&(1<<r.lenbits)-1])>>>16&255,b=65535&C,!((_=C>>>24)<=l);){if(0===o)break e;o--,u+=n[s++]<<l,l+=8}if(g&&0==(240&g)){for(v=_,y=g,w=b;g=(C=r.lencode[w+((u&(1<<v+y)-1)>>v)])>>>16&255,b=65535&C,!(v+(_=C>>>24)<=l);){if(0===o)break e;o--,u+=n[s++]<<l,l+=8}u>>>=v,l-=v,r.back+=v}if(u>>>=_,l-=_,r.back+=_,r.length=b,0===g){r.mode=26;break}if(32&g){r.back=-1,r.mode=12;break}if(64&g){e.msg="invalid literal/length code",r.mode=30;break}r.extra=15&g,r.mode=22;case 22:if(r.extra){for(z=r.extra;l<z;){if(0===o)break e;o--,u+=n[s++]<<l,l+=8}r.length+=u&(1<<r.extra)-1,u>>>=r.extra,l-=r.extra,r.back+=r.extra}r.was=r.length,r.mode=23;case 23:for(;g=(C=r.distcode[u&(1<<r.distbits)-1])>>>16&255,b=65535&C,!((_=C>>>24)<=l);){if(0===o)break e;o--,u+=n[s++]<<l,l+=8}if(0==(240&g)){for(v=_,y=g,w=b;g=(C=r.distcode[w+((u&(1<<v+y)-1)>>v)])>>>16&255,b=65535&C,!(v+(_=C>>>24)<=l);){if(0===o)break e;o--,u+=n[s++]<<l,l+=8}u>>>=v,l-=v,r.back+=v}if(u>>>=_,l-=_,r.back+=_,64&g){e.msg="invalid distance code",r.mode=30;break}r.offset=b,r.extra=15&g,r.mode=24;case 24:if(r.extra){for(z=r.extra;l<z;){if(0===o)break e;o--,u+=n[s++]<<l,l+=8}r.offset+=u&(1<<r.extra)-1,u>>>=r.extra,l-=r.extra,r.back+=r.extra}if(r.offset>r.dmax){e.msg="invalid distance too far back",r.mode=30;break}r.mode=25;case 25:if(0===h)break e;if(d=c-h,r.offset>d){if((d=r.offset-d)>r.whave&&r.sane){e.msg="invalid distance too far back",r.mode=30;break}p=d>r.wnext?(d-=r.wnext,r.wsize-d):r.wnext-d,d>r.length&&(d=r.length),m=r.window}else m=i,p=a-r.offset,d=r.length;for(h<d&&(d=h),h-=d,r.length-=d;i[a++]=m[p++],--d;);0===r.length&&(r.mode=21);break;case 26:if(0===h)break e;i[a++]=r.length,h--,r.mode=21;break;case 27:if(r.wrap){for(;l<32;){if(0===o)break e;o--,u|=n[s++]<<l,l+=8}if(c-=h,e.total_out+=c,r.total+=c,c&&(e.adler=r.check=r.flags?B(r.check,i,c,a-c):O(r.check,i,c,a-c)),c=h,(r.flags?u:L(u))!==r.check){e.msg="incorrect data check",r.mode=30;break}l=u=0}r.mode=28;case 28:if(r.wrap&&r.flags){for(;l<32;){if(0===o)break e;o--,u+=n[s++]<<l,l+=8}if(u!==(4294967295&r.total)){e.msg="incorrect length check",r.mode=30;break}l=u=0}r.mode=29;case 29:x=1;break e;case 30:x=-3;break e;case 31:return-4;case 32:default:return U}return e.next_out=a,e.avail_out=h,e.next_in=s,e.avail_in=o,r.hold=u,r.bits=l,(r.wsize||c!==e.avail_out&&r.mode<30&&(r.mode<27||4!==t))&&Z(e,e.output,e.next_out,c-e.avail_out)?(r.mode=31,-4):(f-=e.avail_in,c-=e.avail_out,e.total_in+=f,e.total_out+=c,r.total+=c,r.wrap&&c&&(e.adler=r.check=r.flags?B(r.check,i,c,e.next_out-c):O(r.check,i,c,e.next_out-c)),e.data_type=r.bits+(r.last?64:0)+(12===r.mode?128:0)+(20===r.mode||15===r.mode?256:0),(0==f&&0===c||4===t)&&x===N&&(x=-5),x)},r.inflateEnd=function(e){if(!e||!e.state)return U;var t=e.state;return t.window&&(t.window=null),e.state=null,N},r.inflateGetHeader=function(e,t){var r;return e&&e.state?0==(2&(r=e.state).wrap)?U:((r.head=t).done=!1,N):U},r.inflateSetDictionary=function(e,t){var r,n=t.length;return e&&e.state?0!==(r=e.state).wrap&&11!==r.mode?U:11===r.mode&&O(1,t,n,0)!==r.check?-3:Z(e,t,n,n)?(r.mode=31,-4):(r.havedict=1,N):U},r.inflateInfo="pako inflate (from Nodeca project)"},{"../utils/common":41,"./adler32":43,"./crc32":45,"./inffast":48,"./inftrees":50}],50:[function(e,t,r){"use strict";var D=e("../utils/common"),F=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258,0,0],N=[16,16,16,16,16,16,16,16,17,17,17,17,18,18,18,18,19,19,19,19,20,20,20,20,21,21,21,21,16,72,78],U=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577,0,0],P=[16,16,16,16,17,17,18,18,19,19,20,20,21,21,22,22,23,23,24,24,25,25,26,26,27,27,28,28,29,29,64,64];t.exports=function(e,t,r,n,i,s,a,o){var h,u,l,f,c,d,p,m,_,g=o.bits,b=0,v=0,y=0,w=0,k=0,x=0,S=0,z=0,C=0,E=0,A=null,I=0,O=new D.Buf16(16),B=new D.Buf16(16),R=null,T=0;for(b=0;b<=15;b++)O[b]=0;for(v=0;v<n;v++)O[t[r+v]]++;for(k=g,w=15;1<=w&&0===O[w];w--);if(w<k&&(k=w),0===w)return i[s++]=20971520,i[s++]=20971520,o.bits=1,0;for(y=1;y<w&&0===O[y];y++);for(k<y&&(k=y),b=z=1;b<=15;b++)if(z<<=1,(z-=O[b])<0)return-1;if(0<z&&(0===e||1!==w))return-1;for(B[1]=0,b=1;b<15;b++)B[b+1]=B[b]+O[b];for(v=0;v<n;v++)0!==t[r+v]&&(a[B[t[r+v]]++]=v);if(d=0===e?(A=R=a,19):1===e?(A=F,I-=257,R=N,T-=257,256):(A=U,R=P,-1),b=y,c=s,S=v=E=0,l=-1,f=(C=1<<(x=k))-1,1===e&&852<C||2===e&&592<C)return 1;for(;;){for(p=b-S,_=a[v]<d?(m=0,a[v]):a[v]>d?(m=R[T+a[v]],A[I+a[v]]):(m=96,0),h=1<<b-S,y=u=1<<x;i[c+(E>>S)+(u-=h)]=p<<24|m<<16|_|0,0!==u;);for(h=1<<b-1;E&h;)h>>=1;if(0!==h?(E&=h-1,E+=h):E=0,v++,0==--O[b]){if(b===w)break;b=t[r+a[v]]}if(k<b&&(E&f)!==l){for(0===S&&(S=k),c+=y,z=1<<(x=b-S);x+S<w&&!((z-=O[x+S])<=0);)x++,z<<=1;if(C+=1<<x,1===e&&852<C||2===e&&592<C)return 1;i[l=E&f]=k<<24|x<<16|c-s|0}}return 0!==E&&(i[c+E]=b-S<<24|64<<16|0),o.bits=k,0}},{"../utils/common":41}],51:[function(e,t,r){"use strict";t.exports={2:"need dictionary",1:"stream end",0:"","-1":"file error","-2":"stream error","-3":"data error","-4":"insufficient memory","-5":"buffer error","-6":"incompatible version"}},{}],52:[function(e,t,r){"use strict";var i=e("../utils/common"),o=0,h=1;function n(e){for(var t=e.length;0<=--t;)e[t]=0}var s=0,a=29,u=256,l=u+1+a,f=30,c=19,_=2*l+1,g=15,d=16,p=7,m=256,b=16,v=17,y=18,w=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0],k=[0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13],x=[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,3,7],S=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15],z=new Array(2*(l+2));n(z);var C=new Array(2*f);n(C);var E=new Array(512);n(E);var A=new Array(256);n(A);var I=new Array(a);n(I);var O,B,R,T=new Array(f);function D(e,t,r,n,i){this.static_tree=e,this.extra_bits=t,this.extra_base=r,this.elems=n,this.max_length=i,this.has_stree=e&&e.length}function F(e,t){this.dyn_tree=e,this.max_code=0,this.stat_desc=t}function N(e){return e<256?E[e]:E[256+(e>>>7)]}function U(e,t){e.pending_buf[e.pending++]=255&t,e.pending_buf[e.pending++]=t>>>8&255}function P(e,t,r){e.bi_valid>d-r?(e.bi_buf|=t<<e.bi_valid&65535,U(e,e.bi_buf),e.bi_buf=t>>d-e.bi_valid,e.bi_valid+=r-d):(e.bi_buf|=t<<e.bi_valid&65535,e.bi_valid+=r)}function L(e,t,r){P(e,r[2*t],r[2*t+1])}function j(e,t){for(var r=0;r|=1&e,e>>>=1,r<<=1,0<--t;);return r>>>1}function Z(e,t,r){var n,i,s=new Array(g+1),a=0;for(n=1;n<=g;n++)s[n]=a=a+r[n-1]<<1;for(i=0;i<=t;i++){var o=e[2*i+1];0!==o&&(e[2*i]=j(s[o]++,o))}}function W(e){var t;for(t=0;t<l;t++)e.dyn_ltree[2*t]=0;for(t=0;t<f;t++)e.dyn_dtree[2*t]=0;for(t=0;t<c;t++)e.bl_tree[2*t]=0;e.dyn_ltree[2*m]=1,e.opt_len=e.static_len=0,e.last_lit=e.matches=0}function M(e){8<e.bi_valid?U(e,e.bi_buf):0<e.bi_valid&&(e.pending_buf[e.pending++]=e.bi_buf),e.bi_buf=0,e.bi_valid=0}function H(e,t,r,n){var i=2*t,s=2*r;return e[i]<e[s]||e[i]===e[s]&&n[t]<=n[r]}function G(e,t,r){for(var n=e.heap[r],i=r<<1;i<=e.heap_len&&(i<e.heap_len&&H(t,e.heap[i+1],e.heap[i],e.depth)&&i++,!H(t,n,e.heap[i],e.depth));)e.heap[r]=e.heap[i],r=i,i<<=1;e.heap[r]=n}function K(e,t,r){var n,i,s,a,o=0;if(0!==e.last_lit)for(;n=e.pending_buf[e.d_buf+2*o]<<8|e.pending_buf[e.d_buf+2*o+1],i=e.pending_buf[e.l_buf+o],o++,0===n?L(e,i,t):(L(e,(s=A[i])+u+1,t),0!==(a=w[s])&&P(e,i-=I[s],a),L(e,s=N(--n),r),0!==(a=k[s])&&P(e,n-=T[s],a)),o<e.last_lit;);L(e,m,t)}function Y(e,t){var r,n,i,s=t.dyn_tree,a=t.stat_desc.static_tree,o=t.stat_desc.has_stree,h=t.stat_desc.elems,u=-1;for(e.heap_len=0,e.heap_max=_,r=0;r<h;r++)0!==s[2*r]?(e.heap[++e.heap_len]=u=r,e.depth[r]=0):s[2*r+1]=0;for(;e.heap_len<2;)s[2*(i=e.heap[++e.heap_len]=u<2?++u:0)]=1,e.depth[i]=0,e.opt_len--,o&&(e.static_len-=a[2*i+1]);for(t.max_code=u,r=e.heap_len>>1;1<=r;r--)G(e,s,r);for(i=h;r=e.heap[1],e.heap[1]=e.heap[e.heap_len--],G(e,s,1),n=e.heap[1],e.heap[--e.heap_max]=r,e.heap[--e.heap_max]=n,s[2*i]=s[2*r]+s[2*n],e.depth[i]=(e.depth[r]>=e.depth[n]?e.depth[r]:e.depth[n])+1,s[2*r+1]=s[2*n+1]=i,e.heap[1]=i++,G(e,s,1),2<=e.heap_len;);e.heap[--e.heap_max]=e.heap[1],function(e,t){var r,n,i,s,a,o,h=t.dyn_tree,u=t.max_code,l=t.stat_desc.static_tree,f=t.stat_desc.has_stree,c=t.stat_desc.extra_bits,d=t.stat_desc.extra_base,p=t.stat_desc.max_length,m=0;for(s=0;s<=g;s++)e.bl_count[s]=0;for(h[2*e.heap[e.heap_max]+1]=0,r=e.heap_max+1;r<_;r++)p<(s=h[2*h[2*(n=e.heap[r])+1]+1]+1)&&(s=p,m++),h[2*n+1]=s,u<n||(e.bl_count[s]++,a=0,d<=n&&(a=c[n-d]),o=h[2*n],e.opt_len+=o*(s+a),f&&(e.static_len+=o*(l[2*n+1]+a)));if(0!==m){do{for(s=p-1;0===e.bl_count[s];)s--;e.bl_count[s]--,e.bl_count[s+1]+=2,e.bl_count[p]--,m-=2}while(0<m);for(s=p;0!==s;s--)for(n=e.bl_count[s];0!==n;)u<(i=e.heap[--r])||(h[2*i+1]!==s&&(e.opt_len+=(s-h[2*i+1])*h[2*i],h[2*i+1]=s),n--)}}(e,t),Z(s,u,e.bl_count)}function X(e,t,r){var n,i,s=-1,a=t[1],o=0,h=7,u=4;for(0===a&&(h=138,u=3),t[2*(r+1)+1]=65535,n=0;n<=r;n++)i=a,a=t[2*(n+1)+1],++o<h&&i===a||(o<u?e.bl_tree[2*i]+=o:0!==i?(i!==s&&e.bl_tree[2*i]++,e.bl_tree[2*b]++):o<=10?e.bl_tree[2*v]++:e.bl_tree[2*y]++,s=i,u=(o=0)===a?(h=138,3):i===a?(h=6,3):(h=7,4))}function V(e,t,r){var n,i,s=-1,a=t[1],o=0,h=7,u=4;for(0===a&&(h=138,u=3),n=0;n<=r;n++)if(i=a,a=t[2*(n+1)+1],!(++o<h&&i===a)){if(o<u)for(;L(e,i,e.bl_tree),0!=--o;);else 0!==i?(i!==s&&(L(e,i,e.bl_tree),o--),L(e,b,e.bl_tree),P(e,o-3,2)):o<=10?(L(e,v,e.bl_tree),P(e,o-3,3)):(L(e,y,e.bl_tree),P(e,o-11,7));s=i,u=(o=0)===a?(h=138,3):i===a?(h=6,3):(h=7,4)}}n(T);var q=!1;function J(e,t,r,n){P(e,(s<<1)+(n?1:0),3),function(e,t,r,n){M(e),n&&(U(e,r),U(e,~r)),i.arraySet(e.pending_buf,e.window,t,r,e.pending),e.pending+=r}(e,t,r,!0)}r._tr_init=function(e){q||(function(){var e,t,r,n,i,s=new Array(g+1);for(n=r=0;n<a-1;n++)for(I[n]=r,e=0;e<1<<w[n];e++)A[r++]=n;for(A[r-1]=n,n=i=0;n<16;n++)for(T[n]=i,e=0;e<1<<k[n];e++)E[i++]=n;for(i>>=7;n<f;n++)for(T[n]=i<<7,e=0;e<1<<k[n]-7;e++)E[256+i++]=n;for(t=0;t<=g;t++)s[t]=0;for(e=0;e<=143;)z[2*e+1]=8,e++,s[8]++;for(;e<=255;)z[2*e+1]=9,e++,s[9]++;for(;e<=279;)z[2*e+1]=7,e++,s[7]++;for(;e<=287;)z[2*e+1]=8,e++,s[8]++;for(Z(z,l+1,s),e=0;e<f;e++)C[2*e+1]=5,C[2*e]=j(e,5);O=new D(z,w,u+1,l,g),B=new D(C,k,0,f,g),R=new D(new Array(0),x,0,c,p)}(),q=!0),e.l_desc=new F(e.dyn_ltree,O),e.d_desc=new F(e.dyn_dtree,B),e.bl_desc=new F(e.bl_tree,R),e.bi_buf=0,e.bi_valid=0,W(e)},r._tr_stored_block=J,r._tr_flush_block=function(e,t,r,n){var i,s,a=0;0<e.level?(2===e.strm.data_type&&(e.strm.data_type=function(e){var t,r=4093624447;for(t=0;t<=31;t++,r>>>=1)if(1&r&&0!==e.dyn_ltree[2*t])return o;if(0!==e.dyn_ltree[18]||0!==e.dyn_ltree[20]||0!==e.dyn_ltree[26])return h;for(t=32;t<u;t++)if(0!==e.dyn_ltree[2*t])return h;return o}(e)),Y(e,e.l_desc),Y(e,e.d_desc),a=function(e){var t;for(X(e,e.dyn_ltree,e.l_desc.max_code),X(e,e.dyn_dtree,e.d_desc.max_code),Y(e,e.bl_desc),t=c-1;3<=t&&0===e.bl_tree[2*S[t]+1];t--);return e.opt_len+=3*(t+1)+5+5+4,t}(e),i=e.opt_len+3+7>>>3,(s=e.static_len+3+7>>>3)<=i&&(i=s)):i=s=r+5,r+4<=i&&-1!==t?J(e,t,r,n):4===e.strategy||s===i?(P(e,2+(n?1:0),3),K(e,z,C)):(P(e,4+(n?1:0),3),function(e,t,r,n){var i;for(P(e,t-257,5),P(e,r-1,5),P(e,n-4,4),i=0;i<n;i++)P(e,e.bl_tree[2*S[i]+1],3);V(e,e.dyn_ltree,t-1),V(e,e.dyn_dtree,r-1)}(e,e.l_desc.max_code+1,e.d_desc.max_code+1,a+1),K(e,e.dyn_ltree,e.dyn_dtree)),W(e),n&&M(e)},r._tr_tally=function(e,t,r){return e.pending_buf[e.d_buf+2*e.last_lit]=t>>>8&255,e.pending_buf[e.d_buf+2*e.last_lit+1]=255&t,e.pending_buf[e.l_buf+e.last_lit]=255&r,e.last_lit++,0===t?e.dyn_ltree[2*r]++:(e.matches++,t--,e.dyn_ltree[2*(A[r]+u+1)]++,e.dyn_dtree[2*N(t)]++),e.last_lit===e.lit_bufsize-1},r._tr_align=function(e){P(e,2,3),L(e,m,z),function(e){16===e.bi_valid?(U(e,e.bi_buf),e.bi_buf=0,e.bi_valid=0):8<=e.bi_valid&&(e.pending_buf[e.pending++]=255&e.bi_buf,e.bi_buf>>=8,e.bi_valid-=8)}(e)}},{"../utils/common":41}],53:[function(e,t,r){"use strict";t.exports=function(){this.input=null,this.next_in=0,this.avail_in=0,this.total_in=0,this.output=null,this.next_out=0,this.avail_out=0,this.total_out=0,this.msg="",this.state=null,this.data_type=2,this.adler=0}},{}],54:[function(e,t,r){(function(e){!function(r,n){"use strict";if(!r.setImmediate){var i,s,t,a,o=1,h={},u=!1,l=r.document,e=Object.getPrototypeOf&&Object.getPrototypeOf(r);e=e&&e.setTimeout?e:r,i="[object process]"==={}.toString.call(r.process)?function(e){process.nextTick(function(){c(e)})}:function(){if(r.postMessage&&!r.importScripts){var e=!0,t=r.onmessage;return r.onmessage=function(){e=!1},r.postMessage("","*"),r.onmessage=t,e}}()?(a="setImmediate$"+Math.random()+"$",r.addEventListener?r.addEventListener("message",d,!1):r.attachEvent("onmessage",d),function(e){r.postMessage(a+e,"*")}):r.MessageChannel?((t=new MessageChannel).port1.onmessage=function(e){c(e.data)},function(e){t.port2.postMessage(e)}):l&&"onreadystatechange"in l.createElement("script")?(s=l.documentElement,function(e){var t=l.createElement("script");t.onreadystatechange=function(){c(e),t.onreadystatechange=null,s.removeChild(t),t=null},s.appendChild(t)}):function(e){setTimeout(c,0,e)},e.setImmediate=function(e){"function"!=typeof e&&(e=new Function(""+e));for(var t=new Array(arguments.length-1),r=0;r<t.length;r++)t[r]=arguments[r+1];var n={callback:e,args:t};return h[o]=n,i(o),o++},e.clearImmediate=f}function f(e){delete h[e]}function c(e){if(u)setTimeout(c,0,e);else{var t=h[e];if(t){u=!0;try{!function(e){var t=e.callback,r=e.args;switch(r.length){case 0:t();break;case 1:t(r[0]);break;case 2:t(r[0],r[1]);break;case 3:t(r[0],r[1],r[2]);break;default:t.apply(n,r)}}(t)}finally{f(e),u=!1}}}}function d(e){e.source===r&&"string"==typeof e.data&&0===e.data.indexOf(a)&&c(+e.data.slice(a.length))}}("undefined"==typeof self?void 0===e?this:e:self)}).call(this,"undefined"!=typeof global?global:"undefined"!=typeof self?self:"undefined"!=typeof window?window:{})},{}]},{},[10])(10)});

;(()=>{
const b=$('studio52'),D=document,by=id=>$('s52'+id),el=(tag,txt)=>{let n=D.createElement(tag);if(txt!=null)n.textContent=txt;return n};
const unit=1048576,photo=f=>/\.(jpe?g|png|bmp|webp|avif)$/i.test(f.name),txt=f=>/\.(txt|log|csv|json|md|js|ts|css|html|py|xml|ini|yml|cs|sql|srt|tsv)$/i.test(f.name),total=a=>a.reduce((n,x)=>n+x.f.size,0);
let pool=[],urls=[],tab=0,mode='',query='',order='',max=48,serial=0,busy=false,abort=false;
const release=()=>{urls.forEach(u=>URL.revokeObjectURL(u));urls=[]},url=f=>{let u=URL.createObjectURL(f);urls.push(u);return u};
const item=f=>({f,on:true,tag:'',note:'',kind:type({name:f.name})});
const selected=()=>pool.filter(x=>x.on),asRow=f=>({h:{name:f.name,kind:'file',getFile:async()=>f},kind:type({name:f.name}),size:f.size,time:f.lastModified,parts:[f.name],mobile:true});
function saveFile(f){const a=el('a'),u=URL.createObjectURL(f);a.href=u;a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(u),60000)}
function msg(t){if(by('msg'))by('msg').textContent=t}
function action52(host,label,fn,primary=false){let n=el('button',label);if(primary)n.className='primary';n.onclick=async()=>{if(busy)return;try{await fn(n)}catch(e){msg(e.message||'Lecture impossible')}};host.append(n);return n}
function requireSet(){let a=selected();if(!a.length)throw Error('Coche au moins un fichier dans Sélection.');return a}
function include(files){for(let f of files)pool.push(item(f));mode=query='';show(0)}
function import52(camera){let i=el('input');i.type='file';if(camera){i.accept='image/*';i.capture='environment'}else i.multiple=true;i.onchange=()=>{if(i.files.length)include(i.files)};i.click()}
async function source52(){
 const mobile=portable||page==='selection',rows=mobile?[...marked]:[...chosen.values()];
 const files=rows.filter(x=>x.h.kind==='file');
 if(!files.length){msg('Coche des fichiers dans Nomade ou utilise Ajouter. Les dossiers sont exclus.');return}
 if(files.length>500)throw Error('Sélectionne 500 fichiers à la fois au maximum.');
 const n=serial,res=[];for(let x of files){if(n!==serial)return;res.push(await x.h.getFile())}if(n===serial)include(res)
}
function launch(){
 if(busy)return toast('Traitement en cours.');
 modal('Atelier','<div id="lab52"><div class="summary52"><div><small>ESPACE TEMPORAIRE</small><strong id="s52count"></strong></div><div id="s52add"></div></div><div id="s52tabs"></div><div id="s52msg" role="status"></div><div id="s52work"></div><small>Sur cet appareil uniquement. Les fichiers, étiquettes et notes de l’atelier disparaissent à l’actualisation. Les originaux restent intacts.</small></div>');
 let a=by('add');action52(a,'＋ Ajouter',()=>import52(false));action52(a,'Dossier',folder52);action52(a,'Photo',()=>import52(true));action52(a,'Depuis Nomade',source52);
 ['Sélection','Organiser','Photos','Textes','Exporter'].forEach((t,i)=>action52(by('tabs'),t,()=>show(i)));
 let auto=!pool.length&&(portable||page==='selection'?marked.size:chosen.size);show(0);if(auto&&!arguments[0]?.fromLibrary)source52().catch(e=>msg(e.message))
}

let removed=null;
function folder52(){let i=el('input');i.type='file';if(!('webkitdirectory' in i))throw Error('Choix de dossier indisponible sur ce navigateur.');i.webkitdirectory=true;i.multiple=true;i.onchange=()=>{if(i.files.length>2500)return msg('Limite de 2 500 fichiers par dossier.');include(i.files)};i.click()}
function path52(f){return f.webkitRelativePath||f.name}
function basket52(w){
 let t=bar(w),budget=field(t,'Budget en Mo','25','number');budget.min='0.01';budget.step='any';
 action52(t,'Remplir le budget',()=>{let left=Math.floor(Number(budget.value)*1000000);if(!Number.isSafeInteger(left)||left<=0)throw Error('Budget invalide.');for(let x of [...pool].sort((a,b)=>a.f.size-b.f.size)){x.on=x.f.size<=left;if(x.on)left-=x.f.size}show(0);msg('Petits fichiers en priorité · '+fmt(left)+' restants')});
 action52(t,'Écarter les copies identiques',()=>job(async()=>{let a=requireSet(),seen=new Map,dups=[];for(let x of a){if(abort)return;let list=seen.get(x.f.size)||[],same=false;for(let y of list){if(abort)return;if(await isCopy52(x.f,y.f)){same=true;break}}if(same)dups.push(x);else list.push(x);seen.set(x.f.size,list)}if(!abort){dups.forEach(x=>x.on=false);show(0);msg(dups.length+' copie(s) décochée(s) · '+fmt(total(dups))+' économisés.')}}));
 let tools=bar(w);action52(tools,'Plus lourds en premier',()=>{pool.sort((a,b)=>b.f.size-a.f.size);order='';show(0)});
 action52(tools,'Chronologie',()=>{let groups=new Map;for(let x of pool){let k=new Date(x.f.lastModified).toISOString().slice(0,7);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(x)}let panel=el('div');panel.className='bar52';w.prepend(panel);for(let k of [...groups.keys()].sort().reverse()){let a=groups.get(k);action52(panel,k+' · '+a.length+' · '+fmt(total(a)),()=>{let s=new Set(a);pool.forEach(x=>x.on=s.has(x));mode='on';query='';show(0)})}});
 action52(tools,'Vérifier les noms pour Windows',()=>{let bad=pool.filter(x=>/[\\/:*?"<>|\x00-\x1f]|[. ]$|^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(x.f.name)||path52(x.f).length>240);msg(bad.length?bad.length+' noms ou chemins à vérifier · '+bad.slice(0,8).map(x=>x.f.name).join(' • '):'Aucun nom réservé, caractère interdit ou chemin relatif de plus de 240 caractères détecté.')});
 action52(tools,'Trier par extension',()=>{pool.sort((a,b)=>a.f.name.split('.').pop().localeCompare(b.f.name.split('.').pop(),'fr'));order='';show(0)})
}
async function isCopy52(a,b){if(a.size!==b.size)return false;for(let p=0;p<a.size;p+=unit){if(abort)return false;let [l,r]=await Promise.all([a,b].map(async f=>new Uint8Array(await f.slice(p,p+unit).arrayBuffer())));if(l.some((v,i)=>v!==r[i]))return false}return true}
function inventory52(arr){return arr.map(({f,tag,note})=>({nom:f.name,chemin:path52(f),octets:f.size,type:f.type,modification:new Date(f.lastModified).toISOString(),etiquette:tag,note}))}
function compare52(a,w){
 let file=el('input');file.type='file';file.accept='.json';file.onchange=async()=>{try{let f=file.files[0];if(!f||f.size>5*unit)throw Error();let before=JSON.parse(await f.text());if(!Array.isArray(before)||!before.every(x=>typeof x.chemin==='string'&&Number.isSafeInteger(x.octets)&&typeof x.modification==='string'))throw Error();
 let after=inventory52(a);let map=rows=>new Map(rows.map(x=>[x.chemin,x])),old=map(before),now=map(after);if(old.size!==before.length||now.size!==after.length)return msg('Des chemins identiques empêchent une comparaison fiable.');
 let lines=[];for(let [k,x] of now){let y=old.get(k);if(!y)lines.push('+ '+k);else if(x.octets!==y.octets||x.modification!==y.modification)lines.push('≈ '+k)}for(let k of old.keys())if(!now.has(k))lines.push('− '+k);
 let report=el('pre',lines.length+' différence(s) de chemin, taille ou date avec la sélection\n+ Ajout    − Absent    ≈ Modifié\n'+lines.slice(0,300).join('\n'));w.prepend(report);action52(report,'Télécharger le rapport',()=>saveFile(new File([lines.join('\n')],'Ecarts.txt',{type:'text/plain'})))
 }catch{msg('Choisis un inventaire JSON Nomade 5.2 de moins de 5 Mo.')}};file.click()
}
async function sheet52(a){
 if(a.length>20)throw Error('Coche au maximum 20 photos.');await job(async()=>{let c=el('canvas'),cols=Math.min(3,a.length);c.width=cols*420;c.height=Math.ceil(a.length/cols)*350;let g=c.getContext('2d');g.fillStyle='white';g.fillRect(0,0,c.width,c.height);g.fillStyle='#153432';g.font='19px sans-serif';for(let [i,{f}] of a.entries()){if(abort)return;if(f.size>24*unit)throw Error('Photo de plus de 24 Mo.');let im=await createImageBitmap(f),ratio=Math.min(380/im.width,275/im.height),x=i%cols*420,y=Math.floor(i/cols)*350;g.drawImage(im,x+210-im.width*ratio/2,y+155-im.height*ratio/2,im.width*ratio,im.height*ratio);im.close();g.fillText(f.name,x+20,y+322,380)}
 let blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.9));if(!abort&&blob)saveFile(new File([blob],'Planche-Nomade.jpg',{type:blob.type}))})
}


b.onclick=launch;b.addEventListener('copies60',e=>{if(!busy){launch({fromLibrary:true});pool.forEach(x=>x.on=false);include(e.detail)}});
$('modal').addEventListener('close',()=>{if(!by('work')||!$('modal').open){release();serial++;abort=true}});
function count(){let a=selected();by('count').textContent=a.length+' / '+pool.length+' cochés · '+fmt(total(a));b.textContent='Atelier'+(pool.length?' · '+pool.length:'')}
function show(i){
 tab=i;serial++;release();count();msg('');[...by('tabs').children].forEach((n,j)=>n.setAttribute('aria-pressed',j===i));let w=by('work');w.replaceChildren();
 if(removed&&i===0)action52(w,'Annuler le dernier retrait',()=>{pool.push(...removed);removed=null;show(0)});if(!pool.length&&i!==3){w.innerHTML='<div class="blank52"><h3>Prépare tes fichiers</h3><p>Ajoute des photos ou des documents, ou dépose-les ici. Crée un ZIP, ajuste tes images ou compare des textes.</p></div>';return}
 ;[list,organize,photos,texts,export52][i](w)
}
function bar(w){let n=el('div');n.className='bar52';w.append(n);return n}
function field(w,label,value='',kind='text'){let l=el('label',label),n=el('input');n.type=kind;n.value=value;l.append(n);w.append(l);return n}
function choice(w,label,opts,v){let l=el('label',label),n=el('select');for(let [k,t] of opts)n.add(new Option(t,k));n.value=v;l.append(n);w.append(l);return n}
function list(w){
 let top=bar(w),q=field(top,'Nom, note ou étiquette',query,'search'),m=choice(top,'Afficher',[['','Tout'],['on','Cochés'],['off','Non cochés'],['photo','Photos'],['txt','Textes'],['movie','Vidéos'],['large','Plus de 25 Mo'],['same','Noms identiques'],['tag','Avec étiquette'],['old','Plus d’un an']],mode),o=choice(top,'Trier',[['','Ajout'],['name','Nom'],['size','Poids décroissant'],['date','Plus récents'],['tag','Étiquette']],order);
 let tools=bar(w),result=el('div');w.append(result);let rows=[];
 function paint(){release();result.replaceChildren();let freq=new Map();for(let {f} of pool){let k=f.name.toLowerCase();freq.set(k,(freq.get(k)||0)+1)}
 rows=pool.filter(x=>{let f=x.f;return [f.name,x.note,x.tag].join(' ').toLowerCase().includes(query.toLowerCase())&&(!mode||({on:x.on,off:!x.on,photo:photo(f),txt:txt(f),movie:x.kind==='video',large:f.size>25*unit,same:freq.get(f.name.toLowerCase())>1,tag:x.tag,old:f.lastModified<Date.now()-365*86400000})[mode])});
 if(order)rows.sort((a,b)=>order==='size'?b.f.size-a.f.size:order==='date'?b.f.lastModified-a.f.lastModified:order==='tag'?a.tag.localeCompare(b.tag):a.f.name.localeCompare(b.f.name,'fr',{numeric:true}));
 result.append(el('small',rows.length+' résultats · '+fmt(total(rows))+' · Les actions des autres onglets incluent tous les fichiers cochés, même masqués.'));
 for(let x of rows.slice(0,max)){let f=x.f,r=el('div'),c=el('input');r.className='row52';c.type='checkbox';c.checked=x.on;c.setAttribute('aria-label','Cocher '+f.name);c.onchange=()=>{x.on=c.checked;count();if(mode==='on'||mode==='off')paint()};let name=el('button',f.name);name.onclick=()=>info(asRow(f));name.append(el('small',[fmt(f.size),new Date(f.lastModified).toLocaleDateString('fr'),x.tag,x.note,f.webkitRelativePath].filter(Boolean).join(' · ')));r.append(c);
 if(photo(f)&&f.size<16*unit&&urls.length<48){let im=el('img');im.alt='';im.loading='lazy';im.src=url(f);r.append(im)}else r.append(el('small',f.name.split('.').pop().slice(0,5).toUpperCase()));r.append(name);action52(r,'Note',()=>{let note=prompt('Note locale pour '+f.name,x.note);if(note!=null){x.note=note.slice(0,500);paint()}});result.append(r)}
 if(rows.length>max)action52(result,'Afficher la suite',()=>{max+=48;paint()});count()}
 for(let [t,v] of [['Tout cocher',true],['Décocher',false],['Inverser',null]])action52(tools,t,()=>{rows.forEach(x=>x.on=v??!x.on);paint()});
 action52(tools,'Retirer les cochés',()=>{if(confirm('Retirer les '+selected().length+' éléments cochés de l’atelier uniquement ?')){removed=selected();pool=pool.filter(x=>!x.on);show(0)}});
 q.oninput=m.onchange=o.onchange=()=>{query=q.value;mode=m.value;order=o.value;max=48;paint()};paint()
}
function clean(s){return s.replace(/[\\/:*?"<>|\x00-\x1f]/g,'_').replace(/^[. ]+|[. ]+$/g,'').slice(0,120)||'fichier'}
function unique(names){let used=new Set;return names.map(name=>{let base=clean(name),k=base.lastIndexOf('.'),s=k>0?base.slice(0,k):base,e=k>0?base.slice(k):'',n=1;if(/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s))s='_'+s;let out=s+e;while(used.has(out.toLowerCase()))out=s+' ('+(++n)+')'+e;used.add(out.toLowerCase());return out})}
function organize(w){
 basket52(w);let a=bar(w),tag=field(a,'Étiquette commune');action52(a,'Appliquer',()=>{requireSet().forEach(x=>x.tag=tag.value.trim().slice(0,50));show(0)});
 w.append(el('h3','Renommer les copies'));let t=bar(w),prefix=field(t,'Préfixe'),find=field(t,'Rechercher'),replace=field(t,'Remplacer par'),num=choice(t,'Numéros',[['','Sans'],['1','001, 002…']],'');let preview=el('p');w.append(preview);
 let names=()=>unique(selected().map(({f},i)=>{let k=f.name.lastIndexOf('.'),base=k>0?f.name.slice(0,k):f.name;return prefix.value+(num.value?String(i+1).padStart(3,'0')+'-':'')+(find.value?base.split(find.value).join(replace.value):base)+(k>0?f.name.slice(k):'')}));
 t.oninput=()=>preview.textContent=names().slice(0,5).join(' • ')||'Aucune sélection';t.oninput();
 action52(w,'Créer les copies renommées',()=>{if(![prefix.value,find.value,num.value].some(Boolean))throw Error('Choisis un préfixe, un remplacement ou une numérotation.');let ns=names();include(requireSet().map(({f},i)=>new File([f],ns[i],{type:f.type,lastModified:f.lastModified})));let start=pool.length-ns.length;pool.forEach((x,i)=>x.on=i>=start);show(0)},true)
}
function photos(w){
 let a=selected().filter(x=>photo(x.f));if(!a.length){w.append(el('p','Coche des photos JPEG, PNG, BMP, AVIF ou WebP.'));return}
 let t=bar(w),format=choice(t,'Format',[['jpeg','JPEG'],['webp','WebP'],['png','PNG']],'jpeg'),size=choice(t,'Côté long max.',[512,1024,1600,2048,4096].map(x=>[x,x+' px']),'1600'),quality=choice(t,'Qualité hors PNG',[[.6,'60 %'],[.82,'82 %'],[.95,'95 %']],'.82');quality.value='0.82';
 let rotate=choice(t,'Rotation',[[0,'Aucune'],[90,'90°'],[180,'180°'],[270,'270°']],'0');
 w.append(el('p',a.length+' photo(s) · Copies fixes réencodées sans reprendre les métadonnées EXIF. Transparence blanche en JPEG. 20 images maximum par lot.'));
 action52(w,'Convertir les photos',async()=>{if(a.length>20)throw Error('Choisis 20 photos maximum.');await job(async()=>{let out=[];for(let {f} of a){if(abort)return;msg('Conversion '+(out.length+1)+' / '+a.length);if(f.size>24*unit)throw Error('Photo de plus de 24 Mo.');let im=await createImageBitmap(f);try{let c=el('canvas'),ratio=Math.min(1,+size.value/Math.max(im.width,im.height)),x=Math.max(1,Math.round(im.width*ratio)),y=Math.max(1,Math.round(im.height*ratio)),ang=+rotate.value;c.width=ang%180?y:x;c.height=ang%180?x:y;let ctx=c.getContext('2d');if(format.value==='jpeg'){ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height)}ctx.translate(c.width/2,c.height/2);ctx.rotate(ang*Math.PI/180);ctx.drawImage(im,-x/2,-y/2,x,y);
 let blob=await new Promise(r=>c.toBlob(r,'image/'+format.value,+quality.value));if(!blob)throw Error('Conversion impossible.');out.push(new File([blob],f.name.replace(/\.[^.]+$/,'')+'-nomade.'+blob.type.split('/')[1],{type:blob.type}));c.width=1}finally{im.close()}}
 if(!abort){pool.forEach(x=>x.on=false);include(out);msg('Copies sélectionnées · '+fmt(total(a))+' → '+fmt(total(selected())))}})},true);
 action52(w,'Planche de photos JPG',()=>sheet52(a));let gallery=el('div');gallery.className='gallery52';w.append(gallery);for(let {f} of a.slice(0,20)){let im=el('img');im.src=url(f);im.alt=f.name;im.loading='lazy';let n=action52(gallery,'',()=>info(asRow(f)));n.append(im)}
}


async function job(fn){
 busy=true;abort=false;let host=by('work');host.inert=true;by('tabs').inert=by('add').inert=true;
 let stop=el('button','Arrêter');stop.onclick=()=>{abort=true;stop.disabled=true;msg('Arrêt demandé…')};host.before(stop);
 try{await fn()}finally{busy=false;stop.remove();host.inert=false;if(by('tabs'))by('tabs').inert=by('add').inert=false;if(abort)msg('Opération interrompue.')}
}
function texts(w){
 let a=selected().filter(x=>txt(x.f)),t=bar(w),name=field(t,'Nom du document','Note.txt'),editor=el('textarea');editor.placeholder='Écris une note ou charge un texte coché…';editor.setAttribute('aria-label','Éditeur de texte');w.append(editor);
 let meta=el('small');w.append(meta);editor.oninput=()=>meta.textContent=(editor.value.match(/\S+/g)||[]).length+' mots · '+editor.value.length+' caractères · Copie à créer avant de changer d’onglet.';editor.oninput();
 let ops=bar(w);action52(ops,'Charger le premier texte',async()=>{if(!a.length||a[0].f.size>unit)throw Error('Coche un texte de 1 Mo maximum.');if(editor.value&&!confirm('Remplacer le brouillon ?'))return;editor.value=await a[0].f.text();name.value=a[0].f.name;editor.oninput()});
 action52(ops,'Créer une copie TXT',()=>include([new File([editor.value],clean(name.value.replace(/\.txt$/i,''))+'.txt',{type:'text/plain'})]),true);
 action52(ops,'Copier le texte',n=>clip50(editor.value,n));
 w.append(el('h3',a.length+' texte(s) cochés'));let search=bar(w),term=field(search,'Chercher dans les textes'),out=el('pre');w.append(out);
 action52(search,'Rechercher',async()=>{if(!term.value||!a.length)throw Error('Coche des textes et saisis un mot.');await job(async()=>{let lines=[],skip=0;for(let {f} of a){if(abort)return;if(f.size>2*unit){skip++;continue}let raw=await f.text();for(let [i,line] of raw.split(/\r?\n/).entries()){let at=line.toLowerCase().indexOf(term.value.toLowerCase());if(at>=0)lines.push(f.name+' • '+(i+1)+'   '+line.slice(Math.max(0,at-35),at+100));if(lines.length>=200)break}if(lines.length>=200)break}out.textContent=(lines.length===200?'Limite de 200 lignes atteinte':lines.length+' ligne(s) trouvée(s)')+' · '+skip+' fichier(s) de plus de 2 Mo ignoré(s)\n'+lines.join('\n')})});
 action52(search,'Comparer 2 textes',async()=>{if(a.length!==2||a.some(x=>x.f.size>unit))throw Error('Coche exactement deux textes de 1 Mo maximum chacun.');let [l,r]=await Promise.all(a.map(async x=>(await x.f.text()).split(/\r?\n/))),lines=[];for(let i=0;i<Math.max(l.length,r.length)&&lines.length<200;i++)if(l[i]!==r[i])lines.push('Ligne '+(i+1)+'\n− '+(l[i]??'∅').slice(0,300)+'\n+ '+(r[i]??'∅').slice(0,300));out.textContent=a[0].f.name+' → '+a[1].f.name+'\n'+(lines.length?'Comparaison ligne par ligne · 200 écarts maximum\n'+lines.join('\n'):'Textes identiques après normalisation des fins de ligne.')})
}
function export52(w){
 let a=selected();if(!a.length){w.append(el('p','Coche des fichiers à exporter.'));return}
 let t=bar(w),name=field(t,'Nom du ZIP','Nomade'),group=choice(t,'Sous-dossiers',[['','Aucun'],['tree','Arborescence'],['tag','Étiquette'],['month','Mois de modification'],['ext','Extension']],'');
 let compress=choice(t,'Compression',[['STORE','Rapide'],['DEFLATE','Compresser']],'STORE');
 w.append(el('p','Archive locale sans mot de passe · 500 fichiers, 100 Mo maximum. Les noms identiques sont numérotés.'));
 let ops=bar(w);
 const makeZip=share=>job(async()=>{
 if(total(a)>100*unit||a.length>500)throw Error('Réduis la sélection à 100 Mo et 500 fichiers maximum.');
 let z=new JSZip(),ns=unique(a.map(x=>x.f.name));a.forEach(({f,tag},i)=>{let k=group.value,g=k==='tag'?tag||'Sans étiquette':k==='month'?new Date(f.lastModified).toISOString().slice(0,7):k==='ext'?(f.name.includes('.')?f.name.split('.').pop().toLowerCase():'Sans extension'):'';let path=k==='tree'&&f.webkitRelativePath?f.webkitRelativePath.split('/').slice(0,-1).map(s=>unique([s])[0]).join('/')+'/':g?unique([g])[0]+'/':'';z.file(path+ns[i],f,{date:new Date(f.lastModified)})});
 let blob=await z.generateAsync({type:'blob',compression:compress.value},m=>{msg('Création du ZIP · '+Math.floor(m.percent)+' %')});if(!abort){let archive=new File([blob],clean(name.value)+'.zip',{type:'application/zip'});if(share)await shareGroup([asRow(archive)]);else{saveFile(archive);msg('Archive prête · '+fmt(blob.size))}}});action52(ops,'Télécharger le ZIP',()=>makeZip(false),true);action52(ops,'Partager le ZIP',()=>makeZip(true));
 action52(ops,'Télécharger un fichier',()=>{if(a.length!==1)throw Error('Coche un seul fichier ou utilise le ZIP.');saveFile(a[0].f)});
 action52(ops,'Partager',()=>shareGroup(a.map(x=>asRow(x.f))));action52(ops,'E-mail',()=>emailSelection(a.map(x=>asRow(x.f))));
 w.append(el('h3','Liste et contrôle d’intégrité'));let more=bar(w);
 action52(more,'Comparer un inventaire',()=>compare52(a,w));action52(more,'Copier les noms',n=>clip50(a.map(x=>x.f.name).join('\n'),n));
 action52(more,'Inventaire JSON',()=>saveFile(new File([JSON.stringify(inventory52(a),null,2)],'Inventaire.json',{type:'application/json'})));
 action52(more,'Empreintes SHA-256',()=>job(async()=>{if(a.some(x=>x.f.size>64*unit))throw Error('Empreintes limitées à 64 Mo par fichier.');let lines=[];for(let {f} of a){if(abort)return;msg('Empreintes · '+(lines.length+1)+' / '+a.length);let hash=await crypto.subtle.digest('SHA-256',await f.arrayBuffer());lines.push(Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')+'  '+f.name.replace(/[\r\n]/g,'_'))}if(!abort){saveFile(new File([lines.join('\n')+'\n'],'SHA256SUMS.txt',{type:'text/plain'}));msg('Empreintes enregistrées')}}));
 let types=new Map;for(let {f} of a){let k=f.type.split('/')[0]||'autres';types.set(k,(types.get(k)||0)+f.size)}
 for(let [k,v] of [...types].sort((a,b)=>b[1]-a[1])){let n=el('p',k+' · '+fmt(v)),meter=el('progress');meter.value=v;meter.max=total(a)||1;n.append(meter);w.append(n)}
}
$('modal').addEventListener('drop',e=>{if(!by('work')||busy)return;e.preventDefault();let files=[...e.dataTransfer.files];if(files.length)include(files)});
D.addEventListener('keydown',e=>{if(e.altKey&&e.key.toLowerCase()==='a'&&!$('modal').open){e.preventDefault();launch()}});
})();



;(()=>{
const $6=id=>$('lib'+id), node=(tag,t)=>{let n=document.createElement(tag);if(t!=null)n.textContent=t;return n};
let db,rows=[],checks=new Set,view='all',sortBy='recent',query='',collection='',pageSize=40,uploads=false,seq=0;
function open(){
 if(!db)db=new Promise((ok,no)=>{let r=indexedDB.open('nomade-copies-v1-'+syncKey,1);r.onupgradeneeded=()=>{r.result.createObjectStore('meta',{keyPath:'id'});r.result.createObjectStore('data')};r.onerror=()=>no(r.error);r.onsuccess=()=>ok(r.result)});return db
}
async function tx(write,fn){
 let d=await open();return new Promise((ok,no)=>{let t=d.transaction(['meta','data'],write?'readwrite':'readonly'),result;
 t.oncomplete=()=>ok(result?.result);t.onabort=()=>no(t.error||Error('Opération annulée.'));try{result=fn(t.objectStore('meta'),t.objectStore('data'))}catch(e){t.abort();no(e)}})
}
const all=()=>tx(false,m=>m.getAll()),get=k=>tx(false,(m,d)=>d.get(k)),active=x=>x.versions[0],fileRow=f=>({mobile:true,parts:[f.name],size:f.size,time:f.lastModified,kind:type({name:f.name}),h:{kind:'file',name:f.name,getFile:async()=>f}});
function warn(s){if($6('message'))$6('message').textContent=s;else toast(s)}
function button(p,t,fn,cls=''){let b=node('button',t);b.className=cls;b.onclick=async()=>{try{if(uploads)return;await fn(b)}catch(e){warn(e.name==='QuotaExceededError'?'Stockage du navigateur insuffisant.':e.message)}};p.append(b);return b}
function line(p,cls='libLine'){let n=node('div');n.className=cls;p.append(n);return n}
function opt(p,label,options,value,fn){let n=node('select');n.setAttribute('aria-label',label);options.forEach(([k,t])=>n.add(new Option(t,k)));n.value=value;n.onchange=()=>fn(n.value);p.append(n)}
function pickFiles(single=false){let i=node('input');i.type='file';i.multiple=!single;return new Promise(r=>{i.onchange=()=>r([...i.files]);i.oncancel=()=>r([]);i.click()})}
async function mutate(ids,fn){
 await tx(true,m=>{for(let id of ids){let r=m.get(id);r.onsuccess=()=>{let x=r.result;if(x){fn(x);m.put(x)}}}});await refresh()
}
function saveAs(f,name){let link=node('a'),u=URL.createObjectURL(f);link.href=u;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(u),60000)}
async function storeFiles(files,target){
 if(!files.length)return;
 let bytes=files.reduce((s,f)=>s+f.size,0);
 if(files.length>200||bytes>250*1048576)throw Error('Maximum 200 fichiers et 250 Mo par ajout.');
 if(!confirm('Conserver '+files.length+' copie(s) ('+fmt(bytes)+') dans ce profil de navigateur ? Ces données ne sont pas chiffrées par Nomade et sont accessibles aux pages de cette même origine. Évite les fichiers sensibles. Effacer les données du site efface les copies.'))return;
 uploads=true;warn('Enregistrement local…');
 try{
 let batch=[];for(let f of files){let id=crypto.randomUUID();batch.push({id,f,file:new Blob([await f.arrayBuffer()],{type:f.type}),version:{key:id,when:Date.now(),size:f.size,modified:f.lastModified,mime:f.type,source:f.name}})}
 await tx(true,(m,d)=>{for(let {id,f,file,version} of batch){d.add(file,id);if(!target)m.add({id,name:f.name,versions:[version],collection,pin:false,archived:false,bin:false,note:'',due:''});else{let r=m.get(target.id);r.onsuccess=()=>{let x=r.result;if(!x||x.bin){m.transaction.abort();return}x.versions.unshift(version);m.put(x)}}}});
 view='all';query='';checks.clear();await refresh();warn('Copie enregistrée sur cet appareil.')
 }finally{uploads=false}
}
async function file(x,v=active(x)){let blob=await get(v.key);if(!blob)throw Error('Copie introuvable.');return new File([blob],v===active(x)?x.name:v.source,{type:v.mime,lastModified:v.modified})}
function detail(x){
 let w=$6('rows');w.replaceChildren();$6('batch').replaceChildren();let top=line(w);button(top,'← Retour',paint);top.append(node('strong',x.name));
 let a=line(w);button(a,'Aperçu',async()=>info(fileRow(await file(x))));button(a,'Télécharger',async()=>saveAs(await file(x),x.name),'primary');
 button(a,'Renommer',async()=>{let n=prompt('Nom de la copie locale',x.name);if(!n||!n.trim())return;if(/[\\/:*?"<>|\x00-\x1f]/.test(n)||n.trim().split('.').pop()!==x.name.split('.').pop())throw Error('Garde la même extension et un nom valide.');await mutate([x.id],r=>r.name=n.trim())});
 button(a,'Dupliquer',async()=>storeFiles([await file(x)]));button(a,'Nouvelle version',async()=>{let fs=await pickFiles(true);if(!fs.length)return;if(fs[0].name.split('.').pop().toLowerCase()!==x.name.split('.').pop().toLowerCase())throw Error('Choisis la même extension.');await storeFiles(fs,x)});
 let note=node('textarea');note.placeholder='Note conservée avec la copie';note.value=x.note;note.maxLength=2000;w.append(note);let d=line(w);d.append(node('label','À revoir le'));let due=node('input');due.type='date';due.value=x.due;due.setAttribute('aria-label','Date de suivi');d.append(due);button(d,'Enregistrer',()=>mutate([x.id],r=>{r.note=note.value;r.due=due.value}),'primary');
 w.append(node('h3','Historique des versions'));
 x.versions.forEach((v,i)=>{let row=line(w);row.append(node('span',(i===0?'Actuelle · ':'')+new Date(v.when).toLocaleString('fr')+' · '+fmt(v.size)+' · '+v.source));button(row,'Récupérer',async()=>saveAs(await file(x,v),v.source));if(i)button(row,'Rétablir',()=>mutate([x.id],r=>{r.versions=[v,...r.versions.filter(z=>z.key!==v.key)]}))})
}
async function refresh(){let n=++seq;let res=await all();if(n!==seq||!$6('rows'))return;rows=res;paint()}
function reset(){checks.clear();pageSize=40;paint()}
function paint(){
 if(!$6('rows'))return;
 let n=$6('tabs'),c=$6('choose'),w=$6('rows'),batch=$6('batch');[n,c,w,batch].forEach(e=>e.replaceChildren());
 const today=new Date(),date=new Date(today.getTime()-today.getTimezoneOffset()*60000).toISOString().slice(0,10);
 let tests={all:x=>!x.bin&&!x.archived,pin:x=>x.pin&&!x.bin,review:x=>!x.bin&&x.due&&x.due<=date,archive:x=>!x.bin&&x.archived,bin:x=>x.bin};
 for(let [k,t] of [['all','Bibliothèque'],['pin','Épinglés'],['review','À revoir'],['archive','Archives'],['bin','Corbeille']])button(n,t+' · '+rows.filter(tests[k]).length,()=>{view=k;collection=query='';reset()},view===k?'primary':'');
 $6('search').value=query;
 opt(c,'Collection',[['','Toutes les collections'],...[...new Set(rows.map(x=>x.collection).filter(Boolean))].sort().map(k=>[k,k])],collection,v=>{collection=v;reset()});
 opt(c,'Ordre',[['recent','Ajouts récents'],['size','Plus volumineux'],['name','Nom'],['versions','Plus de versions']],sortBy,v=>{sortBy=v;paint()});
 let list=rows.filter(x=>tests[view](x)&&(!collection||x.collection===collection)&&[x.name,x.note,x.collection].join(' ').toLowerCase().includes(query.toLowerCase())).sort((a,b)=>sortBy==='size'?active(b).size-active(a).size:sortBy==='name'?a.name.localeCompare(b.name,'fr'):sortBy==='versions'?b.versions.length-a.versions.length:active(b).when-active(a).when);
 let chosen=list.filter(x=>checks.has(x.id)),ids=chosen.map(x=>x.id);
 $6('size').textContent=fmt(rows.reduce((sum,x)=>sum+x.versions.reduce((s,v)=>s+v.size,0),0))+' • versions et corbeille incluses';
 if(!list.length){w.append(node('p',rows.length?'Aucune copie dans cette vue.':'Ajoute tes premiers fichiers pour les retrouver sur cet appareil, même après actualisation.'));return}
 button(batch,chosen.length===list.length?'Tout décocher':'Tout cocher',()=>{checks=new Set(chosen.length===list.length?[]:list.map(x=>x.id));paint()});
 if(ids.length){batch.append(node('strong',ids.length+' · '+fmt(chosen.reduce((s,x)=>s+active(x).size,0))));
 if(view==='bin'){button(batch,'Restaurer',()=>mutate(ids,x=>{x.bin=x.archived=false}));button(batch,'Effacer définitivement',async()=>{if(!confirm('Effacer définitivement '+ids.length+' copie(s) locales et toutes leurs versions ? Les originaux ne sont pas touchés.'))return;await tx(true,(m,d)=>{for(let id of ids){let r=m.get(id);r.onsuccess=()=>{let x=r.result;if(x?.bin){x.versions.forEach(v=>d.delete(v.key));m.delete(id)}}}});checks.clear();await refresh()},'danger')}
 else{
 button(batch,'Classer',async()=>{let k=prompt('Nom de collection (vide pour retirer le classement)',collection);if(k!==null){collection=k.trim().slice(0,70);await mutate(ids,x=>x.collection=collection)}});
 button(batch,view==='archive'?'Désarchiver':'Archiver',()=>mutate(ids,x=>x.archived=view!=='archive'));
 button(batch,'Vers Atelier',async()=>{let fs=await Promise.all(chosen.map(x=>file(x)));$6('rows')&&$('studio52').dispatchEvent(new CustomEvent('copies60',{detail:fs}))},'primary');
 button(batch,'Partager',async()=>shareGroup((await Promise.all(chosen.map(x=>file(x)))).map(fileRow)));
 button(batch,'Corbeille',()=>mutate(ids,x=>x.bin=true),'danger')
 }}
 for(let x of list.slice(0,pageSize)){let r=line(w,'copy60'),ch=node('input');ch.type='checkbox';ch.checked=checks.has(x.id);ch.setAttribute('aria-label','Cocher '+x.name);ch.onchange=()=>{ch.checked?checks.add(x.id):checks.delete(x.id);paint()};
 r.append(ch);let main=button(r,x.name,()=>detail(x),'flat');main.disabled=x.bin;main.append(node('small',[x.collection||'Sans collection',fmt(active(x).size),x.versions.length+' version(s)',x.due&&'Suivi '+x.due].filter(Boolean).join(' • ')));if(!x.bin){let pin=button(r,x.pin?'★':'☆',()=>mutate([x.id],v=>v.pin=!v.pin),'flat');pin.setAttribute('aria-label',x.pin?'Désépingler':'Épingler')}}
 if(list.length>pageSize)button(w,'Voir plus',()=>{pageSize+=40;paint()})
}
async function library(){
 modal('Mes copies locales','<div id="library60"><div class="local60"><strong id="libsize">Espace local</strong><small id="libquota"></small><div class="libLine" id="libadd"></div></div><p>Sur ce profil uniquement. Ces copies ne sont ni synchronisées ni garanties contre un effacement des données du site. Garde tes originaux.</p><div id="libtabs" class="libLine"></div><input id="libsearch" type="search" aria-label="Rechercher dans les copies" placeholder="Nom, collection ou note…"><div class="libLine" id="libchoose"></div><div role="status" id="libmessage"></div><div class="libLine" id="libbatch"></div><div id="librows"></div></div>');
 let plus=$6('add');button(plus,'＋ Ajouter des copies',async()=>storeFiles(await pickFiles()),'primary');
 button(plus,'Depuis la sélection',async()=>{let a=(portable||page==='selection'?[...marked]:[...chosen.values()]).filter(x=>x.h.kind==='file');if(!a.length)throw Error('Coche des fichiers dans Nomade avant de revenir ici.');await storeFiles(await Promise.all(a.map(x=>x.h.getFile())))});
 $6('search').oninput=e=>{query=e.target.value;reset()};checks.clear();
 try{await refresh();const q=await navigator.storage?.estimate?.();if($6('quota')&&q?.quota)$6('quota').textContent='Quota estimé du site · '+fmt(q.usage)+' utilisés sur '+fmt(q.quota)}catch{warn('Stockage local ou estimation indisponible sur ce navigateur.')}
}
;(()=>{
const cloud=$('cloud70'),bucket='nomade-private',storage='/storage/v1/object/',table='/rest/v1/nomade_deliveries';
let config,account,session=0,timer,sending=false,filter='',tab='mine';
config={url:'https://qeaqyinacatgwfrfqeav.supabase.co',key:'sb_publishable_vc1K0Qh9ANZZp4oNVsyIsA_SpLb9TbX'};
function valid(c){return c&&/^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(c.url)&&/^sb_publishable_[a-zA-Z0-9_-]{12,}$/.test(c.key)}
function report(s){if($('msg70'))$('msg70').textContent=s;else toast(s)}
function action(host,t,fn,cls=''){let b=document.createElement('button');b.textContent=t;b.className=cls;b.onclick=async()=>{b.disabled=true;try{await fn(b)}catch(e){report(e.message)}finally{b.disabled=false}};host.append(b);return b}
function div(h,t=''){let d=document.createElement('div');d.textContent=t;h.append(d);return d}
function reset(){follow=false;account=null;session++;clearInterval(timer);filter='';tab='mine';cloud.textContent='Cloud'}
async function api(path,method='GET',data,blob=false){
 if(!valid(config))throw Error('Configuration incorrecte.');
 const id=session,headers={apikey:config.key};if(account)headers.Authorization='Bearer '+account.token;
 if(data)headers['Content-Type']=data instanceof Blob?'application/octet-stream':'application/json';
 let res=await fetch(config.url+path,{method,headers,cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',body:data instanceof Blob?data:data?JSON.stringify(data):undefined});
 if(id!==session)throw Error('Session modifiée.');
 if(!res.ok){if(res.status===401&&account){reset();openCloud();throw Error('Session expirée. Reconnecte-toi.')}let err=await res.json().catch(()=>({}));throw Error(err.msg||err.message||err.error_description||'Erreur du service '+res.status)}
 if(blob)return res.blob();let raw=await res.text();return raw?JSON.parse(raw):null
}
function layout(html){modal('Cloud Nomade','<div class="nova70" id="box70">'+html+'<p id="msg70" role="status"></p></div>')}
function login(){
 layout('<h3>Mon compte</h3><p>'+esc(config.url)+'</p><label>Adresse e-mail<input id="email70" type="email" autocomplete="username"></label><label>Mot de passe dédié à ce projet<input id="pw70" type="password" autocomplete="current-password"></label><small>Nomade • 1 Go partagé entre les comptes. Fichiers de 50 Mo maximum. Confirme ton adresse avant la connexion. La session se termine à l’actualisation.</small><div class="libLine" id="auth70"></div>');
 for(let create of [false,true])action($('auth70'),create?'Créer un compte':'Connexion',async()=>{
 let email=$('email70').value.trim(),password=$('pw70').value;if(!email||!$('email70').checkValidity()||!password)throw Error('Renseigne ton adresse et ton mot de passe.');
 if(create&&(password.length<12||!confirm('Créer un compte sur '+config.url+' avec cette adresse ?')))return report('Utilise un mot de passe unique de 12 caractères minimum.');
 $('pw70').value='';let res=await api('/auth/v1/'+(create?'signup?redirect_to=https%3A%2F%2Fmarouaneyoda.github.io%2Fnomade%2F':'token?grant_type=password'),'POST',{email,password});
 if(!res.access_token)return report('Consulte ta messagerie pour confirmer ton compte, puis connecte-toi.');
 account={token:res.access_token,uid:res.user.id,email:res.user.email};session++;cloud.textContent='Cloud • connecté';openCloud()
 },create?'':'primary');
 
}

let follow=false,pulling=false;
async function sync70(files,user){
 if(!follow||pulling||user!==account)return;
 pulling=true;
 try{
 const known=await all(),active=new Set(known.map(x=>x.remote).filter(Boolean));let bytes=0,count=0;
 for(let x of files){
 if(!follow||account!==user)break;
 if(active.has(x.path))continue;
 if(bytes+(x.size||0)>100*1024*1024||count>=25)break;
 let data=await api(storage+'authenticated/'+bucket+'/'+encode(x.path),'GET',null,true);
 if(!follow||account!==user)break;
 let name=title(x.path),id='sync:'+x.path;
 await tx(true,(m,d)=>{let r=m.get(id);r.onsuccess=()=>{if(r.result)return;d.add(data,id);m.add({id,name,remote:x.path,collection:'Cloud Nomade',pin:false,bin:false,note:'',archived:false,due:'',versions:[{key:id,when:Date.now(),size:data.size,modified:Date.now(),mime:data.type,source:name}]})}});
 bytes+=data.size;count++
 }
 if(count)report(count+' copie(s) ajoutée(s) dans Hors ligne → Cloud Nomade.')
 }catch(e){follow=false;report('Synchronisation suspendue. '+e.message)}finally{pulling=false}
}


function openCloud(){
 clearInterval(timer);if(!valid(config))return toast('Projet indisponible');if(!account)return login();
 layout('<div class="local60"><strong id="user70"></strong><small>Actualisation toutes les 30 s pendant la consultation</small></div><div class="libLine" id="bar70"></div><input id="find70" type="search" aria-label="Filtrer les fichiers cloud" placeholder="Chercher dans cette liste"><div id="rows70"></div>');
 $('user70').textContent=account.email;$('find70').value=filter;$('find70').oninput=e=>{filter=e.target.value;apply()};
 let a=$('bar70');action(a,'＋ Déposer',upload,'primary');
 for(let [k,t] of [['mine','Mes fichiers'],['in','Reçus'],['out','Envois programmés']])action(a,t,()=>{tab=k;filter='';openCloud()},tab===k?'primary':'');
 if(tab==='mine')action(a,follow?'Arrêter la synchro':'Sync hors ligne',async()=>{if(follow){follow=false;openCloud();return}if(!confirm('Télécharger les fichiers de ce compte dans Hors ligne sur cet appareil, y compris les nouveaux fichiers pendant la consultation de Mes fichiers du Cloud ? Les copies resteront dans ce profil après déconnexion, sans chiffrement supplémentaire. 100 Mo maximum par passage. Les suppressions ne sont pas répercutées.'))return;follow=true;openCloud()});action(a,'Actualiser',refresh);action(a,'Déconnexion',async()=>{try{await api('/auth/v1/logout?scope=local','POST')}finally{reset();openCloud()}});
 let host=$('rows70');refresh().catch(e=>report(e.message));timer=setInterval(()=>{if(!host.isConnected||!$('modal').open)return clearInterval(timer);if(!document.hidden&&!sending&&!host.contains(document.activeElement))refresh().catch(e=>report(e.message))},30000)
}
function apply(){for(let row of $('rows70').children)row.hidden=!row.textContent.toLowerCase().includes(filter.toLowerCase())}
function encode(p){return p.split('/').map(encodeURIComponent).join('/')}
function filename(p){let n=p.split('/').pop();try{return decodeURIComponent(n.replace(/_/g,'%'))}catch{return n}}
async function upload(){
 let i=document.createElement('input');i.type='file';i.multiple=true;let owner=account;
 i.onchange=async()=>{if(sending||!i.files.length||owner!==account)return;if([...i.files].some(f=>f.size>50*1024*1024))return report('Limite de 50 Mo par fichier.');
 if(!confirm('Déposer '+i.files.length+' fichier(s) sur '+config.url+' ? Les fichiers sont envoyés tels quels. Utilise le Coffre avant le dépôt si nécessaire.'))return;
 sending=true;let done=0;try{for(let f of i.files){if(account!==owner)break;report('Dépôt '+(done+1)+' / '+i.files.length);let name=encodeURIComponent(f.name).replace(/_/g,'%5F').replace(/[!'()*~]/g,c=>'%'+c.charCodeAt(0).toString(16)).replace(/%/g,'_');if(name.length>600)throw Error('Nom trop long.');await api(storage+bucket+'/'+encode(owner.uid+'/'+crypto.randomUUID()+'-'+name),'POST',f);done++}if(owner===account){tab='mine';openCloud();report(done+' fichier(s) déposé(s).')}}catch(e){report(done+' dépôt(s) terminé(s). '+e.message)}finally{sending=false}};i.click()
}
function title(path){return filename(path).replace(/^[a-f0-9-]{36}-/,'')}
async function refresh(){
 let host=$('rows70'),user=account,mode=tab;if(!host||!user)return;
 let files=[];
 if(mode==='mine'){
 for(let offset=0;offset<10000;offset+=100){let a=await api(storage+'list/'+bucket,'POST',{prefix:user.uid+'/',limit:100,offset,sortBy:{column:'created_at',order:'desc'}});files.push(...a.filter(x=>x.id).map(x=>({path:user.uid+'/'+x.name,size:x.metadata?.size})));if(a.length<100)break}
 }else files=await api(table+'?select=*&sender='+(mode==='out'?'eq.':'neq.')+user.uid+'&order=available.desc');
 if(!host.isConnected||account!==user)return;host.replaceChildren();
 if(!files.length)div(host,'Aucun fichier dans cette vue.');
 for(let x of files){let r=div(host);r.className='cloudrow70';let name=title(x.path);div(r,name);let a=div(r);a.className='libLine';
 if(x.size!=null)div(a,fmt(x.size));if(x.available)div(a,(mode==='out'?x.recipient+' • ':'')+new Date(x.available).toLocaleString('fr')+' → '+new Date(x.expires).toLocaleString('fr'));
 if(mode!=='out')action(a,'Télécharger',async()=>{let data=await api(storage+'authenticated/'+bucket+'/'+encode(x.path),'GET',null,true);download(data,name)});
 if(mode==='mine'){
 action(a,'Lien temporaire',()=>link(x.path));action(a,'Programmer',()=>schedule(x.path));
 action(a,'Supprimer',async()=>{if(confirm('Supprimer définitivement la copie distante de '+name+' ?')){await api(storage+bucket,'DELETE',{prefixes:[x.path]});await refresh()}},'danger')
 }else if(mode==='out')action(a,'Retirer l’accès',async()=>{if(confirm('Retirer cet accès ? Les copies téléchargées et liens déjà signés peuvent rester utilisables.')){await api(table+'?id=eq.'+encodeURIComponent(x.id),'DELETE');await refresh()}})
 }apply();if(mode==='mine'&&follow)await sync70(files,user)
}
function back(){action($('box70'),'Retour au cloud',openCloud)}
function link(path){
 layout('<h3>'+esc(title(path))+'</h3><p>Toute personne possédant le lien pourra télécharger le fichier jusqu’à son expiration. Ne le publie pas pour des données privées.</p><select id="life70" aria-label="Durée du lien"><option value="600">10 minutes</option><option value="3600">1 heure</option><option value="86400">24 heures</option></select><div id="share70"></div>');
 let host=$('share70');action(host,'Créer le lien',async()=>{let res=await api(storage+'sign/'+bucket+'/'+encode(path),'POST',{expiresIn:Number($('life70').value)});if(!host.isConnected)return;let u=new URL(config.url+'/storage/v1'+res.signedURL);if(u.origin!==config.url||!res.signedURL)throw Error('Lien indisponible.');let n=document.createElement('input');n.readOnly=true;n.value=u.href;host.replaceChildren(n);action(host,'Copier',b=>clip50(u.href,b));if(navigator.share)action(host,'Partager',()=>navigator.share({url:u.href}))},'primary');back()
}
function schedule(path){
 layout('<h3>'+esc(title(path))+'</h3><p>Le fichier est déjà déposé. À la date choisie, il apparaîtra dans Reçus sur le même projet, même si ton navigateur est fermé. Aucun e-mail envoyé. Le destinataire peut conserver une copie.</p><label>Compte destinataire<input type="email" id="to70"></label><label>Début, heure locale<input type="datetime-local" id="when70"></label><label>Durée en heures<input type="number" id="hours70" min="1" max="720" value="24"></label>');
 action($('box70'),'Programmer l’accès',async()=>{let recipient=$('to70').value.trim().toLowerCase(),start=new Date($('when70').value),hours=Number($('hours70').value);if(!recipient||!$('to70').checkValidity()||recipient===account.email.toLowerCase()||!(start>Date.now())||!(hours>=1&&hours<=720))throw Error('Vérifie le destinataire, la date future et la durée.');if(!confirm('Donner accès à '+title(path)+' à '+recipient+' le '+start.toLocaleString('fr')+' pour '+hours+' h ?'))return;await api(table,'POST',{recipient,path,available:start.toISOString(),expires:new Date(+start+hours*3600000).toISOString()});tab='out';openCloud()},'primary');back()
}
cloud.onclick=openCloud
})();


$('offline60').onclick=library;$('offline60').addEventListener('sealed70',async e=>{try{await library();await storeFiles([e.detail])}catch(e){warn(e.message)}});
$('look60').onclick=()=>{
 modal('Apparence','<div id="lookPanel"><h3>Couleur d’accent</h3><div class="libLine" id="libtone"></div><h3>Confort de lecture</h3><div class="libLine" id="liboptions"></div></div>');
 for(let [k,t] of [['blue','Indigo'],['berry','Framboise'],['ocean','Océan']])button($6('tone'),t,()=>{document.body.dataset.tone=k;localStorage.tone60=k});
 for(let [k,t] of [['large60','Texte agrandi'],['contrast60','Contraste renforcé'],['quiet60','Réduire les animations']]){let n=button($6('options'),t,()=>{let on=document.body.classList.toggle(k);localStorage[k]=String(on);n.setAttribute('aria-pressed',on)});n.setAttribute('aria-pressed',document.body.classList.contains(k))}
};
try{document.body.dataset.tone=localStorage.tone60||'blue';for(let k of ['large60','contrast60','quiet60'])document.body.classList.toggle(k,localStorage[k]==='true')}catch{}
})();


;for(let [id,k] of [['studio52','image'],['offline60','download'],['spaces51','folder'],['netTest51','stats'],['planner51','clock'],['look60','settings']])$(id).insertAdjacentHTML('afterbegin',icon(k));

;(()=>{
const enc=new TextEncoder(),limit=64*1024*1024;
async function key70(pass,salt){
 const base=await crypto.subtle.importKey('raw',enc.encode(pass),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
async function seal70(f,pass){
 if(f.size>limit)throw Error('Limite de 64 Mo par fichier.');
 const iv=crypto.getRandomValues(new Uint8Array(12)),salt=crypto.getRandomValues(new Uint8Array(16)),head=enc.encode('NMD1'),name=enc.encode(f.name);
 if(name.length>1024)throw Error('Nom trop long.');
 let raw=await new Blob([new Uint8Array([name.length>>8,name.length&255]),name,f]).arrayBuffer();
 let cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:head},await key70(pass,salt),raw);
 return new File([head,salt,iv,cipher],'Coffre-'+crypto.randomUUID().slice(0,8)+'.nomade',{type:'application/octet-stream'})
}
async function unseal70(f,pass){
 if(f.size>limit+1100||f.size<50)throw Error('Format ou taille incorrecte.');
 let raw=new Uint8Array(await f.arrayBuffer()),dec=new TextDecoder(),head=raw.slice(0,4);
 if(dec.decode(head)!=='NMD1')throw Error('Choisis un fichier .nomade créé avec le coffre.');
 let bytes=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:raw.slice(20,32),additionalData:head},await key70(pass,raw.slice(4,20)),raw.slice(32)));
 let n=bytes[0]*256+bytes[1];if(n>1024||n+2>bytes.length)throw Error('Nom incorrect.');
 return new File([bytes.slice(n+2)],dec.decode(bytes.slice(2,n+2)).replace(/[/\\:*?"<>|\x00-\x1f]/g,'_')||'Document',{type:'application/octet-stream'})
}
function vault(){
 modal('Coffre • chiffrement local','<div class="nova70"><p>Crée une copie protégée ou récupère un fichier .nomade. Le fichier d’origine reste intact. Limite de 64 Mo par fichier.</p><div class="libLine"><button id="lock70" class="primary">Chiffrer</button><button id="unlock70">Déchiffrer</button></div><label>Fichier<input type="file" id="file70"></label><label>Phrase secrète<input id="pass70" type="password" autocomplete="off"></label><label id="againLabel70">Confirmer la phrase<input id="again70" type="password" autocomplete="off"></label><small>Utilise une phrase unique et longue. Sans elle, aucune récupération possible. Nomade ne conserve pas la phrase. Les anciennes copies restent inchangées.</small><button class="primary" id="run70">Créer la copie chiffrée</button><div role="status" id="state70"></div><div class="libLine" id="result70"></div></div>');
 let decrypt=false,run=$('run70'),state=$('state70'),out=$('result70'),pass=$('pass70'),again=$('again70'),input=$('file70');
 const clear=()=>{out.replaceChildren();state.textContent='';pass.value=again.value=''};
 let set=v=>{if(run.disabled)return;decrypt=v;clear();$('againLabel70').hidden=v;$('lock70').className=v?'':'primary';$('unlock70').className=v?'primary':'';run.textContent=v?'Ouvrir la copie':'Créer la copie chiffrée'};
 $('lock70').onclick=()=>set(false);$('unlock70').onclick=()=>set(true);input.onchange=clear;
 run.onclick=async()=>{let f=input.files[0],p=pass.value;out.replaceChildren();if(!f||!p)return state.textContent='Choisis un fichier et saisis la phrase.';if(!decrypt&&(p.length<14||p!==again.value))return state.textContent='Entre deux fois la même phrase de 14 caractères minimum.';
 run.disabled=input.disabled=true;state.textContent='Traitement sur cet appareil…';pass.value=again.value='';
 try{let result=await (decrypt?unseal70:seal70)(f,p);if(!out.isConnected)return;state.textContent=result.name+' · '+fmt(result.size);out.append(btn('download','Télécharger',()=>download(result,result.name),'primary'));if(!decrypt){out.append(btn('folder','Garder hors ligne',()=>$('offline60').dispatchEvent(new CustomEvent('sealed70',{detail:result}))),btn('share','Partager la copie',()=>shareGroup([{h:{kind:'file',name:result.name,getFile:async()=>result},mobile:true,parts:[result.name]}])))}
 }catch(e){state.textContent=e.name==='OperationError'?'Phrase incorrecte ou fichier endommagé.':e.message}finally{run.disabled=input.disabled=false}}
}
$('vault70').onclick=vault;
})();



