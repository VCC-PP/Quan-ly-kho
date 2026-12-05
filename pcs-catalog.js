let catalogGroup='Ốc đặc biệt',catalogKind='',catalogMessage='',catalogBusy=false;
const catalogPics=new Map();

function saveCatalogPics(){return true}
function removeCatalogPhoto(){catalogPics.delete(JSON.stringify([catalogGroup,catalogKind]));catalogSay(saveCatalogPics()?'Đã xóa ảnh.':'Không xóa được ảnh.')}

function defaultCatalogArt(g,k){return '<div class="kind-photo" aria-hidden="true"></div>';}

function kindArt(k){const photo=catalogPics.get(JSON.stringify([grp,k]));return photo?`<div class="kind-photo"><img src="${esc(photo)}" alt="${esc(k)}"></div>`:defaultCatalogArt(grp,k)};
function catalogAllowed(){return Object.keys(groups)}
function catalogSync(){const gs=catalogAllowed();if(!gs.includes(catalogGroup))catalogGroup=gs[0];if(!Object.hasOwn(groups[catalogGroup],catalogKind))catalogKind=Object.keys(groups[catalogGroup])[0]||''}
function catalogSelectGroup(i){catalogGroup=catalogAllowed()[i];catalogKind='';catalogMessage='';render()}
function catalogSelectKind(i){catalogKind=Object.keys(groups[catalogGroup])[i];catalogMessage='';render()}
let catalogNoticeTimer;
function catalogSetNotice(m){clearTimeout(catalogNoticeTimer);catalogMessage=m;catalogNoticeTimer=setTimeout(()=>{catalogMessage='';for(const id of ['pcsAdminMsg','pcsImportMsg']){const el=$(id);if(el)el.textContent=''}},3000)}
function catalogSay(m){catalogSetNotice(m);render();if(catTab==='Nhập kho'){const el=$('pcsImportMsg');if(el)el.scrollIntoView({block:'nearest',behavior:'auto'});}}
function catalogSafe(v){return v.trim()&&!['__proto__','constructor','prototype'].includes(v.trim())&&v.length<=160}
function catalogAddGroup(){const n=$('cgNew').value.trim();if(!catalogSafe(n)||Object.keys(groups).some(g=>norm(g)===norm(n)))return catalogSay('Tên nhóm không hợp lệ hoặc đã tồn tại.');groups[n]=Object.create(null);catalogGroup=n;catalogKind='';catalogSay('Đã thêm nhóm.')}
function catalogAddKind(){const n=$('ckNew').value.trim();if(!catalogSafe(n)||Object.keys(groups[catalogGroup]).some(k=>norm(k)===norm(n)))return catalogSay('Tên loại không hợp lệ hoặc đã tồn tại.');groups[catalogGroup][n]=Object.create(null);catalogKind=n;catalogSay('Đã thêm loại. Tiếp tục khai báo kích thước.')}
function catalogVariant(g,k,d,l){const ds=groups[g][k];if(Object.keys(ds).some(v=>v!==d&&norm(v)===norm(d)))return 'Tên kích thước đã tồn tại.';if(Object.hasOwn(ds,d)&&l===null&&ds[d].length)return 'Kích thước đã có chiều dài.';if(l!==null){const baseKey=JSON.stringify([g,k,d,null]),base=pcsStock.get(baseKey);if(base){if(base.stock!==0||cart.some(x=>x.key===baseKey))return 'Kích thước chưa có chiều dài vẫn còn tồn kho hoặc phiếu chờ; kiểm kê về 0 và xử lý phiếu trước khi bổ sung chiều dài.';pcsStock.delete(baseKey);}}const key=JSON.stringify([g,k,d,l]);if(pcsStock.has(key))return 'Mã đã tồn tại.';if(!Object.hasOwn(ds,d))ds[d]=[];if(l!==null){ds[d].push(l);ds[d].sort((a,b)=>a-b)}pcsStock.set(key,{key,g,k,d,l,stock:0,uid:crypto.randomUUID()});return ''}
function catalogParse(d,l){d=d.trim();if(!catalogSafe(d)||/[\u0000-\u001f\u007f-\u009f]/u.test(d)||Object.hasOwn(Object.prototype,d))return null;const t=l.trim().replace(',','.');if(t&&!/^\d+(?:\.\d+)?$/.test(t))return null;const n=t?Number(t):null;if(n!==null&&(!Number.isFinite(n)||n<=0))return null;return [d,n]}
function catToggleNewLength(on){const box=$('clWrap'),i=$('clNew');if(box)box.classList.toggle('show',!!on);if(i){i.disabled=!on;if(!on)i.value='';}}
function catalogAddVariant(){if(!catalogKind)return catalogSay('Chọn hoặc thêm loại vật tư.');if($('ckNewLen')?.checked&&!$('clNew').value.trim())return catalogSay('Nhập chiều dài.');const v=catalogParse($('cdNew').value,$('clNew').value);if(!v)return catalogSay('Kích thước hoặc chiều dài không hợp lệ.');const msg=catalogVariant(catalogGroup,catalogKind,...v);catalogSay(msg||'Đã thêm mã, tồn ban đầu 0 Pcs.')}
function catalogBulk(){if(!catalogKind)return catalogSay('Chọn loại vật tư.');let added=0,skipped=0;for(const line of $('cbNew').value.split(/\r?\n/)){if(!line.trim())continue;const a=line.split(/\t|;/);const v=a.length<=2?catalogParse(a[0],a[1]||''):null;if(!v||catalogVariant(catalogGroup,catalogKind,...v))skipped++;else added++}catalogSay(`Đã thêm ${added} mã; bỏ qua ${skipped} dòng trùng hoặc không hợp lệ.`)}
function catalogStock(i){const x=[...pcsStock.values()].filter(x=>x.g===catalogGroup&&x.k===catalogKind)[i];if(!x)return;const raw=prompt('Nhập số Pcs bổ sung (số nguyên dương):','100');if(raw===null)return;const n=Number(raw);if(!Number.isSafeInteger(n)||n<=0||!Number.isSafeInteger(x.stock+n))return catalogSay('Số lượng không hợp lệ.');const before=x.stock;x.stock+=n;catStockLogs.unshift({...x,before,after:x.stock,note:'',action:'Nhập kho',date:new Date()});catalogSay('Đã nhập kho.')}
async function catalogPhoto(input){const f=input.files[0],g=catalogGroup,k=catalogKind;if(!f||!k||catalogBusy)return;if(!/^image\/(jpeg|png|webp|gif|bmp|avif)$/.test(f.type)||f.size>20*1024*1024)return catalogSay('Chọn ảnh JPG, PNG, WebP hoặc ảnh hợp lệ dưới 20 MB.');catalogBusy=true;const url=URL.createObjectURL(f);try{const img=new Image();img.src=url;await img.decode();const c=document.createElement('canvas');const ctx=c.getContext('2d');let data='',bytes=Infinity;for(const max of [200,180,160,140,120,100,80,64]){const scale=Math.min(1,max/Math.max(img.width,img.height));c.width=Math.max(1,Math.round(img.width*scale));c.height=Math.max(1,Math.round(img.height*scale));ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);for(const quality of [.70,.60,.50,.40,.30,.20]){data=c.toDataURL('image/webp',quality);if(!data.startsWith('data:image/webp;'))throw new Error('WebP unsupported');const payload=data.split(',')[1];bytes=payload.length*3/4-(payload.endsWith('==')?2:payload.endsWith('=')?1:0);if(bytes<=10000)break}if(bytes<=20000)break}if(bytes>20000)throw new Error('Image too large');const photo=await uploadPcsPhoto(data);catalogPics.set(JSON.stringify([g,k]),photo);catalogMessage=`Đã nén ảnh: ${(bytes/1000).toFixed(1)} KB · ${c.width} × ${c.height} px · WebP. ${saveCatalogPics()?'Đã nén ảnh.':'Không lưu được ảnh.'}`;}catch(e){catalogMessage=e.message==='Không tải được ảnh lên Storage'?e.message:'Không thể xử lý ảnh WebP dưới 20 KB. Vui lòng chọn ảnh khác.'}finally{URL.revokeObjectURL(url);catalogBusy=false;render()}}

