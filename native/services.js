(() => {
  const cap = window.Capacitor;
  if (!cap?.isNativePlatform()) return;
  const {App, Share, Filesystem, Clipboard, Browser} = cap.Plugins;

  // Keep user downloads separate from temporary files exposed to the share sheet.
  async function writeImage(item, directory) {
    return Filesystem.writeFile({
      directory, path: 'Ditmememe/' + item.filename,
      recursive: true, data: await new Promise((resolve,reject)=>{
        const reader=new FileReader();
        reader.onload=()=>resolve(reader.result.split(',')[1]);
        reader.onerror=reject;
        reader.readAsDataURL(item.blob);
      })
    });
  }
  async function share(item) {
    if (item.a === 1) return Share.share({text: item.body});
    const {uri} = await writeImage(item, 'CACHE');
    return Share.share({files:[uri]});
  }
  window.deviceServices = {
    copy: text => Clipboard.write({string:text}),
    share,
    async download(item) {
      
      if (cap.getPlatform() === 'ios') return share(item);
      try {
        await writeImage(item, 'DOCUMENTS');
        notify('Đã lưu vào Documents/Ditmememe');
        return true;
      } catch {
        await share(item);
      }
    }
  };
  if (cap.getPlatform() === 'android') {
    App.addListener('backButton', () => {
      const dialog = document.querySelector('dialog[open]');
      if (dialog) dialog.close();
      else if (history.state?.inside) history.back();
      else App.minimizeApp();
    });
  }
  document.addEventListener('click', event => {
    const link=event.target.closest('a[href]');
    if (!link) return;
    const url=new URL(link.href);
    if (url.protocol==='https:' && ['s.shopee.vn','shopee.vn'].includes(url.hostname)) {
      event.preventDefault();
      Browser.open({url:url.href}).catch(()=>notify('Không mở được Shopee'));
    }
  });
})();

