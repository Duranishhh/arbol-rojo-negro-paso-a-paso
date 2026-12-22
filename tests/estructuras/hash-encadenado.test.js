import test from 'node:test';
import assert from 'node:assert/strict';
import hash from '../../sitio/app/estructuras/hash/hash-encadenado/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { crearAzar } from '../../sitio/app/nucleo/azar.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 20;
const claves = sesion => sesion.traza.map(c => c.clave);
const numeros = (a, b) => a - b;

/**
 * Referencia: un conjunto por cubeta. Al insertar solo se admite que la clave se
 * quede fuera cuando la propia estructura dice que esa cubeta no da más de sí.
 */
function comparar(variante, comprobarForma) {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		const esperado = new Set();
		alAzar(hash, variante, { semilla, operaciones: 60, revisar(sesion, contexto, nombre, args) {
			const { modelo } = sesion;
			const vistas = claves(sesion);
			const ultima = vistas.at(-1);
			if (nombre === 'insertar') {
				assert.equal(vistas.includes('insertar.repetida'), esperado.has(args.clave), contexto);
				if (!vistas.includes('cubeta.llena')) {
					esperado.add(args.clave);
				}
			}
			if (nombre === 'cargar') {
				args.claves.forEach((clave, k) => {
					assert.equal(vistas[k] === 'cargar.repetida', esperado.has(clave), contexto);
					if (vistas[k] !== 'cargar.llena') {
						esperado.add(clave);
					}
				});
			}
			if (nombre === 'buscar') {
				assert.equal(ultima === 'buscar.si', esperado.has(args.clave), contexto);
			}
			if (nombre === 'eliminar') {
				assert.equal(['buscar.no', 'buscar.vacia', 'arbol.no'].includes(ultima), !esperado.delete(args.clave), contexto);
			}
			if (nombre === 'vaciar') {
				esperado.clear();
			}
			assert.deepEqual(modelo.claves().sort(numeros), [...esperado].sort(numeros), contexto);
			assert.equal(modelo.tamano, esperado.size, contexto);
			const m = modelo.cubetas.length;
			modelo.cubetas.forEach((_, i) => modelo.nodosDe(i).forEach(n => assert.equal(n.v % m, i, contexto)));
			assert.equal(modelo.calculo, null, contexto);
			assert.equal(modelo.fila, null, contexto);
			comprobarForma?.(modelo, contexto);
		} });
	}
}

const preparar = (variante, acciones, parametros) => {
	const sesion = new Sesion(hash, { variante, parametros });
	acciones.forEach(([nombre, args]) => sesion.ejecutar(nombre, args));
	return sesion;
};
const insertar = (...lista) => lista.map(clave => ['insertar', { clave }]);
const cadena = (sesion, i) => sesion.modelo.nodosDe(i).map(n => n.v);
const comparaciones = sesion => sesion.traza.at(-1).cuenta.comparaciones || 0;

test('entrando por delante guarda lo mismo que un conjunto', () => comparar('cabeza'));

test('entrando por delante, cada cadena queda en orden inverso de llegada', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		const llegada = [];
		alAzar(hash, 'cabeza', { semilla, revisar(sesion, contexto, nombre, args) {
			const vistas = claves(sesion);
			if (nombre === 'insertar' && vistas.some(c => c === 'insertar.unica' || c === 'insertar.primera')) { llegada.unshift(args.clave); }
			if (nombre === 'cargar') { args.claves.forEach((c, k) => vistas[k] === 'cargar.nueva' && llegada.unshift(c)); }
			if (nombre === 'eliminar' && llegada.includes(args.clave)) { llegada.splice(llegada.indexOf(args.clave), 1); }
			if (nombre === 'vaciar') { llegada.length = 0; }
			const m = sesion.modelo.cubetas.length;
			sesion.modelo.cubetas.forEach((_, i) => assert.deepEqual(cadena(sesion, i), llegada.filter(c => c % m === i), contexto));
		} });
	}
});

test('las cadenas en orden guardan lo mismo que un conjunto y siempre van de menor a mayor', () => {
	comparar('ordenada', (modelo, contexto) => modelo.cubetas.forEach((_, i) => {
		const valores = modelo.nodosDe(i).map(n => n.v);
		assert.deepEqual(valores, [...valores].sort(numeros), contexto);
	}));
});

/** Altura de un árbol, comprobando de paso el orden y el equilibrio. */
function alturaSana(n, min, max, contexto) {
	if (!n) {
		return 0;
	}
	assert.ok(n.v > min && n.v < max, `${contexto}: ${n.v} está en el lado equivocado`);
	const [i, d] = [alturaSana(n.izq, min, n.v, contexto), alturaSana(n.der, n.v, max, contexto)];
	assert.ok(Math.abs(i - d) <= 1, `${contexto}: ${n.v} está torcido`);
	return 1 + Math.max(i, d);
}

