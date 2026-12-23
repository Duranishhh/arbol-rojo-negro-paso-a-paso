import test from 'node:test';
import assert from 'node:assert/strict';
import rope from '../../sitio/app/estructuras/textos/rope/index.js';
import { Cuerda } from '../../sitio/app/estructuras/textos/rope/modelo.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 25;
const INICIAL = 'Hola me llamo Simón';
const conEspacios = escrito => escrito.replaceAll('_', ' ');
const leer = letras => letras.map(l => l.v).join('');
const ultimo = sesion => sesion.traza.at(-1);
const clavesDe = sesion => sesion.traza.map(c => c.clave);

// ---- Comprobaciones hechas a mano, sin usar los pesos -------------------------------------

const textoDe = nodo => (nodo.letras ? leer(nodo.letras) : textoDe(nodo.izq) + textoDe(nodo.der));
const alturaDe = nodo => (nodo.letras ? 0 : 1 + Math.max(alturaDe(nodo.izq), alturaDe(nodo.der)));
const hojasDe = nodo => (nodo.letras ? [nodo] : [...hojasDe(nodo.izq), ...hojasDe(nodo.der)]);
const textoEntero = modelo => modelo.trozos.map(textoDe).join('');

function comprobarPesos(nodo, contexto) {
	if (nodo.letras) {
		assert.ok(nodo.letras.length > 0, `${contexto}: hoja vacía`);
		return;
	}
	assert.equal(nodo.peso, textoDe(nodo.izq).length, `${contexto}: peso de «${textoDe(nodo)}»`);
	comprobarPesos(nodo.izq, contexto);
	comprobarPesos(nodo.der, contexto);
}

/** Lo que se lee en el dibujo, de izquierda a derecha. */
const leerDibujo = ({ piezas }) => [...piezas.values()].filter(p => p.tipo === 'valor').sort((a, b) => a.x - b.x).map(p => (p.texto === '·' ? ' ' : p.texto)).join('');

function letraLeida(sesion) {
	const { texto } = ultimo(sesion).datos.letra;
	return texto === 'un espacio' ? ' ' : texto.slice(1, -1);
}

function hacer(...acciones) {
	const sesion = new Sesion(rope, { variante: 'cuerda' });
	acciones.forEach(([nombre, args = {}]) => sesion.ejecutar(nombre, args));
	return sesion;
}

// ---- Al azar ------------------------------------------------------------------------------

test('la cuerda dice siempre lo mismo que una cadena corriente', () => {
	const vistas = new Set();
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		let esperado = INICIAL;
		alAzar(rope, 'cuerda', { semilla, operaciones: 80, revisar(sesion, contexto, nombre, args) {
			const claves = clavesDe(sesion);
			const hecha = !claves.includes('tope') && !claves.includes('fuera');
			const m = sesion.modelo;
			claves.forEach(c => vistas.add(c));
			if (nombre === 'insertar' && hecha) {
				esperado = esperado.slice(0, args.posicion) + conEspacios(args.valor) + esperado.slice(args.posicion);
			}
			if (nombre === 'borrar' && hecha) {
				esperado = esperado.slice(0, args.posicion) + esperado.slice(args.posicion + args.cuantas);
			}
			if (nombre === 'nueva') {
				esperado = conEspacios(args.frase);
			}
			if (nombre === 'leer') {
				assert.equal(letraLeida(sesion), esperado[args.posicion], contexto);
				assert.ok((ultimo(sesion).cuenta.comparaciones || 0) <= alturaDe(m.trozos[0]), contexto);
			}
			if (nombre === 'partir' && claves.includes('partir.fin')) {
				assert.deepEqual(m.trozos.map(textoDe), [esperado.slice(0, args.corte), esperado.slice(args.corte)], contexto);
			}
			else if (nombre !== 'partir') {
				assert.ok(m.trozos.length <= (hecha ? 1 : 2), `${contexto}: tras ${nombre} queda una sola cuerda`);
			}
			assert.equal(textoEntero(m), esperado, contexto);
			assert.equal(leerDibujo(ultimo(sesion).figura), esperado, `${contexto}: el dibujo`);
			m.trozos.forEach(trozo => comprobarPesos(trozo, contexto));
			assert.ok(m.cortes.length === 0 || m.trozos.length === 2, contexto);
		} });
	}
	['corte.izquierda', 'corte.derecha', 'corte.justo', 'corte.hoja', 'corte.une', 'insertar.principio', 'insertar.final', 'insertar.fin', 'borrar.fin', 'equilibrar.raiz', 'unir.antes'].forEach(c => assert.ok(vistas.has(c), `el azar no ha llegado a ${c}`));
});

test('los pesos son correctos en todos los pasos, no solo al terminar', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(rope, 'cuerda', { semilla: semilla + 100, revisar(sesion, contexto) {
			sesion.traza.forEach((cuadro, i) => assert.ok(cuadro.reglas.every(r => r.cumple), `${contexto}, paso ${i + 1} (${cuadro.clave})`));
		} });
	}
});

test('partir, unir y reequilibrar no pierden ni desordenan una letra en ningún paso', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(rope, 'cuerda', { semilla: semilla + 200, revisar(sesion, contexto, nombre) {
			if (['partir', 'unir', 'equilibrar', 'leer'].includes(nombre)) {
				const leidos = new Set(sesion.traza.map(c => leerDibujo(c.figura)));
				assert.deepEqual([...leidos], [textoEntero(sesion.modelo)], contexto);
			}
		} });
	}
});

// ---- Lo que promete el algoritmo -------------------------------------------------------------

