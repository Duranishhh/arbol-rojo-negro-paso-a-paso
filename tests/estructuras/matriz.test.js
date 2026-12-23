import test from 'node:test';
import assert from 'node:assert/strict';
import matriz from '../../sitio/app/estructuras/arreglos/matriz/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

// La referencia es una tabla de verdad, fila a fila. La memoria tiene que ser
// siempre esa tabla puesta en una sola fila, en el orden de la variante.

const SEMILLAS = 20;

const PONER_EN_FILA = {
	filas: tabla => tabla.flat(),
	columnas: tabla => tabla[0].flatMap((_, c) => tabla.map(fila => fila[c]))
};

const tablaDe = m => Array.from({ length: m.filas }, (_, f) => Array.from({ length: m.columnas }, (__, c) => m.en(f, c)?.v ?? 0));
const alEmpezar = sesion => new Sesion(matriz, { variante: sesion.idVariante, parametros: sesion.parametros }).modelo;
const claveFinal = sesion => sesion.traza.at(-1).clave;
const datosFinales = sesion => sesion.traza.at(-1).datos;

for (const variante of ['filas', 'columnas']) {
	test(`por ${variante}: la memoria es la tabla puesta en fila`, () => {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			let tabla = null;
			alAzar(matriz, variante, { semilla, revisar(sesion, contexto, nombre, args) {
				tabla ??= tablaDe(alEmpezar(sesion));
				const existe = args.fila < tabla.length && args.columna < tabla[0].length;
				if (nombre === 'escribir' && existe) {
					tabla[args.fila][args.columna] = args.valor;
				}
				if (nombre === 'trasponer' && tabla.length === tabla[0].length) {
					tabla = tabla.map((fila, f) => fila.map((_, c) => tabla[c][f]));
				}
				if (nombre === 'leer') {
					assert.equal(claveFinal(sesion) === 'leer', existe, contexto);
					assert.ok(!existe || datosFinales(sesion).valor.texto === String(tabla[args.fila][args.columna]).replace('-', '−'), contexto);
				}
				assert.deepEqual(tablaDe(sesion.modelo), tabla, contexto);
				assert.deepEqual(sesion.modelo.memoria.map(d => d.v), PONER_EN_FILA[variante](tabla), contexto);
			} });
		}
	});

	test(`por ${variante}: localizar es la vuelta de la cuenta, y recorrer pasa una vez por cada casilla`, () => {
		for (let filas = 2; filas <= 4; filas++) {
			for (let columnas = 2; columnas <= 4; columnas++) {
				const sesion = new Sesion(matriz, { variante, parametros: { filas, columnas } });
				const { modelo } = sesion;
				for (let f = 0; f < filas; f++) {
					for (let c = 0; c < columnas; c++) {
						sesion.ejecutar('localizar', { posicion: modelo.posicion(f, c) });
						const { delante, dentro } = datosFinales(sesion);
						assert.deepEqual([delante.texto, dentro.texto].map(Number), variante === 'filas' ? [f, c] : [c, f]);
					}
				}
				for (const orden of ['filas', 'columnas']) {
					const visitas = modelo.lineas(orden).flat();
					assert.deepEqual(visitas.map(p => modelo.memoria[p].v), PONER_EN_FILA[orden](tablaDe(modelo)));
					sesion.ejecutar('recorrer', { orden });
					const visitados = sesion.traza.at(-1).figura;
					assert.ok(modelo.memoria.every(d => visitados.piezas.get(d.id).estado === 'visitado'), 'al final no queda ninguna sin visitar');
					const { accesos, saltos = 0 } = sesion.traza.at(-1).cuenta;
					assert.equal(accesos, filas * columnas);
					// A favor del orden guardado, ni un salto; a contrapelo, uno por casilla.
					assert.equal(saltos, orden === variante ? 0 : filas * columnas - 1);
				}
			}
		}
	});
}

test('pasarse de columna cae en otra fila, y pasarse de la última se sale de la memoria', () => {
	const sesion = new Sesion(matriz, { variante: 'filas' });
	sesion.ejecutar('leer', { fila: 1, columna: 4 });
	assert.equal(claveFinal(sesion), 'fuera.deOtra');
	assert.equal(datosFinales(sesion).otra.texto, String(sesion.modelo.en(2, 0).v));
	assert.deepEqual([datosFinales(sesion).suFila.texto, datosFinales(sesion).suColumna.texto], ['2', '0']);
	sesion.ejecutar('leer', { fila: 3, columna: 0 });
	assert.equal(claveFinal(sesion), 'fuera.memoria');
	const antes = sesion.modelo.describir();
	sesion.ejecutar('escribir', { valor: 1, fila: 2, columna: 4 });
	assert.equal(sesion.modelo.describir(), antes, 'escribir fuera no cambia nada');
});