test('las cubetas con árbol guardan lo mismo que un conjunto y respetan los límites', () => {
	comparar('arbol', (modelo, contexto) => modelo.cubetas.forEach((c, i) => {
		const cuantas = modelo.nodosDe(i).length;
		assert.ok(!c.raiz || !c.cabeza, `${contexto}: la cubeta ${i} es cadena y árbol a la vez`);
		assert.ok(c.raiz ? cuantas >= 4 : cuantas <= 4, `${contexto}: la cubeta ${i} tiene ${cuantas} claves`);
		alturaSana(c.raiz, -Infinity, Infinity, contexto);
	}));
});

test('un árbol aguanta muchas altas y bajas en la misma cubeta', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		const sesion = new Sesion(hash, { variante: 'arbol', parametros: { cubetas: 3 } });
		const esperado = new Set();
		let s = semilla;
		for (let k = 0; k < 80; k++) {
			s = (s * 1103515245 + 12345) % 2147483648;
			const clave = 3 * ((s >> 8) % 14);
			if (esperado.has(clave)) {
				sesion.ejecutar('eliminar', { clave });
				esperado.delete(clave);
			}
			else {
				sesion.ejecutar('insertar', { clave });
				if (!claves(sesion).includes('cubeta.llena')) {
					esperado.add(clave);
				}
			}
			const contexto = `semilla ${semilla}, operación ${k + 1}, clave ${clave}`;
			assert.deepEqual(sesion.modelo.claves().sort(numeros), [...esperado].sort(numeros), contexto);
			alturaSana(sesion.modelo.cubetas[0].raiz, -Infinity, Infinity, contexto);
		}
	}
});

test('una búsqueda solo compara con las claves de su cubeta', () => {
	for (const variante of ['cabeza', 'ordenada']) {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			alAzar(hash, variante, { semilla, revisar(sesion, contexto, nombre, args) {
				if (nombre !== 'buscar') {
					return;
				}
				const dentro = cadena(sesion, args.clave % sesion.modelo.cubetas.length);
				const donde = variante === 'cabeza' ? dentro.indexOf(args.clave) : dentro.findIndex(v => v >= args.clave);
				assert.equal(comparaciones(sesion), donde < 0 ? dentro.length : donde + 1, contexto);
			} });
		}
	}
});

test('en un árbol se compara, como mucho, una vez por nivel', () => {
	const todas = [3, 8, 18, 23, 28, 13, 33];
	const sesion = preparar('arbol', insertar(...todas));
	for (const clave of [...todas, 38, 43]) {
		sesion.ejecutar('buscar', { clave });
		assert.ok(comparaciones(sesion) <= 3, `buscar ${clave} ha costado ${comparaciones(sesion)}`);
	}
	const lista = preparar('cabeza', insertar(...todas), { cubetas: 5 });
	lista.ejecutar('buscar', { clave: 38 });
	assert.equal(comparaciones(lista), 7);
});

test('al enlazar, el nodo nuevo apunta a la cadena antes de que nadie lo señale a él', () => {
	for (const [variante, orden] of [['cabeza', ['insertar.colision', 'insertar.apunta', 'insertar.primera']], ['ordenada', ['insertar.antesDe', 'insertar.apunta', 'insertar.engancha']]]) {
		const sesion = preparar(variante, insertar(3, 31, 24));
		assert.deepEqual(claves(sesion).slice(-3), orden);
		// En ningún paso se pierde una clave que ya estaba.
		sesion.traza.forEach(c => [3, 31].forEach(v => assert.match(c.descripcion, new RegExp(`\\b${v}\\b`))));
	}
});

test('los cuatro casos de borrado y la clave ausente', () => {
	const sesion = preparar('cabeza', insertar(3, 10, 24, 31));
	const casos = [[10, 'eliminar.intermedia', [31, 24, 3]], [3, 'eliminar.ultima', [31, 24]], [31, 'eliminar.primera', [24]], [24, 'eliminar.unica', []]];
	for (const [clave, caso, queda] of casos) {
		sesion.ejecutar('eliminar', { clave });
		assert.ok(claves(sesion).includes(caso), `${clave}: ${claves(sesion)}`);
		assert.deepEqual(cadena(sesion, 3), queda);
	}
	assert.equal(sesion.modelo.cubetas[3].cabeza, null);
	sesion.ejecutar('eliminar', { clave: 24 });
	assert.deepEqual(claves(sesion), ['calculo', 'buscar.vacia']);
	assert.equal(comparaciones(sesion), 0);
});

