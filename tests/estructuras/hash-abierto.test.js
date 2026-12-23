import test from 'node:test';
import assert from 'node:assert/strict';
import abierto from '../../sitio/app/estructuras/hash/hash-abierto/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 24;

// ---- Referencia: una tabla escrita sin atajos -----------------------------------
//
// Cada casilla es '' (nunca usada), 'x' (borrada) o la clave. El camino de una clave
// se calcula entero y con intentos de sobra, sin saber cuándo empieza a repetirse.

const CAMINO = {
	lineal: (k, t, m) => (k + t) % m,
	cuadratica: (k, t, m) => (k + t * t) % m,
	doble: (k, t, m) => (k + t * (1 + k % (m - 1))) % m
};

class Referencia {
	constructor(variante, { casillas, borrado }) {
		this.variante = variante;
		this.borrado = borrado;
		this.tabla = Array(casillas).fill('');
	}

	camino(k) {
		const m = this.tabla.length;
		return Array.from({ length: 3 * m }, (_, t) => CAMINO[this.variante](k, t, m));
	}

	/** Casilla de la clave siguiendo su camino, o -1. */
	donde(k) {
		for (const i of this.camino(k)) {
			if (this.tabla[i] === k) { return i; }
			if (this.tabla[i] === '') { return -1; }
		}
		return -1;
	}

	insertar(k) {
		if (this.donde(k) >= 0) {
			return;
		}
		const i = this.camino(k).find(p => typeof this.tabla[p] === 'string');
		if (i !== undefined) {
			this.tabla[i] = k;
		}
	}

	eliminar(k) {
		const i = this.donde(k);
		if (i < 0) {
			return;
		}
		if (this.borrado !== 'atras') {
			this.tabla[i] = 'x';
			return;
		}
		// Otra forma de borrar sin marcas: sacar el resto del racimo y volver a meterlo.
		const m = this.tabla.length;
		this.tabla[i] = '';
		const resto = [];
		for (let j = (i + 1) % m; this.tabla[j] !== '' && j !== i; j = (j + 1) % m) {
			resto.push(this.tabla[j]);
			this.tabla[j] = '';
		}
		resto.forEach(r => this.insertar(r));
	}

	limpiar() {
		const claves = this.tabla.filter(c => typeof c === 'number');
		if (this.tabla.includes('x')) {
			this.tabla.fill('');
			claves.forEach(k => this.insertar(k));
		}
	}
}

const comoReferencia = modelo => modelo.casillas.map(c => (c === null ? '' : c.lapida ? 'x' : c.v));
const claves = modelo => modelo.casillas.filter(c => c && !c.lapida).map(c => c.v);

for (const variante of Object.keys(abierto.variantes)) {
	test(`${variante}: la tabla queda igual, casilla a casilla, que la de referencia`, () => {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			let referencia = null;
			const visto = { encontradas: 0, perdidas: 0 };
			alAzar(abierto, variante, { semilla, operaciones: 60, revisar(sesion, contexto, nombre, args) {
				referencia ??= new Referencia(variante, sesion.parametros);
				const ultimo = sesion.traza.at(-1).clave;
				if (nombre === 'buscar') {
					const esta = referencia.donde(args.clave) >= 0;
					assert.equal(['buscar.si', 'buscar.primera'].includes(ultimo), esta, contexto);
					visto[esta ? 'encontradas' : 'perdidas']++;
				}
				if (nombre === 'insertar') { referencia.insertar(args.clave); }
				const llena = !referencia.tabla.includes('');
				if (nombre === 'eliminar') { referencia.eliminar(args.clave); }
				if (nombre === 'cargar') { args.claves.forEach(k => referencia.insertar(k)); }
				if (nombre === 'limpiar') { referencia.limpiar(); }
				if (nombre === 'vaciar') { referencia.tabla.fill(''); }
				const tabla = comoReferencia(sesion.modelo);
				if (llena && nombre === 'eliminar' && sesion.parametros.borrado === 'atras') {
					// Sin una casilla vacía el racimo no tiene principio y hay más de una
					// solución buena: basta con que estén todas y se encuentren.
					const ordenadas = t => t.filter(c => c !== '').sort((a, b) => a - b);
					assert.deepEqual(ordenadas(tabla), ordenadas(referencia.tabla), contexto);
					referencia.tabla = tabla;
					ordenadas(tabla).forEach(k => assert.ok(referencia.donde(k) >= 0, `${contexto}: ${k} se pierde`));
				}
				assert.deepEqual(tabla, referencia.tabla, contexto);
			} });
			assert.ok(visto.encontradas + visto.perdidas > 0);
		}
	});
}

