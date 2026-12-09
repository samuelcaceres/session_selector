const vscode = require('vscode');
const fs = require('fs');
const path = require('path');
const os = require('os');

const DIR_SESIONES = path.join(os.homedir(), '.claude', 'sessions');
// Si existe esta carpeta, el Pasador acepta órdenes por archivo para probarlo sin teclado.
const DIR_PRUEBA = path.join(os.homedir(), '.cache', 'pasador-prueba');

const esClaude = t => t && t.input instanceof vscode.TabInputWebview
  && /claudeVSCodePanel/.test(t.input.viewType);

let barra, timer, log;

let fila = Promise.resolve();
const enFila = fn => (fila = fila.then(fn, fn));

// No se usa claude-vscode.focus: enfoca el último chat que Claude recuerda, no el que se muestra.
// Al recibir el foco, el chat de Claude devuelve solo el cursor a su input.

async function ciclarDentro(dir) {
  const g = vscode.window.tabGroups.activeTabGroup;
  if (!g) return;
  const indices = [];
  g.tabs.forEach((t, i) => { if (esClaude(t)) indices.push(i); });
  if (indices.length < 2) return;
  const activa = g.tabs.findIndex(t => t.isActive);
  const pos = indices.indexOf(activa);
  const sig = pos < 0 ? 0 : (pos + dir + indices.length) % indices.length;
  if (indices[sig] === activa) return;
  log.appendLine(`dentro: tab ${activa} → ${indices[sig]} (grupo vc=${g.viewColumn})`);
  await vscode.commands.executeCommand('workbench.action.openEditorAtIndex', indices[sig]);
  actualizarBarra();
}

async function ciclarColumna(dir) {
  const total = vscode.window.tabGroups.all.length;
  if (total < 2) return;
  const cmd = dir > 0
    ? 'workbench.action.focusNextGroup'
    : 'workbench.action.focusPreviousGroup';
  const vcInicio = vscode.window.tabGroups.activeTabGroup?.viewColumn;
  for (let i = 0; i < total; i++) {
    await vscode.commands.executeCommand(cmd);
    const ag = vscode.window.tabGroups.activeTabGroup;
    if (!ag || ag.viewColumn === vcInicio) continue;
    if (ag.tabs.some(esClaude)) {
      if (!esClaude(ag.activeTab)) {
        const ti = ag.tabs.findIndex(esClaude);
        if (ti >= 0) await vscode.commands.executeCommand('workbench.action.openEditorAtIndex', ti);
      }
      log.appendLine(`columna: vc=${vcInicio} → vc=${ag.viewColumn}`);
      actualizarBarra();
      return;
    }
  }
}

function leerEstados() {
  const m = new Map();
  try {
    for (const f of fs.readdirSync(DIR_SESIONES)) {
      if (!f.endsWith('.json')) continue;
      try {
        const d = JSON.parse(fs.readFileSync(path.join(DIR_SESIONES, f), 'utf8'));
        if (d.name) m.set(d.name, d.status || '');
      } catch {}
    }
  } catch {}
  return m;
}

function actualizarBarra() {
  const sesiones = [];
  const ordenados = [...vscode.window.tabGroups.all].sort((a, b) => a.viewColumn - b.viewColumn);
  for (const g of ordenados)
    for (const t of g.tabs)
      if (esClaude(t)) sesiones.push({ vc: g.viewColumn, tab: t });
  if (!sesiones.length) { barra.hide(); return; }
  const ag = vscode.window.tabGroups.activeTabGroup;
  const vcActual = ag ? ag.viewColumn : -1;
  const tabActiva = ag ? ag.activeTab : null;
  const estados = leerEstados();
  barra.text = sesiones.map(s => {
    const est = estados.get(s.tab.label) || '';
    const ic = est === 'waiting' ? '$(bell) ' : est === 'busy' ? '$(sync~spin) ' : '';
    const actual = s.vc === vcActual && s.tab === tabActiva;
    return (actual ? '$(chevron-right) ' : '') + ic + s.tab.label;
  }).join('  |  ');
  barra.show();
}

function estadoActual() {
  const ag = vscode.window.tabGroups.activeTabGroup;
  return `vc=${ag?.viewColumn} tab="${ag?.activeTab?.label}"`;
}

function iniciarPrueba(ctx, acciones) {
  if (!fs.existsSync(DIR_PRUEBA)) return;
  const archivo = path.join(DIR_PRUEBA, 'orden');
  const dormir = ms => new Promise(r => setTimeout(r, ms));
  let ocupado = false;
  const leer = async () => {
    if (ocupado || !fs.existsSync(archivo)) return;
    ocupado = true;
    try {
      const ordenes = fs.readFileSync(archivo, 'utf8').split(/\s+/).filter(Boolean);
      fs.unlinkSync(archivo);
      for (const o of ordenes) {
        if (!acciones[o]) { log.appendLine(`prueba: orden desconocida ${o}`); continue; }
        const antes = estadoActual();
        await acciones[o]();
        await dormir(800);
        log.appendLine(`prueba: ${o}  ${antes} → ${estadoActual()}`);
      }
      log.appendLine('prueba: fin');
    } finally { ocupado = false; }
  };
  const t = setInterval(leer, 300);
  ctx.subscriptions.push({ dispose() { clearInterval(t); } });
  log.appendLine('prueba: escuchando ' + archivo);
}

function activate(ctx) {
  log = vscode.window.createOutputChannel('Pasador');
  barra = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
  barra.command = 'pasador.siguiente';
  barra.tooltip = 'Alt+Q entre columnas | Alt+W dentro de la columna';
  const acciones = {
    siguiente: () => enFila(() => ciclarColumna(1)),
    anterior: () => enFila(() => ciclarColumna(-1)),
    siguienteDentro: () => enFila(() => ciclarDentro(1)),
    anteriorDentro: () => enFila(() => ciclarDentro(-1)),
  };
  const pruebas = {
    ...acciones,
    rapido: () => Promise.all([acciones.siguiente(), acciones.siguiente()]),
    archivo: async () => {
      const doc = await vscode.workspace.openTextDocument({ content: 'prueba del pasador' });
      await vscode.window.showTextDocument(doc, { preview: true, viewColumn: vscode.ViewColumn.Active });
    },
    cerrar: () => vscode.commands.executeCommand('workbench.action.revertAndCloseActiveEditor'),
  };
  ctx.subscriptions.push(
    log, barra,
    vscode.commands.registerCommand('pasador.siguiente', acciones.siguiente),
    vscode.commands.registerCommand('pasador.anterior', acciones.anterior),
    vscode.commands.registerCommand('pasador.siguienteDentro', acciones.siguienteDentro),
    vscode.commands.registerCommand('pasador.anteriorDentro', acciones.anteriorDentro),
    vscode.window.tabGroups.onDidChangeTabs(() => actualizarBarra()),
    vscode.window.tabGroups.onDidChangeTabGroups(() => actualizarBarra()),
  );
  actualizarBarra();
  timer = setInterval(actualizarBarra, 5000);
  ctx.subscriptions.push({ dispose() { clearInterval(timer); } });
  iniciarPrueba(ctx, pruebas);
}

function deactivate() { clearInterval(timer); }

module.exports = { activate, deactivate };
