// Cada cola se compara con una lista normal en la que se añade por detrás y se
// quita por delante, y con la cuenta de casillas hecha aparte. Al final se mira que
// las frases, las preguntas y los punteros dibujados digan la verdad.

import test from 'node:test';
import assert from 'node:assert/strict';
import cola from '../../sitio/app/estructuras/colas/cola/index.js';
import { MAXIMO } from '../../sitio/app/estructuras/colas/cola/modelo.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { rellenar } from '../../sitio/app/nucleo/textos.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 24;

const clavesDe = sesion => sesion.traza.map(c => c.clave);
const valorDicho = (sesion, clave) => sesion.traza.find(c => c.clave === clave)?.datos.valor.texto;

/** Hace una secuencia (un número entra, '-' saca uno, 'c' compacta, 'v' vacía) y devuelve la sesión. */
function hacer(variante, secuencia, parametros) {
	const sesion = new Sesion(cola, { variante, parametros });
	for (const orden of secuencia.split(' ')) {
		const [nombre, args] = { '-': ['desencolar'], c: ['compactar'], v: ['vaciar'] }[orden] || ['encolar', { valor: Number(orden) }];
		sesion.ejecutar(nombre, args);
	}
	return sesion;
}

/** Lo que tienen que cumplir las tres: los mismos valores, en el mismo orden, y sale quien debe. */
function comparar(sesion, contexto, nombre, antes, despues) {
	const claves = clavesDe(sesion);
	assert.deepEqual(sesion.modelo.valores, despues, contexto);
	if (nombre === 'desencolar' || nombre === 'consultar') {
		assert.equal(claves.includes(nombre === 'desencolar' ? 'desencolar.sale' : 'consultar'), antes.length > 0, `${contexto}: con ${antes.length} dentro`);
		if (antes.length > 0) {
			assert.equal(valorDicho(sesion, claves[0]), String(antes[0]), `${contexto}: tenía que ser el primero`);
		}
		else {
			assert.equal(claves.length, 1, `${contexto}: con la cola vacía solo se avisa`);
			assert.match(claves[0], /\.vacia$/, contexto);
		}
	}
}

test('lineal: respeta el turno y solo cabe lo que cabe a la derecha del final', () => {
	const vistos = new Set();
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		let lista = [];
		let estrenadas = 0;
		alAzar(cola, 'lineal', { semilla, operaciones: 60, revisar(sesion, contexto, nombre, args) {
			const { modelo } = sesion;
			const capacidad = sesion.parametros.capacidad;
			const antes = [...lista];
			const claves = clavesDe(sesion);
			if (nombre === 'encolar') {
				const cabe = estrenadas < capacidad;
				if (cabe) {
					lista.push(args.valor);
					estrenadas++;
				}
				assert.equal(claves.includes('lineal.encolar.falsa'), !cabe && antes.length < capacidad, `${contexto}: falso desbordamiento`);
				assert.equal(claves.includes('lineal.encolar.llena'), !cabe && antes.length === capacidad, `${contexto}: llena de verdad`);
			}
			else if (nombre === 'desencolar') {
				lista.shift();
			}
			else if (nombre === 'compactar') {
				const movidos = estrenadas > lista.length ? lista.length : 0;
				assert.equal(modelo.cuenta.movimientos || 0, movidos, `${contexto}: un movimiento por dato`);
				estrenadas = lista.length;
			}
			else if (nombre === 'vaciar') {
				lista = [];
				estrenadas = 0;
			}
			comparar(sesion, contexto, nombre, antes, lista);
			claves.forEach(c => vistos.add(c));
			// Dónde está cada cosa, calculado sin mirar los punteros del modelo.
			const esperadas = Array.from({ length: capacidad }, (_, i) => lista[i - (estrenadas - lista.length)] ?? null);
			assert.deepEqual(modelo.casillas.map(d => d && d.v), esperadas, `${contexto}: casillas`);
			assert.equal(modelo.final, estrenadas - 1, `${contexto}: final`);
			assert.equal(modelo.frente, estrenadas - lista.length, `${contexto}: frente`);
		} });
	}
	for (const caso of ['lineal.encolar.falsa', 'lineal.encolar.llena', 'lineal.desencolar.ultimo', 'lineal.compactar.vacia', 'lineal.compactar.resto']) {
		assert.ok(vistos.has(caso), `las pruebas al azar no han pasado por ${caso}`);
	}
});