test('mientras se calcula, la memoria no señala dónde está la casilla', () => {
	const senaladas = cuadro => [...cuadro.figura.piezas.values()].filter(p => p.estado && p.estado !== 'descartado').map(p => p.clave);
	for (const [variante, operacion, args, casilla, posicion] of [
		['filas', 'leer', { fila: 1, columna: 2 }, 'm[1,2]', 6], ['columnas', 'leer', { fila: 1, columna: 2 }, 'm[1,2]', 7], ['triangular', 'leer', { fila: 3, columna: 2 }, 'm[3,2]', 8]
	]) {
		const sesion = new Sesion(matriz, { variante });
		const { id } = sesion.modelo.memoria[posicion];
		sesion.ejecutar(operacion, args);
		for (const cuadro of sesion.traza) {
			const sabido = ['cuenta.suma', 'leer'].includes(cuadro.clave);
			assert.equal(senaladas(cuadro).includes(id), sabido, `${variante}, ${cuadro.clave}`);
			assert.ok(senaladas(cuadro).includes(sabido ? `matriz/${id}` : `matriz/${casilla}`), `${variante}, ${cuadro.clave}`);
		}
	}
	const sesion = new Sesion(matriz, { variante: 'filas' });
	sesion.ejecutar('localizar', { posicion: 7 });
	assert.deepEqual(senaladas(sesion.traza[0]), ['a[7]'], 'al revés, lo que no se señala es la tabla');
});

test('las opciones para predecir el salto son distintas e incluyen la buena', () => {
	for (const variante of ['filas', 'columnas', 'triangular']) {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			alAzar(matriz, variante, { semilla, revisar(sesion, contexto) {
				for (const cuadro of sesion.traza.filter(c => ['cuenta.salto', 'triangular.salto'].includes(c.clave))) {
					const { correcta, opciones } = cuadro.respuesta;
					assert.equal(new Set(opciones).size, opciones.length, contexto);
					assert.ok(opciones.length >= 2, contexto);
					assert.equal(opciones[correcta], cuadro.datos.salto.texto, contexto);
				}
			} });
		}
	}
});

test('trasponer dos veces deja la matriz como estaba', () => {
	for (const lado of [2, 3, 4]) {
		const sesion = new Sesion(matriz, { variante: 'filas', parametros: { filas: lado, columnas: lado } });
		const antes = tablaDe(sesion.modelo);
		sesion.ejecutar('trasponer');
		assert.notDeepEqual(tablaDe(sesion.modelo), antes);
		assert.equal(sesion.traza.at(-1).cuenta.intercambios, lado * (lado - 1) / 2);
		sesion.ejecutar('trasponer');
		assert.deepEqual(tablaDe(sesion.modelo), antes);
	}
});

test('la triangular guarda solo de la diagonal hacia abajo', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		let tabla = null;
		alAzar(matriz, 'triangular', { semilla, revisar(sesion, contexto, nombre, { valor, fila, columna }) {
			const m = sesion.modelo;
			tabla ??= tablaDe(alEmpezar(sesion));
			const guardada = columna <= fila;
			if (nombre === 'escribir' && guardada) {
				tabla[fila][columna] = valor;
			}
			if (nombre === 'leer') {
				assert.equal(claveFinal(sesion), guardada ? 'leer' : 'triangular.cero', contexto);
				assert.equal(sesion.traza.at(-1).cuenta.accesos || 0, guardada ? 1 : 0, contexto);
			}
			assert.deepEqual(tablaDe(m), tabla, contexto);
			assert.deepEqual(m.memoria.map(d => d.v), tabla.flatMap((f, i) => f.slice(0, i + 1)), contexto);
			assert.ok(tabla.every((f, i) => f.slice(i + 1).every(v => v === 0)), contexto);
		} });
	}
});

test('en el arreglo de arreglos, cambiar dos filas no mueve ningún valor', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		let filas = null;
		alAzar(matriz, 'escalonada', { semilla, revisar(sesion, contexto, nombre, args) {
			const m = sesion.modelo;
			const actuales = m.principal.map((_, f) => m.trozo(f).casillas.map(d => d.v));
			filas ??= alEmpezar(sesion).trozos.map(t => t.casillas.map(d => d.v));
			const memoria = JSON.stringify(m.trozos);
			if (nombre === 'escribir' && args.columna < filas[args.fila].length) {
				filas[args.fila][args.columna] = args.valor;
			}
			if (nombre === 'intercambiar') {
				[filas[args.una], filas[args.otra]] = [filas[args.otra], filas[args.una]];
				assert.equal(JSON.stringify(sesion.entrada.antes.trozos), memoria, contexto);
				assert.equal(sesion.traza.at(-1).cuenta.enlaces || 0, args.una === args.otra ? 0 : 2, contexto);
			}
			if (nombre === 'leer') {
				const v = filas[args.fila][args.columna];
				const falta = filas.some(f => args.columna < f.length) ? 'escalonada.corta' : 'escalonada.ninguna';
				assert.equal(claveFinal(sesion), v === undefined ? falta : 'escalonada.lee', contexto);
				assert.ok(v === undefined || datosFinales(sesion).valor.texto === String(v).replace('-', '−'), contexto);
			}
			assert.deepEqual(actuales, filas, contexto);
		} });
	}
});
