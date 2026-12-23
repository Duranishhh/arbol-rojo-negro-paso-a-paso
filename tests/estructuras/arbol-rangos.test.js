import test from 'node:test';
import assert from 'node:assert/strict';
import arbolRangos from '../../sitio/app/estructuras/rangos/arbol-rangos/index.js';
import { TOPE } from '../../sitio/app/estructuras/rangos/arbol-rangos/modelo.js';
import { tonoDe } from '../../sitio/app/estructuras/rangos/arbol-rangos/dibujo.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { crearAzar } from '../../sitio/app/nucleo/azar.js';
import { alAzar } from '../kit/bateria.js';

// La referencia es la lista de puntos: se miran todos, uno a uno.

const SEMILLAS = Array.from({ length: 20 }, (_, i) => i + 1);

const leerPuntos = escrito => [...new Set(escrito.split(/[\s;]+/))].map(p => p.split(',').map(Number));
const ordenar = (a, b) => [Math.min(a, b), Math.max(a, b)];
const porX = (p, q) => p[0] - q[0] || p[1] - q[1];
const porY = (p, q) => p[1] - q[1] || p[0] - q[0];
const comoPares = puntos => puntos.map(p => [p.x, p.y]);
const nombres = texto => (texto === '' ? [] : texto.split(/, | y /));
const numero = dato => Number(dato.texto);

/** Comprueba el árbol desde cero, con la lista de puntos que debería tener. */
function revisarArbol(modelo, puntos, contexto) {
	const orden = [...puntos].sort(porX);
	assert.deepEqual(comoPares(modelo.puntos), orden, `${contexto}: puntos`);
	const mirar = (n, debidos) => {
		assert.deepEqual(comoPares(n.lista), [...debidos].sort(porY), `${contexto}: lista de ${debidos.length}`);
		if (debidos.length === 1) {
			assert.equal(n.izq ?? n.der, null, contexto);
			assert.equal(n.x, debidos[0][0], contexto);
			return 1;
		}
		const medio = Math.ceil(debidos.length / 2);
		const [izq, der] = [debidos.slice(0, medio), debidos.slice(medio)];
		assert.equal(n.x, Math.max(...izq.map(p => p[0])), `${contexto}: donde separa`);
		return 1 + Math.max(mirar(n.izq, izq), mirar(n.der, der));
	};
	const altura = mirar(modelo.raiz, orden);
	assert.equal(altura, 1 + Math.ceil(Math.log2(puntos.length)), `${contexto}: altura`);
	return altura;
}

/** Compara una consulta con mirar todos los puntos y revisa lo que se ha ido contando. */
function revisarConsulta({ modelo, traza }, args, contexto) {
	const [x1, x2] = ordenar(args.izquierda, args.derecha);
	const [y1, y2] = ordenar(args.abajo, args.arriba);
	const enFranja = modelo.puntos.filter(p => x1 <= p.x && p.x <= x2);
	const dentro = enFranja.filter(p => y1 <= p.y && p.y <= y2).map(p => p.v);
	const ultimo = traza.at(-1);
	const altura = Math.ceil(Math.log2(modelo.puntos.length));

	if (enFranja.length === 0) {
		assert.equal(ultimo.clave, 'franja.vacia', contexto);
		return;
	}
	assert.equal(ultimo.clave, dentro.length ? 'fin.salen' : 'fin.nada', contexto);
	assert.deepEqual(nombres(ultimo.datos.salen.texto).sort(), dentro, contexto);

	// Los trozos son la franja entera, sin repetir a nadie, y son pocos.
	const listas = traza.filter(c => /^(punto|lista)\./.test(c.clave));
	const trozos = listas.map(c => nombres(c.datos.lista.texto));
	assert.deepEqual(trozos.flat().sort(), enFranja.map(p => p.v), `${contexto}: trozos`);
	assert.ok(trozos.length <= Math.max(1, 2 * altura), `${contexto}: ${trozos.length} trozos`);
	assert.equal(numero(ultimo.datos.trozos), trozos.length, contexto);
	assert.ok(ultimo.cuenta.visitas <= 2 * altura + 1, `${contexto}: ${ultimo.cuenta.visitas} nodos visitados`);

	for (const c of traza) {
		revisarPaso(modelo, c, { x1, x2, y1, y2 }, `${contexto} (${c.clave})`);
	}
}

