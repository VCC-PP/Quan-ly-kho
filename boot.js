async function boot(){try{await loadState();if(document.body.dataset.page==='admin')showAdminGate();else render();decorateLayout()}catch(e){$('app').textContent='Không kết nối được kho: '+e.message+' — kiểm tra cấu hình Supabase rồi tải lại trang.'}}
// Refresh when switching back to a tab, without overwriting forms being edited.
window.addEventListener('focus',async()=>{if(busy||view!=='member')return;try{await loadState();if(view==='member'&&$('mat')){let select=$('mat'),old=select.value;select.innerHTML=opts();if([...select.options].some(o=>o.value===old))select.value=old;preview();memberHistory()}else if(view==='admin'&&tab==='stock')render()}catch{}});

boot().then(async()=>{if(document.body.dataset.page==='admin'){await mode('admin');if(view!=='admin')showAdminGate();}});
function showAdminGate(){document.getElementById('app').innerHTML='<div class="panel"><h2>Đăng nhập quản trị</h2><button onclick="mode(\'admin\')">Đăng nhập</button></div>';}

