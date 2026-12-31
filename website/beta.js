(async()=>{
 const base='https://wfbuild-android-beta.wfbuild.workers.dev/';
 const get=async path=>{
  const r=await fetch(base+path,{cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(60000)});
  if(!r.ok)throw Error();
  return r;
 };
 try{
  const v=await (await get('latest.json')).json();
  if(v.appId!=='com.comebacknow.app'||!/^2\.\d+\.\d+$/.test(v.versionName)||!Number.isSafeInteger(v.versionCode)||v.versionCode<15||!/^[a-f0-9]{64}$/.test(v.sha256)||!Number.isInteger(v.size)||v.size<1||v.size>134217728||v.parts!==Math.ceil(v.size/16777216))return;
  const panel=document.querySelector('#apk'),button=panel.querySelector('button'),status=panel.querySelector('[role=status]');
  panel.hidden=false;
  document.querySelector('#betaIntro').hidden=true;
  button.textContent='Download Android beta '+v.versionName+' · '+(v.size/1048576).toFixed(1)+' MB';
  panel.querySelector('code').textContent=v.sha256;
  button.onclick=async()=>{
   button.disabled=true;
   try{
    const data=new Uint8Array(v.size);
    for(let i=0;i<v.parts;i++){
     status.textContent='Downloading part '+(i+1)+' of '+v.parts+'…';
     const buf=new Uint8Array(await (await get(v.sha256+'-'+i+'.bin')).arrayBuffer());
     if(buf.length!==Math.min(16777216,v.size-i*16777216))throw Error();
     data.set(buf,i*16777216);
    }
    const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',data));
    if(Array.from(digest,x=>x.toString(16).padStart(2,'0')).join('')!==v.sha256)throw Error();
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([data],{type:'application/vnd.android.package-archive'}));
    a.download='BUILD-'+v.versionName+'-'+v.versionCode+'-beta.apk';
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
    status.textContent='Checksum matched. Open the APK from Downloads to install.';
   }catch{status.textContent='Download or verification failed. Refresh this page and try again.'}
   finally{button.disabled=false}
  };
 }catch{/* Leave the existing invitation form available. */}
})();