/** Cada paso dice la verdad y su pregunta tiene la respuesta correcta. */
function revisarPaso(modelo, { clave, datos, respuesta }, { x1, x2, y1, y2 }, contexto) {
	const punto = v => modelo.puntos.find(p => p.v === v);
	const xs = dato => nombres(dato.texto).map(v => punto(v).x);
	const [grupo, caso] = clave.split('.');
	if (grupo === 'juntos') {
		const x = numero(datos.x);
		assert.equal(caso, x2 < x ? 'izq' : x1 > x ? 'der' : 'separan', contexto);
		assert.ok(respuesta === undefined || respuesta === ['izq', 'der', 'separan'].indexOf(caso), contexto);
		assert.ok(caso === 'separan' || xs(datos.sobra).every(v => v < x1 || v > x2), contexto);
	}
	if (caso === 'toma' || caso === 'salta') {
		assert.equal(respuesta, caso === 'toma' ? 0 : 1, contexto);
		if (caso === 'toma') {
			assert.ok(xs(datos.dentro).every(v => x1 <= v && v <= x2), contexto);
		}
		else {
			assert.ok(xs(datos.fuera).every(v => (grupo === 'izq' ? v < x1 : v > x2)), contexto);
		}
	}
	if (grupo === 'hoja') {
		const { x } = punto(datos.punto.texto);
		assert.equal(caso, x1 <= x && x <= x2 ? 'dentro' : 'fuera', contexto);
	}
	if (grupo === 'lista' && clave !== 'franja.lista') {
		const lista = nombres(datos.lista.texto).map(punto);
		const salen = lista.filter(p => y1 <= p.y && p.y <= y2);
		assert.equal(respuesta.correcta, salen.length, contexto);
		assert.deepEqual(nombres(datos.salen.texto).sort(), salen.map(p => p.v).sort(), contexto);
		const llegan = lista.filter(p => p.y >= y1);
		assert.equal(caso, salen.length ? 'salen' : llegan.length ? 'pasa' : 'ninguno', contexto);
		if (llegan.length) {
			assert.equal(punto(datos.primero.texto).y, Math.min(...llegan.map(p => p.y)), contexto);
		}
	}
}

test('responde lo mismo que mirar todos los puntos', () => {
	for (const semilla of SEMILLAS) {
		alAzar(arbolRangos, 'dosDimensiones', { semilla, operaciones: 30, revisar(sesion, contexto, nombre, args) {
			if (nombre === 'construir') {
				revisarArbol(sesion.modelo, leerPuntos(args.puntos), contexto);
			}
			else {
				revisarConsulta(sesion, args, contexto);
			}
		} });
	}
});

test('de uno a doce puntos, con muchas coordenadas repetidas', () => {
	const vistas = new Set();
	for (const semilla of SEMILLAS) {
		const azar = crearAzar(semilla * 71);
		for (let cuantos = 1; cuantos <= TOPE; cuantos++) {
			const escrito = Array.from({ length: cuantos }, () => `${azar.entre(3, 8)},${azar.entre(2, 6)}`).join(' ');
			const sesion = new Sesion(arbolRangos, {});
			sesion.ejecutar('construir', { puntos: escrito });
			revisarArbol(sesion.modelo, leerPuntos(escrito), escrito);
			for (let k = 0; k < 4; k++) {
				const args = { izquierda: azar.entre(2, 9), derecha: azar.entre(2, 9), abajo: azar.entre(1, 7), arriba: azar.entre(1, 7) };
				sesion.ejecutar('consultar', args);
				sesion.traza.forEach(c => vistas.add(c.clave));
				revisarConsulta(sesion, args, `${escrito}, consulta ${JSON.stringify(args)}`);
			}
		}
	}
	// Por el camino han salido todos los casos de la consulta.
	const casos = Object.keys(arbolRangos.textos).filter(c => !c.startsWith('construir'));
	assert.deepEqual(casos.filter(c => !vistas.has(c)), []);
});

