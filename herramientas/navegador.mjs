// Conduce sin ventana un navegador de la familia de Chrome (Brave, Chrome, Chromium
// o Edge), por su protocolo de depuración y sin dependencias.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { crearServidor } from './servir.mjs';

// Por orden de preferencia: Brave es el que menos memoria gasta y Edge, el que más.
const CANDIDATOS = [
	process.env.NAVEGADOR, 'C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
	'/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
	'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', '/usr/bin/microsoft-edge'
];

/** Lo que un navegador trae y estas pruebas no usan. Sin ello ocupa menos de la mitad. */
const LIGERO = [
	'--no-default-browser-check', '--disable-extensions', '--disable-sync', '--disable-background-networking', '--disable-component-update',
	'--disable-default-apps', '--disable-gpu', '--mute-audio', '--renderer-process-limit=1', '--disable-features=Translate,MediaRouter,OptimizationHints'
];

const espera = ms => new Promise(listo => setTimeout(listo, ms));

const MAX_NAVEGADORES = 2;

const vive = pid => {
	try {
		process.kill(pid, 0);
		return true;
	}
	catch {
		return false;
	}
};

/** Como mucho dos navegadores a la vez en todo el equipo; los demás esperan turno. */
async function pedirTurno() {
	for (let i = 0; ; i++) {
		const turno = path.join(os.tmpdir(), `edpp-turno-${i % MAX_NAVEGADORES}`);
		try {
			fs.writeFileSync(turno, String(process.pid), { flag: 'wx' });
			const soltar = () => {
				try {
					fs.rmSync(turno, { force: true });
				}
				catch {
					// Otro proceso lo está leyendo. Verá que este ya no vive y lo quitará él.
				}
			};
			process.once('exit', soltar);
			return soltar;
		}
		catch {
			try {
				const dueno = Number(fs.readFileSync(turno, 'utf8'));
				if (dueno && !vive(dueno)) {
					fs.rmSync(turno, { force: true });
				}
			}
			catch {
				// Lo acaban de soltar: se vuelve a intentar.
			}
			await espera(120);
		}
	}
}

