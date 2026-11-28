async function boot(){try{await loadState();if(document.body.dataset.page==='admin')showAdminGate();else render();decorateLayout()}catch(e){$('app').textContent='Không kết nối được kho: '+e.message+' — kiểm tra cấu hình Supabase rồi tải lại trang.'}}
// Start after the first load and optional admin login; no overlay during quiet reads.
boot().then(async()=>{if(document.body.dataset.page==='admin'){await mode('admin');if(view!=='admin')showAdminGate();}initialReady=true;setInterval(()=>void syncQuiet(),10000);});
window.addEventListener('focus',()=>void syncQuiet());
document.addEventListener('visibilitychange',()=>{if(!document.hidden)void syncQuiet();});
function showAdminGate(){document.getElementById('app').innerHTML='<div class="panel"><h2>Đăng nhập quản trị</h2><button onclick="mode(\'admin\')">Đăng nhập</button></div>';}

