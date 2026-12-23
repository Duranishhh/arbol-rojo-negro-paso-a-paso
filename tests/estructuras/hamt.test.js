import test from 'node:test';
import assert from 'node:assert/strict';
import hamt from '../../sitio/app/estructuras/sistemas/hamt/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

// ---- Referencia: agrupar las claves por su hash escrito como texto -------------------

const SEMILLAS = 20;
const hashDe = clave => (clave % 64).toString(2).padStart(6, '0');

/** La única forma posible del árbol para un conjunto de claves, sin insertar ni eliminar nada. */
function formaDe(claves, nivel = 0) {
	const ramas = {};
	for (const trozo of ['00', '01', '10', '11']) {
		const grupo = claves.filter(c => hashDe(c).slice(nivel * 2, nivel * 2 + 2) === trozo).sort((a, b) => a - b);
		if (grupo.length > 0) {
			ramas[trozo] = new Set(grupo.map(hashDe)).size === 1 ? grupo : formaDe(grupo, nivel + 1);
		}
	}
	return ramas;
}

/** La misma forma, leída del modelo: el bit t va con la casilla que dicen los unos de delante. */
function formaGuardada(nodo) {
	const ramas = {};
	let i = 0;
	nodo.mapa.forEach((bit, t) => {
		if (bit) {
			const hay = nodo.casillas[i++];
			ramas[t.toString(2).padStart(2, '0')] = hay.mapa ? formaGuardada(hay) : (hay.claves || [hay]).map(d => d.v).sort((a, b) => a - b);
		}
	});
	return ramas;
}

/** Y otra vez, leyendo solo el dibujo: bits, casillas, valores y flechas. */
function formaDibujada({ piezas }) {
	const lista = [...piezas.values()];
	const casillasDe = id => lista.filter(p => p.tipo === 'casilla' && p.clave.startsWith(`${id}.c[`)).sort((a, b) => a.x - b.x);
	const dentro = c => lista.find(p => p.tipo === 'valor' && Math.abs(p.x - c.x) < 2 && Math.abs(p.y - c.y) < 2);
	const leer = id => {
		const casillas = casillasDe(id);
		if (!piezas.has(`${id}.bit[0]`)) {
			return casillas.map(c => Number(dentro(c).texto)).sort((a, b) => a - b);
		}
		const unos = lista.filter(p => p.clave.startsWith(`${id}.bit[`) && p.texto === '1').sort((a, b) => a.x - b.x);
		assert.equal(unos.length, casillas.length);
		return Object.fromEntries(unos.map((bit, i) => {
			const flecha = lista.find(p => p.tipo === 'arista' && p.de === casillas[i].clave);
			return [bit.indice, flecha ? leer(flecha.a) : [Number(dentro(casillas[i]).texto)]];
		}));
	};
	return leer(lista.find(p => p.tipo === 'region').clave);
}

const clavesDe = sesion => sesion.traza.map(c => c.clave);
const ultima = sesion => sesion.traza.at(-1);
const hacer = (sesion, nombre, ...claves) => claves.forEach(clave => sesion.ejecutar(nombre, { clave }));

function sesionCon(...claves) {
	const sesion = new Sesion(hamt, { variante: 'clasico' });
	hacer(sesion, 'insertar', ...claves);
	return sesion;
}

// ---- Pruebas ----------------------------------------------------------------------

