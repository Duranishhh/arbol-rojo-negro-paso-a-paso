// Prueba de humo en un navegador de verdad: abre todas las páginas, carga cada
// ejemplo de cada variante y falla si hay un solo error.
//
//   node herramientas/humo.mjs                 todo el catálogo
//   node herramientas/humo.mjs pila cola       solo esas
//   node herramientas/humo.mjs --carpeta publicado

import { abrirNavegador } from './navegador.mjs';
import { todas, fichaDe } from '../sitio/app/estructuras/catalogo.js';

const args = process.argv.slice(2);
const k = args.indexOf('--carpeta');
const [carpeta] = k >= 0 ? args.splice(k, 2).slice(1) : [];
const estructuras = args.length ? args.map(fichaDe) : todas();
const PESTANAS = 5;

const navegador = await abrirNavegador(carpeta);
const fallos = [];
let revisados = 0;
try {
	const cola = [...(args.length ? [] : ['index.html', 'guia.html', 'comparar.html', 'comparar.html?a=monticulo.minimo&b=monticulo.maximo'].map(ruta => ({ ruta }))),
		...estructuras.map(e => ({ ruta: `estructura.html?e=${e.id}`, e }))];
	await Promise.all(Array.from({ length: Math.min(PESTANAS, cola.length) }, async () => {
		const p = await navegador.pagina();
		await p.ir('guia.html');
		await p.evaluar(`localStorage.setItem('edpp:velocidad', '0')`);
		for (let t = cola.shift(); t; t = cola.shift()) {
			p.errores.length = 0;
			try {
				await p.ir(t.ruta);
				if (t.e) {
					const vistos = await p.evaluar(`(${recorrer})()`);
					revisados += vistos;
				}
			}
			catch (error) {
				p.errores.push(error.message);
			}
			if (p.errores.length) {
				fallos.push(`${t.ruta}\n   ${p.errores.join('\n   ')}`);
			}
		}
	}));
}
finally {
	await navegador.cerrar();
}
console.log(`${estructuras.length} estructuras, ${revisados} ejemplos vistos en el navegador.`);
if (fallos.length) {
	console.log(`\n${fallos.length} páginas con errores:\n${fallos.join('\n')}`);
	process.exitCode = 1;
}

/** Se ejecuta dentro de la página: cada variante, cada vista, cada ejemplo. */
function recorrer() {
	const { laboratorio } = window;
	const { sesion } = laboratorio;
	let vistos = 0;
	const variantes = Object.values(sesion.estructura.variantes);
	for (const v of variantes) {
		document.querySelector(`.variante[data-variante="${v.id}"]`)?.click();
		if (sesion.idVariante !== v.id) {
			throw new Error(`no cambia a la variante ${v.id}`);
		}
		const botones = [...document.querySelectorAll('.escenarios button')];
		if (botones.length !== v.escenarios.length) {
			throw new Error(`${v.id}: hay ${botones.length} botones para ${v.escenarios.length} ejemplos`);
		}
		botones.forEach((_, i) => {
			document.querySelectorAll('.escenarios button')[i].click();
			laboratorio.irA(Infinity);
			laboratorio.irA(1);
			for (const vista of Object.keys(v.vistas || {})) {
				sesion.ajustar({ vista });
			}
			const svg = document.querySelector('.escena');
			if (!svg.querySelector('.pieza') || /NaN|undefined/.test(svg.innerHTML)) {
				throw new Error(`${v.id}, ejemplo ${i + 1}: el dibujo no es válido`);
			}
			vistos++;
		});
	}
	return vistos;
}
