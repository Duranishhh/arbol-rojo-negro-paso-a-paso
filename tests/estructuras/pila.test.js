// Cada pila se compara con una lista normal en la que solo se añade y se quita por
// el final. Después se mira que las frases, las preguntas y el dibujo digan la verdad.

import test from 'node:test';
import assert from 'node:assert/strict';
import pila from '../../sitio/app/estructuras/pilas/pila/index.js';
import { MAXIMO, SALIDAS_VISIBLES } from '../../sitio/app/estructuras/pilas/pila/modelo.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { rellenar, mostrar } from '../../sitio/app/nucleo/textos.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 24;

const clavesDe = sesion => sesion.traza.map(c => c.clave);

/** Hace una secuencia (un número entra, '-' saca uno, '?' mira la cima, 'v' vacía) y devuelve la sesión. */
function hacer(variante, secuencia, parametros) {
	const sesion = new Sesion(pila, { variante, parametros });
	for (const orden of secuencia.split(' ')) {
		const [nombre, args] = { '-': ['desapilar'], '?': ['consultar'], v: ['vaciar'] }[orden] || ['apilar', { valor: Number(orden) }];
		sesion.ejecutar(nombre, args);
	}
	return sesion;
}

/** La lista de referencia tras una operación, y lo que ha salido. */
function aplicar(lista, salidas, tope, nombre, args) {
	if (nombre === 'apilar' && lista.length < tope) {
		lista.push(args.valor);
	}
	else if (nombre === 'desapilar' && lista.length > 0) {
		salidas.push(lista.pop());
	}
	else if (nombre === 'vaciar') {
		lista.length = 0;
	}
}

/** Lo que tienen que cumplir las dos: los mismos valores, sale quien debe y se avisa cuando toca. */
function comparar(sesion, contexto, nombre, antes, despues, salidas) {
	const { modelo } = sesion;
	const claves = clavesDe(sesion);
	assert.deepEqual(modelo.valores, despues, contexto);
	assert.deepEqual(modelo.salidas.map(d => d.v), salidas.slice(-SALIDAS_VISIBLES), `${contexto}: los que han salido`);
	assert.equal(modelo.sacados, salidas.length, contexto);
	if (nombre === 'desapilar' || nombre === 'consultar') {
		if (antes.length === 0) {
			assert.equal(claves.length, 1, `${contexto}: con la pila vacía solo se avisa`);
			assert.match(claves[0], /vacia/, contexto);
		}
		else {
			assert.match(claves[0], nombre === 'desapilar' ? /^desapilar\./ : /^consultar$/, contexto);
			assert.equal(sesion.traza[0].datos.valor.texto, mostrar(antes.at(-1)), `${contexto}: tenía que ser el de arriba`);
		}
	}
	if (nombre === 'vaciar' && antes.length === 0) {
		assert.deepEqual(claves, ['vaciar.nada'], contexto);
	}
}

test('estática: se comporta como una pila y no borra lo que sale', () => {
	const vistos = new Set();
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		const lista = [];
		const salidas = [];
		let escrito = null;
		alAzar(pila, 'estatica', { semilla, operaciones: 70, revisar(sesion, contexto, nombre, args) {
			const { capacidad } = sesion.parametros;
			escrito ??= Array(capacidad).fill(null);
			const antes = [...lista];
			aplicar(lista, salidas, capacidad, nombre, args);
			comparar(sesion, contexto, nombre, antes, lista, salidas);
			const claves = clavesDe(sesion);
			claves.forEach(c => vistos.add(c));
			// Lo escrito en el arreglo solo cambia al apilar, y nunca se borra.
			if (nombre === 'apilar') {
				const cabe = antes.length < capacidad;
				assert.equal(claves.includes('estatica.apilar.llena'), !cabe, `${contexto}: desbordamiento`);
				assert.equal(claves.includes('estatica.apilar.pisa'), cabe && escrito[antes.length] !== null, `${contexto}: encima de un resto`);
				if (cabe) {
					escrito[antes.length] = args.valor;
				}
			}
			assert.deepEqual(sesion.modelo.casillas.map(d => d && d.v), escrito, `${contexto}: casillas`);
			assert.equal(sesion.modelo.cima, lista.length - 1, `${contexto}: cima`);
			assert.deepEqual(sesion.modelo.casillas.map(d => Boolean(d?.resto)), escrito.map((v, i) => v !== null && i >= lista.length), `${contexto}: restos`);
			assert.ok((sesion.modelo.cuenta.movimientos || 0) <= 1, `${contexto}: los demás no se mueven`);
		} });
	}
	for (const caso of ['estatica.apilar.llena', 'estatica.apilar.pisa', 'estatica.apilar.primera', 'estatica.desapilar.queda', 'estatica.desapilar.vacia', 'estatica.desapilar.vaciaConRestos', 'estatica.vaciar']) {
		assert.ok(vistos.has(caso), `las pruebas al azar no han pasado por ${caso}`);
	}
});