test('circular: aprovecha todas las casillas y da la vuelta donde toca', () => {
	const vistos = new Set();
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		let lista = [];
		let entradas = 0;
		let salidas = 0;
		alAzar(cola, 'circular', { semilla, operaciones: 80, revisar(sesion, contexto, nombre, args) {
			const { modelo } = sesion;
			const n = sesion.parametros.capacidad;
			const antes = [...lista];
			const claves = clavesDe(sesion);
			if (nombre === 'encolar') {
				const cabe = lista.length < n;
				assert.equal(claves.includes('circular.encolar.llena'), !cabe, `${contexto}: solo se rechaza con las ${n} ocupadas`);
				if (cabe) {
					assert.equal(claves.includes('circular.encolar.vuelta'), antes.length > 0 && entradas % n === 0, `${contexto}: vuelta del final`);
					lista.push(args.valor);
					entradas++;
				}
			}
			else if (nombre === 'desencolar' && lista.length > 0) {
				lista.shift();
				salidas++;
				assert.equal(claves.includes('circular.desencolar.vuelta'), salidas % n === 0, `${contexto}: vuelta del frente`);
			}
			else if (nombre === 'vaciar') {
				lista = [];
				entradas = salidas = 0;
			}
			comparar(sesion, contexto, nombre, antes, lista);
			claves.forEach(c => vistos.add(c));
			// El que llegó en el puesto k desde el último vaciado está en la casilla k mod n.
			const esperadas = Array(n).fill(null);
			lista.forEach((v, k) => { esperadas[(salidas + k) % n] = v; });
			assert.deepEqual(modelo.casillas.map(d => d && d.v), esperadas, `${contexto}: casillas`);
			assert.equal(modelo.contador, lista.length, `${contexto}: contador`);
			assert.equal(modelo.frente, salidas % n, `${contexto}: frente`);
			assert.equal(modelo.final, (entradas + n - 1) % n, `${contexto}: final`);
		} });
	}
	for (const caso of ['circular.encolar.vuelta', 'circular.encolar.llena', 'circular.encolar.completa', 'circular.desencolar.vuelta', 'circular.desencolar.vacia']) {
		assert.ok(vistos.has(caso), `las pruebas al azar no han pasado por ${caso}`);
	}
});

test('circular: llena y vacía dejan los punteros igual; solo las distingue el contador', () => {
	for (let capacidad = 4; capacidad <= 8; capacidad++) {
		const parametros = { capacidad };
		for (let giro = 0; giro < capacidad; giro++) {
			const girar = Array(giro).fill('1 -').join(' ');
			const vacia = hacer('circular', [girar, '1 -'].filter(Boolean).join(' '), parametros).modelo;
			const llena = hacer('circular', [girar, '1 -', ...Array(capacidad).fill('7')].filter(Boolean).join(' '), parametros).modelo;
			for (const m of [vacia, llena]) {
				assert.equal((m.final + 1) % capacidad, m.frente, `capacidad ${capacidad}, giro ${giro}`);
			}
			assert.equal(vacia.contador, 0);
			assert.equal(llena.contador, capacidad);
		}
	}
});

test('dinámica: los enlaces y los dos punteros quedan siempre bien', () => {
	const vistos = new Set();
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		let lista = [];
		alAzar(cola, 'dinamica', { semilla, operaciones: 70, revisar(sesion, contexto, nombre, args) {
			const { modelo } = sesion;
			const antes = [...lista];
			if (nombre === 'encolar' && lista.length < MAXIMO) {
				lista.push(args.valor);
			}
			else if (nombre === 'desencolar') {
				lista.shift();
			}
			else if (nombre === 'vaciar') {
				lista = [];
			}
			comparar(sesion, contexto, nombre, antes, lista);
			clavesDe(sesion).forEach(c => vistos.add(c));
			// Recorrido a mano, con tope por si un enlace diera la vuelta.
			const leidos = [];
			let ultimo = null;
			for (let n = modelo.frente; n && leidos.length <= MAXIMO; n = n.sig) {
				leidos.push(n.v);
				ultimo = n;
			}
			assert.deepEqual(leidos, lista, `${contexto}: siguiendo los enlaces`);
			assert.equal(modelo.final, ultimo, `${contexto}: el final es el último nodo, o nulo si no hay`);
			// Encolar y desencolar cambian como mucho dos enlaces, haya los que haya.
			assert.ok((modelo.cuenta.enlaces || 0) <= 2, `${contexto}: trabajo constante`);
		} });
	}
	for (const caso of ['dinamica.encolar.frente', 'dinamica.encolar.enlaza', 'dinamica.desencolar.frenteNulo', 'dinamica.desencolar.finalNulo', 'dinamica.encolar.tope']) {
		assert.ok(vistos.has(caso), `las pruebas al azar no han pasado por ${caso}`);
	}
});