// ---- Los casos especiales --------------------------------------------------------

function hacer(variante, parametros, acciones) {
	const sesion = new Sesion(abierto, { variante, parametros });
	const traza = [];
	for (const [nombre, dato] of acciones) {
		sesion.ejecutar(nombre, Array.isArray(dato) ? { claves: dato } : { clave: dato });
		traza.push(...sesion.traza);
	}
	return { sesion, traza, vistos: traza.map(c => c.clave), tabla: comoReferencia(sesion.modelo) };
}

test('el racimo del libro: 22, 33, 44, 12 y 23 cuestan 1, 2, 3, 3 y 4 intentos', () => {
	const { sesion, tabla } = hacer('lineal', {}, [22, 33, 44, 12, 23].map(k => ['insertar', k]));
	assert.deepEqual(sesion.historial.map((_, i) => sesion.trazaDe(i).at(-1).cuenta.sondeos), [1, 2, 3, 3, 4]);
	assert.deepEqual(tabla.slice(0, 5), [22, 33, 44, 12, 23]);
	const racimo = sesion.traza.find(c => c.clave === 'lineal.racimo');
	assert.equal(racimo.datos.largo.texto, '5');
});

test('una lápida se aprovecha solo después de comprobar que la clave no está', () => {
	const base = [['insertar', 22], ['insertar', 33], ['insertar', 44], ['eliminar', 33]];
	const repetida = hacer('lineal', {}, [...base, ['insertar', 44]]);
	assert.equal(repetida.vistos.at(-1), 'insertar.repetida');
	assert.deepEqual(repetida.tabla.slice(0, 4), [22, 'x', 44, '']);
	const nueva = hacer('lineal', {}, [...base, ['insertar', 55]]);
	assert.equal(nueva.vistos.at(-1), 'insertar.reutiliza');
	assert.deepEqual(nueva.tabla.slice(0, 4), [22, 55, 44, '']);
});

test('al eliminar se enseña una clave que de verdad se perdería', () => {
	for (const variante of ['lineal', 'cuadratica', 'doble']) {
		for (let semilla = 1; semilla <= 15; semilla++) {
			alAzar(abierto, variante, { semilla, parametros: { casillas: 11, borrado: 'lapida' }, revisar(sesion, contexto, nombre) {
				const hueco = nombre === 'eliminar' && sesion.traza.find(c => c.clave === 'eliminar.hueco');
				if (!hueco) {
					return;
				}
				const referencia = new Referencia(variante, sesion.parametros);
				referencia.tabla = comoReferencia(sesion.modelo);
				const otra = Number(hueco.datos.otra.texto);
				assert.ok(referencia.donde(otra) >= 0, contexto);
				referencia.tabla[Number(hueco.datos.i.texto)] = '';
				assert.equal(referencia.donde(otra), -1, contexto);
			} });
		}
	}
});

test('sin lápidas: el ejemplo de los tres casos y un racimo que da la vuelta', () => {
	const { tabla } = hacer('lineal', { borrado: 'atras' }, [['insertar', 22], ['insertar', 33], ['insertar', 13], ['insertar', 44], ['eliminar', 22]]);
	assert.deepEqual(tabla.slice(0, 4), [33, 44, 13, '']);
	const vuelta = hacer('lineal', { borrado: 'atras' }, [['insertar', 20], ['insertar', 31], ['insertar', 42], ['insertar', 11], ['eliminar', 20]]);
	// 31 y 42 son de la 9 y retroceden; 11 es de la 0 y también, porque se había corrido.
	assert.deepEqual(vuelta.tabla, [11, '', '', '', '', '', '', '', '', 31, 42]);
});

