let lastAluminumTab='stock';
const renderBeforeCatalog=render;
render=function(){
 if(view==='admin'&&demoType==='Nhân viên'){
  tab='staff';$('app').innerHTML='<h1>Quản trị nhân viên</h1><div class="panel" id="content"></div>';admin();
 }else if(view==='admin'&&demoType!=='Nhôm'){
  $('app').innerHTML=catalogPanel();if($('pcsHistoryResult'))filterPcsHistory();
 }else{if(view==='admin'&&tab!=='staff')lastAluminumTab=tab;renderBeforeCatalog();}
 const sections=view==='admin'?['Nhôm','Ốc, pin & phụ kiện','Nhân viên']:['Nhôm','Ốc, pin & phụ kiện'];
 $('typeNav').innerHTML='';
 $('warehouseOptions').innerHTML=sections.map(t=>`<button type="button" class="${t===demoType?'':'alt'}" aria-pressed="${t===demoType}" onclick="selectWarehouse('${t}')">${t==='Nhôm'?(view==='admin'?'Nhôm':'Cắt nhôm'):t==='Ốc, pin & phụ kiện'?(view==='admin'?'Bulong, Pin định vị &amp; Phụ kiện khác':'Lấy Bulong, Pin định vị &amp; Phụ kiện khác'):t}</button>`).join('');
 closeWarehouseMenu(false);
 decorateLayout();
};
function toggleWarehouseMenu(){const drawer=$('warehouseDrawer');if(drawer.classList.contains('open')){closeWarehouseMenu();return}drawer.inert=false;drawer.classList.add('open');$('warehouseBackdrop').hidden=false;$('warehouseMenuButton').setAttribute('aria-expanded','true');drawer.querySelector('button').focus();}
function closeWarehouseMenu(focus=true){const drawer=$('warehouseDrawer');const wasOpen=drawer.classList.contains('open');drawer.classList.remove('open');drawer.inert=true;$('warehouseBackdrop').hidden=true;$('warehouseMenuButton').setAttribute('aria-expanded','false');if(wasOpen&&focus)$('warehouseMenuButton').focus();}
function selectWarehouse(t){closeWarehouseMenu();if(t!==demoType)chooseDemo(t);}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('warehouseDrawer').classList.contains('open'))closeWarehouseMenu();});

