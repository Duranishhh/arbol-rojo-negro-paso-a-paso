// Captura una estructura para revisarla de un vistazo.
//
//   node herramientas/capturar.mjs monticulo --ejemplo 0 --mosaico
//   node herramientas/capturar.mjs monticulo --variante maximo --ejemplo 1 --pasos 1,4,ultimo
//
// --variante ID   --ejemplo N        --acciones insertar~5_extraer   --vista ID
// --mosaico       todos los pasos del ejemplo en una sola imagen, con su frase
// --pasos 1,3     la página entera en esos pasos (o «ultimo»)
// --panel guia    pestaña del panel abierta       --tema oscuro      --movil
// --ancho --alto  --salida carpeta   --hasta N    pasos por mosaico (24)
import os from 'node:os';
import path from 'node:path';
import { abrirNavegador } from './navegador.mjs';

const [id, ...resto] = process.argv.slice(2);
const op = {};
for (let i = 0; i < resto.length; i++) {
	const nombre = resto[i].replace(/^--/, '');
	op[nombre] = resto[i + 1] === undefined || resto[i + 1].startsWith('--') ? true : resto[++i];
}
const movil = Boolean(op.movil);
const [ancho, alto] = [Number(op.ancho) || (movil ? 390 : 1360), Number(op.alto) || (movil ? 844 : 820)];
const salida = op.salida || path.join(os.tmpdir(), 'edpp-capturas');
const nombre = [id, op.variante, op.ejemplo !== undefined && `e${op.ejemplo}`, op.tema, movil && 'movil', op.vista].filter(Boolean).join('-');

const navegador = await abrirNavegador();
try {
	const p = await navegador.pagina({ ancho, alto, movil });
	await p.ir('guia.html', { listo: false }).catch(() => {});
	await p.evaluar(`localStorage.setItem('edpp:tema', JSON.stringify(${JSON.stringify(op.tema || 'claro')})); localStorage.setItem('edpp:velocidad', '0')`);
	const url = new URLSearchParams({ e: id });
	if (op.variante) { url.set('v', op.variante); }
	if (op.ejemplo) { url.set('n', op.ejemplo); }
	if (op.acciones) { url.set('s', op.acciones); }
	await p.ir(`estructura.html?${url}`);
	await p.evaluar('document.fonts.ready.then(() => true)');
	if (op.vista) { await p.evaluar(`laboratorio.sesion.ajustar({ vista: ${JSON.stringify(op.vista)} })`); }
	if (op.panel) { await p.evaluar(`document.getElementById('pestana-${op.panel}').click()`); }
	const total = await p.evaluar('laboratorio.sesion.traza.length');
	const descripcion = await p.evaluar('laboratorio.sesion.traza.at(-1).descripcion');
	console.log(`${total} pasos. Al final: ${descripcion}`);

	if (op.mosaico) {
		const porHoja = Number(op.hasta) || 24;
		for (let hoja = 0; hoja * porHoja < total; hoja++) {
			const caja = await p.evaluar(`(async () => {
				const { Escena } = await import('./app/motor/escena.js');
				const { rellenar } = await import('./app/nucleo/textos.js');
				const { sesion } = laboratorio;
				document.getElementById('mosaico')?.remove();
				const m = document.createElement('div');
				m.id = 'mosaico';
				m.style.cssText = 'position:absolute;inset:0 auto auto 0;z-index:99;width:1500px;display:grid;grid-template-columns:repeat(3,1fr);gap:10px;padding:10px;background:var(--fondo)';
				document.body.append(m);
				const encuadre = laboratorio.encuadreDe();
				sesion.traza.slice(${hoja * porHoja}, ${(hoja + 1) * porHoja}).forEach((c, i) => {
					const t = sesion.estructura.textos[c.clave];
					const d = document.createElement('div');
					d.style.cssText = 'background:var(--superficie);border:1px solid var(--borde);border-radius:8px;overflow:hidden';
					const l = document.createElement('div');
					l.style.cssText = 'height:290px';
					const f = document.createElement('p');
					f.style.cssText = 'padding:7px 10px 9px;font-size:15px;line-height:1.35;min-height:52px';
					const rotas = c.reglas.filter(r => !r.cumple).length;
					f.textContent = (${hoja * porHoja} + i + 1) + '. ' + (t.caso ? '[' + t.caso + '] ' : '') + rellenar(t.t, c.datos) + (c.respuesta !== undefined ? ' (se puede predecir)' : '') + (rotas ? ' (' + rotas + ' regla rota)' : '');
					d.append(l, f);
					m.append(d);
					const e = new Escena(l);
					e.mostrar(c.figura, { animar: false, encuadre });
				});
				await new Promise(r => setTimeout(r, 120));
				const r = m.getBoundingClientRect();
				return { x: 0, y: 0, width: Math.ceil(r.width), height: Math.ceil(r.height) };
			})()`);
			console.log(await p.foto(path.join(salida, `${nombre}-mosaico${hoja ? hoja + 1 : ''}.png`), caja));
		}
		await p.evaluar(`document.getElementById('mosaico').remove()`);
	}
	if (op.pasos || !op.mosaico) {
		for (const paso of String(op.pasos || 'ultimo').split(',')) {
			await p.evaluar(`laboratorio.irA(${paso === 'ultimo' ? 'Infinity' : Number(paso)})`);
			await p.espera(260);
			console.log(await p.foto(path.join(salida, `${nombre}-paso-${paso}.png`)));
		}
	}
	if (p.errores.length) {
		console.log('ERRORES EN LA PÁGINA:\n' + p.errores.join('\n'));
		process.exitCode = 1;
	}
}
finally {
	await navegador.cerrar();
}
