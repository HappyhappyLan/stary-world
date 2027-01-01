// Offline host for Windows x64. No localhost service, file selector or network
// permission is needed. The only writable document is the adjacent journal.
using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Runtime.CompilerServices;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

internal static class Start {
    internal static readonly string Root = AppDomain.CurrentDomain.BaseDirectory;
    internal static readonly string Libraries = Path.Combine(Root, "vendor", "webview2");
    internal static readonly string Book = Path.Combine(Root, "足迹自动备份.json");
    internal static readonly string Html = Path.Combine(Root, "index.html");
    internal static string Hash(byte[] bytes) {
        using (var sha=SHA256.Create()) return BitConverter.ToString(sha.ComputeHash(bytes)).Replace("-","").ToLowerInvariant();
    }
    internal static readonly string Key = Hash(Encoding.UTF8.GetBytes(Root.ToUpperInvariant())).Substring(0,20);
#if CHECK
    internal static string Profile = Path.Combine(Root,"check-profile");
#else
    internal static string Profile = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Stary World","v1.6",Key);
#endif
    [STAThread]
    static int Main() {
        AppDomain.CurrentDomain.AssemblyResolve += (o,e) => {
            string n=new AssemblyName(e.Name).Name;
            if(n!="Microsoft.Web.WebView2.Core"&&n!="Microsoft.Web.WebView2.WinForms")return null;
            return Assembly.LoadFrom(Path.Combine(Libraries,n+".dll"));
        };
        try {
            bool first;
            using(var mutex=new Mutex(true,"Local\\StaryWorld16_"+Key,out first)){
                if(!first){Notice("这个文件夹的 Stary World 已打开。请切回原窗口继续记录。");return 2;}
                Run();
            }
            return Environment.ExitCode;
        }catch(Exception ex){Notice("未能打开旅行星图。请保留完整文件夹并确认已安装 Microsoft Edge WebView2。\r\n"+ex.Message);return 1;}
    }
    internal static void Notice(string message){
#if CHECK
        Console.Error.WriteLine(message);Environment.ExitCode=1;
#else
        MessageBox.Show(message,"Stary World 1.6",MessageBoxButtons.OK,MessageBoxIcon.Information);
#endif
    }
    [MethodImpl(MethodImplOptions.NoInlining)]
    static void Run(){
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        CoreWebView2Environment.SetLoaderDllFolderPath(Libraries);
        Application.Run(new JournalWindow());
    }
}

internal static class Snapshot {
    static readonly UTF8Encoding Utf8=new UTF8Encoding(false,true);
    static readonly object Gate=new object();
    const string Conflict="备份文件在别处有了变化，已保留两边内容。请点「检查备份并恢复」预览合并。";
    static void VerifyPath(){
        if(File.Exists(Start.Book)&&(File.GetAttributes(Start.Book)&FileAttributes.ReparsePoint)!=0)
            throw new IOException("专用备份不能是文件链接，请保留原件并使用普通 JSON 文件。");
    }
    public static string Read(){
        lock(Gate){
            VerifyPath();
            if(!File.Exists(Start.Book)){
                if(Directory.Exists(Start.Book)) throw new IOException("备份位置已被同名文件夹占用。");
                return "";
            }
            var bytes=File.ReadAllBytes(Start.Book);
            if(bytes.Length==0)throw new IOException("备份文件为空，已暂停写入。请先导出一份完整手账。");
            return Utf8.GetString(bytes);
        }
    }
    public static string Write(string expected,string value){
        if(!value.StartsWith("{\"app\":\"stary-world\",\"version\":5,\"release\":\"1.6\",",StringComparison.Ordinal)||
           !value.EndsWith("\"autoFile\":\"stary-world-v1.6\"}",StringComparison.Ordinal))
            throw new IOException("未收到完整的 Stary World 备份。");
        lock(Gate){
            VerifyPath();
            var bytes=Utf8.GetBytes(value);
            var digest=Start.Hash(bytes);
            string scratch=Path.Combine(Start.Root,".stary-"+Guid.NewGuid().ToString("N")+".tmp");
            try{
                using(var file=new FileStream(scratch,FileMode.CreateNew,FileAccess.Write,FileShare.None)){
                    file.Write(bytes,0,bytes.Length);file.Flush(true);
                }
                if(Start.Hash(File.ReadAllBytes(scratch))!=digest)throw new IOException("写入校验失败，已保留旧文件。");
                VerifyPath();
                if(expected.Length==0){
                    if(File.Exists(Start.Book))throw new IOException(Conflict);
                    File.Move(scratch,Start.Book);
                }else{
                    if(!File.Exists(Start.Book))throw new IOException("找不到足迹自动备份.json，请在「数据与备份」中检查。");
                    using(var from=new FileStream(Start.Book,FileMode.Open,FileAccess.Read,FileShare.Read|FileShare.Delete))
                    using(var sha=SHA256.Create()){
                        string hash=BitConverter.ToString(sha.ComputeHash(from)).Replace("-","").ToLowerInvariant();
                        if(hash!=expected)throw new IOException(Conflict);
                        File.Replace(scratch,Start.Book,null);
                    }
                }
                if(Start.Hash(File.ReadAllBytes(Start.Book))!=digest)throw new IOException("磁盘备份未通过校验，请另存一份完整 JSON。");
                return digest;
            }finally{if(File.Exists(scratch))File.Delete(scratch);}
        }
    }
}

