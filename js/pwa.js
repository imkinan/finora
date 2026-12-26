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
      const reg=await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
      function offer(){
        info.update=()=>{
          if(!reg.waiting)return location.reload();
          navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload(),{once:true});
          reg.waiting.postMessage('activate');
        };
        signal('Update tersedia');
      }
      function watch(){
        const worker=reg.installing;
        if(!worker)return;
        worker.addEventListener('statechange',()=>{
          if(worker.state==='installed'&&navigator.serviceWorker.controller)offer();
          if(worker.state==='redundant')signal('Pemasangan cache gagal. Coba muat ulang saat online.');
        });
      }
      reg.addEventListener('updatefound',watch);
      watch();
      if(reg.waiting)offer();
      // An installed app can resume without a load event for days.
      let lastCheck=Date.now();
      document.addEventListener('visibilitychange',()=>{
        if(document.hidden||!navigator.onLine||reg.waiting||reg.installing)return;
        if(Date.now()-lastCheck<3600000)return;
        lastCheck=Date.now();
        reg.update().catch(()=>{}); // Keep the offline shell on network failure.
      });
      await navigator.serviceWorker.ready;
      if(!reg.waiting)signal('Cache offline siap. Buka kembali aplikasi untuk menggunakan versi cache.');
    }catch(e){signal('Cache offline tidak berhasil disiapkan. Muat ulang saat online.')}
  });
})();