test('la tabla sin lápidas nunca tiene ninguna, ni llena', () => {
	for (let semilla = 1; semilla <= 15; semilla++) {
		alAzar(abierto, 'lineal', { semilla, parametros: { casillas: 7, borrado: 'atras' }, revisar(sesion, contexto) {
			assert.ok(!sesion.modelo.casillas.some(c => c?.lapida), contexto);
		} });
	}
});

test('cuadrático: con media tabla libre siempre hay sitio, y el ejemplo de 7 casillas falla con 3 libres', () => {
	for (const casillas of [7, 11, 13]) {
		for (let base = 0; base < casillas; base++) {
			// El peor caso: todas con la misma casilla natural.
			const iguales = Array.from({ length: Math.ceil(casillas / 2) }, (_, i) => base + i * casillas);
			const { sesion } = hacer('cuadratica', { casillas }, iguales.map(k => ['insertar', k]));
			assert.equal(claves(sesion.modelo).length, iguales.length);
		}
	}
	const { traza, vistos } = hacer('cuadratica', { casillas: 7 }, [0, 7, 14, 21, 28].map(k => ['insertar', k]));
	assert.equal(vistos.at(-1), 'cuadratica.sinSitio');
	assert.equal(traza.at(-1).datos.libres.texto, '3');
});

test('doble: con un número primo el camino pasa por todas; con 10 y salto 5, por dos', () => {
	for (const casillas of [7, 11, 13]) {
		const llenar = Array.from({ length: casillas }, (_, i) => ['insertar', 3 + i * casillas]);
		const { sesion } = hacer('doble', { casillas }, llenar);
		assert.equal(claves(sesion.modelo).length, casillas);
	}
	const { traza, vistos } = hacer('doble', { casillas: 10 }, [14, 29, 94].map(k => ['insertar', k]));
	assert.equal(vistos.at(-1), 'doble.sinSitio');
	assert.equal(traza.at(-1).cuenta.sondeos, 2);
});

test('al insertar varias, una lápida aprovechada no se cuenta como casilla ocupada', () => {
	for (const variante of ['lineal', 'cuadratica', 'doble']) {
		const { traza, tabla } = hacer(variante, {}, [['insertar', 1], ['eliminar', 1], ['cargar', [23]]]);
		const paso = traza.find(c => c.clave.startsWith('cargar.') && c.clave !== 'cargar.inicio');
		assert.equal(paso.clave, 'cargar.lapida');
		assert.equal(paso.datos.i.texto, '1');
		assert.equal(tabla[1], 23);
	}
});

test('cuadrático: el aviso de media tabla cuenta claves, no lápidas', () => {
	const cinco = [0, 1, 2, 3, 4].map(k => ['insertar', k]);
	const conLapidas = hacer('cuadratica', {}, [...cinco, ['eliminar', 0], ['eliminar', 1], ['insertar', 5]]);
	assert.ok(!conLapidas.vistos.includes('carga.mitad'));
	const llena = hacer('cuadratica', {}, [...cinco, ['insertar', 5]]);
	assert.equal(llena.vistos.at(-1), 'carga.mitad');
	assert.equal(llena.traza.at(-1).datos.usadas.texto, '6');
});

test('el mismo lote cuesta cada vez menos intentos', () => {
	const lote = [22, 33, 12, 44, 1, 23, 55];
	const intentos = ['lineal', 'cuadratica', 'doble'].map(v => Number(hacer(v, {}, [['cargar', lote]]).traza.at(-1).datos.intentos.texto));
	assert.deepEqual(intentos, [25, 19, 13]);
});

test('la pregunta sobre la siguiente casilla acierta con la que se mira después', () => {
	let preguntas = 0;
	for (const variante of Object.keys(abierto.variantes)) {
		for (let semilla = 1; semilla <= 15; semilla++) {
			alAzar(abierto, variante, { semilla, revisar(sesion, contexto) {
				for (const { respuesta, datos } of sesion.traza) {
					if (respuesta?.opciones) {
						preguntas++;
						assert.equal(respuesta.opciones[respuesta.correcta], `En la ${datos.i.texto}`, contexto);
						assert.equal(new Set(respuesta.opciones).size, respuesta.opciones.length, contexto);
					}
				}
			} });
		}
	}
	assert.ok(preguntas > 200);
});
