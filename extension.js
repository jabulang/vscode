const vscode = require("vscode");
const { spawn } = require("child_process");
const path = require("path");

function jabuPath() {
  return vscode.workspace.getConfiguration("jabu").get("path") || "jabu";
}

function jabuCommand() {
  const program = jabuPath();
  if (!program.includes(" ")) return program;
  // A quoted program needs "&" in PowerShell, the default terminal on Windows.
  return process.platform === "win32" ? `& "${program}"` : `"${program}"`;
}

async function runFile(uri) {
  const document = uri
    ? await vscode.workspace.openTextDocument(uri)
    : vscode.window.activeTextEditor?.document;

  if (!document || document.languageId !== "jabu") {
    vscode.window.showErrorMessage("Open a .jabu file to run it.");
    return;
  }
  if (document.isUntitled) {
    vscode.window.showErrorMessage("Save the file before running it.");
    return;
  }
  if (document.isDirty) await document.save();

  const terminal =
    vscode.window.terminals.find((t) => t.name === "Jabu" && t.exitStatus === undefined) ??
    vscode.window.createTerminal("Jabu");
  terminal.show(true);
  terminal.sendText(`${jabuCommand()} run "${document.fileName}"`);
}

/* ---------- tests ----------
 *
 * Above each test "..." { } there is a "Run test" link, and above the first one "Run all tests
 * of this file". Both run "jabu test file" in the Jabu terminal (Jabu 1.13 and later).
 */

function terminalRun(command) {
  const terminal =
    vscode.window.terminals.find((t) => t.name === "Jabu" && t.exitStatus === undefined) ??
    vscode.window.createTerminal("Jabu");
  terminal.show(true);
  terminal.sendText(command);
}

async function runTests(uri) {
  const document = uri
    ? await vscode.workspace.openTextDocument(uri)
    : vscode.window.activeTextEditor?.document;
  if (!document || document.languageId !== "jabu" || document.isUntitled) {
    terminalRun(`${jabuCommand()} test`);
    return;
  }
  if (document.isDirty) await document.save();
  terminalRun(`${jabuCommand()} test "${document.fileName}"`);
}

const testLenses = {
  provideCodeLenses(document) {
    const lenses = [];
    for (let line = 0; line < document.lineCount; line++) {
      const text = document.lineAt(line).text;
      if (!/^\s*test\s+"/.test(text)) continue;
      const range = new vscode.Range(line, 0, line, 0);
      if (lenses.length === 0 && /_test\.jabu$/.test(document.fileName)) {
        lenses.push(new vscode.CodeLens(range, { title: "▶ Run all tests of this file", command: "jabu.test", arguments: [document.uri] }));
      }
      lenses.push(new vscode.CodeLens(range, { title: "▶ Run test", command: "jabu.test", arguments: [document.uri] }));
    }
    return lenses;
  },
};

/* ---------- jabu_modules in the explorer ----------
 *
 * VS Code only lets an icon theme change the icon of a folder, and picking ours would replace the
 * icons of every other file. So jabu_modules gets the Jabu color and a small mark next to its name,
 * which works with any icon theme.
 */

const packagesFolder = {
  provideFileDecoration(uri) {
    if (path.basename(uri.fsPath) !== "jabu_modules") return undefined;
    return {
      badge: "●",
      color: new vscode.ThemeColor("jabu.packagesFolder"),
      tooltip: "Jabu packages (jabu install)",
    };
  },
};

/* ---------- formatting ----------
 *
 * "Format Document" (and format on save) sends the text to "jabu fmt --stdin" (Jabu 1.13 and later).
 */

const formatter = {
  async provideDocumentFormattingEdits(document) {
    const result = await runJabu(["fmt", "--stdin"], document.getText());
    if (result.error || result.code !== 0) {
      if (result.stderr && /unknown command|no file or folder|usage/.test(result.stderr)) {
        vscode.window.showWarningMessage("Formatting needs Jabu 1.13 or later. Update with: jabu update");
      }
      return [];
    }
    const text = document.getText();
    if (result.stdout === text || result.stdout === "") return [];
    const all = new vscode.Range(document.positionAt(0), document.positionAt(text.length));
    return [vscode.TextEdit.replace(all, result.stdout)];
  },
};

/* ---------- errors and types while you type ----------
 *
 * "jabu info file.jabu --stdin" gets the text of the editor (saved or not), prints the errors
 * and warnings on stderr ("file.jabu:3: error: ...") and, on stdout, one line per name with
 * its type ({"line":3,"col":8,"length":4,"text":"nome: str"}). Jabu 1.7 and later.
 * An older jabu only has "jabu check file.jabu", which runs on save, without the types.
 */

const diagnostics = vscode.languages.createDiagnosticCollection("jabu");
const infos = new Map();      // document uri -> { version, items }
const timers = new Map();
let mode = "info";            // "info", or "check" for an older jabu, or "missing"
let warnedMissing = false;

function runJabu(args, input) {
  return new Promise((resolve) => {
    let child;
    try {
      child = spawn(jabuPath(), args, { windowsHide: true });
    } catch (error) {
      resolve({ error });
      return;
    }
    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => child.kill(), 8000);
    child.stdout.on("data", (d) => (stdout += d));
    child.stderr.on("data", (d) => (stderr += d));
    child.on("error", (error) => {
      clearTimeout(timer);
      resolve({ error });
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ code, stdout, stderr });
    });
    if (input !== undefined) child.stdin.end(input, "utf8");
  });
}

