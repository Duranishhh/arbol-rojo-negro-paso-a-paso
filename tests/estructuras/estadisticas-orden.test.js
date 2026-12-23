import test from 'node:test';
import assert from 'node:assert/strict';
import posiciones from '../../sitio/app/estructuras/equilibrados/estadisticas-orden/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { mostrar } from '../../sitio/app/nucleo/textos.js';
import { alAzar } from '../kit/bateria.js';

// ---- Referencia: un AVL recursivo sin nada anotado y un arreglo ordenado -----------

const altura = n => (n ? 1 + Math.max(altura(n.izq), altura(n.der)) : 0);
const contar = n => (n ? 1 + contar(n.izq) + contar(n.der) : 0);
const forma = n => (n ? [n.v, forma(n.izq), forma(n.der)] : null);
const crear = (v, izq = null, der = null) => ({ v, izq, der });

const girarDerecha = n => crear(n.izq.v, n.izq.izq, crear(n.v, n.izq.der, n.der));
const girarIzquierda = n => crear(n.der.v, crear(n.v, n.izq, n.der.izq), n.der.der);

function equilibrar(n) {
	const diferencia = altura(n.der) - altura(n.izq);
	if (diferencia < -1) {
		return girarDerecha(altura(n.izq.der) > altura(n.izq.izq) ? crear(n.v, girarIzquierda(n.izq), n.der) : n);
	}
	if (diferencia > 1) {
		return girarIzquierda(altura(n.der.izq) > altura(n.der.der) ? crear(n.v, n.izq, girarDerecha(n.der)) : n);
	}
	return n;
}

function meter(n, v) {
	if (!n) {
		return crear(v);
	}
	return equilibrar(v < n.v ? crear(n.v, meter(n.izq, v), n.der) : crear(n.v, n.izq, meter(n.der, v)));
}

const mayorDe = n => (n.der ? mayorDe(n.der) : n.v);

function sacar(n, v) {
	if (v < n.v) {
		return equilibrar(crear(n.v, sacar(n.izq, v), n.der));
	}
	if (v > n.v) {
		return equilibrar(crear(n.v, n.izq, sacar(n.der, v)));
	}
	if (!n.izq || !n.der) {
		return n.izq || n.der;
	}
	const relevo = mayorDe(n.izq);
	return equilibrar(crear(relevo, sacar(n.izq, relevo), n.der));
}

// ---- Ayudas ----------------------------------------------------------------------

const insertar = (...valores) => valores.map(valor => ['insertar', { valor }]);

function sesionCon(acciones) {
	const sesion = new Sesion(posiciones);
	acciones.forEach(([nombre, args]) => sesion.ejecutar(nombre, args));
	return sesion;
}

const clavesDe = sesion => sesion.traza.map(c => c.clave);
const ultimo = sesion => sesion.traza.at(-1);
const numero = dato => Number(dato.texto.replace('−', '-'));

/** Valores de los nodos del árbol que llevan una marca en ese cuadro. */
const marcados = (cuadro, estado) => [...cuadro.figura.piezas.values()].filter(p => p.tipo === 'nodo' && p.estado === estado).map(p => numero(p)).sort((a, b) => a - b);

function revisarNodos(n, padre, contexto) {
	if (!n) {
		return;
	}
	assert.equal(n.nota, contar(n), `${contexto}: tamaño de ${n.v}`);
	assert.equal(n.alto, altura(n), `${contexto}: alto de ${n.v}`);
	assert.ok(Math.abs(altura(n.izq) - altura(n.der)) <= 1, `${contexto}: ${n.v} se inclina`);
	assert.equal(n.padre, padre, `${contexto}: padre de ${n.v}`);
	revisarNodos(n.izq, n, contexto);
	revisarNodos(n.der, n, contexto);
}

// ---- Pruebas ---------------------------------------------------------------------

test('insertar y eliminar dejan el mismo árbol que el AVL de los libros, con los tamaños al día', () => {
	for (let semilla = 1; semilla <= 40; semilla++) {
		let esperado = null;
		let valores = [];
		alAzar(posiciones, 'avl', { semilla, operaciones: 90, revisar(sesion, contexto, nombre, { valor } = {}) {
			if (nombre === 'insertar' && !valores.includes(valor) && valores.length < 31) {
				esperado = meter(esperado, valor);
				valores.push(valor);
			}
			if (nombre === 'eliminar' && valores.includes(valor)) {
				esperado = sacar(esperado, valor);
				valores.splice(valores.indexOf(valor), 1);
			}
			if (nombre === 'vaciar') {
				esperado = null;
				valores = [];
			}
			const { modelo } = sesion;
			assert.deepEqual(modelo.valores(), [...valores].sort((a, b) => a - b), contexto);
			assert.deepEqual(forma(modelo.raiz), forma(esperado), contexto);
			assert.equal(modelo.tamano, valores.length, contexto);
			assert.equal(modelo.puestos, null, contexto);
			revisarNodos(modelo.raiz, null, contexto);
		} });
	}
});