function filterPcsRows(q){document.querySelectorAll('.cat-stock-row').forEach(r=>r.hidden=!norm(r.textContent).includes(norm(q)))}
let catTab='Danh mục',catEdit=false,catForm='',catD='',catL=null;
function catRows(){return [...pcsStock.values()].filter(x=>x.g===catalogGroup&&x.k===catalogKind)}
function catScope(){return [...pcsStock.values()]}
function catReset(){catForm='';catD='';catL=null;catalogMessage='';render()}
function catGroup(i){catDeleteSelection.clear();catalogGroup=catalogAllowed()[i];catalogKind='';catReset()}
function catKind(i){catDeleteSelection.clear();catalogKind=Object.keys(groups[catalogGroup])[i];catReset()}
function catDiameter(i){catDeleteSelection.clear();catD=Object.keys(groups[catalogGroup][catalogKind]).sort((a,b)=>a.localeCompare(b,'vi',{numeric:true}))[i];catL=null;catForm='';render()}
function catOpen(f){catForm=catForm===f?'':f;catalogMessage='';render()}
let catDeleteSelection=new Set();
function catMarkDelete(btn,l){const key=JSON.stringify([catalogGroup,catalogKind,catD,l]);if(catDeleteSelection.has(key))catDeleteSelection.delete(key);else catDeleteSelection.add(key);render();}
function catDeleteMany(){if(view!=='admin'||!catEdit)return;const g=catalogGroup,k=catalogKind,d=catD;const rows=[...pcsStock.values()].filter(x=>x.g===g&&x.k===k&&x.d===d&&catDeleteSelection.has(x.key));if(!rows.length)return;if(cart.some(x=>rows.some(r=>r.key===x.key)))return catalogSay('Vật tư đang có trong phiếu chưa xác nhận.');const remaining=rows.reduce((a,x)=>a+x.stock,0);if(!confirm('Xóa '+g+' / '+k+' / '+d+' : '+rows.map(x=>x.l===null?'Không chiều dài':x.l+' mm').join(', ')+'?\n'+(remaining?'CẢNH BÁO: '+remaining+' Pcs tồn kho sẽ bị loại khỏi kho.\n':'')+'Lịch sử sử dụng vẫn được giữ.'))return;for(const x of rows){catStockLogs.unshift({...x,before:x.stock,after:0,action:'Xóa chiều dài',date:new Date()});pcsStock.delete(x.key);}const ds=groups[g][k];ds[d]=ds[d].filter(l=>!rows.some(x=>x.l===l));if(!ds[d].length){delete ds[d];catD='';}catDeleteSelection.clear();kind='';diam='';len=null;catForm='';catalogSay('Đã xóa danh mục. Lịch sử giữ nguyên.');}
function catDelete(scope,l){const g=catalogGroup,k=catalogKind,d=catD;const rows=[...pcsStock.values()].filter(x=>x.g===g&&(scope==='group'||x.k===k&&(scope==='kind'||x.d===d&&(scope==='diam'||x.l===l))));if(cart.some(x=>rows.some(r=>r.key===x.key)))return catalogSay('Vật tư đang có trong phiếu chưa xác nhận.');if(scope==='group'&&catalogAllowed().length<=1)return catalogSay('Cần giữ ít nhất một nhóm vật tư.');const remaining=rows.reduce((a,x)=>a+x.stock,0);if(!confirm('Xóa '+(scope==='group'?g:scope==='kind'?g+' / '+k:scope==='diam'?g+' / '+k+' / '+d:g+' / '+k+' / '+d+' × '+l+' mm')+'? '+(remaining?'CẢNH BÁO: '+remaining+' Pcs tồn kho sẽ bị loại khỏi kho. ':'')+'Lịch sử sử dụng vẫn được giữ.'))return;for(const x of rows){if(x.stock>0)catStockLogs.unshift({...x,before:x.stock,after:0,action:scope==='group'?'Xóa nhóm':scope==='kind'?'Xóa loại':scope==='diam'?'Xóa đường kính':'Xóa chiều dài',date:new Date()});pcsStock.delete(x.key);}if(scope==='group'){delete groups[g];for(const key of catalogPics.keys())if(JSON.parse(key)[0]===g)catalogPics.delete(key);catalogGroup=catalogAllowed()[0];catalogKind='';catD=''}else if(scope==='kind'){delete groups[g][k];catalogPics.delete(JSON.stringify([g,k]));catalogKind='';catD=''}else if(scope==='diam'){delete groups[g][k][d];catD=''}else{const ds=groups[g][k];ds[d]=ds[d].filter(v=>v!==l);if(!ds[d].length){delete ds[d];catD=''}}catDeleteSelection.clear();saveCatalogPics();kind='';diam='';len=null;catForm='';catalogSay('Đã xóa danh mục. Lịch sử giữ nguyên.')}

