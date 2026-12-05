
function decorateLayout(){const app=$('app');app.classList.toggle('member-view',view==='member');document.querySelectorAll('header button[onclick^="mode("]').forEach((b,i)=>{const active=(view==='member'?i===0:i===1);b.classList.toggle('alt',!active);b.setAttribute('aria-pressed',String(active))});for(const wrap of app.querySelectorAll('.scroll:not(.catalog-list):not(.stock-report)')){const table=wrap.querySelector('table');if(!table||!table.tHead)continue;const headers=Array.from(table.tHead.rows[0].cells,c=>c.textContent.trim());wrap.classList.add('mobile-cards');for(const row of table.tBodies[0]?.rows||[]){Array.from(row.cells).forEach((cell,i)=>{if(cell.dataset.label!==headers[i])cell.dataset.label=headers[i]||''})}}}
const layoutObserver=new MutationObserver(decorateLayout);layoutObserver.observe($('app'),{childList:true,subtree:true});


