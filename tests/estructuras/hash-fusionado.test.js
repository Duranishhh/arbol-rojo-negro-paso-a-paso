import test from 'node:test';
import assert from 'node:assert/strict';
import fusionado from '../../sitio/app/estructuras/hash/hash-fusionado/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 24;
const VARIANTES = Object.keys(fusionado.variantes);

// ---- Referencia: dos arreglos sueltos y ningún puntero de libre -------------------

class Referencia {
	constructor({ casillas, sotano = 0 }) {
		this.m = casillas;
		this.claves = Array(casillas + sotano).fill(null);
		this.sig = Array(casillas + sotano).fill(null);
	}

	/** Casillas que se miran al buscar una clave. La última es la suya, si está. */
	camino(k) {
		const vistas = [];
		for (let i = k % this.m; i !== null && this.claves[i] !== null; i = this.sig[i]) {
			vistas.push(i);
			if (this.claves[i] === k) { break; }
			assert.ok(vistas.length <= this.claves.length, 'la cadena da vueltas');
		}
		return vistas;
	}

	esta(k) {
		const fin = this.camino(k).at(-1);
		return fin !== undefined && this.claves[fin] === k;
	}

	insertar(k) {
		const vistas = this.camino(k);
		if (vistas.length === 0) {
			this.claves[k % this.m] = k;
			return;
		}
		const libre = this.claves.lastIndexOf(null);
		if (this.claves[vistas.at(-1)] === k || libre < 0) {
			return;
		}
		this.claves[libre] = k;
		this.sig[vistas.at(-1)] = libre;
	}

	/** Devuelve las claves que iban detrás, que son las que pueden moverse. */
	eliminar(k) {
		if (!this.esta(k)) {
			return [];
		}
		const detras = [];
		let i = this.camino(k).at(-1);
		const previa = this.sig.indexOf(i);
		if (previa >= 0) { this.sig[previa] = null; }
		while (i !== null) {
			detras.push(this.claves[i]);
			const siguiente = this.sig[i];
			this.claves[i] = this.sig[i] = null;
			i = siguiente;
		}
		detras.shift();
		detras.forEach(otra => this.insertar(otra));
		return detras;
	}
}

const claves = modelo => modelo.casillas.map(c => (c.clave ? c.clave.v : null));
const enlaces = modelo => modelo.casillas.map(c => c.sig);
const comparar = (modelo, referencia, contexto) => {
	assert.deepEqual(claves(modelo), referencia.claves, contexto);
	assert.deepEqual(enlaces(modelo), referencia.sig, contexto);
};

for (const variante of VARIANTES) {
	test(`${variante}: claves y enlaces iguales, casilla a casilla, que en la referencia`, () => {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			let referencia = null;
			alAzar(fusionado, variante, { semilla, operaciones: 70, revisar(sesion, contexto, nombre, args) {
				referencia ??= new Referencia(sesion.parametros);
				const ultimo = sesion.traza.at(-1);
				if (nombre === 'buscar') {
					const esta = referencia.esta(args.clave);
					assert.equal(ultimo.clave === 'buscar.si', esta, contexto);
					assert.equal(ultimo.cuenta.sondeos, Math.max(1, referencia.camino(args.clave).length), contexto);
				}
				if (nombre === 'insertar') { referencia.insertar(args.clave); }
				if (nombre === 'cargar') { args.claves.forEach(k => referencia.insertar(k)); }
				if (nombre === 'eliminar') { referencia.eliminar(args.clave); }
				if (nombre === 'vaciar') { referencia = new Referencia(sesion.parametros); }
				comparar(sesion.modelo, referencia, contexto);
				referencia.claves.filter(k => k !== null).forEach(k => assert.ok(referencia.esta(k), `${contexto}: ${k} se pierde`));
			} });
		}
	});
}

test('eliminar solo mueve a las que iban detrás en la cadena', () => {
	let movidas = 0;
	for (const variante of VARIANTES) {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			let antes = [];
			alAzar(fusionado, variante, { semilla, operaciones: 60, revisar(sesion, contexto, nombre, { clave }) {
				const ahora = claves(sesion.modelo);
				if (nombre === 'eliminar' && antes.includes(clave)) {
					const salen = sesion.traza.find(c => c.clave === 'eliminar.salen');
					const detras = salen ? salen.datos.salen.texto.split(/, | [ye] /).map(Number) : [];
					antes.forEach((k, i) => {
						if (k !== null && k !== clave && !detras.includes(k)) {
							assert.equal(ahora[i], k, `${contexto}: ${k} no tenía que moverse`);
						}
					});
					movidas += detras.length;
				}
				antes = ahora;
			} });
		}
	}
	assert.ok(movidas > 50);
});

// ---- Los casos especiales --------------------------------------------------------

function hacer(variante, parametros, acciones) {
	const sesion = new Sesion(fusionado, { variante, parametros });
	const traza = [];
	for (const [nombre, dato] of acciones) {
		sesion.ejecutar(nombre, Array.isArray(dato) ? { claves: dato } : { clave: dato });
		traza.push(...sesion.traza);
	}
	return { sesion, traza, vistos: traza.map(c => c.clave), claves: claves(sesion.modelo), enlaces: enlaces(sesion.modelo) };
}
const insertar = (...lista) => lista.map(k => ['insertar', k]);

test('la fusión de los libros, con nueve casillas', () => {
	const { claves: quedan, enlaces: sig, vistos } = hacer('sinSotano', { casillas: 9 }, insertar(2, 0, 3, 9, 4, 8, 1));
	assert.deepEqual(quedan, [0, 1, 2, 3, 4, null, null, 8, 9]);
	assert.deepEqual(sig, [8, null, null, null, null, null, null, null, 7]);
	assert.equal(vistos.filter(c => c === 'fundida').length, 1);
});

