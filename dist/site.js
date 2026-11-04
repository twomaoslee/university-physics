const input=document.querySelector('#course-search');
const cards=[...document.querySelectorAll('.lecture')];
let unit='all';
const normalize=s=>s.toLocaleLowerCase().replace(/\s+/g,'');
function filter(){const query=normalize(input.value.trim());let count=0;for(const card of cards){card.hidden=(unit!=='all'&&card.dataset.unit!==unit)||(query&&!normalize(card.dataset.search).includes(query));if(!card.hidden)count++;}document.querySelector('#filter-status').textContent=query||unit!=='all'?`显示 ${count} 个章节${count?'':'，可尝试更短的关键词。'}`:'';}
input.addEventListener('input',filter);
document.querySelector('.search-form').addEventListener('submit',event=>{event.preventDefault();filter();});
for(const button of document.querySelectorAll('[data-filter]'))button.addEventListener('click',()=>{unit=button.dataset.filter;for(const item of document.querySelectorAll('[data-filter]')){const active=item===button;item.classList.toggle('selected',active);item.setAttribute('aria-pressed',String(active));}filter();});
for(const link of document.querySelectorAll('a[href^="#chapter"]'))link.addEventListener('click',()=>{input.value='';unit='all';for(const button of document.querySelectorAll('[data-filter]')){const active=button.dataset.filter==='all';button.classList.toggle('selected',active);button.setAttribute('aria-pressed',String(active));}filter();});
