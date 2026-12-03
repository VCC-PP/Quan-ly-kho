let impG='',impK='',impD='',impL=null,impQty='',impNote='';
function impItem(){return pcsStock.get(JSON.stringify([impG,impK,impD,impL]))}
function impPick(level,i){
 if(level==='group'){impG=Object.keys(groups)[i];impK='';impD='';impL=null}
 if(level==='kind'){impK=Object.keys(groups[impG])[i];impD='';impL=null}
 if(level==='diam'){impD=Object.keys(groups[impG][impK]).sort((a,b)=>a.localeCompare(b,'vi',{numeric:true}))[i];impL=null}
 if(level==='length'){impL=groups[impG][impK][impD][i]}
 impQty='';catalogMessage='';render();
}
function pcsImportForm(){
 const gs=Object.keys(groups);if(!gs.includes(impG)){impG=gs[0]||'';impK='';impD='';impL=null}
 const ks=Object.keys(groups[impG]||{});if(!ks.includes(impK)){impK='';impD='';impL=null}
 const ds=Object.keys(groups[impG]?.[impK]||{}).sort((a,b)=>a.localeCompare(b,'vi',{numeric:true}));if(!ds.includes(impD)){impD='';impL=null}
 const ls=groups[impG]?.[impK]?.[impD]||[];if(!ls.includes(impL))impL=null;
 const x=impItem();
 return `<h2>Nhập kho</h2><label>Nhóm vật tư</label><div class="pick-grid">${gs.map((g,i)=>`<button class="${g===impG?'':'alt'}" onclick="impPick('group',${i})">${esc(g)}</button>`).join('')}</div><label>Loại vật tư</label><div class="kind-list">${ks.map((k,i)=>`<button class="kind-tile ${k===impK?'active':''}" aria-pressed="${k===impK}" onclick="impPick('kind',${i})">${catPicture(impG,k)}<span>${esc(k)}</span></button>`).join('')}</div>${impK?`<label>Đường kính / Kích thước</label><div class="pick-grid">${ds.map((d,i)=>`<button class="${d===impD?'':'alt'}" onclick="impPick('diam',${i})">${esc(d)}</button>`).join('')}</div>`:''}${impD&&ls.length?`<label>Chiều dài (mm)</label><div class="pick-grid">${ls.map((l,i)=>`<button class="${l===impL?'':'alt'}" onclick="impPick('length',${i})">${l}</button>`).join('')}</div>`:''}${x?`<div class="note pcs-summary"><small>Vật tư đã chọn</small><strong>${esc(x.k)} · ${esc(pcsSize(x))}</strong><span>Tồn kho: ${x.stock} Pcs</span></div><label>Số lượng (Pcs)</label><input id="pcsImportQty" type="number" min="1" step="1" inputmode="numeric" value="${esc(impQty)}" oninput="impQty=this.value"><label>Ghi chú</label><input id="pcsImportNote" value="${esc(impNote)}" oninput="impNote=this.value"><br><br><button onclick="pcsImportSave()">Lưu nhập kho</button>${catalogMessage?`<p id="pcsImportMsg" role="status" class="${catalogMessage.startsWith('Đã')?'ok':'pcs-import-error'}">${esc(catalogMessage)}</p>`:''}`:''}`;
}
function pcsImportSave(){const x=impItem(),n=Number(impQty);if(view!=='admin'||!x||!Number.isSafeInteger(n)||n<=0||!Number.isSafeInteger(x.stock+n))return catalogSay('Số lượng không hợp lệ.');const before=x.stock,note=impNote;x.stock+=n;catStockLogs.unshift({...x,before,after:x.stock,note,action:'Nhập kho',date:new Date()});impQty='';impNote='';catalogSay('Đã nhập kho.');}
