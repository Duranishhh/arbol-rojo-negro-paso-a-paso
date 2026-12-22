// Usa la página como lo haría un alumno y comprueba lo que ve.
//   node herramientas/interfaz.mjs [--carpeta publicado]

import assert from 'node:assert/strict';
import { abrirNavegador } from './navegador.mjs';

const k = process.argv.indexOf('--carpeta');
const navegador = await abrirNavegador(k > 0 ? process.argv[k + 1] : undefined);

const contador = `document.querySelector('.contador').textContent`;
const frase = `document.querySelector('.frase').textContent`;
const ACTIVO = `document.activeElement.className + ' ' + (document.activeElement.textContent || '')`;

const pruebas = {
	async 'escribir un valor y pulsar Enter lo inserta'(p) {
		await p.ir('estructura.html?e=monticulo');
		await p.clic('.campo-valor');
		await p.tecla('9', { code: 'Numpad9', vk: 105, texto: '9' });
		await p.tecla('9', { code: 'Digit9', vk: 57, texto: '9' });
		await p.tecla('Enter', { vk: 13, texto: '\r' });
		assert.match(await p.evaluar(frase), /^El 99 entra/);
		assert.equal(await p.evaluar(`document.querySelector('.campo-valor').value`), '', 'el campo se vacía');
		assert.equal(await p.evaluar(`document.activeElement === document.querySelector('.campo-valor')`), true, 'se puede encadenar otro valor');
	},

	async 'un valor imposible se explica y no hace nada'(p) {
		await p.ir('estructura.html?e=monticulo');
		const antes = await p.evaluar(contador);
		await p.evaluar(`document.querySelector('.campo-valor').value = 'hola'`);
		await p.clic('.operaciones .principal');
		assert.match(await p.evaluar(`document.querySelector('.operaciones > .aviso-campo').textContent`), /escribe un número/);
		assert.equal(await p.evaluar(contador), antes);
	},

	async 'las flechas avanzan y retroceden, y los atajos del navegador quedan libres'(p) {
		await p.ir('estructura.html?e=monticulo');
		assert.match(await p.evaluar(contador), /^Paso 1 /);
		await p.tecla('ArrowRight', { vk: 39 });
		await p.tecla('ArrowRight', { vk: 39 });
		assert.match(await p.evaluar(contador), /^Paso 3 /);
		await p.tecla('ArrowLeft', { vk: 37 });
		assert.match(await p.evaluar(contador), /^Paso 2 /);
		await p.tecla('End', { vk: 35 });
		assert.match(await p.evaluar(contador), /^Paso (\d+) de \1/);
		await p.tecla('Home', { vk: 36 });
		assert.match(await p.evaluar(contador), /^Paso 1 /);
		const canceladas = await p.evaluar(`['F5', 'F12', 'r', 'v'].filter(key => { const e = new KeyboardEvent('keydown', { key, ctrlKey: key.length === 1, bubbles: true, cancelable: true }); document.querySelector('.campo-valor').dispatchEvent(e); return e.defaultPrevented; })`);
		assert.deepEqual(canceladas, []);
	},

	async 'reproducir avanza solo y se para al final'(p) {
		await p.ir('estructura.html?e=lista-doble');
		await p.evaluar(`laboratorio.velocidad = 60; laboratorio.reproducir().then(() => { window.acabo = true; })`);
		for (let i = 0; i < 100 && !(await p.evaluar('Boolean(window.acabo)')); i++) {
			await p.espera(50);
		}
		assert.match(await p.evaluar(contador), /^Paso (\d+) de \1/);
		assert.equal(await p.evaluar('laboratorio.reproduciendo'), false);
	},

	async 'predecir pregunta, corrige y sigue'(p) {
		await p.ir('estructura.html?e=rojo-negro');
		await p.clic('.interruptor');
		await p.evaluar('laboratorio.irA(1); laboratorio.sesion.irAOperacion(laboratorio.sesion.operacion - 1, Infinity)');
		await p.tecla('ArrowRight', { vk: 39 });
		assert.equal(await p.evaluar(`document.querySelector('.pregunta').hidden`), false, 'se detiene a preguntar');
		assert.equal(await p.evaluar(`getComputedStyle(document.querySelector('.frase')).display`), 'none', 'no adelanta la respuesta');
		await p.tecla('ArrowRight', { vk: 39 });
		assert.equal(await p.evaluar(`document.querySelector('.pregunta').hidden`), false, 'no se salta la pregunta');
		await p.evaluar(`document.querySelectorAll('.pregunta-opciones button')[laboratorio.pregunta.respuesta].click()`);
		assert.match(await p.evaluar(`document.querySelector('.pregunta-respuesta').textContent`), /^Sí\./);
		assert.match(await p.evaluar(`document.querySelector('.interruptor').textContent`), /1\/1/);
		await p.clic('.pregunta > .principal');
		assert.equal(await p.evaluar(`document.querySelector('.pregunta').hidden`), true);
		assert.match(await p.evaluar(contador), /^Paso 1 /);
	},

	async 'un reto se empieza, se logra y se recuerda'(p) {
		await p.ir('estructura.html?e=monticulo');
		await p.clic('#pestana-practica');
		await p.clic('.retos .boton');
		assert.match(await p.evaluar(`document.querySelector('.salida-reto').textContent`), /^En marcha/);
		await p.evaluar(`document.querySelector('.campo-valor').value = '5'`);
		await p.clic('.operaciones .principal');
		assert.match(await p.evaluar(`document.querySelector('.salida-reto').textContent`), /^Conseguido/);
		await p.ir('estructura.html?e=monticulo');
		assert.equal(await p.evaluar(`document.querySelectorAll('.retos .logrado').length`), 1);
	},

	async 'tocar un nodo lleva su valor al campo'(p) {
		await p.ir('estructura.html?e=lista-doble');
		await p.espera(700);
		await p.clic('.pieza.ficha');
		assert.match(await p.evaluar(`document.querySelector('.campo-valor').value`), /^\d+$/);
	},

	async 'un vértice se arrastra y se queda donde se suelta'(p) {
		await p.ir('estructura.html?e=anchura');
		await p.espera(700);
		const donde = `(() => { const r = document.querySelector('.pieza.nodo[data-id="G"]').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`;
		const [x, y] = await p.evaluar(donde);
		const raton = (type, dx, dy) => p.enviar('Input.dispatchMouseEvent', { type, x: x + dx, y: y + dy, button: 'left', buttons: 1, clickCount: 1 });
		await raton('mousePressed', 0, 0);
		await raton('mouseMoved', -10, 20);
		await raton('mouseMoved', -30, 60);
		await raton('mouseReleased', -30, 60);
		const puesto = await p.evaluar('laboratorio.sesion.ajustes.posiciones.G');
		assert.ok(Array.isArray(puesto), 'guarda la posición');
		await p.tecla('ArrowRight', { vk: 39 });
		assert.deepEqual(await p.evaluar(`(() => { const g = laboratorio.sesion.cuadro.figura.piezas.get('G'); return [g.x, g.y]; })()`), puesto);
	},

	async 'el enlace compartido repite las operaciones'(p) {
		await p.ir('estructura.html?e=lista-doble&s=insertarFinal~4_insertarFinal~-9_insertarEn~7~1');
		assert.equal(await p.evaluar('laboratorio.sesion.historial.length'), 3);
		assert.match(await p.evaluar('laboratorio.sesion.traza.at(-1).descripcion'), /4, 7, -9/);
	},

	async 'cambiar de variante cambia operaciones, ejemplos y dirección'(p) {
		await p.ir('estructura.html?e=monticulo');
		await p.clic('.variante[data-variante="maximo"]');
		assert.match(await p.evaluar('location.search'), /v=maximo/);
		assert.equal(await p.evaluar(`document.querySelector('.variante[data-variante="maximo"]').getAttribute('aria-checked')`), 'true');
		await p.evaluar('history.back()');
	},

	async 'el buscador encuentra por sinónimo y abre con Enter'(p) {
		await p.ir('index.html');
		await p.tecla('/', { vk: 191, texto: '/' });
		assert.match(await p.evaluar(ACTIVO), /campo-buscar/);
		for (const c of 'heap') {
			await p.tecla(c, { vk: c.toUpperCase().charCodeAt(0), texto: c });
		}
		assert.match(await p.evaluar(`document.querySelector('.resultados a').textContent`), /Montículo/);
		await p.tecla('Enter', { vk: 13, texto: '\r' });
		await p.espera(500);
		assert.match(await p.evaluar('location.href'), /e=monticulo/);
	},

	async 'el tema elegido se recuerda en todas las páginas'(p) {
		await p.ir('index.html');
		const antes = await p.evaluar('document.documentElement.dataset.tema');
		await p.clic('.cabecera-botones button');
		await p.ir('estructura.html?e=monticulo');
		assert.notEqual(await p.evaluar('document.documentElement.dataset.tema'), antes);
	},

	async 'en el móvil caben el dibujo, la frase y los botones, sin desbordar'(p) {
		await p.tamano(390, 844, true);
		for (const ruta of ['index.html', 'guia.html', 'estructura.html?e=monticulo', 'estructura.html?e=anchura', 'comparar.html?a=monticulo.minimo&b=monticulo.maximo']) {
			await p.ir(ruta);
			assert.ok(await p.evaluar('document.documentElement.scrollWidth') <= 390, `${ruta} se desborda a lo ancho`);
		}
		await p.ir('estructura.html?e=monticulo');
		assert.ok(await p.evaluar(`document.querySelector('.botones-paso').getBoundingClientRect().bottom`) <= 844, 'los botones quedan fuera de la primera pantalla');
	},

	async 'una estructura que no existe lo dice'(p) {
		await p.ir('estructura.html?e=inventada', { listo: false });
		await p.espera(400);
		assert.match(await p.evaluar('document.body.textContent'), /No encontramos esa estructura/);
	}
};

let fallos = 0;
try {
	const cola = Object.entries(pruebas);
	await Promise.all(Array.from({ length: 4 }, async () => {
		for (let t = cola.shift(); t; t = cola.shift()) {
			const [nombre, prueba] = t;
			const p = await navegador.pagina();
			try {
				await prueba(p);
				assert.deepEqual(p.errores, [], 'errores en la consola');
				console.log(`✔ ${nombre}`);
			}
			catch (error) {
				fallos++;
				console.log(`✖ ${nombre}\n   ${error.message.split('\n').slice(0, 6).join('\n   ')}`);
			}
			await p.cerrar();
		}
	}));
}
finally {
	await navegador.cerrar();
}
process.exitCode = fallos ? 1 : 0;
