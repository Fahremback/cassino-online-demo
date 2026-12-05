"use strict";
const catalogItems=[...document.querySelectorAll("[data-catalog-item]")];
const filterButtons=[...document.querySelectorAll("[data-category]")];
const search=document.getElementById("game-search");
const clearSearch=document.getElementById("clear-search");
const count=document.getElementById("catalog-count");
const empty=document.getElementById("empty-catalog");
let category="all";
const normalize=text=>text.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
function renderCatalog(){
  const words=normalize(search.value).split(/\s+/).filter(Boolean);
  let total=0;
  catalogItems.forEach(item=>{
    const content=normalize(item.textContent+" "+item.dataset.keywords);
    const visible=(category==="all"||item.dataset.kind===category)&&words.every(word=>content.includes(word));
    item.hidden=!visible;
    if(visible)total++;
  });
  for(const section of document.querySelectorAll("#originals,#external")){
    const visible=section.querySelectorAll("[data-catalog-item]:not([hidden])").length;
    section.hidden=visible===0;
    section.querySelector("[data-section-count]").textContent=visible+" "+(visible===1?"jogo":"jogos");
  }
  count.textContent=total+" "+(total===1?"jogo disponível":"jogos disponíveis");
  empty.hidden=total!==0;
  clearSearch.hidden=search.value.length===0;
  filterButtons.forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.category===category)));
}
search.addEventListener("input",renderCatalog);
clearSearch.addEventListener("click",()=>{search.value="";renderCatalog();search.focus();});
filterButtons.forEach(button=>button.addEventListener("click",()=>{category=button.dataset.category;renderCatalog();}));
document.querySelectorAll('a[href="#originals"],a[href="#external"]').forEach(link=>link.addEventListener("click",()=>{
  const section=document.querySelector(link.getAttribute("href"));
  if(section?.hidden){category="all";search.value="";renderCatalog();}
}));
renderCatalog();
document.querySelectorAll(".game-card[data-game]").forEach(card => {
  card.addEventListener("click", () => {
    if(globalThis.OrbitValeSession&&!globalThis.OrbitValeSession.canPlay()){
      const status=document.getElementById("session-state");
      status.scrollIntoView({block:"center"});
      status.focus({preventScroll:true});
      return;
    }
    const panel=document.getElementById("game-panel");
    panel.scrollIntoView({block:"start"});
    document.getElementById("choice").focus({preventScroll:true});
  });
});
