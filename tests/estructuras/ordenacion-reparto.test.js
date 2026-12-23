import test from 'node:test';
import assert from 'node:assert/strict';
import reparto from '../../sitio/app/estructuras/ordenacion/ordenacion-reparto/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { crearAzar } from '../../sitio/app/nucleo/azar.js';
import { rellenar } from '../../sitio/app/nucleo/textos.js';
import { Lapiz } from '../../sitio/app/vista/figura.js';
import { alAzar } from '../kit/bateria.js';

const ids = datos => datos.map(d => d.id);
const valores = datos => datos.map(d => d.v);
const suma = lista => lista.reduce((a, b) => a + b, 0);

/** El sort de JavaScript respeta a los iguales, así que sirve para comprobarlo. */
const ordenados = (datos, clave = d => d.v) => [...datos].sort((a, b) => clave(a) - clave(b));
const final = m => m.salida ?? m.fila;

const CASOS = [
	['conteo', { recorrido: 'delante' }], ['conteo', { recorrido: 'atras' }], ['radix', {}],
	['cubetas', { cubetas: 4 }], ['cubetas', { cubetas: 5 }], ['cubetas', { cubetas: 10 }]
];

function sesionCon(variante, lista, parametros) {
	const sesion = new Sesion(reparto, { variante, parametros });
	sesion.ejecutar('cargar', { valores: lista });
	return sesion;
}

function listasAlAzar(cuantas, maximo) {
	const azar = crearAzar(77);
	return Array.from({ length: cuantas }, (_, k) => {
		const tope = k % 3 === 0 ? Math.min(3, maximo) : k % 3 === 1 ? Math.min(40, maximo) : maximo;
		return Array.from({ length: azar.entre(2, 10) }, () => azar.entre(0, tope));
	});
}

// ---- Al azar --------------------------------------------------------------------

for (const [variante, parametros] of CASOS) {
	test(`${variante} ${JSON.stringify(parametros)}: ordena como el sort de siempre, también por fases`, () => {
		for (let semilla = 1; semilla <= 20; semilla++) {
			let llegada = new Sesion(reparto, { variante, parametros }).modelo.fila;
			alAzar(reparto, variante, { semilla, operaciones: 50, parametros, revisar(sesion, contexto, nombre) {
				const { modelo: m } = sesion;
				if (nombre === 'cargar' || nombre === 'generar') {
					llegada = [...m.fila];
					assert.equal(m.terminado, false, contexto);
					return;
				}
				assert.ok(nombre !== 'ordenar' || m.terminado, contexto);
				if (m.terminado) {
					// Colocar desde el final equivale a que los iguales hubieran llegado al revés.
					const esperado = parametros.recorrido === 'atras' ? ordenados([...llegada].reverse()) : ordenados(llegada);
					assert.deepEqual(ids(final(m)), ids(esperado), contexto);
				}
				else {
					const todos = [...m.fila, ...(m.salida ?? []), ...(m.cubetas ?? []).flat()].filter(Boolean);
					assert.deepEqual(ids(todos).sort(), ids(llegada).sort(), `${contexto}: se ha perdido algún valor`);
				}
			} });
		}
	});
}

// ---- Conteo ---------------------------------------------------------------------

test('conteo: las cuentas y los sitios son los que salen contando a mano', () => {
	for (const lista of listasAlAzar(60, 11)) {
		const sesion = sesionCon('conteo', lista);
		sesion.ejecutar('fase');
		const m = sesion.modelo;
		const posibles = Array.from({ length: Math.max(...lista) + 1 }, (_, v) => v);
		assert.deepEqual(m.cuentas, posibles.map(v => lista.filter(x => x === v).length), `${lista}`);
		sesion.ejecutar('fase');
		assert.deepEqual(m.sitios, posibles.map(v => lista.filter(x => x < v).length), `${lista}`);
		sesion.ejecutar('fase');
		assert.deepEqual(valores(m.salida), [...lista].sort((a, b) => a - b));
		assert.equal(sesion.historial.length, 4, 'son tres fases');
	}
});

test('conteo y radix no comparan nunca; cubetas, solo dentro de cada una', () => {
	const comparaciones = datos => suma(datos.map((v, i) => {
		const mayores = datos.slice(0, i).filter(x => x > v).length;
		return mayores === i ? mayores : mayores + 1;
	}));
	for (const lista of listasAlAzar(60, 11)) {
		for (const variante of ['conteo', 'radix']) {
			const sesion = sesionCon(variante, lista);
			sesion.ejecutar('ordenar');
			assert.equal(sesion.traza.at(-1).cuenta.comparaciones, undefined, variante);
		}
	}
	for (const cubetas of [4, 5, 10]) {
		for (const lista of listasAlAzar(60, 99)) {
			const sesion = sesionCon('cubetas', lista, { cubetas });
			sesion.ejecutar('ordenar');
			const porCubeta = Array.from({ length: cubetas }, (_, c) => lista.filter(v => Math.floor(v * cubetas / 100) === c));
			const { datos } = sesion.traza.find(c => c.clave === 'cubetas.fin');
			assert.equal(datos.comparaciones.texto, String(suma(porCubeta.map(comparaciones))), `${lista}`);
			assert.equal(datos.sinCubetas.texto, String(comparaciones(lista)), `${lista}`);
		}
	}
});

