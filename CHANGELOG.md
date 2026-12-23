# Changelog

## [0.9.1] - 2026-12-23

- The `jabu_modules` folder shows in the Jabu purple, with a mark next to its name, in any icon theme.
- Turns on when the project has a `jabu.json` or `.jabu` files, not only when a `.jabu` file is opened.

## [0.9.0] - 2026-12-23

- **Format Document** (and format on save) formats the code with `jabu fmt`. Needs Jabu 1.13 or later.
- A **Run test** link above each `test "..." { }`, and **Run all tests of this file** above the first one. The command **Jabu: Run Tests** runs `jabu test`.
- Highlighting for what came in Jabu 1.12 and 1.13: `const`, `match` and `=>`, `is`, `any`, types with `|`, `test`, `check` and `check_equal`.
- Snippets `test`, `match` and `const`.

## [0.8.0] - 2026-12-22

- Errors and warnings show in the editor while you type, underlined where the problem is. Needs Jabu 1.7 or later (an older Jabu shows them when you save).
- Hover over a variable, parameter, function, field or struct to see its type: `nome: str`, `fn dobro(x: int): int`.
- Names with accents (`ação`, `preço`, `Usuário`) are highlighted, like Jabu 1.7 allows.

## [0.7.0] - 2026-12-21

- Highlighting for imports: the `jabu/` and `std/` prefixes, module names, and the names picked with `import x: a, b as c` (Jabu 1.1 and 1.3).
- Snippets `importj` (standard library) and `importp` (pick only some names). The `server` snippet now uses `jabu/http`.

## [0.6.0] - 2026-12-21

- Highlighting for `extern`, from Jabu 1.0.
- Snippets `server`, `route` and `catch` for the standard library.

## [0.5.0] - 2026-12-21

- Highlighting for `none`, `catch`, `and`, `or`, `?`, `??` and `%`, from Jabu 0.9.

## [0.4.0] - 2026-12-21

- Highlighting for escapes in text (`\n`, `\"`, `\e`, `\u{1F600}`), from Jabu 0.7.

## [0.3.1] - 2026-12-21

- Highlighting for `pub` and `as`, from Jabu 0.5.1.

## [0.3.0] - 2026-12-21

- Highlighting for `import`, from Jabu 0.5.
- `import` snippet.

## [0.2.0] - 2026-12-21

- Run button and `Ctrl+Alt+N` to run the open file with `jabu run`.
- Setting **Jabu: Path** for when `jabu` is not in the `PATH`.

## [0.1.1] - 2026-12-20

- Links to the Jabu website.

## [0.1.0] - 2026-12-20

- Syntax highlighting for Jabu 0.4: functions, structs, lists, text with `{}`, numbers and comments.
- Snippets for common code.
- Jabu Dark theme.
- File icon for `.jabu` files.