test('los puntos con la misma x quedan en las dos mitades y no se escapa ninguno', () => {
	const sesion = new Sesion(arbolRangos, {});
	sesion.ejecutar('construir', { puntos: '7,0 7,1 7,2 7,3 7,4 7,5 7,6 7,7' });
	const { izq, der } = sesion.modelo.raiz;
	assert.deepEqual([sesion.modelo.deNodo(izq), sesion.modelo.deNodo(der)].map(l => l.map(p => p.y)), [[0, 1, 2, 3], [4, 5, 6, 7]]);
	sesion.ejecutar('consultar', { izquierda: 7, derecha: 7, abajo: 2, arriba: 5 });
	assert.deepEqual(nombres(sesion.traza.at(-1).datos.salen.texto).sort(), ['C', 'D', 'E', 'F']);
});

test('cada punto se apunta una vez por nivel', () => {
	const sesion = new Sesion(arbolRangos, {});
	sesion.ejecutar('construir', { puntos: '1,1 2,2 3,3 4,4 5,5 6,6 7,7 8,8' });
	assert.equal(numero(sesion.traza.at(-1).datos.apuntes), 8 * 4);
	assert.equal(sesion.modelo.nodos().length, 15);
	// Mezclar dos listas sin intercalar cuesta lo que mide una: 4 · 1 + 2 · 2 + 4, con la raíz incluida.
	assert.equal(sesion.traza.at(-1).cuenta.comparaciones, 12);
});

test('dos trozos vecinos nunca tienen el mismo color', () => {
	for (let cuantos = 2; cuantos <= TOPE; cuantos++) {
		const sesion = new Sesion(arbolRangos, {});
		sesion.ejecutar('construir', { puntos: Array.from({ length: cuantos }, (_, i) => `${i + 1},5`).join(' ') });
		const m = sesion.modelo;
		for (let izquierda = 1; izquierda <= cuantos; izquierda++) {
			for (let derecha = izquierda; derecha <= cuantos; derecha++) {
				sesion.ejecutar('consultar', { izquierda, derecha, abajo: 0, arriba: 9 });
				// Los trozos se olvidan al acabar la consulta: se recuperan de los pasos que los leen.
				const trozos = sesion.traza.filter(c => /^(punto|lista)\./.test(c.clave)).map(c => c.datos.lista.id);
				const tomados = m.nodos().filter(n => trozos.includes(n.id)).sort((p, q) => p.desde - q.desde);
				const tonos = tomados.map(n => tonoDe({ trozos }, n));
				assert.ok(tonos.every((t, i) => t !== tonos[i + 1]), `${cuantos} puntos, de ${izquierda} a ${derecha}: ${tonos}`);
			}
		}
	}
});

test('el camino de una consulta hecha a mano', () => {
	const sesion = new Sesion(arbolRangos, {});
	sesion.ejecutar('consultar', { izquierda: 16, derecha: 3, abajo: 11, arriba: 3 });
	assert.deepEqual(sesion.traza.map(c => c.clave), [
		'consultar.pide', 'juntos.separan', 'izq.toma', 'izq.salta', 'hoja.dentro', 'der.toma', 'der.salta', 'der.toma', 'hoja.fuera',
		'franja.lista', 'lista.salen', 'punto.fuera', 'lista.salen', 'punto.fuera', 'fin.salen'
	]);
	assert.deepEqual(nombres(sesion.traza.at(-1).datos.salen.texto), ['D', 'F', 'G', 'H']);
});
