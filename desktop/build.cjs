'use strict';
// Compile with the .NET Framework compiler already installed on Windows.
// This never copies or resets the user's live backup.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const root=path.resolve(__dirname,'..'),sdk=path.join(root,'vendor','webview2');
const libraries=['Core','WinForms'].map(n=>'Microsoft.Web.WebView2.'+n+'.dll');
function build(out=root,check=false){
  const compiler=path.join(process.env.WINDIR,'Microsoft.NET','Framework64','v4.0.30319','csc.exe');
  if(check){
    if(out===root||!out.startsWith(path.join(root,'output','build')+path.sep))throw Error('Unexpected test directory');
    const vendor=path.join(out,'vendor','webview2');
    fs.mkdirSync(vendor,{recursive:true});
    for(const lib of [...libraries,'WebView2Loader.dll'])fs.copyFileSync(path.join(sdk,lib),path.join(vendor,lib));
    fs.copyFileSync(path.join(root,'index.html'),path.join(out,'index.html'));
  }
  const bin=path.join(out,'Stary World.exe');
  cp.execFileSync(compiler,['/nologo','/platform:x64',check?'/target:exe':'/target:winexe','/optimize+','/utf8output','/codepage:65001',
    '/win32manifest:'+path.join(__dirname,'desktop.manifest'),'/win32icon:'+path.join(__dirname,'stary.ico'),'/r:System.Windows.Forms.dll','/r:System.Drawing.dll',
    ...libraries.map(n=>'/r:'+path.join(sdk,n)),'/out:'+bin,path.join(__dirname,'Journal.cs'),...(check?['/define:CHECK',path.join(__dirname,'Check.cs')]:[])],{cwd:root,stdio:'inherit'});
  return bin;
}
module.exports=build;
if(require.main===module)console.log(build());
