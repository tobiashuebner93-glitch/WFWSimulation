using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Text;
using System.Windows.Forms;

internal sealed class Launcher : ApplicationContext
{
    private readonly Process server;
    private readonly NotifyIcon tray;
    private readonly System.Windows.Forms.Timer monitor;
    private bool stopping;
    private string failure = "";

    [STAThread]
    private static void Main()
    {
        Application.EnableVisualStyles();
        try { using (var app = new Launcher()) Application.Run(app); }
        catch (Exception error) { ShowError(error.Message); }
    }

    private static void ShowError(string detail)
    {
        MessageBox.Show(detail, "Gründerkurs", MessageBoxButtons.OK, MessageBoxIcon.Error);
    }

    private Launcher()
    {
        var root = AppDomain.CurrentDomain.BaseDirectory;
        var node = Path.Combine(root, "runtime", "node.exe");
        var script = Path.Combine(root, "start-windows.mjs");
        if (!File.Exists(node) || !File.Exists(script))
            throw new InvalidOperationException("Bitte das vollständige Testpaket entpacken und Gründerkurs von dort starten.");

        server = new Process();
        server.StartInfo = new ProcessStartInfo(node, "\"" + script + "\" --supervised") {
            WorkingDirectory = root,
            UseShellExecute = false,
            CreateNoWindow = true,
            RedirectStandardInput = true,
            RedirectStandardError = true,
            StandardErrorEncoding = Encoding.UTF8
        };
        server.ErrorDataReceived += delegate(object sender, DataReceivedEventArgs entry) {
            if (!String.IsNullOrWhiteSpace(entry.Data)) failure = entry.Data;
        };
        server.Start();
        server.BeginErrorReadLine();

        tray = new NotifyIcon {
            Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath),
            Text = "Gründerkurs",
            ContextMenu = new ContextMenu(new[] { new MenuItem("Gründerkurs beenden", delegate { ExitThread(); }) }),
            Visible = true
        };
        monitor = new System.Windows.Forms.Timer { Interval = 250 };
        monitor.Tick += delegate {
            if (!server.HasExited) return;
            server.WaitForExit();
            if (server.ExitCode != 0)
                ShowError(String.IsNullOrWhiteSpace(failure) ? "Gründerkurs konnte nicht gestartet werden." : failure);
            ExitThread();
        };
        monitor.Start();
    }

    protected override void ExitThreadCore()
    {
        if (stopping) return;
        stopping = true;
        monitor.Dispose();
        tray.Dispose();
        if (!server.HasExited) {
            server.StandardInput.Close();
            if (!server.WaitForExit(3000)) server.Kill();
        }
        server.Dispose();
        base.ExitThreadCore();
    }
}
