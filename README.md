# Jabu for Visual Studio Code

Support for the [Jabu](https://jabu.vinipires.dev) programming language: a compiled language that is simple to read and fast to run.

Install Jabu itself from [jabu.vinipires.dev](https://jabu.vinipires.dev).

## Features

- Errors and warnings while you type, underlined in the code (Jabu 1.7 or later)
- The type of a variable, function or field when you hover over it
- Syntax highlighting for `.jabu` files, including `{}` inside text
- Highlighting for imports: the standard library (`import jabu/http`, `import std/json`) and the names picked with `import jabu/json: parse, encode as enc`
- File icon for `.jabu` files, and the `jabu_modules` folder in the Jabu purple
- A **Run** button (▶) at the top of the editor, also `Ctrl+Alt+N`, that runs the file with `jabu run`
- **Format Document** with `jabu fmt` (Jabu 1.13 or later), also on save if you turn on `editor.formatOnSave`
- A **Run test** link above each `test "..." { }`, and the command **Jabu: Run Tests**
- Snippets: `import`, `importj` (standard library), `importp` (pick only some names), `main`, `fn`, `struct`, `if`, `ifelse`, `for`, `forin`, `while`, `print`, `server`, `route`, `catch`, `test`, `match` and `const`
- Auto-closing of `{}`, `()`, `[]` and `""`, and `//` comments with `Ctrl+;`
- **Jabu Dark**, a theme with the Jabu colors

## Running a file

Open a `.jabu` file and click ▶ at the top right, or press `Ctrl+Alt+N`. The file is saved and runs in a terminal called **Jabu**.

It needs Jabu installed (see [jabu.vinipires.dev](https://jabu.vinipires.dev)). If `jabu` is not in your `PATH`, set **Jabu: Path** in the settings.

## Using the theme

Open the command palette (`Ctrl+Shift+P`), run **Preferences: Color Theme** and pick **Jabu Dark**.

## Links

- Website: [jabu.vinipires.dev](https://jabu.vinipires.dev)
- Language: [github.com/jabulang/jabu](https://github.com/jabulang/jabu)
- Community: [Discord](https://discord.gg/EQHv5rhUmX)

## License

[MIT](LICENSE)