// "near 'x'" or the first 'name' in the message: where on the line to underline.
function rangeFor(document, line, message) {
  const text = document.lineAt(line).text;
  const candidates = [];
  const near = message.match(/near '([^']+)'/);
  if (near) candidates.push(near[1]);
  for (const match of message.matchAll(/'([^']+)'/g)) candidates.push(match[1]);
  for (const word of candidates) {
    const short = word.includes(".") ? word.slice(word.lastIndexOf(".") + 1) : word;
    for (const w of [word, short]) {
      const at = text.indexOf(w);
      if (w && at >= 0) return new vscode.Range(line, at, line, at + w.length);
    }
  }
  const start = text.length - text.trimStart().length;
  return new vscode.Range(line, start, line, Math.max(start + 1, text.length));
}

function readMessages(document, stderr) {
  const byFile = new Map();
  const folder = path.dirname(document.fileName);
  for (const raw of stderr.split(/\r?\n/)) {
    const match = raw.match(/^(.+?):(\d+): (error|warning): (.*)$/);
    if (!match) continue;
    const [, file, lineText, kind, message] = match;
    const full = path.resolve(folder, file);
    const same = path.resolve(full).toLowerCase() === path.resolve(document.fileName).toLowerCase();
    if (!same) continue;   // errors of imported files show when those files are open
    const line = Math.min(Math.max(Number(lineText) - 1, 0), document.lineCount - 1);
    const diagnostic = new vscode.Diagnostic(
      rangeFor(document, line, message),
      message,
      kind === "warning" ? vscode.DiagnosticSeverity.Warning : vscode.DiagnosticSeverity.Error,
    );
    diagnostic.source = "jabu";
    if (!byFile.has(full)) byFile.set(full, []);
    byFile.get(full).push(diagnostic);
  }
  return byFile.get(path.resolve(document.fileName)) ?? [...byFile.values()][0] ?? [];
}

async function check(document) {
  if (document.languageId !== "jabu" || document.uri.scheme !== "file" || mode === "missing") return;
  const version = document.version;
  const file = document.fileName;

  let result;
  if (mode === "info") {
    result = await runJabu(["info", file, "--stdin"], document.getText());
    if (!result.error && /unknown command 'info'/.test(result.stderr)) {
      mode = "check";   // an older jabu: errors on save only
    }
  }
  if (mode === "check") {
    if (document.isDirty) return;
    result = await runJabu(["check", file]);
  }

  if (result.error) {
    if (result.error.code === "ENOENT") {
      mode = "missing";
      if (!warnedMissing) {
        warnedMissing = true;
        const install = "How to install";
        const choice = await vscode.window.showWarningMessage(
          "Jabu was not found, so errors and types won't show in the editor. Install it, or set \"jabu.path\".",
          install,
        );
        if (choice === install) vscode.env.openExternal(vscode.Uri.parse("https://jabu.vinipires.dev/#instalar"));
      }
    }
    return;
  }
  if (document.version !== version) return;   // the text changed meanwhile: a newer check is coming

  diagnostics.set(document.uri, readMessages(document, result.stderr));

  if (mode === "info") {
    const items = [];
    for (const line of result.stdout.split(/\r?\n/)) {
      if (!line.startsWith("{")) continue;
      try {
        items.push(JSON.parse(line));
      } catch {
        // a broken line is skipped
      }
    }
    // a file with errors may not get every type: keep the last good ones for the names they miss
    const old = infos.get(document.uri.toString());
    infos.set(document.uri.toString(), { version, items: items.length > 0 || !old ? items : old.items });
  }
}

function schedule(document, delay) {
  if (document.languageId !== "jabu") return;
  const key = document.uri.toString();
  clearTimeout(timers.get(key));
  timers.set(key, setTimeout(() => check(document), delay));
}

// The column jabu gives counts bytes (UTF-8); VS Code counts characters (UTF-16).
function byteToChar(text, byteCol) {
  return Buffer.from(text, "utf8").subarray(0, byteCol).toString("utf8").length;
}

const hover = {
  provideHover(document, position) {
    const found = infos.get(document.uri.toString());
    if (!found) return null;
    const lineText = document.lineAt(position.line).text;
    for (const item of found.items) {
      if (item.line - 1 !== position.line) continue;
      const start = byteToChar(lineText, item.col);
      const end = start + Buffer.from(lineText.slice(start), "utf8").subarray(0, item.length).toString("utf8").length;
      if (position.character >= start && position.character <= end) {
        const markdown = new vscode.MarkdownString();
        markdown.appendCodeblock(item.text, "jabu");
        return new vscode.Hover(markdown, new vscode.Range(position.line, start, position.line, end));
      }
    }
    return null;
  },
};

function activate(context) {
  context.subscriptions.push(
    vscode.commands.registerCommand("jabu.run", runFile),
    vscode.commands.registerCommand("jabu.test", runTests),
    diagnostics,
    vscode.languages.registerHoverProvider("jabu", hover),
    vscode.languages.registerCodeLensProvider("jabu", testLenses),
    vscode.window.registerFileDecorationProvider(packagesFolder),
    vscode.languages.registerDocumentFormattingEditProvider("jabu", formatter),
    vscode.workspace.onDidOpenTextDocument((d) => schedule(d, 0)),
    vscode.workspace.onDidChangeTextDocument((e) => schedule(e.document, 400)),
    vscode.workspace.onDidSaveTextDocument((d) => schedule(d, 0)),
    vscode.workspace.onDidCloseTextDocument((d) => {
      diagnostics.delete(d.uri);
      infos.delete(d.uri.toString());
    }),
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration("jabu.path")) {
        mode = "info";
        warnedMissing = false;
        vscode.workspace.textDocuments.forEach((d) => schedule(d, 0));
      }
    }),
  );
  vscode.workspace.textDocuments.forEach((d) => schedule(d, 0));
}

function deactivate() {}

module.exports = { activate, deactivate };
