import test from 'node:test';
import assert from 'node:assert/strict';
import busquedaPrioridad from '../../sitio/app/estructuras/rangos/busqueda-prioridad/index.js';
import { TOPE } from '../../sitio/app/estructuras/rangos/busqueda-prioridad/modelo.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { crearAzar } from '../../sitio/app/nucleo/azar.js';
import { alAzar } from '../kit/bateria.js';

// La referencia es la lista de puntos: se miran todos, uno a uno.

const SEMILLAS = Array.from({ length: 20 }, (_, i) => i + 1);

const leerPuntos = escrito => [...new Set(escrito.split(/[\s;]+/))].map(p => p.split(',').map(Number));
const nombres = texto => (texto === '' ? [] : texto.split(/, | y /));
const numero = dato => Number(dato.texto);
const deRama = n => (n ? [n, ...deRama(n.izq), ...deRama(n.der)] : []);
const altura = n => (n ? 1 + Math.max(altura(n.izq), altura(n.der)) : 0);

/** Comprueba el árbol desde cero, con la lista de puntos que debería tener. */
function revisarArbol(modelo, puntos, contexto) {
	const nodos = deRama(modelo.raiz);
	assert.deepEqual(nodos.map(n => `${n.x},${n.y}`).sort(), puntos.map(p => p.join()).sort(), `${contexto}: puntos`);
	assert.equal(new Set(nodos.map(n => n.v)).size, puntos.length, `${contexto}: nombres`);
	for (const n of nodos) {
		assert.ok(n.puesto && n.repartido, `${contexto}: ${n.v} sin terminar`);
		const [izq, der] = [deRama(n.izq), deRama(n.der)];
		assert.equal(n.y, Math.min(...[n, ...izq, ...der].map(p => p.y)), `${contexto}: ${n.v} no es el más bajo de su rama`);
		assert.ok(izq.length - der.length === 0 || izq.length - der.length === 1, `${contexto}: ${n.v} no reparte por la mitad`);
		if (der.length > 0) {
			assert.equal(n.sep, Math.max(...izq.map(p => p.x)), `${contexto}: reparto de ${n.v}`);
			assert.ok(der.every(p => p.x >= n.sep), `${contexto}: a la derecha de ${n.v}`);
		}
	}
	assert.equal(altura(modelo.raiz), Math.floor(Math.log2(puntos.length)) + 1, `${contexto}: altura`);
}

/** Compara una consulta con mirar todos los puntos y revisa lo que se ha ido contando. */
function revisarConsulta({ modelo, traza }, args, contexto) {
	const zona = { x1: Math.min(args.izquierda, args.derecha), x2: Math.max(args.izquierda, args.derecha), techo: args.techo };
	const puntos = deRama(modelo.raiz);
	const dentro = puntos.filter(p => zona.x1 <= p.x && p.x <= zona.x2 && p.y <= zona.techo).map(p => p.v).sort();
	const ultimo = traza.at(-1);
	assert.equal(ultimo.clave, dentro.length ? 'fin.salen' : 'fin.nada', contexto);
	assert.deepEqual(nombres(ultimo.datos.salen.texto).sort(), dentro, contexto);

	// Se mira lo que está junto a los dos lados y, de cada punto que sale, como mucho sus dos hijos.
	const mirados = traza.filter(c => c.clave.startsWith('mira.'));
	assert.equal(ultimo.cuenta.visitas, mirados.length, contexto);
	assert.equal(numero(ultimo.datos.mirados), mirados.length, contexto);
	assert.equal(new Set(mirados.map(c => c.datos.punto.texto)).size, mirados.length, `${contexto}: un punto mirado dos veces`);
	const repetidas = new Set(puntos.map(p => p.x)).size < puntos.length;
	assert.ok(repetidas || mirados.length <= 4 * altura(modelo.raiz) + 2 * dentro.length, `${contexto}: ${mirados.length} mirados`);
	for (const c of traza) {
		revisarPaso(modelo, c, zona, `${contexto} (${c.clave})`);
	}
}

/** Cada paso dice la verdad y su pregunta tiene la respuesta correcta. */
function revisarPaso(modelo, { clave, datos, respuesta }, { x1, x2, techo }, contexto) {
	const [grupo, caso] = clave.split('.');
	if (grupo !== 'mira' && grupo !== 'baja') {
		return;
	}
	const n = deRama(modelo.raiz).find(p => p.v === datos.punto.texto);
	const debajo = deRama(n).slice(1);
	const enX = p => x1 <= p.x && p.x <= x2;
	const sirve = p => enX(p) && p.y <= techo;
	if (grupo === 'mira') {
		assert.equal(sirve(n), /sale/i.test(caso), contexto);
		assert.equal(n.y > techo, caso.startsWith('alto'), contexto);
		assert.equal(respuesta, debajo.length === 0 ? undefined : sirve(n) ? 0 : n.y > techo ? 2 : 1, contexto);
		assert.ok(!caso.startsWith('entera') || deRama(n).every(enX), contexto);
		assert.ok(!caso.startsWith('alto') || !debajo.some(sirve), contexto);
		assert.ok(!caso.endsWith('Hoja') || debajo.length === 0, contexto);
		return;
	}
	assert.equal(numero(datos.sep), n.sep, contexto);
	assert.equal(caso, x2 < n.sep ? 'izq' : x1 > n.sep ? 'der' : 'ambos', contexto);
	assert.ok(respuesta === undefined || respuesta === ['izq', 'der', 'ambos'].indexOf(caso), contexto);
	if (caso !== 'ambos') {
		const sobra = deRama(caso === 'izq' ? n.der : n.izq);
		assert.deepEqual(nombres(datos.sobra.texto).sort(), sobra.map(p => p.v).sort(), contexto);
		assert.ok(!sobra.some(enX), contexto);
	}
}