const renamedCheckStock=new WeakMap();
function catRename(scope,oldLength=null){
 if(view!=='admin'||!catEdit||catalogBusy)return;
 const g=catalogGroup,k=catalogKind,d=catD;
 const old=scope==='group'?g:scope==='kind'?k:scope==='diam'?d:oldLength;
 if(old===null||old==='')return;
 const raw=prompt(scope==='length'?'Chiều dài mới (mm)':'Tên mới:',String(old));if(raw===null)return;
 let n=raw.trim();
 if(scope==='diam'||scope==='length'){const parsed=scope==='diam'?catalogParse(n,''):catalogParse(d,n);if(!parsed||scope==='length'&&parsed[1]===null)return catalogSay('Kích thước không hợp lệ.');n=parsed[scope==='diam'?0:1];}
 else if(!catalogSafe(n))return catalogSay('Tên không hợp lệ.');
 if(n===old)return;
 const siblings=scope==='group'?Object.keys(groups):scope==='kind'?Object.keys(groups[g]):scope==='diam'?Object.keys(groups[g][k]):groups[g][k][d];
 if(siblings.some(v=>v!==old&&(scope==='length'?v===n:norm(v)===norm(n))))return catalogSay('Tên hoặc kích thước đã tồn tại.');
 const matches=x=>x.g===g&&(scope==='group'||x.k===k&&(scope==='kind'||x.d===d&&(scope==='diam'||x.l===oldLength)));
 const rows=[...pcsStock.values()].filter(matches);
 const map=new Map();
 for(const x of rows){const a=[x.g,x.k,x.d,x.l];a[{group:0,kind:1,diam:2,length:3}[scope]]=n;const key=JSON.stringify(a);if(pcsStock.has(key)&&key!==x.key)return catalogSay('Mã vật tư đã tồn tại.');map.set(x.key,{x,key,a});}
 // Keep historical labels intact and link old stock checks to the same live stock object.
 for(const h of catStockLogs){const m=map.get(h.key);if(m&&h.action==='Kiểm kê'&&!renamedCheckStock.has(h))renamedCheckStock.set(h,m.x);}
 for(const [key,m] of map){pcsStock.delete(key);Object.assign(m.x,{key:m.key,g:m.a[0],k:m.a[1],d:m.a[2],l:m.a[3]});pcsStock.set(m.key,m.x);}
 for(const x of cart){const m=map.get(x.key);if(m)Object.assign(x,{key:m.key,g:m.a[0],k:m.a[1],d:m.a[2],l:m.a[3]});}
 if(scope==='group'||scope==='kind'){for(const [key,photo] of [...catalogPics]){const a=JSON.parse(key);if(a[0]===g&&(scope==='group'||a[1]===k)){catalogPics.delete(key);a[scope==='group'?0:1]=n;catalogPics.set(JSON.stringify(a),photo);}}}
 if(scope==='group'){groups[n]=groups[g];delete groups[g];catalogGroup=n;}
 if(scope==='kind'){groups[g][n]=groups[g][k];delete groups[g][k];catalogKind=n;}
 if(scope==='diam'){groups[g][k][n]=groups[g][k][d];delete groups[g][k][d];catD=n;}
 if(scope==='length'){groups[g][k][d]=groups[g][k][d].map(v=>v===oldLength?n:v).sort((a,b)=>a-b);}
 // Reset selections rather than leaving a stale key in the member/import forms.
 grp=Object.keys(groups)[0];kind='';diam='';len=null;impG='';impK='';impD='';impL=null;catDeleteSelection.clear();catForm='';
 const saved=saveCatalogPics();catalogSay('Đã đổi tên.'+(saved?'':' Không lưu được ảnh trên trình duyệt.'));
}