test('dinámica: los enlaces bajan de la cima a la base y no se pierde nadie', () => {
	const vistos = new Set();
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		const lista = [];
		const salidas = [];
		alAzar(pila, 'dinamica', { semilla, operaciones: 90, revisar(sesion, contexto, nombre, args) {
			const { modelo } = sesion;
			const antes = [...lista];
			aplicar(lista, salidas, MAXIMO, nombre, args);
			comparar(sesion, contexto, nombre, antes, lista, salidas);
			clavesDe(sesion).forEach(c => vistos.add(c));
			// Recorrido a mano, con tope por si un enlace diera la vuelta.
			const leidos = [];
			for (let n = modelo.cima; n && leidos.length <= MAXIMO; n = n.sig) {
				leidos.unshift(n.v);
			}
			assert.deepEqual(leidos, lista, `${contexto}: siguiendo los enlaces`);
			assert.equal(modelo.cima === null, lista.length === 0, `${contexto}: cima nula solo si está vacía`);
			assert.equal(modelo.aparte, null, `${contexto}: no queda ningún nodo suelto`);
			// Se libera un nodo por cada uno que se va, ni más ni menos.
			assert.equal(modelo.cuenta.liberados || 0, Math.max(0, antes.length - lista.length), `${contexto}: nodos liberados`);
			assert.equal(modelo.cuenta.reservas || 0, Math.max(0, lista.length - antes.length), `${contexto}: nodos reservados`);
			if (nombre !== 'vaciar') {
				assert.ok((modelo.cuenta.enlaces || 0) <= 2, `${contexto}: trabajo constante`);
			}
		} });
	}
	for (const caso of ['dinamica.apilar.primero', 'dinamica.apilar.enlaza', 'dinamica.apilar.tope', 'dinamica.desapilar.queda', 'dinamica.desapilar.vacia', 'dinamica.vaciar.primero']) {
		assert.ok(vistos.has(caso), `las pruebas al azar no han pasado por ${caso}`);
	}
});

test('en ningún paso de la dinámica se pierde un nodo', () => {
	// Al apilar, desde la cima o desde el nodo nuevo siempre se llega a todos los que había.
	for (let semilla = 1; semilla <= 15; semilla++) {
		alAzar(pila, 'dinamica', { semilla, revisar(sesion, contexto, nombre) {
			if (nombre !== 'apilar' && nombre !== 'desapilar') {
				return;
			}
			for (const { clave, figura } of sesion.traza) {
				const fichas = [...figura.piezas.values()].filter(p => p.tipo === 'ficha').map(p => p.clave);
				const enlaces = new Map([...figura.piezas.values()].filter(p => p.tipo === 'arista').map(p => [p.de, p.a]));
				const cima = figura.piezas.get('puntero:cima').a;
				const alcanzados = new Set();
				for (let n = cima; n && n !== 'vacia'; n = enlaces.get(n)) {
					alcanzados.add(n);
				}
				const fuera = fichas.filter(f => !alcanzados.has(f));
				assert.ok(fuera.length <= 1, `${contexto}, ${clave}: fuera de la pila quedan ${fuera.length}`);
			}
		} });
	}
});

test('lo que entra en orden sale al revés, y las dos pilas coinciden', () => {
	for (const variante of Object.keys(pila.variantes)) {
		assert.deepEqual(hacer(variante, '1 2 3 - - -').modelo.salidas.map(d => d.v), [3, 2, 1], variante);
		assert.deepEqual(hacer(variante, '1 2 - 3 - -').modelo.salidas.map(d => d.v), [2, 3, 1], variante);
		assert.deepEqual(hacer(variante, '1 2 3 9 -').modelo.valores, hacer(variante, '1 2 3').modelo.valores, `${variante}: apilar y desapilar lo deja como estaba`);
	}
	const larga = '10 20 30 40 50 60';
	assert.deepEqual(hacer('estatica', larga, { capacidad: 5 }).modelo.valores, [10, 20, 30, 40, 50]);
	assert.deepEqual(hacer('dinamica', larga).modelo.valores, [10, 20, 30, 40, 50, 60]);
});

test('mirar la cima no cambia nada', () => {
	for (const variante of Object.keys(pila.variantes)) {
		const sesion = hacer(variante, '4 9 2 -');
		const antes = JSON.stringify({ ...sesion.modelo.fotografiar(), cuenta: null });
		sesion.ejecutar('consultar');
		assert.equal(JSON.stringify({ ...sesion.modelo.fotografiar(), cuenta: null }), antes, variante);
	}
});

