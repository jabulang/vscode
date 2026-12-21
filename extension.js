const vscode = require("vscode");

function jabuCommand() {
  const path = vscode.workspace.getConfiguration("jabu").get("path") || "jabu";
  if (!path.includes(" ")) return path;
  // A quoted program needs "&" in PowerShell, the default terminal on Windows.
  return process.platform === "win32" ? `& "${path}"` : `"${path}"`;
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

function activate(context) {
  context.subscriptions.push(vscode.commands.registerCommand("jabu.run", runFile));
}

function deactivate() {}

module.exports = { activate, deactivate };