test('la misma historia acaba distinta en cada cola', () => {
	const historia = '10 20 30 40 50 - - 60';
	const parametros = { capacidad: 5 };
	assert.deepEqual(hacer('lineal', historia, parametros).modelo.valores, [30, 40, 50]);
	assert.deepEqual(hacer('circular', historia, parametros).modelo.valores, [30, 40, 50, 60]);
	assert.deepEqual(hacer('dinamica', historia).modelo.valores, [30, 40, 50, 60]);
	assert.deepEqual(hacer('lineal', '10 20 30 40 50 - - c 60', parametros).modelo.valores, [30, 40, 50, 60], 'compactar devuelve el sitio perdido');
});

test('la lineal puede quedarse vacía y sin sitio', () => {
	const sesion = hacer('lineal', '1 2 3 4 - - - - 5', { capacidad: 4 });
	assert.deepEqual(clavesDe(sesion), ['lineal.encolar.llega', 'lineal.encolar.falsa']);
	assert.deepEqual(sesion.modelo.valores, []);
	assert.deepEqual(hacer('lineal', '1 2 3 4 - - - - c 5', { capacidad: 4 }).modelo.valores, [5]);
	assert.deepEqual(hacer('lineal', '1 2 3 4 - - - - v 5', { capacidad: 4 }).modelo.valores, [5]);
});

test('mirar el frente no cambia nada', () => {
	for (const variante of Object.keys(cola.variantes)) {
		const sesion = hacer(variante, '4 9 2 -');
		const antes = JSON.stringify({ ...sesion.modelo.fotografiar(), cuenta: null });
		sesion.ejecutar('consultar');
		assert.equal(JSON.stringify({ ...sesion.modelo.fotografiar(), cuenta: null }), antes, variante);
	}
});

// ---- Lo que se cuenta y lo que se dibuja ----

/** La opción que se da por buena en el paso con esa clave de la última operación. */
function respuestaDe(sesion, clave) {
	const cuadro = sesion.traza.find(c => c.clave === clave);
	assert.ok(cuadro, `no hay ningún paso ${clave}: ${clavesDe(sesion)}`);
	return cuadro.respuesta === undefined ? null : rellenar(cola.textos[clave].pregunta.opciones[cuadro.respuesta], cuadro.datos);
}

test('cada pregunta da por buena la respuesta cierta', () => {
	const cuatro = { capacidad: 4 };
	const casos = [
		['lineal', '8 6 9 -', 'desencolar.sale', '8'],
		['dinamica', '5 5 -', 'desencolar.sale', null],
		['lineal', '8 6 - 9', 'lineal.encolar.avanza', 'En la posición 2'],
		['lineal', '8 6', 'lineal.encolar.avanza', null],
		['lineal', '1 2 3 4 - 5', 'lineal.encolar.falsa', 'No cabe'],
		['circular', '1 2 3 4 - 5', 'circular.encolar.vuelta', 'En la posición 0'],
		['circular', '1 2 3 4 5', 'circular.encolar.llena', 'Se queda fuera'],
		['circular', '1 2 3 4 - - - -', 'circular.desencolar.vuelta', 'A la posición 0'],
		['dinamica', '7 3', 'dinamica.encolar.enlaza', 'El enlace de 7'],
		['dinamica', '7', 'dinamica.encolar.frente', 'Los dos'],
		['dinamica', '7 -', 'dinamica.desencolar.finalNulo', 'Ponerlo también a nulo']
	];
	for (const [variante, secuencia, clave, esperada] of casos) {
		assert.equal(respuestaDe(hacer(variante, secuencia, cuatro), clave), esperada, `${variante}: ${secuencia}`);
	}
});

