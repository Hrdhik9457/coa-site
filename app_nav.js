document.querySelectorAll('.nav-item[data-page]:not(.disabled)').forEach(el=>{
  el.addEventListener('click',()=>{
    document.querySelectorAll('.nav-item').forEach(n=>n.classList.remove('active'));
    document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
    el.classList.add('active');
    document.getElementById('page-'+el.dataset.page).classList.add('active');
  });
});
// activate first available on load
const first = document.querySelector('.nav-item[data-page]:not(.disabled)');
if(first) first.click();