test('no se puede inventar un orden de salida imposible', () => {
	// De los seis órdenes en que pueden salir 1, 2 y 3, una pila no puede dar 3, 1, 2.
	const ordenes = new Set();
	const explorar = (secuencia, porEntrar, dentro) => {
		if (porEntrar === 0 && dentro === 0) {
			ordenes.add(hacer('estatica', secuencia.join(' ')).modelo.salidas.map(d => d.v).join());
			return;
		}
		if (porEntrar > 0) {
			explorar([...secuencia, 4 - porEntrar], porEntrar - 1, dentro + 1);
		}
		if (dentro > 0) {
			explorar([...secuencia, '-'], porEntrar, dentro - 1);
		}
	};
	explorar([], 3, 0);
	assert.deepEqual([...ordenes].sort(), ['1,2,3', '1,3,2', '2,1,3', '2,3,1', '3,2,1']);
});

// ---- Lo que se cuenta y lo que se dibuja ----

/** La opción que se da por buena en el paso con esa clave de la última operación. */
function respuestaDe(sesion, clave) {
	const cuadro = sesion.traza.find(c => c.clave === clave);
	assert.ok(cuadro, `no hay ningún paso ${clave}: ${clavesDe(sesion)}`);
	const { respuesta, datos } = cuadro;
	if (respuesta === undefined) {
		return null;
	}
	const opciones = pila.textos[clave].pregunta.opciones || respuesta.opciones;
	return rellenar(opciones[respuesta.correcta ?? respuesta], datos);
}

test('cada pregunta da por buena la respuesta cierta', () => {
	const tres = { capacidad: 3 };
	const casos = [
		['estatica', '8 6 -', 'desapilar.sale', '6'],
		['estatica', '8 6 9 -', 'desapilar.sale', '9'],
		['dinamica', '8 6 -', 'desapilar.sale', '6'],
		['dinamica', '5 5 -', 'desapilar.sale', null],
		['estatica', '8 6', 'estatica.apilar.sube', 'Subir la cima una casilla'],
		['estatica', '1 2 3 4', 'estatica.apilar.llena', 'Se queda fuera'],
		['estatica', '7 - -', 'estatica.desapilar.vaciaConRestos', 'Nada'],
		['dinamica', '7 3', 'dinamica.apilar.enlaza', 'El enlace de 3'],
		['dinamica', '7 3 -', 'dinamica.desapilar.baja', 'Bajar la cima a 7']
	];
	for (const [variante, secuencia, clave, esperada] of casos) {
		assert.equal(respuestaDe(hacer(variante, secuencia, tres), clave), esperada, `${variante}: ${secuencia}`);
	}
});

test('la frase dice lo mismo que el dibujo', () => {
	for (let semilla = 1; semilla <= 15; semilla++) {
		alAzar(pila, 'estatica', { semilla, revisar(sesion, contexto) {
			for (const { clave, datos, figura } of sesion.traza.filter(c => c.datos.posicion)) {
				assert.equal(figura.piezas.get('puntero:cima').a, `a[${datos.posicion.texto}]`, `${contexto}, ${clave}`);
			}
			const { figura } = sesion.traza.at(-1);
			assert.equal(figura.piezas.get('puntero:cima').a, `a[${sesion.modelo.cima}]`, contexto);
			// Los restos se ven apagados y los valores de verdad, no.
			sesion.modelo.casillas.forEach((d, i) => d && assert.equal(figura.piezas.get(d.id).tono, i > sesion.modelo.cima ? 'tenue' : 'normal', `${contexto}: casilla ${i}`));
		} });
		alAzar(pila, 'dinamica', { semilla, revisar(sesion, contexto) {
			const { figura } = sesion.traza.at(-1);
			assert.equal(figura.piezas.get('puntero:cima').a, sesion.modelo.cima?.id ?? 'vacia', contexto);
		} });
	}
});

test('vacía: la cima señala fuera del arreglo o a nulo, nunca a una casilla de más', () => {
	const estatica = hacer('estatica', '7 -', { capacidad: 4 }).traza.at(-1).figura;
	assert.equal(estatica.piezas.get('puntero:cima').a, 'a[-1]');
	assert.equal(estatica.piezas.get('a[-1]').tipo, 'ancla');
	assert.equal([...estatica.piezas.values()].filter(p => p.tipo === 'casilla').length, 4);
	const dinamica = hacer('dinamica', '7 -').traza.at(-1).figura;
	assert.ok([...dinamica.piezas.values()].some(p => p.tipo === 'nulo'));
	assert.equal([...dinamica.piezas.values()].filter(p => p.tipo === 'ficha').length, 0);
});

test('estática: el dibujo no salta de un paso a otro', () => {
	for (let capacidad = 3; capacidad <= 8; capacidad++) {
		const sesion = new Sesion(pila, { variante: 'estatica', parametros: { capacidad } });
		const { caja } = sesion.cuadroInicial.figura;
		for (const nombre of [...Array(capacidad + 1).fill('apilar'), ...Array(capacidad + 1).fill('desapilar'), 'apilar', 'vaciar']) {
			sesion.ejecutar(nombre, { valor: 88 });
			sesion.traza.forEach(({ figura, clave }) => assert.deepEqual(figura.caja, caja, `capacidad ${capacidad}, ${clave}`));
		}
	}
});