/** @param {string} [carpeta] La que se sirve; por defecto, sitio/ */
export async function abrirNavegador(carpeta = fileURLToPath(new URL('../sitio', import.meta.url))) {
	const ejecutable = CANDIDATOS.find(c => c && fs.existsSync(c));
	if (!ejecutable) {
		throw new Error('No encuentro Brave, Chrome ni Edge. Indica la ruta de uno en la variable de entorno NAVEGADOR.');
	}
	const soltarTurno = await pedirTurno();
	const servidor = crearServidor(carpeta);
	await new Promise(listo => servidor.listen(0, '127.0.0.1', listo));
	const base = `http://127.0.0.1:${servidor.address().port}/`;
	const perfil = fs.mkdtempSync(path.join(os.tmpdir(), 'edpp-'));
	const chrome = spawn(ejecutable, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`, '--no-first-run', '--hide-scrollbars', ...LIGERO, ...(process.env.CI ? ['--no-sandbox'] : []), 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
	const direccion = await new Promise((listo, fallo) => {
		let salida = '';
		chrome.stderr.on('data', d => {
			salida += d;
			const m = salida.match(/ws:\/\/\S+/);
			if (m) { listo(m[0]); }
		});
		chrome.on('error', fallo);
		setTimeout(() => fallo(new Error('El navegador no arranca: ' + salida)), 20000).unref();
	});
	const puerto = new URL(direccion).port;
	const mando = new WebSocket(direccion);
	await new Promise(listo => { mando.onopen = listo; });

	let pedidos = 0;
	function pedir(method, params) {
		return new Promise((listo, fallo) => {
			const pedido = ++pedidos;
			const oir = m => {
				const d = JSON.parse(m.data);
				if (d.id === pedido) {
					mando.removeEventListener('message', oir);
					d.error ? fallo(new Error(`${method}: ${d.error.message}`)) : listo(d.result);
				}
			};
			mando.addEventListener('message', oir);
			mando.send(JSON.stringify({ id: pedido, method, params }));
		});
	}

	/**
	 * Cada página va en su ventana, porque en segundo plano Chrome congela las
	 * animaciones, y con su propio almacenamiento, para no estorbar a las demás.
	 */
	async function crearVentana() {
		const { browserContextId } = await pedir('Target.createBrowserContext', {});
		return (await pedir('Target.createTarget', { url: 'about:blank', newWindow: true, browserContextId })).targetId;
	}

	async function pagina({ ancho = 1360, alto = 820, movil = false, escala = 1 } = {}) {
		const destino = { id: await crearVentana() };
		const ws = new WebSocket(`ws://127.0.0.1:${puerto}/devtools/page/${destino.id}`);
		await new Promise(listo => { ws.onopen = listo; });
		let id = 0;
		const pendientes = new Map();
		const errores = [];
		let alCargar = null;
		ws.onmessage = m => {
			const d = JSON.parse(m.data);
			if (d.id) {
				pendientes.get(d.id)?.(d);
				pendientes.delete(d.id);
			}
			else if (d.method === 'Runtime.exceptionThrown') {
				errores.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
			}
			else if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') {
				errores.push(d.params.args.map(a => a.value ?? a.description).join(' '));
			}
			else if (d.method === 'Log.entryAdded' && d.params.entry.level === 'error') {
				errores.push(`${d.params.entry.text} ${d.params.entry.url || ''}`);
			}
			else if (d.method === 'Page.loadEventFired') {
				alCargar?.();
			}
		};
		const enviar = (method, params = {}) => new Promise((listo, fallo) => {
			const mio = ++id;
			const tope = setTimeout(() => fallo(new Error(`${method} no responde en 30 s`)), 30000);
			pendientes.set(mio, r => { clearTimeout(tope); listo(r); });
			ws.send(JSON.stringify({ id: mio, method, params }));
		});
		await Promise.all([enviar('Runtime.enable'), enviar('Page.enable'), enviar('Log.enable')]);
		const tamano = (w, h, m = movil, e = escala) => enviar('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: e, mobile: m });
		await tamano(ancho, alto);

		const p = {
			errores, enviar, espera, tamano,
			async evaluar(expresion) {
				const r = await enviar('Runtime.evaluate', { expression: expresion, awaitPromise: true, returnByValue: true });
				if (r.result?.exceptionDetails) {
					throw new Error(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text);
				}
				return r.result?.result?.value;
			},
			async ir(ruta, { listo = true } = {}) {
				const cargada = new Promise(ok => { alCargar = ok; });
				await enviar('Page.navigate', { url: ruta.startsWith('http') ? ruta : base + ruta });
				await cargada;
				for (let i = 0; listo && i < 160; i++) {
					if (await p.evaluar('document.documentElement.dataset.listo === "si"')) { return; }
					await espera(25);
				}
				if (listo) { throw new Error(`${ruta} no termina de cargar. ${errores.join(' | ')}`); }
			},
			async foto(fichero, recorte) {
				const r = await enviar('Page.captureScreenshot', { format: 'png', ...(recorte ? { clip: { ...recorte, scale: 1 }, captureBeyondViewport: true } : {}) });
				fs.mkdirSync(path.dirname(path.resolve(fichero)), { recursive: true });
				fs.writeFileSync(fichero, Buffer.from(r.result.data, 'base64'));
				return path.resolve(fichero);
			},
			async clic(selector) {
				const c = await p.evaluar(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
				if (!c) { throw new Error('No existe ' + selector); }
				for (const type of ['mousePressed', 'mouseReleased']) {
					await enviar('Input.dispatchMouseEvent', { type, x: c[0], y: c[1], button: 'left', clickCount: 1 });
				}
			},
			async tecla(key, { code = key, vk = 0, texto } = {}) {
				await enviar('Input.dispatchKeyEvent', { type: texto ? 'keyDown' : 'rawKeyDown', key, code, windowsVirtualKeyCode: vk, text: texto });
				await enviar('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: vk });
			},
			async cerrar() {
				ws.close();
				await fetch(`http://127.0.0.1:${puerto}/json/close/${destino.id}`).catch(() => {});
			}
		};
		return p;
	}

	return {
		base, pagina,
		async cerrar() {
			const fin = new Promise(listo => chrome.once('exit', () => listo(true)));
			mando.send(JSON.stringify({ id: ++pedidos, method: 'Browser.close' }));
			if (!(await Promise.race([fin, espera(5000)]))) {
				chrome.kill();
			}
			mando.close();
			servidor.close();
			servidor.closeAllConnections?.();
			soltarTurno();
			try {
				fs.rmSync(perfil, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
			}
			catch {
				// Windows puede tardar en soltar el perfil. Es una carpeta temporal.
			}
		}
	};
}
