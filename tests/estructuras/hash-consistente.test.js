// El anillo se compara con una referencia que no usa listas ordenadas ni tramos:
// desde la posición de la clave se avanza de uno en uno hasta pisar una marca.

import test from 'node:test';
import assert from 'node:assert/strict';
import anillo from '../../sitio/app/estructuras/hash/hash-consistente/index.js';
import { MAX_CLAVES, MAX_MARCAS, NOMBRES, posicionDeMarca } from '../../sitio/app/estructuras/hash/hash-consistente/modelo.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 24;

/** Dueño de una clave andando casilla a casilla. servidores: nombre → cuántas marcas. */
function duenoAndando(clave, servidores, virtual) {
	const enPosicion = new Map();
	for (const [nombre, cuantas] of servidores) {
		for (let i = 1; i <= cuantas; i++) {
			enPosicion.set(posicionDeMarca(nombre, virtual ? i : 0), nombre);
		}
	}
	let posicion = Number(String(clave * 37).slice(-2));
	while (!enPosicion.has(posicion)) {
		posicion = posicion === 99 ? 0 : posicion + 1;
	}
	return enPosicion.get(posicion);
}

/** Lo que tendría que pasar con las claves y los servidores, hecho aparte. */
function aplicar(estado, nombre, args, porServidor) {
	const { servidores, claves } = estado;
	const total = [...servidores.values()].reduce((a, b) => a + b, 0);
	const cuantas = porServidor * (args.peso === 'doble' ? 2 : 1);
	const hayServidores = servidores.size > 0;
	const guardar = clave => hayServidores && claves.size < MAX_CLAVES && claves.add(clave);
	switch (nombre) {
		case 'anadirClave': guardar(args.clave); break;
		case 'cargar': args.claves.forEach(guardar); break;
		case 'quitarClave': claves.delete(args.clave); break;
		case 'vaciar': claves.clear(); break;
		case 'anadirServidor':
			if (!servidores.has(args.servidor) && total + cuantas <= MAX_MARCAS) {
				servidores.set(args.servidor, cuantas);
			}
			break;
		case 'quitarServidor':
			if (servidores.size > 1 || claves.size === 0) {
				servidores.delete(args.servidor);
			}
	}
}

const repartoDe = modelo => new Map(modelo.claves.map(c => [c.v, c.servidor]));
const ordenar = mapa => [...mapa].sort(([a], [b]) => a - b);

for (const variante of ['simple', 'virtuales']) {
	test(`${variante}: cada clave está donde se llega andando por el anillo`, () => {
		const vistos = new Set();
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			let estado = null;
			let antes = new Map();
			alAzar(anillo, variante, { semilla, operaciones: 60, revisar(sesion, contexto, nombre, args) {
				const { modelo, parametros } = sesion;
				const porServidor = variante === 'simple' ? 1 : parametros.marcas;
				estado ??= { claves: new Set(), servidores: new Map(NOMBRES.slice(0, parametros.servidores).map(n => [n, porServidor])) };
				const servidoresAntes = [...estado.servidores.keys()];
				aplicar(estado, nombre, args, porServidor);

				const esperado = new Map([...estado.claves].map(c => [c, duenoAndando(c, estado.servidores, variante === 'virtuales')]));
				const reparto = repartoDe(modelo);
				assert.deepEqual(ordenar(reparto), ordenar(esperado), contexto);
				assert.deepEqual(modelo.servidores.map(s => s.v), [...estado.servidores.keys()], contexto);
				assert.deepEqual([modelo.llegan, modelo.nuevas, modelo.calculo, modelo.recorrido, modelo.comparacion], [[], [], null, null, null], `${contexto}: no se ha recogido`);

				const claves = sesion.traza.map(c => c.clave);
				claves.forEach(c => vistos.add(c));
				if (nombre.endsWith('Servidor')) {
					revisarMudanzas({ antes, reparto, nombre, args, modelo, contexto });
					revisarCuentas({ sesion, estado, servidoresAntes, contexto });
				}
				if (nombre === 'buscar' && servidoresAntes.length > 0) {
					assert.equal(claves.at(-1), estado.claves.has(args.clave) ? 'buscar.si' : 'buscar.no', contexto);
				}
				antes = reparto;
			} });
		}
		for (const caso of ['avanza.vuelta', 'clave.repetida', 'mudanza.entra', 'mudanza.sale', 'mudanza.ninguna']) {
			assert.ok(vistos.has(caso), `las pruebas al azar no han pasado por ${caso}`);
		}
	});
}

