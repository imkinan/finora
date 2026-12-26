try{const t=JSON.parse(localStorage.getItem('finora.theme')||'"system"');if(['system','light','dark'].includes(t))document.documentElement.dataset.theme=t}catch(e){}