// ---- Radix ----------------------------------------------------------------------

test('radix: tras cada pasada, el arreglo está ordenado por las cifras ya vistas y sin colarse nadie', () => {
	for (const lista of listasAlAzar(80, 999)) {
		const sesion = sesionCon('radix', lista);
		const m = sesion.modelo;
		const llegada = [...m.fila];
		const cifras = String(Math.max(...lista)).length;
		for (let k = 1; k <= cifras; k++) {
			assert.equal(m.terminado, false);
			sesion.ejecutar('fase');
			assert.deepEqual(ids(m.fila), ids(ordenados(llegada, d => d.v % 10 ** k)), `${lista}, pasada ${k}`);
		}
		assert.equal(m.terminado, true, `${lista}: sobran pasadas`);
	}
});

// ---- Cubetas --------------------------------------------------------------------

test('cubetas: cada fase deja lo que promete', () => {
	for (const cubetas of [4, 5, 10]) {
		for (const lista of listasAlAzar(40, 99)) {
			const sesion = sesionCon('cubetas', lista, { cubetas });
			const m = sesion.modelo;
			const porCubeta = Array.from({ length: cubetas }, (_, c) => lista.filter(v => Math.floor(v * cubetas / 100) === c));
			sesion.ejecutar('fase');
			assert.deepEqual(m.cubetas.map(valores), porCubeta, `${lista}`);
			sesion.ejecutar('fase');
			assert.deepEqual(m.cubetas.map(valores), porCubeta.map(c => c.sort((a, b) => a - b)), `${lista}`);
			assert.equal(sesion.traza[0].clave === 'dentro.nadie', porCubeta.every(c => c.length < 2));
			sesion.ejecutar('fase');
			assert.deepEqual(valores(m.fila), [...lista].sort((a, b) => a - b), `${lista}`);
		}
	}
});

// ---- Lo que se cuenta ---------------------------------------------------------------

test('la opción correcta de cada pregunta es lo que pasa de verdad', () => {
	const buena = cuadro => {
		const { respuesta: r } = cuadro;
		const opciones = reparto.textos[cuadro.clave].pregunta.opciones ?? r.opciones;
		assert.equal(new Set(opciones).size, opciones.length, `${cuadro.clave}: hay opciones repetidas`);
		return rellenar(opciones[r.correcta ?? r], cuadro.datos);
	};
	const vistas = new Set();
	const revisar = {
		'sitios.hay': (texto, datos) => assert.equal(texto, datos.antes.texto),
		'colocar.pone': (texto, datos) => assert.equal(texto, datos.sitio.texto),
		'colocar.completa': (texto, datos) => assert.equal(texto, datos.sitio.texto),
		'reparte.vacia': (texto, datos) => assert.equal(texto, datos.c.texto),
		'reparte.sinCifra': texto => assert.equal(texto, '0'),
		'reparto.cae': (texto, datos) => assert.equal(texto, datos.rango.texto),
		'reparto.borde': (texto, datos) => assert.ok(texto.startsWith(`${datos.v.texto}–`)),
		'dentro.pasa': texto => assert.equal(texto, 'Adelanta a alguno'),
		'dentro.queda': texto => assert.equal(texto, 'Se queda donde está'),
		'dentro.igual': texto => assert.equal(texto, 'Se queda donde está')
	};
	for (const [variante, parametros] of CASOS) {
		for (const lista of listasAlAzar(40, variante === 'conteo' ? 11 : variante === 'radix' ? 999 : 99)) {
			const sesion = sesionCon(variante, lista, parametros);
			sesion.ejecutar('ordenar');
			sesion.traza.forEach((cuadro, i) => {
				if (cuadro.respuesta === undefined) {
					return;
				}
				vistas.add(cuadro.clave);
				if (cuadro.clave === 'recoge') {
					// El que sale antes está más a la izquierda en el arreglo recién recogido.
					const [a, b] = [cuadro.datos.a, cuadro.datos.b].map(d => cuadro.figura.piezas.get(d.id).x);
					assert.equal(buena(cuadro), cuadro.datos[a < b ? 'a' : 'b'].texto, `${lista}, paso ${i}`);
					return;
				}
				revisar[cuadro.clave](buena(cuadro), cuadro.datos);
			});
		}
	}
	assert.deepEqual([...vistas].sort(), [...Object.keys(revisar), 'recoge'].sort());
});

test('lo que se dice de los repetidos es verdad', () => {
	for (const [variante, parametros] of CASOS) {
		for (const lista of listasAlAzar(40, 11)) {
			const sesion = sesionCon(variante, lista, parametros);
			const hay = new Set(lista).size < lista.length;
			assert.equal(sesion.traza.some(c => c.clave === 'repetidos.letras'), hay);
			sesion.ejecutar('ordenar');
			const claves = sesion.traza.map(c => c.clave).filter(c => c.startsWith('repetidos.'));
			assert.deepEqual(claves, hay ? [parametros.recorrido === 'atras' ? 'repetidos.alReves' : 'repetidos.conservan'] : [], `${variante}, ${lista}`);
		}
	}
});