/** Posición del arreglo que señala un puntero dibujado, en la vista de fila. */
const senalada = (figura, nombre, prefijo = '') => Number(figura.piezas.get(`${prefijo}puntero:${nombre}`).a.match(/\[(-?\d+)\]$/)[1]);

/** Sector del anillo hacia el que cae un puntero. */
function sectorSenalado({ piezas }, nombre) {
	const { cx, cy } = piezas.get('anillo/a[0]');
	const borde = piezas.get(piezas.get(`anillo/puntero:${nombre}`).a);
	const grados = (Math.atan2(borde.y - cy, borde.x - cx) * 180 / Math.PI + 450) % 360;
	const casillas = [...piezas.keys()].filter(k => k.startsWith('anillo/a[')).length;
	return Math.floor(grados / (360 / casillas));
}

test('la frase dice lo mismo que el dibujo: posiciones, contador y punteros', () => {
	const quienAvanza = clave => (clave.includes('desencolar') ? 'frente' : 'final');
	for (let semilla = 1; semilla <= 6; semilla++) {
		alAzar(cola, 'lineal', { semilla, revisar(sesion, contexto) {
			for (const { clave, datos, figura } of sesion.traza.filter(c => c.datos.posicion)) {
				assert.equal(Number(datos.posicion.texto), senalada(figura, quienAvanza(clave)), `${contexto}, ${clave}`);
			}
			const { figura } = sesion.traza.at(-1);
			assert.deepEqual([senalada(figura, 'frente'), senalada(figura, 'final')], [sesion.modelo.frente, sesion.modelo.final], contexto);
		} });
		alAzar(cola, 'circular', { semilla, revisar(sesion, contexto) {
			for (const { clave, datos, figura } of sesion.traza) {
				if (datos.posicion) {
					assert.equal(Number(datos.posicion.texto), senalada(figura, quienAvanza(clave), 'arreglo/'), `${contexto}, ${clave}`);
				}
				if (datos.contador) {
					assert.equal(datos.contador.texto, figura.piezas.get('anillo/contador').texto, `${contexto}, ${clave}`);
				}
				for (const nombre of ['frente', 'final']) {
					assert.equal(sectorSenalado(figura, nombre), senalada(figura, nombre, 'arreglo/'), `${contexto}, ${clave}: ${nombre} en el anillo y en el arreglo`);
				}
			}
			const { figura } = sesion.traza.at(-1);
			assert.deepEqual([senalada(figura, 'frente', 'arreglo/'), senalada(figura, 'final', 'arreglo/')], [sesion.modelo.frente, sesion.modelo.final], contexto);
		} });
		alAzar(cola, 'dinamica', { semilla, revisar(sesion, contexto) {
			const { figura } = sesion.traza.at(-1);
			for (const nombre of ['frente', 'final']) {
				assert.equal(figura.piezas.get(`puntero:${nombre}`).a, sesion.modelo[nombre]?.id ?? `${nombre}.nulo`, contexto);
			}
		} });
	}
});

test('circular: ni los punteros se pisan ni el dibujo salta, estén donde estén', () => {
	for (let capacidad = 4; capacidad <= 8; capacidad++) {
		const sesion = new Sesion(cola, { variante: 'circular', parametros: { capacidad } });
		const caja = sesion.cuadroInicial.figura.caja;
		// Llenar y vaciar una vez por casilla pasa por todas las posturas.
		const vuelta = [...Array(capacidad).fill('encolar'), ...Array(capacidad).fill('desencolar'), 'encolar', 'desencolar'];
		for (const nombre of Array(capacidad).fill(vuelta).flat()) {
			sesion.ejecutar(nombre, { valor: 88 });
			for (const { figura } of sesion.traza) {
				assert.deepEqual(figura.caja, caja, `capacidad ${capacidad}: el encuadre cambia`);
				for (const zona of ['anillo', 'arreglo']) {
					const [a, b] = ['frente', 'final'].map(p => figura.piezas.get(`${zona}/puntero:${p}`));
					const separados = Math.abs(a.x - b.x) >= (a.w + b.w) / 2 || Math.abs(a.y - b.y) >= (a.h + b.h) / 2;
					assert.ok(separados, `capacidad ${capacidad}, ${zona}: frente ${sesion.modelo.frente}, final ${sesion.modelo.final}`);
				}
			}
		}
	}
});
