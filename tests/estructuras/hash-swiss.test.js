import test from 'node:test';
import assert from 'node:assert/strict';
import swiss from '../../sitio/app/estructuras/hash/hash-swiss/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 30;
const MAXIMO = 28;

// ---- Referencia: un conjunto para el contenido y el hash escrito con cifras ---------

const cifras = clave => ((clave * 633) % 1024).toString(2).padStart(10, '0');
const huella = clave => parseInt(cifras(clave).slice(3), 2);
const primerGrupo = (clave, grupos) => parseInt(cifras(clave).slice(0, 3), 2) % grupos;

/** Los grupos de la tabla, cada uno con sus marcas y sus claves. */
const grupos = modelo => Array.from({ length: modelo.grupos }, (_, g) => {
	const desde = g * modelo.porGrupo;
	const hasta = desde + modelo.porGrupo;
	return { marcas: modelo.marcas.slice(desde, hasta), claves: modelo.casillas.slice(desde, hasta).map(d => d?.v ?? null) };
});

/** Grupos por los que pasa una búsqueda: avanza t(t + 1) / 2 desde el primero. */
function camino(tabla, clave) {
	const vistos = [];
	for (let t = 0; t < tabla.length; t++) {
		const g = (primerGrupo(clave, tabla.length) + t * (t + 1) / 2) % tabla.length;
		vistos.push(g);
		if (tabla[g].claves.includes(clave) || tabla[g].marcas.includes(null)) {
			return vistos;
		}
	}
	return vistos;
}

function revisarTabla(modelo, esperado, contexto) {
	const tabla = grupos(modelo);
	const dentro = tabla.flatMap(g => g.claves).filter(c => c !== null);
	assert.deepEqual(dentro.sort((a, b) => a - b), [...esperado].sort((a, b) => a - b), contexto);
	for (const { marcas, claves } of tabla) {
		claves.forEach((c, i) => assert.ok(c === null ? [null, 'lapida'].includes(marcas[i]) : marcas[i] === huella(c), contexto));
		assert.ok(!(marcas.includes('lapida') && marcas.includes(null)), `${contexto}: lápida en un grupo con vacías`);
	}
	for (const c of esperado) {
		assert.ok(tabla[camino(tabla, c).at(-1)].claves.includes(c), `${contexto}: ${c} se pierde`);
	}
	assert.ok(modelo.marcas.filter(x => x !== null).length <= modelo.m * 7 / 8, contexto);
}

const PARAMETROS = [4, 8].flatMap(porGrupo => [2, 4].map(g => ({ porGrupo, grupos: g })));

for (const parametros of PARAMETROS) {
	test(`${parametros.grupos} grupos de ${parametros.porGrupo}: se comporta como un conjunto`, () => {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			const esperado = new Set();
			let antes = null;
			alAzar(swiss, 'swiss', { semilla, parametros, operaciones: 70, revisar(sesion, contexto, nombre, args) {
				const ultimo = sesion.traza.at(-1);
				antes ??= grupos(new Sesion(swiss, { variante: 'swiss', parametros }).modelo);
				const estaba = esperado.has(args.clave);
				if (nombre === 'buscar') {
					assert.equal(ultimo.clave, estaba ? 'buscar.si' : 'buscar.no', contexto);
					assert.equal(ultimo.cuenta.sondeos, camino(antes, args.clave).length, contexto);
					const iguales = camino(antes, args.clave).flatMap(g => antes[g].claves).filter(c => c !== null && huella(c) === huella(args.clave));
					const miradas = estaba ? iguales.indexOf(args.clave) + 1 : iguales.length;
					assert.equal(ultimo.cuenta.comparaciones || 0, miradas, contexto);
				}
				const fuera = sesion.traza.filter(c => c.clave === 'crecer.maximo').map(c => Number(c.datos.clave.texto));
				if (fuera.length > 0) { assert.ok(esperado.size + (args.claves?.length || 0) >= MAXIMO, contexto); }
				if (nombre === 'insertar') { esperado.add(args.clave); }
				if (nombre === 'cargar') { args.claves.forEach(c => esperado.add(c)); }
				if (nombre === 'eliminar') { esperado.delete(args.clave); }
				if (nombre === 'vaciar') { esperado.clear(); }
				fuera.forEach(c => esperado.delete(c));
				revisarTabla(sesion.modelo, esperado, contexto);
				antes = grupos(sesion.modelo);
			} });
		}
	});
}

// ---- Los casos especiales --------------------------------------------------------------

