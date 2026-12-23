import test from 'node:test';
import assert from 'node:assert/strict';
import dispersa from '../../sitio/app/estructuras/arreglos/matriz-dispersa/index.js';
import { MAXIMO } from '../../sitio/app/estructuras/arreglos/matriz-dispersa/modelo.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';
import { enumerar } from '../../sitio/app/nucleo/textos.js';

// La referencia es una tabla normal, con todos sus ceros. De ella se deduce, a
// fuerza bruta, qué tiene que haber en la memoria de cada variante.

const SEMILLAS = 20;
const VARIANTES = ['coordenadas', 'filas', 'enlazada'];

const tablaDe = m => m.matriz.map(fila => fila.map(d => d?.v ?? 0));
const noCeros = tabla => tabla.flatMap((fila, f) => fila.flatMap((v, c) => (v ? [[f, c, v]] : [])));
const trasponer = tabla => tabla[0].map((_, c) => tabla.map(fila => fila[c]));
const escrito = valores => enumerar(valores);

const MEMORIA = {
	coordenadas(m, tabla) {
		assert.deepEqual(m.entradas.map(e => [e.f.v, e.c.v, e.dato.v]), noCeros(tabla));
	},
	filas(m, tabla) {
		assert.deepEqual(m.entradas.map(e => [e.c.v, e.dato.v]), noCeros(tabla).map(([, c, v]) => [c, v]));
		const cuentas = tabla.map(fila => fila.filter(Boolean).length);
		assert.deepEqual(m.inicio.map(d => d.v), [0, ...cuentas.map((_, f) => cuentas.slice(0, f + 1).reduce((s, x) => s + x, 0))]);
	},
	enlazada(m, tabla) {
		tabla.forEach((_, f) => assert.deepEqual(m.lista({ nombre: 'fila', sig: 'der' }, f).map(n => [n.fila, n.columna, n.v]), noCeros(tabla).filter(t => t[0] === f)));
		tabla[0].forEach((_, c) => assert.deepEqual(m.lista({ nombre: 'columna', sig: 'aba' }, c).map(n => [n.fila, n.columna, n.v]), noCeros(tabla).filter(t => t[1] === c)));
	}
};

function hacer(variante, acciones, parametros = {}) {
	const sesion = new Sesion(dispersa, { variante, parametros });
	acciones.forEach(([nombre, args]) => sesion.ejecutar(nombre, args || {}));
	return { m: sesion.modelo, traza: sesion.traza, claves: sesion.traza.map(c => c.clave), cuenta: sesion.traza.at(-1).cuenta };
}

const escribir = (valor, fila, columna) => ['escribir', { valor, fila, columna }];

/** Lo que la operación cuenta en su último paso. */
function comprobarRespuesta(traza, tabla, nombre, args) {
	const { clave, datos } = traza.at(-1);
	if (nombre === 'leer') {
		const esperado = tabla[args.fila][args.columna];
		assert.equal(clave, esperado ? 'busca.esta' : 'leer.cero');
		assert.ok(!esperado || datos.valor.texto === escrito([esperado]));
	}
	if (nombre === 'recorrerFila' || nombre === 'recorrerColumna') {
		const linea = nombre === 'recorrerFila' ? tabla[args.fila] : tabla.map(fila => fila[args.columna]);
		assert.equal(datos.valores?.texto ?? '', escrito(linea.filter(Boolean)));
	}
}

for (const variante of VARIANTES) {
	test(`${variante}: lo guardado es siempre la tabla sin sus ceros`, () => {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			let tabla = null;
			alAzar(dispersa, variante, { semilla, operaciones: 60, revisar({ modelo: m, traza, parametros }, contexto, nombre, args) {
				tabla ??= tablaDe(new Sesion(dispersa, { variante, parametros }).modelo);
				if (nombre === 'escribir' && (tabla[args.fila][args.columna] || noCeros(tabla).length < MAXIMO)) {
					tabla[args.fila][args.columna] = args.valor;
				}
				if (nombre === 'trasponer') {
					tabla = trasponer(tabla);
				}
				if (nombre === 'cargar') {
					tabla = tablaDe(m);
				}
				try {
					assert.deepEqual(tablaDe(m), tabla);
					MEMORIA[variante](m, tabla);
					comprobarRespuesta(traza, tabla, nombre, args);
				}
				catch (error) {
					error.message = `${contexto}: ${error.message}`;
					throw error;
				}
			} });
		}
	});

	test(`${variante}: leer acierta en todas las casillas de todas las matrices, de cualquier tamaño`, () => {
		for (let filas = 3; filas <= 5; filas++) {
			for (let columnas = 4; columnas <= 6; columnas++) {
				for (const cual of ['ejemplo', 'filaVacia', 'diagonal', 'tablero', 'ceros']) {
					const sesion = new Sesion(dispersa, { variante, parametros: { filas, columnas } });
					sesion.ejecutar('cargar', { cual });
					const tabla = tablaDe(sesion.modelo);
					MEMORIA[variante](sesion.modelo, tabla);
					tabla.forEach((datos, fila) => datos.forEach((_, columna) => {
						sesion.ejecutar('leer', { fila, columna });
						comprobarRespuesta(sesion.traza, tabla, 'leer', { fila, columna });
					}));
				}
			}
		}
	});
}