test('elegir, situar, mediana y contar dicen lo mismo que un arreglo ordenado', () => {
	const vistos = new Set();
	for (let semilla = 1; semilla <= 40; semilla++) {
		alAzar(posiciones, 'avl', { semilla: semilla + 100, operaciones: 90, revisar(sesion, contexto, nombre, args) {
			const { modelo } = sesion;
			const orden = modelo.valores();
			const { clave, datos, cuenta } = ultimo(sesion);
			if (orden.length === 0 || !['elegir', 'mediana', 'puestoDe', 'contarEntre'].includes(nombre)) {
				return;
			}
			vistos.add(clave);
			if (nombre === 'elegir' || nombre === 'mediana') {
				const puesto = nombre === 'elegir' ? args.puesto : Math.ceil(orden.length / 2);
				assert.equal(clave, nombre === 'elegir' ? 'elegir.es' : 'mediana.es', contexto);
				assert.equal(numero(datos.nodo), orden[puesto - 1], contexto);
				assert.ok(cuenta.visitas <= altura(modelo.raiz), `${contexto}: mira más nodos que niveles`);
			}
			if (nombre === 'puestoDe') {
				const menores = orden.filter(v => v < args.valor).length;
				assert.equal(clave, orden.includes(args.valor) ? 'puesto.es' : 'puesto.no', contexto);
				assert.equal(numero(datos.delante), menores, contexto);
				assert.equal(numero(datos.puesto), menores + 1, contexto);
				assert.ok(cuenta.comparaciones <= altura(modelo.raiz), contexto);
			}
			if (nombre === 'contarEntre') {
				const dentro = orden.filter(v => v >= args.desde && v <= args.hasta);
				assert.equal(numero(datos.quedan), dentro.length, contexto);
				assert.equal(clave, dentro.length ? 'entre.fin' : 'entre.nadie', contexto);
				assert.deepEqual(marcados(ultimo(sesion), 'solucion'), dentro, contexto);
				assert.ok(cuenta.comparaciones <= 2 * altura(modelo.raiz), contexto);
			}
		} });
	}
	assert.deepEqual([...vistos].sort(), ['elegir.es', 'entre.fin', 'entre.nadie', 'mediana.es', 'puesto.es', 'puesto.no']);
});

test('todos los puestos de un árbol van y vuelven', () => {
	const valores = [50, 25, 70, 12, 38, 60, 85, 6, 18, 31, 44, 78, 3, 99, 47];
	const sesion = sesionCon(insertar(...valores));
	[...valores].sort((a, b) => a - b).forEach((v, i) => {
		sesion.ejecutar('elegir', { puesto: i + 1 });
		assert.equal(ultimo(sesion).datos.nodo.texto, mostrar(v));
		sesion.ejecutar('puestoDe', { valor: v });
		assert.equal(ultimo(sesion).datos.puesto.texto, String(i + 1));
	});
	for (const puesto of [0, 16, 99]) {
		sesion.ejecutar('elegir', { puesto });
		assert.deepEqual(clavesDe(sesion), ['elegir.fuera']);
	}
});

test('en cada paso, lo apartado es exactamente lo que va antes y lo que va después', () => {
	for (let semilla = 1; semilla <= 20; semilla++) {
		alAzar(posiciones, 'avl', { semilla: semilla + 200, operaciones: 70, revisar(sesion, contexto, nombre, args) {
			const orden = sesion.modelo.valores();
			if (orden.length === 0 || !['elegir', 'puestoDe', 'contarEntre'].includes(nombre)) {
				return;
			}
			const delante = nombre === 'elegir' ? v => v < orden[args.puesto - 1] : v => v < (args.valor ?? args.desde);
			const detras = nombre === 'elegir' ? v => v > orden[args.puesto - 1] : v => v > (args.valor ?? args.hasta);
			sesion.traza.forEach(c => {
				assert.ok(marcados(c, 'visitado').every(delante), `${contexto}, ${c.clave}: se aparta por delante a quien no toca`);
				assert.ok(marcados(c, 'descartado').every(detras), `${contexto}, ${c.clave}: se aparta por detrás a quien no toca`);
				// Cada valor que aparece en la fila está en su puesto de verdad.
				[...c.figura.piezas.values()].filter(p => p.tipo === 'valor').forEach(p => {
					const casilla = [...c.figura.piezas.values()].find(q => q.tipo === 'casilla' && q.x === p.x && q.y === p.y);
					assert.equal(orden[Number(casilla.indice) - 1], numero(p), `${contexto}, ${c.clave}`);
				});
			});
		} });
	}
});