function catAddLengths(){const raw=$('catLengths').value.trim();if(!raw)return catalogSay('Nhập chiều dài.');const vals=raw.split(/[,;\s]+/);let a=0,b=0;const errors=new Set();for(const v of vals){const p=catalogParse(catD,v);const err=p?catalogVariant(catalogGroup,catalogKind,...p):'Chiều dài không hợp lệ.';if(err){b++;errors.add(err)}else a++}catForm='';catalogSay(`Đã thêm ${a} mã, bỏ qua ${b} mã. ${[...errors].join(' ')}`)}
function catStockIndex(i,check){const x=catScope()[i];if(!x)return;const raw=prompt(check?'Số lượng kiểm kê thực tế (Pcs)':'Số lượng nhập thêm (Pcs)',check?String(x.stock):'100');if(raw===null||!raw.trim())return;const n=Number(raw);if(!Number.isSafeInteger(n)||n<0||(!check&&n===0)||!Number.isSafeInteger(x.stock+n))return catalogSay('Số lượng không hợp lệ.');let note='';if(check){note=prompt('Lý do điều chỉnh:');if(!note?.trim())return;}const before=x.stock;x.stock=check?n:x.stock+n;catStockLogs.unshift({...x,before,after:x.stock,note,action:check?'Kiểm kê':'Nhập kho',date:new Date()});catalogSay('Đã cập nhật tồn kho.')}
const catStockLogs=[];
function catPicture(g,k){const photo=catalogPics.get(JSON.stringify([g,k]));return photo?`<div class="kind-photo"><img src="${esc(photo)}" alt="${esc(k)}"></div>`:defaultCatalogArt(g,k)}
function catButton(f,label){return catEdit?`<button class="alt" onclick="catOpen('${f}')">${label}</button>`:''}