test('filas comprimidas: el ejemplo de los libros, escrito en desorden', () => {
	const valores = [[2, 3, 60], [0, 0, 10], [3, 5, 80], [1, 3, 40], [2, 2, 50], [0, 1, 20], [2, 4, 70], [1, 1, 30]];
	const { m } = hacer('filas', [['cargar', { cual: 'ceros' }], ...valores.map(([f, c, v]) => escribir(v, f, c))]);
	assert.deepEqual(m.entradas.map(e => e.dato.v), [10, 20, 30, 40, 50, 60, 70, 80]);
	assert.deepEqual(m.entradas.map(e => e.c.v), [0, 1, 1, 3, 2, 3, 4, 5]);
	assert.deepEqual(m.inicio.map(d => d.v), [0, 2, 4, 7, 8]);
});

test('filas comprimidas: entre meter el valor y corregir los inicios, la matriz se lee mal', () => {
	const { traza } = hacer('filas', [escribir(35, 1, 5)]);
	assert.ok(traza.find(c => c.clave === 'csr.entra').reglas.some(r => !r.cumple));
	assert.ok(traza.at(-1).reglas.every(r => r.cumple));
	assert.equal(traza.at(-1).cuenta.cambios, 3, 'los inicios de las filas 2 y 3, y el final');
});

test('coordenadas: trasponer dos veces deja todo como estaba', () => {
	const { m: una } = hacer('coordenadas', [['trasponer']]);
	const { m: dos } = hacer('coordenadas', [['trasponer'], ['trasponer']]);
	const original = tablaDe(hacer('coordenadas', [['leer', { fila: 0, columna: 0 }]]).m);
	assert.deepEqual(tablaDe(una), trasponer(original));
	assert.deepEqual(tablaDe(dos), original);
});

test('para llegar a una fila, las tripletas pasan por las anteriores y las filas comprimidas no', () => {
	const ultima = ['leer', { fila: 3, columna: 4 }];
	assert.equal(hacer('coordenadas', [ultima]).cuenta.comparaciones, 7);
	assert.equal(hacer('filas', [ultima]).cuenta.comparaciones, 1);
});

test('listas cruzadas: escribir entre cuatro vecinos son cuatro enlaces y quitarlo, dos', () => {
	assert.equal(hacer('enlazada', [escribir(35, 2, 4)]).cuenta.enlaces, 4);
	assert.equal(hacer('enlazada', [escribir(35, 2, 4), escribir(0, 2, 4)]).cuenta.enlaces, 2);
});

test('ninguna variante guarda un cero, ni admite más valores de la cuenta', () => {
	for (const variante of VARIANTES) {
		assert.equal(hacer(variante, [escribir(0, 1, 1)]).claves.at(-1), 'escribir.nada');
		const { claves, m } = hacer(variante, [['cargar', { cual: 'tablero' }], escribir(9, 0, 1)], { filas: 5, columnas: 6 });
		assert.equal(claves.at(-1), 'lleno');
		assert.equal(m.total, MAXIMO);
	}
});

test('recorrer una columna: las tripletas pasan por todas; las filas comprimidas dejan cada fila al pasarse', () => {
	const columna = ['recorrerColumna', { columna: 1 }];
	assert.equal(hacer('coordenadas', [columna]).cuenta.comparaciones, 7);
	// Fila 0: el 12. Fila 1: el 25. Fila 2: el 9 y el 31. Fila 3: el 18.
	assert.equal(hacer('filas', [columna]).cuenta.comparaciones, 5);
});

test('no se pregunta si seguir cuando en la fila no queda nada más', () => {
	for (const variante of VARIANTES) {
		const { traza } = hacer(variante, [['leer', { fila: 1, columna: 5 }]]);
		const paso = traza.find(c => c.clave === 'busca.antes');
		assert.ok(paso);
		assert.equal(paso.respuesta ?? null, null);
	}
});

test('escribir el mismo valor no cambia nada', () => {
	for (const variante of VARIANTES) {
		assert.equal(hacer(variante, [escribir(31, 2, 2)]).claves.at(-1), 'escribir.igual');
	}
});
