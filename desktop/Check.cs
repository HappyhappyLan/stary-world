// Compiled only into the disposable verification build. No access to any
// normal WebView2 profile or to the user's automatic backup.
using System;
using System.IO;
using System.Threading.Tasks;
using Microsoft.Web.WebView2.Core;
internal sealed partial class JournalWindow {
    async Task Until(string predicate,string label){
        for(int i=0;i<240;i++){
            if(loaded&&await Browser.ExecuteScriptAsync("(()=>{try{return !!("+predicate+")}catch{return false}})()")=="true")return;
            await Task.Delay(85);
        }
        throw new Exception("Timeout: "+label+" / "+await Browser.ExecuteScriptAsync("document.querySelector('#splash span')?.innerText+' '+document.querySelector('#storage-status')?.innerText+' '+document.querySelector('#auto-state')?.innerText"));
    }
    async Task Exercise(){
        string mode=Environment.GetEnvironmentVariable("STARY_TEST_CASE");
        await Until("$('#splash').hidden && LocalBook.native && data.visits.length===55 && $('.leaf-page')","open");
        await Until("JsonMirror.short()==='JSON 已更新'","attach dedicated file");
        if(mode=="start"){
            await Until("data.profile.slogan==='desktop-fixture'","read existing dedicated file in new profile");
            await Browser.ExecuteScriptAsync("actions.editTags($('.jot').dataset.note)");
            await Until("$('#extra-tags') && $('#photo-input')","editor");
            var photo=Convert.ToBase64String(File.ReadAllBytes(Path.Combine(Start.Root,"fixture.jpg")));
            await Browser.ExecuteScriptAsync(@"(()=>{
              const t=$('#extra-tags');t.value='测试标签、海风';t.dispatchEvent(new Event('input',{bubbles:true}));
              const img=new File([Uint8Array.from(atob('"+photo+@"'),z=>z.charCodeAt(0))],'photo.jpg',{type:'image/jpeg'});
              const dt=new DataTransfer();dt.items.add(img);
              const field=$('#photo-input');field.files=dt.files;field.dispatchEvent(new Event('change',{bubbles:true}));
            })()");
            await Until("!hasDraft() && $('#edit-photos img') && JsonMirror.short()==='JSON 已更新'","autosave photo");
            var body=Snapshot.Read();
            if(!body.Contains("测试标签")||!body.Contains("海风"))throw new Exception("missing tags on disk");
            Console.WriteLine("Verified physical file after photo and tag edits.");
            await Browser.ExecuteScriptAsync("(()=>{const t=$('#memory');t.value='关窗前的最后一行';t.dispatchEvent(new Event('input',{bubbles:true}))})()");
        }else if(mode=="again"){
            await Until("data.visits.some(v=>v.text==='关窗前的最后一行' && v.photos.length===1 && v.tags.includes('海风'))","restore");
            Console.WriteLine("Verified close flush and reopen from the same profile.");
            var orig=Snapshot.Read();
            File.AppendAllText(Start.Book,"\n");
            await Browser.ExecuteScriptAsync("(()=>{const x=structuredClone(data); x.profile.slogan='external-conflict'; Vault.commit(x)})()");
            await Until("JsonMirror.short()==='备份已暂停'","external change");
            if(Snapshot.Read()!=orig+"\n")throw new Exception("external file was overwritten");
            File.WriteAllText(Start.Book,orig,new System.Text.UTF8Encoding(false));
            await Browser.ExecuteScriptAsync("actions.mirrorRetry()");
            await Until("JsonMirror.short()==='JSON 已更新'","resume");
            if(!Snapshot.Read().Contains("external-conflict"))throw new Exception("resume failed");
            Console.WriteLine("Verified foreign edit protection and recovery.");
        }else if(mode=="empty"){
            await Until("JsonMirror.short()==='JSON 已更新'","create file");
            if(!Snapshot.Read().Contains("stary-world-v1.5"))throw new Exception("No new backup");
            Console.WriteLine("Verified automatic creation in empty directory.");
            await Browser.ExecuteScriptAsync("navigate('profile')");
            await Until("$('#profile-protection').textContent==='JSON 已更新' && $('.me-reel img').complete","status");
            await Task.Delay(450);
            using(var stream=File.Create(Path.Combine(Start.Root,"profile.png")))
                await Browser.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,stream);
            await Browser.ExecuteScriptAsync("actions.files()");
            await Until("$('#mirror-info')?.innerText.includes('JSON 已更新')","file settings");
            await Task.Delay(380);
            using(var stream=File.Create(Path.Combine(Start.Root,"backup.png")))
                await Browser.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,stream);
            bool downloaded=false;
            Browser.DownloadStarting+=(o,e)=>{
                e.ResultFilePath=Path.Combine(Start.Root,"manual.json");e.Handled=true;
                var op=e.DownloadOperation;
                op.StateChanged+=(sender,ev)=>{if(op.State==CoreWebView2DownloadState.Completed)downloaded=true;};
            };
            await Browser.ExecuteScriptAsync("actions.exportJSON()");
            for(int j=0;j<100&&!downloaded;j++)await Task.Delay(80);
            if(!downloaded||!File.ReadAllText(Path.Combine(Start.Root,"manual.json")).Contains("stary-world"))throw new Exception("Manual backup failed.");
            Console.WriteLine("Verified user-facing Windows save state and manual export.");
        }else throw new Exception("Missing test case.");
        Close();
    }
}