/** Al entrar, las claves solo van hacia el nuevo; al salir, solo se mueven las del que se va. */
function revisarMudanzas({ antes, reparto, nombre, args, modelo, contexto }) {
	const mudadas = [...reparto].filter(([clave, servidor]) => antes.get(clave) !== servidor);
	assert.equal(modelo.cuenta.mudanzas || 0, mudadas.length, `${contexto}: claves mudadas`);
	for (const [clave, servidor] of mudadas) {
		const implicado = nombre === 'anadirServidor' ? servidor : antes.get(clave);
		assert.equal(implicado, args.servidor, `${contexto}: ${clave} no tenía que moverse`);
	}
}

/** La comparación con el reparto por el resto, contada otra vez. */
function revisarCuentas({ sesion, estado, servidoresAntes, contexto }) {
	const cuadro = sesion.traza.find(c => c.clave === 'mudanza.cuentas');
	if (!cuadro) {
		return;
	}
	const ahora = [...estado.servidores.keys()];
	let cambian = 0;
	for (const clave of estado.claves) {
		cambian += servidoresAntes[clave % servidoresAntes.length] === ahora[clave % ahora.length] ? 0 : 1;
	}
	assert.equal(cuadro.datos.resto.texto, String(cambian), contexto);
}

test('al añadir varias, entran las que caben y se dice cuántas sobran', () => {
	const sesion = new Sesion(anillo, { variante: 'simple' });
	const veinte = Array.from({ length: 20 }, (_, i) => i);
	sesion.ejecutar('cargar', { claves: [...veinte, 0, 1] });
	assert.deepEqual(sesion.modelo.claves.map(c => c.v), veinte.slice(0, MAX_CLAVES));
	assert.equal(sesion.traza.at(-1).clave, 'cargar.sobran');
	assert.equal(String(sesion.traza.at(-1).datos.sobran.texto), String(20 - MAX_CLAVES));
	sesion.ejecutar('cargar', { claves: [0, 1] });
	assert.equal(sesion.traza.at(-1).clave, 'cargar.nada');
	sesion.ejecutar('cargar', { claves: [50] });
	assert.equal(sesion.traza.at(-1).clave, 'clave.tope');
});

test('ninguna marca posible comparte posición con otra', () => {
	assert.equal(new Set(NOMBRES.map(n => posicionDeMarca(n))).size, NOMBRES.length);
	const virtuales = NOMBRES.flatMap(n => Array.from({ length: 8 }, (_, i) => posicionDeMarca(n, i + 1)));
	assert.equal(new Set(virtuales).size, virtuales.length);
});

test('las doce claves de ejemplo: el anillo muda muchas menos que el resto', () => {
	const claves = [6, 7, 10, 20, 32, 36, 69, 70, 75, 85, 89, 92];
	for (const variante of ['simple', 'virtuales']) {
		const sesion = new Sesion(anillo, { variante });
		sesion.ejecutar('cargar', { claves });
		sesion.ejecutar('anadirServidor', { servidor: 'D' });
		const { mudadas, resto } = sesion.traza.at(-1).datos;
		assert.ok(Number(mudadas.texto) > 0 && Number(mudadas.texto) * 2 < Number(resto.texto), `${variante}: ${mudadas.texto} y ${resto.texto}`);
	}
});