test('al ir a la derecha se descuenta; al ir a la izquierda, el puesto no cambia', () => {
	const sesion = sesionCon([...insertar(50, 25, 70, 12, 38, 60, 85, 6, 18, 31, 44, 78), ['elegir', { puesto: 11 }]]);
	assert.deepEqual(clavesDe(sesion), ['elegir.inicio', 'elegir.der', 'elegir.descuenta', 'elegir.der', 'elegir.descuenta', 'elegir.izq', 'elegir.es']);
	assert.deepEqual(sesion.traza.slice(1).map(c => numero(c.datos.resto ?? c.datos.k)), [11, 3, 3, 1, 1, 1]);
});

test('un giro rehace dos tamaños; dos giros, otros dos cada uno', () => {
	const arreglo = sesion => clavesDe(sesion).filter(c => /^(caso|giro)/.test(c));
	const simple = sesionCon(insertar(40, 20, 60, 10, 30, 5));
	assert.deepEqual(arreglo(simple), ['caso.recto', 'giro.medio', 'giro.sube', 'giro.baja']);
	const doble = sesionCon(insertar(40, 20, 60, 10, 30, 35));
	assert.deepEqual(arreglo(doble), ['caso.codo', 'giro', 'giro.sube', 'giro.baja', 'giro.medio', 'giro.sube', 'giro.baja']);
	assert.deepEqual(forma(doble.modelo.raiz), [30, [20, [10, null, null], null], [40, [35, null, null], [60, null, null]]]);
	revisarNodos(doble.modelo.raiz, null, 'dos giros');
});

test('con dos hijos se resta desde el nodo que se quita, no desde la copia', () => {
	const sesion = sesionCon([...insertar(50, 25, 70, 12, 38, 60, 85, 6, 18, 31, 44, 78), ['eliminar', { valor: 50 }]]);
	const resta = sesion.traza.find(c => c.clave === 'eliminar.resta.abajo');
	assert.equal(resta.datos.camino.texto, '38, 25 y 44');
	assert.deepEqual(marcados(resta, 'activo'), [25, 38, 44]);
	assert.equal(resta.respuesta, 1);
});

test('las preguntas con números señalan la respuesta buena y no repiten opciones', () => {
	const buena = { 'elegir.descuenta': 'resto', 'puesto.es': 'puesto', 'giro.baja': 'nota' };
	const vistas = new Set();
	for (let semilla = 1; semilla <= 20; semilla++) {
		alAzar(posiciones, 'avl', { semilla: semilla + 300, operaciones: 90, revisar(sesion, contexto) {
			sesion.traza.filter(c => buena[c.clave] && c.respuesta?.opciones).forEach(({ clave, datos, respuesta }) => {
				vistas.add(clave);
				assert.equal(respuesta.opciones[respuesta.correcta], datos[buena[clave]].texto, `${contexto}, ${clave}`);
				assert.equal(new Set(respuesta.opciones).size, respuesta.opciones.length, `${contexto}, ${clave}`);
			});
		} });
	}
	assert.equal(vistas.size, 3);
});

test('no se admiten repetidos y los casos vacíos lo dicen', () => {
	const sesion = sesionCon(insertar(7, 7));
	assert.deepEqual(clavesDe(sesion), ['insertar.repetido']);
	assert.equal(sesion.modelo.tamano, 1);
	sesion.ejecutar('eliminar', { valor: 7 });
	assert.equal(ultimo(sesion).clave, 'eliminar.vacio');
	for (const [nombre, args] of [['elegir', { puesto: 1 }], ['mediana', {}], ['puestoDe', { valor: 7 }], ['contarEntre', { desde: 1, hasta: 9 }], ['eliminar', { valor: 7 }]]) {
		sesion.ejecutar(nombre, args);
		assert.deepEqual(clavesDe(sesion), ['vacio'], nombre);
	}
});