test('guarda, encuentra y olvida lo mismo que un conjunto, con la forma que toca', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		const guardadas = new Set();
		alAzar(hamt, 'clasico', { semilla, operaciones: 80, revisar(sesion, contexto, nombre, { clave }) {
			const pasos = clavesDe(sesion);
			const estaba = guardadas.has(clave);
			if (nombre === 'insertar') {
				assert.equal(pasos.includes('insertar.repetida'), estaba, contexto);
				if (!pasos.includes('lleno')) {
					guardadas.add(clave);
				}
			}
			if (nombre === 'buscar') {
				assert.equal(pasos.some(p => ['buscar.si', 'buscar.enCubeta'].includes(p)), estaba, contexto);
			}
			if (nombre === 'eliminar') {
				assert.equal(pasos.some(p => ['eliminar.quita', 'eliminar.deCubeta'].includes(p)), estaba, contexto);
				guardadas.delete(clave);
			}
			if (nombre === 'vaciar') {
				guardadas.clear();
			}
			const esperada = formaDe([...guardadas]);
			assert.deepEqual(formaGuardada(sesion.modelo.raiz), esperada, contexto);
			assert.deepEqual(formaDibujada(ultima(sesion).figura), esperada, contexto);
		} });
	}
});

test('en todos los pasos, el dibujo enseña las claves que hay y tantas casillas como unos', () => {
	const hojas = forma => (Array.isArray(forma) ? forma : Object.values(forma).flatMap(hojas));
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		let antes = [];
		alAzar(hamt, 'clasico', { semilla: semilla + 100, revisar(sesion, contexto) {
			const despues = sesion.modelo.valores().sort((a, b) => a - b);
			sesion.traza.forEach((cuadro, i) => {
				const vistas = hojas(formaDibujada(cuadro.figura)).sort((a, b) => a - b);
				assert.ok([antes, despues].some(claves => String(claves) === String(vistas)), `${contexto}, paso ${i + 1}: ${vistas}`);
			});
			antes = despues;
		} });
	}
});

test('la forma no depende del orden de entrada, y eliminar no deja rastro', () => {
	const claves = [12, 76, 13, 40, 42, 45, 5];
	const forma = formaGuardada(sesionCon(...claves).modelo.raiz);
	assert.deepEqual(formaGuardada(sesionCon(...claves.toReversed()).modelo.raiz), forma);
	const conDeMas = sesionCon(140, 41, ...claves, 4);
	hacer(conDeMas, 'eliminar', 4, 140, 41);
	assert.deepEqual(formaGuardada(conDeMas.modelo.raiz), forma);
});

test('buscar mira como mucho un nodo por trozo', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(hamt, 'clasico', { semilla: semilla + 200, revisar(sesion, contexto, nombre) {
			if (nombre === 'buscar') {
				assert.ok(ultima(sesion).cuenta.mirados <= 3, contexto);
			}
		} });
	}
});

test('la pregunta de la casilla tiene como respuesta los unos de delante', () => {
	let hechas = 0;
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(hamt, 'clasico', { semilla: semilla + 300, revisar(sesion, contexto) {
			for (const { clave, respuesta, datos } of sesion.traza) {
				if (['mirar', 'insertar.entra'].includes(clave) && respuesta) {
					const casilla = datos.casilla.texto ?? datos.casilla;
					assert.equal(respuesta.opciones[respuesta.correcta], `En la ${casilla}`, contexto);
					hechas++;
				}
			}
		} });
	}
	assert.ok(hechas > SEMILLAS);
});

test('dos claves con el mismo hash acaban en una cubeta sin bajar niveles', () => {
	const sesion = sesionCon(12, 76);
	assert.equal(sesion.modelo.nodos().length, 1);
	assert.ok(clavesDe(sesion).includes('insertar.cubeta'));
	hacer(sesion, 'insertar', 13);
	assert.equal(sesion.modelo.nodos().length, 3, 'la cubeta baja hasta donde se separa de 13');
	hacer(sesion, 'eliminar', 13);
	assert.equal(sesion.modelo.nodos().length, 1, 'y vuelve a subir entera');
});

test('un nodo que solo tiene un enlace no se recoge', () => {
	const sesion = sesionCon(40, 42, 45);
	hacer(sesion, 'eliminar', 45);
	assert.equal(ultima(sesion).clave, 'eliminar.enlace');
	assert.equal(sesion.modelo.nodos().length, 3);
});
