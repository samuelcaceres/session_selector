# session_selector (Pasador)

Extensión de VS Code: `Alt+Q` cambia de columna entre chats de Claude, `Alt+W` cambia de chat dentro de la columna.
Todo el código está en `extension.js`. El uso y la instalación están en el `README.md`.

## Si te piden instalarlo

1. Windows: `powershell -NoProfile -ExecutionPolicy Bypass -File .\instalar.ps1`.
   Linux/macOS: `./instalar.sh`.
2. Código de salida: **0** quiere decir instalado (termina en `LISTO.`), **1** que falló un paso (el `ERROR:` dice
   cuál) y **2** que falta el comando `code`.
3. Comprobá que aparezca con `code --list-extensions --show-versions | grep pasador`.
4. Decile a la persona que haga **Developer: Reload Window** en cada ventana y pruebe `Alt+Q`.

No edites los scripts para que pasen: si algo falla, contá el error tal como salió.

## Si cambiás el código

- No uses `claude-vscode.focus`, `focusFirstEditorGroup` ni `focusSecondEditorGroup` y los demás, ni
  `focusNextGroup`/`focusPreviousGroup`: rompen el salto o cruzan a ventanas separadas (el README explica por qué).
  Para moverse entre columnas, `focusRightGroup`/`focusLeftGroup` con vuelta al otro extremo, y dentro de la columna,
  `openEditorAtIndex`.
- Las teclas pasan por `enFila`, para que dos toques rápidos no se pisen.
- Probalo con el modo de prueba (README → «Modo de prueba») y revisá el Output «Pasador» antes de dar algo por hecho.
- Subí `version`, regenerá `dist/` con `npx @vscode/vsce package --out dist/` y dejá un solo `.vsix`.