test('insertar en medio crea pocos nodos y copia, como mucho, parte de una hoja', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(rope, 'cuerda', { semilla: semilla + 300, revisar(sesion, contexto) {
			const claves = clavesDe(sesion);
			if (!claves.includes('insertar.fin') || claves.includes('unir.antes')) {
				return;
			}
			const [raiz] = sesion.entrada.antes.trozos;
			const { creados = 0, copias = 0 } = ultimo(sesion).cuenta;
			assert.ok(creados <= alturaDe(raiz) + 2, `${contexto}: ${creados} nodos con altura ${alturaDe(raiz)}`);
			assert.ok(copias < Math.max(...hojasDe(raiz).map(h => h.letras.length)), contexto);
			const ahora = new Map(sesion.modelo.hojas.map(h => [h.id, leer(h.letras)]));
			const cambiadas = hojasDe(raiz).filter(h => ahora.get(h.id) !== leer(h.letras));
			assert.ok(cambiadas.length <= 1, `${contexto}: solo cambia la hoja del corte`);
		} });
	}
});

test('reequilibrar deja la altura mínima, con las mismas hojas y sin copiar letras', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(rope, 'cuerda', { semilla: semilla + 400, revisar(sesion, contexto, nombre) {
			const hojas = sesion.modelo.hojas.map(h => h.id);
			if (nombre !== 'equilibrar' || hojas.length === 0) {
				return;
			}
			assert.deepEqual(hojas, sesion.entrada.antes.trozos.flatMap(hojasDe).map(h => h.id), contexto);
			assert.equal(ultimo(sesion).cuenta.copias, undefined, contexto);
			assert.equal(alturaDe(sesion.modelo.trozos[0]), Math.ceil(Math.log2(hojas.length)), contexto);
		} });
	}
});

test('escribir siempre al final hace una escalera; reequilibrada, leer cuesta menos', () => {
	const sesion = hacer(['nueva', { frase: 'a' }], ...[...'bcdefgh'].map((valor, i) => ['insertar', { posicion: i + 1, valor }]));
	assert.equal(alturaDe(sesion.modelo.trozos[0]), 7);
	sesion.ejecutar('leer', { posicion: 0 });
	assert.equal(ultimo(sesion).cuenta.comparaciones, 7);
	sesion.ejecutar('equilibrar');
	sesion.ejecutar('leer', { posicion: 0 });
	assert.equal(ultimo(sesion).cuenta.comparaciones, 3);
	assert.equal(textoEntero(sesion.modelo), 'abcdefgh');
});

test('una posición igual al peso se busca a la derecha', () => {
	const sesion = hacer(['leer', { posicion: 8 }]);
	assert.equal(sesion.modelo.trozos[0].peso, 8);
	assert.equal(clavesDe(sesion)[0], 'leer.derecha');
	assert.equal(letraLeida(sesion), 'l');
});

test('el ejemplo de los libros: partir «Hello my name is Simon» por la posición 11', () => {
	const m = new Cuerda();
	const hoja = escrito => m.hoja([...escrito].map(v => m.dato(v)));
	const [hello, my, na, me, s, simon] = ['Hello ', 'my ', 'na', 'me i', 's', ' Simon'].map(hoja);
	m.soltar();
	m.trozos = [m.juntar(m.juntar(hello, my), m.juntar(m.juntar(na, me), m.juntar(s, simon)))];
	assert.deepEqual([m.trozos[0].peso, m.trozos[0].izq.peso, m.trozos[0].der.peso], [9, 6, 6]);
	m.partir({ corte: 11 });
	assert.deepEqual(m.trozos.map(textoDe), ['Hello my na', 'me is Simon']);
	assert.deepEqual(m.trozos.map(t => t.peso), [9, 4]);
	assert.equal(m.hojas.length, 6, 'el corte cae entre dos hojas y no parte ninguna');
	m.unir();
	assert.equal(textoEntero(m), 'Hello my name is Simon');
	assert.equal(m.trozos[0].peso, 11);
});

test('borrar una punta es un solo corte y no une nada', () => {
	for (const [posicion, queda] of [[0, 'me llamo Simón'], [14, 'Hola me llamo ']]) {
		const sesion = hacer(['borrar', { posicion, cuantas: 5 }]);
		const claves = clavesDe(sesion);
		assert.equal(claves[0], 'borrar.punta');
		assert.equal(claves.at(-1), 'borrar.suelta');
		assert.equal(textoEntero(sesion.modelo), queda);
	}
});

test('los bordes no cortan nada de más', () => {
	const sesion = hacer(['partir', { corte: 0 }]);
	assert.deepEqual(clavesDe(sesion), ['partir.borde']);
	sesion.ejecutar('partir', { corte: 19 });
	assert.deepEqual(clavesDe(sesion), ['partir.borde']);
	sesion.ejecutar('partir', { corte: 20 });
	assert.deepEqual(clavesDe(sesion), ['fuera']);
	sesion.ejecutar('borrar', { posicion: 0, cuantas: 32 });
	assert.deepEqual(clavesDe(sesion), ['borrar.todo', 'borrar.vacia']);
	assert.equal(sesion.modelo.trozos.length, 0);
	sesion.ejecutar('partir', { corte: 0 });
	assert.deepEqual(clavesDe(sesion), ['partir.vacia']);
	sesion.ejecutar('equilibrar');
	assert.deepEqual(clavesDe(sesion), ['equilibrar.nada']);
	sesion.ejecutar('leer', { posicion: 0 });
	assert.deepEqual(clavesDe(sesion), ['fuera']);
	sesion.ejecutar('insertar', { posicion: 0, valor: 'sol' });
	assert.equal(ultimo(sesion).cuenta.creados, undefined, 'una sola hoja no necesita nodos');
	assert.equal(textoEntero(sesion.modelo), 'sol');
});
