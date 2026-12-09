# session_selector — Pasador de sesiones de Claude

Extensión de VS Code para pasar de un chat de Claude Code a otro **sin usar el mouse** y quedar listo para escribir.

| Tecla | Qué hace |
|---|---|
| `Alt+Q` | Siguiente columna que tenga un chat de Claude |
| `Alt+Shift+Q` | Columna anterior |
| `Alt+W` | Siguiente chat de Claude **dentro de la misma columna** |
| `Alt+Shift+W` | Chat anterior dentro de la columna |

Al llegar al chat, el cursor queda en la caja de texto: se puede escribir o responder sí/no directamente.

En la barra de abajo de VS Code se ven todos los chats abiertos, en orden de columna:

- `>` marca el chat donde estás;
- la campanita marca el que espera una respuesta tuya;
- la ruedita marca el que está trabajando.

Al hacer clic en la barra se pasa a la columna siguiente.

## Varias ventanas

Si sacás pestañas a otra ventana («Mover a nueva ventana»), cada ventana se recorre por separado: Alt+Q no salta a
otra ventana. Para pasar de ventana usá Alt+Tab.

La barra de abajo sí muestra los chats de todas las ventanas juntos, porque VS Code no informa a qué ventana pertenece
cada columna.

## Requisitos

- VS Code 1.141 o más nuevo.
- La extensión de Claude Code (`anthropic.claude-code`) con los chats abiertos como pestañas del editor.
- El comando `code` disponible en la terminal (en Windows viene con el instalador de VS Code; en Linux/macOS:
  `Ctrl+Shift+P` → **Shell Command: Install 'code' command in PATH** si no está).

No hace falta Node.js: el paquete ya armado está en `dist/`.

## Instalar

### Windows

1. Descargá o cloná el repo.
2. Doble clic en **`instalar.cmd`**.
   (O en PowerShell: `powershell -NoProfile -ExecutionPolicy Bypass -File .\instalar.ps1`)
3. Tiene que terminar en `LISTO.`

### Linux / macOS

```bash
git clone https://github.com/samuelcaceres/session_selector.git
cd session_selector
./instalar.sh
```

### A mano (cualquier sistema)

```bash
code --install-extension dist/pasador-sesiones-<versión>.vsix --force
```

### Después de instalar

En **cada** ventana de VS Code: `Ctrl+Shift+P` → **Developer: Reload Window**. Recién ahí toma la versión nueva.

Para comprobar: `code --list-extensions --show-versions` tiene que mostrar `local.pasador-sesiones@<versión>`.

## Actualizar

Bajá los cambios del repo (`git pull`) y volvé a correr el instalador. Pisa la versión anterior.

## Desinstalar

```bash
code --uninstall-extension local.pasador-sesiones
```

## Si algo no anda

- **Las teclas no hacen nada:** otra extensión o un programa del sistema puede estar usando `Alt+Q` o `Alt+W`.
  En VS Code: `Ctrl+K Ctrl+S`, buscá «Pasador» y cambiá la tecla (o buscá `alt+q` para ver quién más la usa).
- **Quiero ver qué hizo:** `Ctrl+Shift+U` (Output) → elegí **Pasador**. Cada salto queda anotado
  (`columna: vc=1 → vc=2`, `dentro: tab 0 → 1`).
- **La barra no muestra campanita ni ruedita:** el estado se lee de `~/.claude/sessions/*.json`
  (en Windows `%USERPROFILE%\.claude\sessions`). Si Claude Code no escribe esos archivos, la barra muestra solo los nombres.

## Desarrollo

Todo el código está en `extension.js` (sin dependencias). Para armar un paquete nuevo:

```bash
# subir "version" en package.json, y después:
npx @vscode/vsce package --out dist/
```

Borrá el `.vsix` viejo de `dist/` para que quede uno solo.

### Por qué no usa `claude-vscode.focus`

Ese comando de la extensión de Claude no enfoca la pestaña visible, sino el último chat que la extensión recuerda.
Con varias columnas te devolvía a la de origen. El Pasador solo muestra la pestaña (`focusRightGroup` / `focusLeftGroup` /
`openEditorAtIndex`) y el chat de Claude, al recibir el foco, devuelve solo el cursor a su caja de texto.

### Por qué no usa `focusNextGroup`

Recorre las columnas de **todas** las ventanas, incluidas las separadas. `focusRightGroup` y `focusLeftGroup` se mueven
por la grilla de la ventana actual; al llegar al borde, el Pasador vuelve al otro extremo.

### Modo de prueba

Si existe la carpeta `~/.cache/pasador-prueba/` al abrir VS Code, el Pasador lee órdenes del archivo
`~/.cache/pasador-prueba/orden` (separadas por espacios) y anota en el Output el antes y el después de cada una.
Órdenes: `siguiente`, `anterior`, `siguienteDentro`, `anteriorDentro`, `rapido` (dos Alt+Q seguidos), `archivo`
(abre un documento temporal en la columna activa), `cerrar` (cierra la pestaña activa sin guardar), `grupos` (lista
todas las columnas) y `recorrerNext` (muestra por dónde pasa `focusNextGroup`). También acepta `cmd:<comando>` para
comandos `workbench.action.*` y `claude-vscode.editor.*`, por ejemplo `cmd:workbench.action.moveEditorGroupToNewWindow`.

```bash
mkdir -p ~/.cache/pasador-prueba     # y recargar la ventana
echo "siguiente siguiente siguiente anterior anterior anterior" > ~/.cache/pasador-prueba/orden
```

Sin esa carpeta el modo de prueba no se activa.