internal sealed partial class JournalWindow : Form {
    readonly WebView2 view=new WebView2();
    readonly Uri home=new Uri(Start.Html);
    bool exited,waiting,loaded;
    readonly System.Windows.Forms.Timer exitTimer=new System.Windows.Forms.Timer{Interval=47000};
    CoreWebView2 Browser {get{return view.CoreWebView2;}}
    public JournalWindow(){
        Text="Stary World  ·  旅行星图";
        Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        BackColor=Color.FromArgb(16,33,57);
        var screen=Screen.FromPoint(Cursor.Position).WorkingArea;
        // WinForms uses device pixels. Size the initial window in the same
        // logical units as the journal even on a high-DPI laptop.
        float scale;
        using(var graphics=Graphics.FromHwnd(IntPtr.Zero))scale=graphics.DpiX/96f;
        int width=screen.Width-(int)(32*scale),height=screen.Height-(int)(34*scale);
        MinimumSize=new Size(Math.Min(width,(int)(360*scale)),Math.Min(height,(int)(515*scale)));
        Size=new Size(Math.Min(width,(int)(1280*scale)),Math.Min(height,(int)(850*scale)));
        StartPosition=FormStartPosition.CenterScreen;
        view.Dock=DockStyle.Fill;Controls.Add(view);
        exitTimer.Tick+=(o,e)=>Finish("timeout");
        FormClosing+=BeforeClose;
        Shown+=LoadBook;
#if CHECK
        Opacity=0;ShowInTaskbar=false;
#endif
    }
    bool Local(string address){
        Uri u;
        return Uri.TryCreate(address,UriKind.Absolute,out u)&&u.IsFile&&u==home&&String.IsNullOrEmpty(u.Fragment);
    }
    async void LoadBook(object sender,EventArgs args){
        try{
            if(!File.Exists(Start.Html))throw new IOException("缺少同目录的 index.html。");
            var env=await CoreWebView2Environment.CreateAsync(null,Start.Profile);
            await view.EnsureCoreWebView2Async(env);
            var b=Browser;
            b.Settings.IsStatusBarEnabled=false;
            b.Settings.AreHostObjectsAllowed=false;
            b.Settings.IsWebMessageEnabled=true;
            b.Settings.IsSwipeNavigationEnabled=false;
            b.NavigationStarting+=(o,e)=>{if(!Local(e.Uri))e.Cancel=true;};
            b.NewWindowRequested+=(o,e)=>{e.Handled=true;};
            b.WebMessageReceived+=OnMessage;
            b.NavigationCompleted+=(o,e)=>{
                loaded=e.IsSuccess&&Local(b.Source);
                if(!loaded)Start.Notice("页面未打开，请确认 index.html 仍在此文件夹中。");
            };
            await b.AddScriptToExecuteOnDocumentCreatedAsync("if(window===top&&location.protocol==='file:')Object.defineProperty(window,'staryDesktop16',{value:true});");
            b.Navigate(home.AbsoluteUri);
#if CHECK
            await Exercise();
#endif
        }catch(Exception ex){
            Start.Notice("无法启动本地手账。\r\n"+ex.Message);exited=true;Close();
        }
    }
    async void OnMessage(object sender,CoreWebView2WebMessageReceivedEventArgs e){
        if(!Local(e.Source)||!Local(Browser.Source))return;
        string[] parts;
        try{parts=e.TryGetWebMessageAsString().Split(new[]{'|'},3);}catch{return;}
        int n;
        if(parts.Length!=3||!Int32.TryParse(parts[0],out n))return;
        if(n==0&&parts[1]=="exit"&&waiting){BeginInvoke(new Action(()=>Finish(parts[2])));return;}
        if(n<=0)return;
        string result;
        try{
            if(parts[1]=="read")result=await Task.Run(()=>Snapshot.Read());
            else if(parts[1]=="write"){
                var request=parts[2].Split(new[]{'|'},2);
                if(request.Length!=2)return;
                result=await Task.Run(()=>Snapshot.Write(request[0],request[1]));
            }else return;
            result=n+"|+|"+result;
        }catch(Exception ex){result=n+"|!|"+ex.Message;}
        if(!IsDisposed&&!exited&&Local(Browser.Source))Browser.PostWebMessageAsString(result);
    }
    void BeforeClose(object sender,FormClosingEventArgs e){
        if(exited||!loaded||Browser==null)return;
        e.Cancel=true;
        if(waiting)return;
        waiting=true;exitTimer.Start();view.Enabled=false;
        try{Browser.PostWebMessageAsString("close");}catch{Finish("timeout");}
    }
    void Finish(string answer){
        if(!waiting)return;
        exitTimer.Stop();waiting=false;view.Enabled=true;
        if(answer!="ready"){
            string info=answer=="draft"?"仍有内容正在处理或尚未保存。关闭会丢弃尚未写入的部分。":
                "自动备份尚未完成。建议返回「我的 → 数据与备份」检查或手动导出。";
#if CHECK
            Start.Notice(info);
#else
            if(MessageBox.Show(this,info+"\r\n\r\n仍要关闭吗？","Stary World 1.6",MessageBoxButtons.YesNo,
                MessageBoxIcon.Warning,MessageBoxDefaultButton.Button2)!=DialogResult.Yes){view.Focus();return;}
#endif
        }
        exited=true;Close();
    }
    protected override void Dispose(bool disposing){
        if(disposing){exitTimer.Dispose();view.Dispose();}
        base.Dispose(disposing);
    }
}