function hacer(parametros, acciones) {
	const sesion = new Sesion(swiss, { variante: 'swiss', parametros });
	for (const [nombre, dato] of acciones) {
		sesion.ejecutar(nombre, Array.isArray(dato) ? { claves: dato } : { clave: dato });
	}
	return { sesion, modelo: sesion.modelo, vistos: sesion.traza.map(c => c.clave) };
}

test('dos claves con la misma huella: se miran las dos y se encuentra la buena', () => {
	const { sesion, vistos } = hacer({}, [['insertar', 5], ['insertar', 517], ['buscar', 517]]);
	assert.equal(huella(5), huella(517));
	assert.ok(vistos.includes('candidata.otra'));
	assert.equal(sesion.traza.at(-1).cuenta.comparaciones, 2);
});

test('al eliminar solo queda lápida si el grupo no tenía ninguna vacía', () => {
	const base = [1, 5, 9, 13, 2, 17].map(c => ['insertar', c]);
	assert.equal(hacer({}, [...base, ['eliminar', 2]]).modelo.lapidas, 0);
	const { modelo, vistos } = hacer({}, [...base, ['eliminar', 5]]);
	assert.equal(modelo.marcas[1], 'lapida');
	assert.equal(vistos.at(-1), 'eliminar.lapida');
});

test('una clave repetida más allá de una lápida no se guarda dos veces', () => {
	const base = [...[1, 5, 9, 13, 17].map(c => ['insertar', c]), ['eliminar', 5]];
	const repetida = hacer({}, [...base, ['insertar', 17]]);
	assert.equal(repetida.vistos.at(-1), 'insertar.repetida');
	assert.equal(repetida.modelo.claves.length, 4);
	assert.equal(hacer({}, [...base, ['insertar', 22]]).modelo.casillas[1].v, 22);
});

test('en el límite se duplica, y con lápidas de sobra se rehace del mismo tamaño', () => {
	const siete = [1, 3, 5, 7, 2, 4, 6].map(c => ['insertar', c]);
	assert.equal(hacer({ grupos: 2 }, siete).modelo.grupos, 2);
	assert.equal(hacer({ grupos: 2 }, [...siete, ['insertar', 8]]).modelo.grupos, 4);
	const limpia = hacer({ grupos: 2 }, [...siete, ['eliminar', 1], ['insertar', 8]]);
	assert.ok(limpia.vistos.includes('limpiar.saca'));
	assert.equal(limpia.modelo.grupos, 2);
	assert.equal(limpia.modelo.lapidas, 0);
});

/** Las primeras claves cuyo primer grupo, de cuatro, es el pedido. */
const delGrupo = (g, cuantas) => Array.from({ length: 200 }, (_, c) => c).filter(c => primerGrupo(c, 4) === g).slice(0, cuantas);

test('se rehace del mismo tamaño solo si las claves no pasan de 25/32 de las casillas', () => {
	// Tres grupos llenos y dos claves en el último: 14 de 16, justo el límite.
	const llenos = [0, 1, 2].flatMap(g => delGrupo(g, 4));
	const [a, b, nueva] = delGrupo(3, 3);
	const base = [...llenos, a, b].map(c => ['insertar', c]);
	for (const [borradas, esperados] of [[1, 8], [2, 4]]) {
		const { modelo } = hacer({}, [...base, ...llenos.slice(0, borradas).map(c => ['eliminar', c]), ['insertar', nueva]]);
		assert.equal(modelo.grupos, esperados, `${borradas} lápidas`);
		assert.equal(modelo.lapidas, 0);
		assert.equal(modelo.claves.length, 15 - borradas);
	}
});

test('insertar varias cuenta las claves que hay que mirar', () => {
	const { sesion } = hacer({}, [['insertar', 5], ['cargar', [517, 5]]]);
	assert.equal(sesion.traza.at(-1).cuenta.comparaciones, 2);
});

test('el reto de la huella no se logra solo con buscar', () => {
	const { logrado } = swiss.variantes.swiss.retos[0];
	assert.ok(!logrado(hacer({}, [['insertar', 5], ['buscar', 517]])));
	assert.ok(logrado(hacer({}, [['insertar', 5], ['insertar', 517]])));
});

test('la pregunta del grupo acierta con el grupo al que se va', () => {
	for (let clave = 0; clave < 200; clave++) {
		const { sesion } = hacer({}, [['buscar', clave]]);
		const { respuesta } = sesion.traza.find(c => c.clave === 'grupo');
		assert.equal(respuesta.opciones[respuesta.correcta], `Al grupo ${primerGrupo(clave, 4)}`);
		assert.equal(new Set(respuesta.opciones).size, respuesta.opciones.length);
	}
});
