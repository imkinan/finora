/* The app shell is cached; ledger data lives only in localStorage. */
(function(){
  const info={message:'PWA tidak tersedia melalui file lokal. Gunakan HTTPS atau localhost.',install:null};
  window.finoraPwa=info;
  const signal=message=>{info.message=message;window.dispatchEvent(new Event('finora-pwa'))};
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();info.install=e;window.dispatchEvent(new Event('finora-pwa'))});
  window.addEventListener('appinstalled',()=>{info.install=null;signal('FINORA sudah diinstal.')});
  if(!window.isSecureContext||!('serviceWorker' in navigator))return;
  signal('Menyiapkan cache aplikasi offline…');
  window.addEventListener('load',async()=>{
    try{
      const reg=await navigator.serviceWorker.register('./sw.js',{scope:'./'});
      function offer(){info.update=()=>{if(!reg.waiting)return location.reload();navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload(),{once:true});reg.waiting.postMessage('activate')};signal('Update tersedia')}
      if(reg.waiting)offer();
      reg.addEventListener('updatefound',()=>{
        const worker=reg.installing;
        if(worker)worker.addEventListener('statechange',()=>{
          if(worker.state==='installed'&&navigator.serviceWorker.controller)offer();
          if(worker.state==='redundant')signal('Pemasangan cache gagal. Coba muat ulang saat online.');
        });
      });
      await navigator.serviceWorker.ready;
      if(!reg.waiting)signal('Cache offline siap. Buka kembali aplikasi untuk menggunakan versi cache.');
    }catch(e){signal('Cache offline tidak berhasil disiapkan. Muat ulang saat online.')}
  });
})();