test('solo se anuncia una fusión cuando de verdad se unen dos cadenas', () => {
	const anuncios = (...lista) => hacer('sinSotano', {}, insertar(...lista)).vistos.filter(c => ['fusion', 'fundida', 'choque.ajena'].includes(c));
	assert.deepEqual(anuncios(13, 23, 49), ['fusion', 'fundida']);
	assert.deepEqual(anuncios(13, 23, 49, 49), ['fusion', 'fundida', 'choque.ajena'], 'repetida');
	assert.deepEqual(anuncios(13, 23, 49, 59), ['fusion', 'fundida', 'choque.ajena'], 'ya estaban unidas');
	assert.deepEqual(anuncios(3, 13, 0, 1, 2, 4, 5, 6, 7, 8, 9), ['choque.ajena'], 'llena');
	for (const variante of VARIANTES) {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			alAzar(fusionado, variante, { semilla, revisar(sesion, contexto) {
				const vistos = sesion.traza.map(c => c.clave);
				assert.equal(vistos.includes('fusion'), vistos.includes('fundida'), contexto);
			} });
		}
	}
});

test('las mismas claves: sin sótano se funden dos cadenas y con él, no', () => {
	const lote = insertar(13, 41, 65, 23, 49);
	assert.ok(hacer('sinSotano', {}, lote).vistos.includes('fundida'));
	const con = hacer('conSotano', {}, lote);
	assert.ok(!con.vistos.includes('fusion'));
	assert.equal(con.claves[9], 49);
	assert.equal(con.claves[12], 23);
});

test('insertando, mientras quede sitio en el sótano ninguna cadena mezcla claves de dos casillas', () => {
	let comprobadas = 0;
	for (let semilla = 1; semilla <= 40; semilla++) {
		const parametros = { casillas: 7 + semilla % 5, sotano: 1 + semilla % 4 };
		const sesion = new Sesion(fusionado, { variante: 'conSotano', parametros });
		let azar = semilla * 7919;
		for (let k = 0; k < 16; k++) {
			azar = (azar * 48271) % 2147483647;
			sesion.ejecutar('insertar', { clave: azar % 300 });
			const lista = claves(sesion.modelo);
			const sig = enlaces(sesion.modelo);
			if (!lista.slice(parametros.casillas).includes(null)) {
				break;
			}
			sig.forEach((j, i) => {
				if (j !== null) {
					assert.equal(lista[i] % parametros.casillas, lista[j] % parametros.casillas, `semilla ${semilla}`);
					comprobadas++;
				}
			});
		}
	}
	assert.ok(comprobadas > 50);
});

test('la comparación con el sondeo lineal es la de verdad', () => {
	/** Intentos de una tabla de sondeo lineal escrita aparte. */
	const sondeo = (lista, total) => {
		const tabla = Array(total).fill(null);
		return lista.reduce((suma, k) => {
			let i = k % total;
			for (let n = 1; ; n++, i = (i + 1) % total) {
				if (tabla[i] === null) {
					tabla[i] = k;
					return suma + n;
				}
			}
		}, 0);
	};
	for (const variante of VARIANTES) {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			alAzar(fusionado, variante, { semilla, revisar(sesion, contexto, nombre) {
				if (nombre !== 'cargar') {
					return;
				}
				const referencia = new Referencia(sesion.parametros);
				[referencia.claves, referencia.sig] = [claves(sesion.modelo), enlaces(sesion.modelo)];
				const guardadas = referencia.claves.filter(k => k !== null);
				const { miradas, lineal } = sesion.traza.at(-1).datos;
				assert.equal(Number(miradas.texto), guardadas.reduce((s, k) => s + referencia.camino(k).length, 0), contexto);
				assert.equal(Number(lineal.texto), sondeo(guardadas, referencia.claves.length), contexto);
			} });
		}
	}
	const lote = [['cargar', [33, 32, 71, 40, 60, 84, 89, 19]]];
	const total = variante => { const { miradas, lineal } = hacer(variante, {}, lote).traza.at(-1).datos; return [miradas.texto, lineal.texto]; };
	assert.deepEqual(total('sinSotano'), ['12', '20']);
	assert.deepEqual(total('conSotano'), ['10', '21']);
});

test('el puntero libre vuelve al borrar, y la tabla se puede llenar otra vez del todo', () => {
	const llenar = Array.from({ length: 10 }, (_, i) => 3 + 10 * i);
	const { sesion, vistos } = hacer('sinSotano', {}, [...insertar(...llenar, 103), ['eliminar', 13], ...insertar(103)]);
	assert.ok(vistos.includes('libre.ninguna'));
	assert.ok(vistos.includes('eliminar.libre'));
	assert.deepEqual(claves(sesion.modelo).sort((a, b) => a - b), [...llenar.filter(k => k !== 13), 103].sort((a, b) => a - b));
});

test('las preguntas aciertan con lo que pasa después', () => {
	let preguntas = 0;
	for (const variante of VARIANTES) {
		for (let semilla = 1; semilla <= 15; semilla++) {
			alAzar(fusionado, variante, { semilla, revisar(sesion, contexto) {
				for (const { clave, respuesta, datos } of sesion.traza) {
					if (!respuesta?.opciones) {
						continue;
					}
					preguntas++;
					const elegida = respuesta.opciones[respuesta.correcta];
					assert.equal(elegida, clave.startsWith('calculo') ? `La ${datos.i.texto}` : `En la ${datos.j.texto}`, contexto);
					assert.equal(new Set(respuesta.opciones).size, respuesta.opciones.length, contexto);
				}
			} });
		}
	}
	assert.ok(preguntas > 200);
});