test('responde lo mismo que mirar todos los puntos', () => {
	for (const semilla of SEMILLAS) {
		alAzar(busquedaPrioridad, 'minimos', { semilla, operaciones: 30, revisar(sesion, contexto, nombre, args) {
			if (nombre === 'construir') {
				revisarArbol(sesion.modelo, leerPuntos(args.puntos), contexto);
			}
			else {
				revisarConsulta(sesion, args, contexto);
			}
		} });
	}
});

test('de uno a quince puntos, con muchas coordenadas repetidas', () => {
	const vistas = new Set();
	for (const semilla of SEMILLAS) {
		const azar = crearAzar(semilla * 71);
		for (let cuantos = 1; cuantos <= TOPE; cuantos++) {
			const escrito = Array.from({ length: cuantos }, () => `${azar.entre(3, 8)},${azar.entre(2, 6)}`).join(' ');
			const sesion = new Sesion(busquedaPrioridad, {});
			sesion.ejecutar('construir', { puntos: escrito });
			sesion.traza.forEach(c => vistas.add(c.clave));
			revisarArbol(sesion.modelo, leerPuntos(escrito), escrito);
			for (let k = 0; k < 4; k++) {
				const args = { izquierda: azar.entre(2, 9), derecha: azar.entre(2, 9), techo: azar.entre(1, 7) };
				sesion.ejecutar('consultar', args);
				sesion.traza.forEach(c => vistas.add(c.clave));
				revisarConsulta(sesion, args, `${escrito}, consulta ${JSON.stringify(args)}`);
			}
		}
	}
	assert.deepEqual(Object.keys(busquedaPrioridad.textos).filter(c => !vistas.has(c)), []);
});

test('la raíz es el punto más bajo, y la pregunta lo sabe', () => {
	for (const semilla of SEMILLAS) {
		const azar = crearAzar(semilla * 13);
		const escrito = Array.from({ length: 9 }, (_, i) => `${i * 2 + 1},${azar.entre(0, 14)}`).join(' ');
		const sesion = new Sesion(busquedaPrioridad, {});
		sesion.ejecutar('construir', { puntos: escrito });
		const { respuesta } = sesion.traza.find(c => c.clave === 'construir.sube');
		if (respuesta) {
			const alturas = respuesta.opciones.map(v => deRama(sesion.modelo.raiz).find(n => n.v === (v.texto ?? v)).y);
			assert.ok(alturas.every((y, i) => i === respuesta.correcta || y > alturas[respuesta.correcta]), escrito);
		}
	}
});

test('al construir solo se habla de repartir si hay dos ramas', () => {
	const claves = puntos => {
		const sesion = new Sesion(busquedaPrioridad, {});
		sesion.ejecutar('construir', { puntos });
		return sesion.traza.map(c => c.clave).slice(1, -1);
	};
	const enDiagonal = cuantos => Array.from({ length: cuantos }, (_, i) => `${i},${i % 14}`).join(' ');
	assert.deepEqual(claves(enDiagonal(2)), ['construir.sube', 'construir.queda']);
	assert.deepEqual(claves(enDiagonal(4)), ['construir.sube', 'construir.parte', 'construir.pareja', 'construir.solo', 'construir.hojas']);
	assert.deepEqual(claves(enDiagonal(10)).slice(-2), ['construir.parejas', 'construir.hojas']);
	assert.deepEqual(claves(enDiagonal(15)).slice(-2), ['construir.nivel', 'construir.hojas']);
});

test('el camino de una consulta hecha a mano', () => {
	const sesion = new Sesion(busquedaPrioridad, {});
	sesion.ejecutar('consultar', { izquierda: 17, derecha: 6, techo: 8 });
	assert.deepEqual(sesion.traza.map(c => c.clave), [
		'consultar.pide', 'mira.sale', 'baja.ambos', 'mira.sale', 'baja.der', 'mira.sale', 'baja.der', 'mira.sale',
		'mira.sale', 'baja.ambos', 'mira.enteraSale', 'mira.altoHoja', 'mira.altoHoja', 'mira.fuera', 'mira.altoHoja', 'fin.salen'
	]);
	assert.deepEqual(nombres(sesion.traza.at(-1).datos.salen.texto).sort(), ['E', 'F', 'G', 'J', 'K', 'M']);
});