test('la cadena se vuelve árbol con 5 claves y no vuelve atrás hasta quedarse con 3', () => {
	const sesion = preparar('arbol', insertar(2, 7, 12, 17));
	assert.equal(sesion.modelo.cubetas[2].raiz, null);
	sesion.ejecutar('insertar', { clave: 22 });
	assert.ok(sesion.modelo.cubetas[2].raiz);
	sesion.ejecutar('eliminar', { clave: 22 });
	assert.ok(sesion.modelo.cubetas[2].raiz, 'con 4 sigue siendo un árbol');
	sesion.ejecutar('eliminar', { clave: 2 });
	assert.equal(sesion.modelo.cubetas[2].raiz, null);
	assert.deepEqual(cadena(sesion, 2), [7, 12, 17]);
});

test('hasta que la cadena se vuelve árbol, las claves nuevas se enganchan al final', () => {
	const sesion = preparar('arbol', insertar(13, 3, 23, 8));
	assert.deepEqual(cadena(sesion, 3), [13, 3, 23, 8]);
	assert.ok(claves(sesion).includes('arbol.alFinal'));
});

/** De quién cuelga cada nodo en el dibujo: { hijo: padre }. */
function padres({ figura }) {
	const enlaces = [...figura.piezas.values()].filter(p => p.tipo === 'arista' && p.clave !== 'calculo');
	return new Map(enlaces.map(p => [p.a, p.clave.slice(0, p.clave.lastIndexOf('.'))]));
}

/** Los pasos de muchas operaciones sobre un solo árbol, con el paso anterior a cada uno. */
function pasosDeArbol(semilla, ver) {
	const sesion = new Sesion(hash, { variante: 'arbol', parametros: { cubetas: 3 } });
	const azar = crearAzar(semilla);
	for (let k = 0; k < 80; k++) {
		const dentro = sesion.modelo.claves();
		const quitar = dentro.length > 4 && azar.real() < 0.5;
		sesion.ejecutar(quitar ? 'eliminar' : 'insertar', { clave: quitar ? azar.elegir(dentro) : 3 * azar.entre(0, 20) });
		sesion.traza.forEach((cuadro, i) => ver(cuadro, sesion.traza[i - 1], `semilla ${semilla}, operación ${k + 1}, ${cuadro.clave}`, dentro.sort(numeros)));
	}
}

test('cada giro nombra todas las claves que cambian de sitio', () => {
	const vistos = new Set();
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		pasosDeArbol(semilla, (cuadro, previo, contexto) => {
			if (!cuadro.clave.startsWith('arbol.giro')) {
				return;
			}
			vistos.add(cuadro.clave);
			const { sube, baja, medio } = cuadro.datos;
			const [antes, ahora] = [padres(previo), padres(cuadro)];
			assert.equal(ahora.get(baja.id), sube.id, contexto);
			const cambian = [...ahora].filter(([hijo, padre]) => antes.get(hijo) !== padre).map(([hijo]) => hijo);
			assert.deepEqual(new Set(cambian), new Set([sube.id, baja.id, ...(cuadro.clave.endsWith('.medio') ? [medio.id] : [])]), contexto);
		});
	}
	assert.equal(vistos.size, 6, `solo han salido ${[...vistos]}`);
});

test('al borrar una clave con dos hijos, solo una de las opciones puede ocupar su sitio', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		pasosDeArbol(semilla, ({ clave, datos, respuesta }, _, contexto, dentro) => {
			if (clave !== 'arbol.sucesora') {
				return;
			}
			const k = dentro.indexOf(Number(datos.nodo.texto));
			assert.equal(respuesta.opciones[respuesta.correcta], String(dentro[k + 1]), contexto);
			assert.ok(respuesta.opciones.length >= 2, contexto);
			assert.ok(!respuesta.opciones.includes(String(dentro[k - 1])), `${contexto}: la anterior también valdría`);
		});
	}
});

test('el factor de carga puede pasar de 1', () => {
	const sesion = preparar('cabeza', [['cargar', { claves: [0, 1, 2, 3, 4, 5, 6] }]]);
	assert.equal(sesion.modelo.carga(), 1);
	sesion.ejecutar('insertar', { clave: 7 });
	assert.equal(claves(sesion).at(-1), 'carga.pasaDeUno');
	assert.ok(sesion.modelo.carga() > 1);
});

test('la pregunta del cálculo ofrece tres cubetas distintas y la correcta es el resto', () => {
	for (let cubetas = 3; cubetas <= 11; cubetas++) {
		const sesion = new Sesion(hash, { variante: 'cabeza', parametros: { cubetas } });
		for (let clave = 0; clave < 1000; clave += 7) {
			const { correcta, opciones } = sesion.modelo.candidatas(clave, clave % cubetas);
			assert.equal(new Set(opciones).size, 3);
			assert.equal(opciones[correcta], `A la ${clave % cubetas}`);
		}
	}
});
