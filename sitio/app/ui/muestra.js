// Un lienzo pequeño que enseña una figura o una secuencia de figuras.

import { Escena } from '../motor/escena.js';
import { Lapiz } from '../vista/figura.js';
import { h } from './dom.js';
import { quiereCalma } from './preferencias.js';

export function figura(dibujar, marcas = {}) {
	const estados = new Map(Object.entries(marcas).flatMap(([estado, ids]) => ids.map(id => [id, estado])));
	const l = new Lapiz(estados);
	dibujar(l);
	return l.terminar();
}

/** Lienzo quieto. */
export function muestra(dibujar, marcas, { descripcion = '', alto = 150 } = {}) {
	const caja = h('div.muestra-lienzo', { style: `height:${alto}px` });
	const escena = new Escena(caja, {}, 0);
	escena.raiz.setAttribute('aria-label', descripcion);
	escena.raiz.removeAttribute('tabindex');
	escena.mostrar(figura(dibujar, marcas), { animar: false });
	return caja;
}

/** Secuencia con su frase y un botón para avanzar. pasos: [{ frase, dibujar, marcas }] */
export function secuencia(pasos, { alto = 230 } = {}) {
	const figuras = pasos.map(p => figura(p.dibujar, p.marcas));
	const cajas = figuras.map(f => f.caja);
	const encuadre = {
		x1: Math.min(...cajas.map(c => c.x1)), y1: Math.min(...cajas.map(c => c.y1)), x2: Math.max(...cajas.map(c => c.x2)), y2: Math.max(...cajas.map(c => c.y2))
	};
	const lienzo = h('div.secuencia-lienzo', { style: `height:${alto}px` });
	const escena = new Escena(lienzo, {}, 0);
	escena.sinMovimiento = quiereCalma();
	const frase = h('p.secuencia-frase', { role: 'status' });
	const cuenta = h('span.contador');
	const atras = h('button.boton', { type: 'button', onclick: () => ir(i - 1) }, 'Anterior');
	const boton = h('button.boton.principal', { type: 'button', onclick: () => ir(i === pasos.length - 1 ? 0 : i + 1) });
	let i = 0;
	function ir(n, animar = true) {
		i = n;
		escena.mostrar(figuras[i], { animar, encuadre });
		escena.raiz.setAttribute('aria-label', pasos[i].frase);
		frase.textContent = pasos[i].frase;
		cuenta.textContent = `Paso ${i + 1} de ${pasos.length}`;
		boton.textContent = i === pasos.length - 1 ? 'Verlo otra vez' : 'Siguiente paso';
		atras.disabled = i === 0;
	}
	ir(0, false);
	return h('div.secuencia', {}, lienzo, frase, h('div.secuencia-pie', {}, atras, boton, cuenta));
}