test('los datos preparados son lo que dicen ser', () => {
	for (let k = 0; k < 20; k++) {
		const pedir = (variante, tipo, parametros) => {
			const sesion = new Sesion(reparto, { variante, parametros });
			Array.from({ length: k }, () => sesion.modelo.azar(9));
			sesion.ejecutar('generar', { tipo });
			return valores(sesion.modelo.fila);
		};
		assert.ok(pedir('conteo', 'azar').every(v => v >= 0 && v <= 7));
		assert.ok(new Set(pedir('conteo', 'repetidos')).size <= 3);
		assert.ok(pedir('conteo', 'ancho').includes(11));
		assert.ok(pedir('radix', 'dos').every(v => String(v).length === 2));
		assert.ok(pedir('radix', 'tres').every(v => String(v).length === 3));
		assert.deepEqual([...new Set(pedir('radix', 'mezcla').map(v => String(v).length))].sort(), [1, 2, 3]);
		for (const cubetas of [4, 5, 10]) {
			assert.equal(new Set(pedir('cubetas', 'juntos', { cubetas }).map(v => Math.floor(v * cubetas / 100))).size, 1);
			assert.ok(new Set(pedir('cubetas', 'repetidos', { cubetas })).size <= 3);
		}
	}
});

// ---- El dibujo ------------------------------------------------------------------

test('radix: las cifras dibujadas forman el número, y la señalada es la del cartel de su cubeta', () => {
	for (const lista of listasAlAzar(30, 999)) {
		const sesion = sesionCon('radix', lista);
		const datos = new Map(sesion.modelo.fila.map(d => [d.id, d]));
		sesion.ejecutar('ordenar');
		for (const { figura, clave } of sesion.traza) {
			const piezas = [...figura.piezas.values()];
			for (const [id, dato] of datos) {
				const cifras = piezas.filter(p => p.clave.startsWith(`${id}.cifra`)).sort((a, b) => a.x - b.x);
				assert.equal(Number(cifras.map(c => c.texto).join('')), dato.v, `${clave}, ${lista}`);
				if (clave.startsWith('reparte.') && figura.piezas.get(id).estado === 'activo') {
					const cartel = piezas.find(p => p.tipo === 'casilla' && p.tono === 'b');
					assert.equal(cartel.x, figura.piezas.get(id).x, `${clave}: el cartel no está encima del número`);
					assert.equal(cifras.find(c => c.tono === 'b').texto, cartel.texto, `${clave}, ${lista}`);
				}
			}
		}
	}
});

test('conteo: el corchete de cada valor abarca justo sus posiciones de la salida', () => {
	for (const lista of listasAlAzar(30, 11)) {
		const sesion = sesionCon('conteo', lista);
		sesion.ejecutar('ordenar');
		const { figura } = sesion.traza.at(-1);
		sesion.modelo.salida.forEach((dato, i) => {
			const casilla = figura.piezas.get(`salida[${i}]`);
			const corchete = figura.piezas.get(`trozo${dato.v}`);
			assert.ok(Math.abs(casilla.x - corchete.x) < corchete.w / 2, `${lista}, posición ${i}`);
			assert.equal(figura.piezas.get(dato.id).x, casilla.x);
		});
	}
});

test('en pantallas estrechas las diez cubetas van en dos filas, y cada valor debajo de su cartel', () => {
	const { dibujar } = reparto.variantes.radix;
	const sesion = sesionCon('radix', [170, 45, 90, 802, 24, 2]);
	sesion.modelo.cubetas = Array.from({ length: 10 }, (_, c) => sesion.modelo.fila.filter(d => d.v % 10 === c));
	sesion.modelo.fila = sesion.modelo.fila.map(() => null);
	const l = new Lapiz(new Map(), '', true);
	dibujar(l, sesion.modelo, {});
	const alturas = new Set(sesion.modelo.cubetas.map((_, c) => l.piezas.get(`cubeta[${c}]`).y));
	assert.equal(alturas.size, 2);
	sesion.modelo.cubetas.forEach((datos, c) => datos.forEach(d => {
		const [cartel, valor] = [l.piezas.get(`cubeta[${c}]`), l.piezas.get(d.id)];
		assert.equal(valor.x, cartel.x);
		assert.ok(valor.y > cartel.y && (c > 4 || valor.y < l.piezas.get('cubeta[5]').y));
	}));
});

test('los casos de una sola cuenta y una sola pasada se cuentan aparte', () => {
	const claves = (variante, lista) => {
		const sesion = sesionCon(variante, lista);
		sesion.ejecutar('ordenar');
		return sesion.traza.map(c => c.clave);
	};
	assert.ok(claves('conteo', [0, 0, 0]).includes('contar.preparaUna'));
	assert.ok(claves('conteo', [0, 1]).includes('contar.prepara'));
	assert.ok(claves('radix', [9, 0]).includes('radix.empiezaUna'));
	assert.ok(claves('radix', [10, 9]).includes('radix.empieza'));
});
