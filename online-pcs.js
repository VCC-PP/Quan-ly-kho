// Online adapter: existing aluminum database and a separate revisioned Pcs state.
let pcsRevision=-1, pcsBaseline='', pcsReady=false, pcsPendingTicket=null, onlineReady=false;
const photoRoot=BASE+'/storage/v1/object/public/vcc-pcs-images/';
const aluminumLoad=loadState;
function pcsSnapshot(){return {groups,stock:[...pcsStock.values()],logs:pcsLogs,stockLogs:catStockLogs,pics:[...catalogPics]};}
function snapshotText(){return JSON.stringify(pcsSnapshot());}
function applyPcsState(x){
 const d=x.data;if(!d||!d.groups||!Array.isArray(d.stock)||!Array.isArray(d.logs)||!Array.isArray(d.stockLogs)||!Array.isArray(d.pics))throw Error('Dữ liệu phụ kiện không hợp lệ.');
 for(const k of Object.keys(groups))delete groups[k];for(const [k,v] of Object.entries(d.groups))Object.defineProperty(groups,k,{value:v,writable:true,enumerable:true,configurable:true});
 pcsStock.clear();for(const v of d.stock)pcsStock.set(v.key,v);
 pcsLogs=d.logs.map(v=>({...v,date:new Date(v.date),...(v.cancelledAt?{cancelledAt:new Date(v.cancelledAt)}:{})}));
 catStockLogs.length=0;for(const v of d.stockLogs)catStockLogs.push({...v,date:new Date(v.date)});
 catalogPics.clear();for(const [k,v] of d.pics)if(typeof v==='string'&&v.startsWith(photoRoot))catalogPics.set(k,v);
 const byUid=new Map([...pcsStock.values()].map(v=>[v.uid,v]));for(const v of pcsLogs){const a=byUid.get(v.uid);if(a)pcsOriginalStock.set(v,a);}
 stockRebuild();pcsRevision=x.revision;pcsReady=true;pcsBaseline=snapshotText();
}
async function fetchPcsState(){const x=await rpc('vcc_pcs_read');applyPcsState(x);}
loadState=async function(){await aluminumLoad();await fetchPcsState();};
function showAdminGate(){onlineReady=false;view='member';$('warehouseMenuButton').hidden=true;closeWarehouseMenu(false);$('passwordButton').hidden=true;$('logoutButton').hidden=true;$('app').innerHTML='<div class="panel"><h2>Đăng nhập quản trị</h2><button onclick="openAdmin()">Đăng nhập</button></div>';}
async function openAdmin(){if(busy||modeChanging||document.body.dataset.page!=='admin')return;modeChanging=true;try{if(!await restoreAdmin()&&!await loginAdmin())return;view='admin';demoType='Nhôm';tab='stock';chosen=null;await loadState();onlineReady=true;$('warehouseMenuButton').hidden=false;$('passwordButton').hidden=false;$('logoutButton').hidden=false;render();}catch(e){clearSession();showAdminGate();alert(e.message);}finally{modeChanging=false;}}
mode=function(v){if(v==='admin'&&document.body.dataset.page==='admin')return openAdmin();if(v==='member')location.href='index.html';};
const renderOnlineContent=render;
render=function(){if(document.body.dataset.page==='admin'&&(!onlineReady||view!=='admin'||!token))return showAdminGate();if(!onlineReady)return;renderOnlineContent();};
const selectOnlineWarehouse=selectWarehouse;
selectWarehouse=function(t){if(!onlineReady||busy||catalogBusy)return;if(view!=='admin'&&t==='Nhân viên')return;selectOnlineWarehouse(t);void syncQuiet();};
// Avoid stale transient success messages: save the revision before showing success.
const originalCatalogSay=catalogSay;
catalogSay=function(m){if(view==='admin'&&pcsReady&&snapshotText()!==pcsBaseline){catalogMessage=m;void persistPcsAdmin(m);return;}originalCatalogSay(m);};
async function persistPcsAdmin(message='Đã cập nhật.',isStock=false){
 if(busy||view!=='admin'||!token||!pcsReady)return;
 const filters=Object.fromEntries(['pcsHistoryName','pcsFrom','pcsTo'].filter(k=>$(k)).map(k=>[k,$(k).value]));const next=snapshotText();if(next===pcsBaseline){if(isStock){stockSetNotice(message);stockRefresh();}else originalCatalogSay(message);return true;}
 const oldPics=new Set(JSON.parse(pcsBaseline).pics.map(v=>v[1]));const newPics=new Set([...catalogPics.values()]);
 let success=false;setBusy(true);catalogMessage='';try{pcsRevision=await rpc('vcc_pcs_admin_save',{p_revision:pcsRevision,p_data:JSON.parse(next)});pcsBaseline=next;stockRebuild();success=true;catalogMessage=message;
 for(const url of oldPics)if(!newPics.has(url))void deletePcsPhoto(url);
 }catch(e){catalogMessage='Không lưu được: '+e.message;try{await fetchPcsState();}catch{try{applyPcsState({revision:pcsRevision,data:JSON.parse(pcsBaseline)})}catch{}pcsReady=false;catalogMessage+=' Chưa xác định được kết quả lưu. Vui lòng tải lại trang để kiểm tra.';}}
 finally{setBusy(false);if(isStock){stockSetNotice(catalogMessage);catalogMessage='';}else catalogSetNotice(catalogMessage);render();for(const [k,v] of Object.entries(filters))if($(k))$(k).value=v;if($('pcsHistoryResult'))filterPcsHistory();if(catTab==='Nhập kho')$('pcsImportMsg')?.scrollIntoView({block:'nearest'});}
 return success;
}
// Guard all mutation entry points while a save is pending or the local revision is invalid.
for(const name of ['catalogAddGroup','catalogAddKind','catalogAddVariant','catalogBulk','catalogStock','catDelete','catDeleteMany','catRename','catAddLengths','catStockIndex','pcsImportSave','removeCatalogPhoto','cancelPcs']){
 const f=window[name];if(typeof f==='function')window[name]=function(...args){if(view!=='admin'||!token||busy||catalogBusy||!pcsReady){if(!pcsReady)alert('Vui lòng tải lại trang để đồng bộ kho.');return;}return f(...args);};
}
const originalCatalogPhoto=catalogPhoto;
catalogPhoto=async function(input){if(view!=='admin'||!token||busy||catalogBusy||!pcsReady)return;await originalCatalogPhoto(input);if(snapshotText()!==pcsBaseline)await persistPcsAdmin('Đã lưu ảnh.');};
async function uploadPcsPhoto(data){if(!token||view!=='admin')throw Error('Không có quyền quản trị');if(adminSession?.expires_at<=Date.now()+60000)await renewSession();const payload=atob(data.split(',')[1]);if(payload.length>20000)throw Error('Ảnh vượt quá 20 KB');const bytes=Uint8Array.from(payload,c=>c.charCodeAt(0));const file=crypto.randomUUID()+'.webp';const r=await fetch(BASE+'/storage/v1/object/vcc-pcs-images/'+file,{method:'POST',headers:{apikey:PUBLIC_KEY,Authorization:'Bearer '+token,'Content-Type':'image/webp','x-upsert':'false'},body:bytes});if(!r.ok)throw Error('Không tải được ảnh lên Storage');return photoRoot+file;}
async function deletePcsPhoto(url){if(!url.startsWith(photoRoot)||!token)return;try{const file=url.slice(photoRoot.length);if(!/^[a-f0-9-]+\.webp$/.test(file))return;await fetch(BASE+'/storage/v1/object/vcc-pcs-images/'+file,{method:'DELETE',headers:{apikey:PUBLIC_KEY,Authorization:'Bearer '+token}});}catch{}}
confirmPcs=async function(){if(view!=='member'||busy||!onlineReady||!pcsReady)return;const emp=db.staff.find(x=>x.active&&x.name===person);if(!emp){notice='Chọn nhân viên.';renderPcs();return;}if(!cart.length){notice='Thêm vật tư vào danh sách trước khi xác nhận.';renderPcs();return;}const items=cart.map(x=>({uid:x.uid,key:x.key,qty:x.qty}));const signature=JSON.stringify([emp.id,items]);const retry=pcsPendingTicket?.signature===signature;if(!retry&&cart.some(x=>!pcsStock.has(x.key)||pcsStock.get(x.key).uid!==x.uid||x.qty>pcsStock.get(x.key).stock)){notice='Vật tư đã thay đổi hoặc không đủ tồn kho.';renderPcs();return;}if(!retry)pcsPendingTicket={signature,id:crypto.randomUUID()};
 setBusy(true);try{await rpc('vcc_pcs_take',{p_employee:emp.id,p_ticket:pcsPendingTicket.id,p_items:items});cart=[];pcsPendingTicket=null;notice='Đã xác nhận.';try{await loadState();}catch{pcsReady=false;notice='Đã lưu phiếu. Vui lòng tải lại trang để xem tồn kho.';}}
 catch(e){notice=e.message;try{await loadState();}catch{pcsReady=false;}}finally{setBusy(false);renderPcs();}
};
// Existing aluminum quiet synchronization retained when its own view is active.
const aluminumQuiet=syncQuiet;
let pcsSyncBusy=false;
syncQuiet=async function(){if(!onlineReady||busy||catalogBusy||modeChanging||document.hidden||document.querySelector('dialog[open]')||pcsSyncBusy)return;
 if(demoType==='Nhôm'||demoType==='Nhân viên'){await aluminumQuiet();return;}
 // Do not re-render an in-progress form, cart, or active admin editing session.
 if(view==='admin'&&(catEdit||catForm||catTab==='Nhập kho'||pcsReady&&stockDraft.size&&catTab==='Tồn kho'||document.activeElement?.matches('input,textarea,select')))return;
 if(view==='member'&&(cart.length||qty||document.activeElement?.matches('input,textarea,select')))return;
 const activeView=view,activeType=demoType,epoch=syncEpoch;
 pcsSyncBusy=true;try{const [a,x]=await Promise.all([rpc('vcc_read'),rpc('vcc_pcs_read')]);if(busy||catalogBusy||modeChanging||view!==activeView||demoType!==activeType||epoch!==syncEpoch||catForm||view==='admin'&&(catEdit||catTab==='Nhập kho'||pcsReady&&stockDraft.size&&catTab==='Tồn kho')||view==='member'&&(cart.length||qty)||document.activeElement?.matches('input,textarea,select'))return;
 if(a.revision!==revision||x.revision!==pcsRevision||!pcsReady){db=a.data;revision=a.revision;applyPcsState(x);render();}syncStatus('');}catch{syncStatus('Chưa đồng bộ được dữ liệu. Kiểm tra kết nối mạng.');}finally{pcsSyncBusy=false;}
};
const logoutOnline=logoutAdmin;
logoutAdmin=async function(){if(busy||catalogBusy)return;await logoutOnline();onlineReady=false;showAdminGate();};
async function startOnline(){
 $('warehouseMenuButton').hidden=true;
 if(document.body.dataset.page==='admin'){showAdminGate();await openAdmin();}
 else{token='';adminSession=null;try{await loadState();onlineReady=true;$('warehouseMenuButton').hidden=false;render();}catch(e){$('app').textContent='Không kết nối được kho: '+e.message;}}
 initialReady=true;setInterval(()=>void syncQuiet(),10000);window.addEventListener('focus',()=>void syncQuiet());document.addEventListener('visibilitychange',()=>{if(!document.hidden)void syncQuiet();});
}
void startOnline();
