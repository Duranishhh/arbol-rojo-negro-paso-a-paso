import test from 'node:test';
import assert from 'node:assert/strict';
import simple from '../../sitio/app/estructuras/ordenacion/ordenacion-simple/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { crearAzar } from '../../sitio/app/nucleo/azar.js';
import { alAzar } from '../kit/bateria.js';

const VARIANTES = Object.keys(simple.variantes);

// ---- Referencias ----------------------------------------------------------------

/** El sort de JavaScript respeta a los iguales, así que sirve para comprobarlo. */
const ordenados = datos => [...datos].sort((a, b) => a.v - b.v);
const valores = datos => datos.map(d => d.v);
const ids = datos => datos.map(d => d.id);

/** Cuántos de los anteriores son mayores que cada uno. */
const mayoresDelante = vs => vs.map((v, i) => vs.slice(0, i).filter(x => x > v).length);
const suma = lista => lista.reduce((a, b) => a + b, 0);
const inversiones = vs => suma(mayoresDelante(vs));
const parejas = n => n * (n - 1) / 2;

function sesionCon(variante, lista) {
	const sesion = new Sesion(simple, { variante });
	sesion.ejecutar('cargar', { valores: lista });
	return sesion;
}

function ordenar(variante, lista) {
	const sesion = sesionCon(variante, lista);
	sesion.ejecutar('ordenar');
	const claves = sesion.traza.map(c => c.clave);
	const { comparaciones = 0, movimientos = 0, intercambios = 0 } = sesion.traza.at(-1).cuenta;
	return { sesion, modelo: sesion.modelo, claves, comparaciones, movimientos, intercambios, veces: clave => claves.filter(c => c === clave).length };
}

function listasAlAzar(cuantas) {
	const azar = crearAzar(2024);
	return Array.from({ length: cuantas }, (_, k) => {
		const tope = k % 3 === 0 ? 4 : 99;
		return Array.from({ length: azar.entre(2, 10) }, () => azar.entre(1, tope));
	});
}

// ---- Al azar --------------------------------------------------------------------

for (const variante of VARIANTES) {
	test(`${variante}: ordena lo mismo que el sort de siempre, también a trozos`, () => {
		for (let semilla = 1; semilla <= 20; semilla++) {
			let llegada = new Sesion(simple, { variante }).modelo.casillas;
			alAzar(simple, variante, { semilla, operaciones: 50, revisar(sesion, contexto, nombre) {
				const { modelo: m } = sesion;
				if (nombre === 'cargar' || nombre === 'generar') {
					llegada = [...m.casillas];
					assert.equal(m.terminado, false, contexto);
					return;
				}
				assert.equal(m.mano, null, contexto);
				assert.deepEqual(ids(m.casillas).sort(), ids(llegada).sort(), `${contexto}: se ha perdido algún valor`);
				if (nombre === 'ordenar') {
					assert.equal(m.terminado, true, contexto);
				}
				if (m.terminado) {
					assert.deepEqual(valores(m.casillas), valores(ordenados(llegada)), contexto);
					if (variante !== 'seleccion') {
						assert.deepEqual(ids(m.casillas), ids(ordenados(llegada)), `${contexto}: un repetido ha adelantado a otro`);
					}
				}
			} });
		}
	});
}

// ---- Lo que promete cada vuelta ---------------------------------------------------

test('inserción: tras k vueltas, los k + 1 primeros están ordenados y el resto intacto', () => {
	for (const lista of listasAlAzar(40)) {
		const sesion = sesionCon('insercion', lista);
		for (let k = 1; k < lista.length; k++) {
			sesion.ejecutar('vuelta');
			const esperado = [...lista.slice(0, k + 1).sort((a, b) => a - b), ...lista.slice(k + 1)];
			assert.deepEqual(valores(sesion.modelo.casillas), esperado, `${lista}, vuelta ${k}`);
		}
		assert.equal(sesion.modelo.terminado, true);
	}
});

test('selección: tras k vueltas, los k menores están delante', () => {
	for (const lista of listasAlAzar(40)) {
		const sesion = sesionCon('seleccion', lista);
		const final = [...lista].sort((a, b) => a - b);
		for (let k = 1; k < lista.length; k++) {
			sesion.ejecutar('vuelta');
			assert.deepEqual(valores(sesion.modelo.casillas).slice(0, k), final.slice(0, k), `${lista}, vuelta ${k}`);
		}
		assert.equal(sesion.modelo.terminado, true);
	}
});

test('burbuja: tras k pasadas, los k mayores están al final', () => {
	for (const lista of listasAlAzar(40)) {
		const sesion = sesionCon('burbuja', lista);
		const final = [...lista].sort((a, b) => a - b);
		for (let k = 1; !sesion.modelo.terminado; k++) {
			sesion.ejecutar('vuelta');
			assert.deepEqual(valores(sesion.modelo.casillas).slice(-k), final.slice(-k), `${lista}, pasada ${k}`);
			assert.ok(k < lista.length, `${lista}: demasiadas pasadas`);
		}
	}
});

// ---- El trabajo que dicen los libros -----------------------------------------------

test('inserción: se corre un valor por cada pareja al revés', () => {
	for (const lista of listasAlAzar(60)) {
		const r = ordenar('insercion', lista);
		const delante = mayoresDelante(lista);
		assert.equal(r.veces('insercion.corre'), inversiones(lista), `${lista}`);
		// Cada valor se compara con los mayores que él y con el que lo para, si lo hay.
		assert.equal(r.comparaciones, suma(delante.map((c, i) => (c === i ? c : c + 1))), `${lista}`);
		// Quien se ha corrido y quien ha bajado en otra casilla han cambiado de sitio.
		assert.equal(r.movimientos, inversiones(lista) + delante.filter(c => c > 0).length, `${lista}`);
	}
});

test('inserción: «ya estaba bien» sale justo después de levantarlo, y «baja al hueco», tras correr a alguien', () => {
	for (const lista of listasAlAzar(40)) {
		const { claves } = ordenar('insercion', lista);
		claves.forEach((clave, i) => {
			const antes = { 'insercion.quieto': 'insercion.saca', 'insercion.coloca': 'insercion.corre', 'insercion.primero': 'insercion.corre' }[clave];
			assert.ok(!antes || claves[i - 1] === antes, `${lista}: ${clave} después de ${claves[i - 1]}`);
		});
	}
});

test('selección: compara siempre todas las parejas y hace un intercambio por vuelta como mucho', () => {
	for (const lista of listasAlAzar(60)) {
		const r = ordenar('seleccion', lista);
		assert.equal(r.comparaciones, parejas(lista.length), `${lista}`);
		assert.ok(r.intercambios <= lista.length - 1, `${lista}`);
		assert.equal(r.veces('seleccion.cambia') + r.veces('seleccion.quieto'), lista.length - 1, `${lista}`);
	}
});

test('burbuja: un intercambio por pareja al revés, y para en cuanto una pasada no cambia nada', () => {
	for (const lista of listasAlAzar(60)) {
		const r = ordenar('burbuja', lista);
		assert.equal(r.intercambios, inversiones(lista), `${lista}`);
		// Cada pasada adelanta una casilla a quien tenga mayores delante; la última confirma.
		const pasadas = Math.min(lista.length - 1, Math.max(...mayoresDelante(lista)) + 1);
		assert.equal(r.veces('burbuja.vuelta') + 1, pasadas, `${lista}`);
		assert.equal(r.comparaciones, suma(Array.from({ length: pasadas }, (_, k) => lista.length - 1 - k)), `${lista}`);
	}
});

test('con los datos ya ordenados, inserción y burbuja solo miran una vez a cada vecino', () => {
	const lista = [1, 4, 6, 9, 13, 20];
	assert.equal(ordenar('insercion', lista).comparaciones, 5);
	assert.equal(ordenar('insercion', lista).movimientos, 0);
	assert.equal(ordenar('burbuja', lista).comparaciones, 5);
	assert.equal(ordenar('seleccion', lista).comparaciones, 15);
});

// ---- Lo que dice cada paso ----------------------------------------------------------

/** Lo que tiene que ser cierto en el dibujo cuando se lee cada frase. */
const ES_VERDAD = {
	'insercion.corre': ({ valor, vecino }) => vecino.v > valor.v && vecino.sitio === valor.sitio + 1,
	'insercion.coloca': ({ valor, vecino }) => vecino.v < valor.v && vecino.sitio === valor.sitio - 1,
	'insercion.quieto': ({ valor, vecino }, vs) => vecino.sitio === valor.sitio - 1 && Math.max(...vs.slice(0, valor.sitio)) === vecino.v && vecino.v < valor.v,
	'insercion.igual': ({ valor, vecino }) => vecino.v === valor.v && vecino.sitio === valor.sitio - 1,
	'insercion.primero': ({ valor }) => valor.sitio === 0,
	'seleccion.menor': ({ actual, menor }) => actual.v < menor.v,
	'seleccion.sigue': ({ actual, menor }) => actual.v >= menor.v,
	'seleccion.cambia': ({ menor, otro, posicion }, vs) => menor.sitio === posicion && otro.sitio > posicion && Math.min(...vs.slice(posicion)) === menor.v,
	'seleccion.quieto': ({ menor, posicion }, vs) => menor.sitio === posicion && Math.min(...vs.slice(posicion)) === menor.v,
	'burbuja.cambia': ({ a, b }) => a.v > b.v && a.sitio === b.sitio + 1,
	'burbuja.queda': ({ a, b }) => a.v < b.v && a.sitio === b.sitio - 1,
	'burbuja.igual': ({ a, b }) => a.v === b.v && a.sitio === b.sitio - 1,
	'burbuja.vuelta': ({ valor }, vs) => Math.max(...vs.slice(0, valor.sitio + 1)) === valor.v,
	'burbuja.sinCambios': (_, vs) => inversiones(vs) === 0
};

/** Los datos de la frase, con su valor y el sitio en que están dibujados. */
function leerPaso({ datos, figura }, valorDe) {
	const barras = [...figura.piezas.values()].filter(p => p.tipo === 'barra').sort((a, b) => a.x - b.x).map(p => p.id);
	const leidos = Object.entries(datos).map(([k, d]) => [k, d.id ? { v: valorDe.get(d.id), sitio: barras.indexOf(d.id) } : Number(d.texto)]);
	return [Object.fromEntries(leidos), barras.map(id => valorDe.get(id))];
}

test('cada frase es verdad en su dibujo, y todas las reglas se cumplen en cada paso', () => {
	for (const variante of VARIANTES) {
		for (const lista of listasAlAzar(60)) {
			const { sesion, modelo } = ordenar(variante, lista);
			const valorDe = new Map(modelo.casillas.map(d => [d.id, d.v]));
			for (const cuadro of sesion.traza) {
				assert.ok(cuadro.reglas.every(r => r.cumple), `${variante}, ${lista}, ${cuadro.clave}`);
				assert.ok(ES_VERDAD[cuadro.clave]?.(...leerPaso(cuadro, valorDe)) ?? true, `${variante}, ${lista}, ${cuadro.clave}`);
			}
		}
	}
});

test('selección: no se pregunta cuando cambiarse y correrse serían lo mismo', () => {
	const respuestas = lista => ordenar('seleccion', lista).sesion.traza.filter(c => c.respuesta !== undefined).map(c => [c.clave, c.respuesta]);
	assert.deepEqual(respuestas([2, 1]), []);
	assert.deepEqual(respuestas([3, 2, 1]), [['seleccion.cambia', 0], ['seleccion.quieto', 2]]);
});

test('el reto de las cuatro pasadas acepta cualquier forma de lograrlo', () => {
	const reto = simple.variantes.burbuja.retos.find(r => r.titulo === 'Pocos cambios, muchas pasadas');
	const logra = lista => {
		const { modelo, claves } = ordenar('burbuja', lista);
		return reto.logrado({ modelo, claves });
	};
	assert.ok(logra([2, 3, 4, 5, 1]));
	assert.ok(logra([3, 2, 4, 1, 5]), 'la cuarta pasada también cuenta si no cambia nada');
	assert.ok(!logra([2, 3, 4, 1, 5]), 'solo hace tres intercambios');
	assert.ok(!logra([5, 1, 2, 3, 4]), 'le bastan dos pasadas');
});

// ---- Repetidos ---------------------------------------------------------------------

test('lo que se cuenta de los repetidos es verdad', () => {
	for (const variante of VARIANTES) {
		for (const lista of listasAlAzar(60)) {
			const { modelo, claves, sesion } = ordenar(variante, lista);
			const hayRepetidos = new Set(lista).size < lista.length;
			const enOrden = ids(modelo.casillas).join() === ids(ordenados([...modelo.casillas].sort((a, b) => a.id.slice(1) - b.id.slice(1)))).join();
			const esperado = !hayRepetidos ? null : !enOrden ? 'repetidos.cambian' : variante === 'seleccion' ? 'repetidos.suerte' : 'repetidos.conservan';
			assert.equal(claves.find(c => c.startsWith('repetidos.')) ?? null, esperado, `${variante}, ${lista}`);
			assert.equal(sesion.trazaDe(0).some(c => c.clave === 'repetidos.letras'), hayRepetidos);
		}
	}
	const r = ordenar('seleccion', [4, 4, 1]);
	assert.deepEqual(r.modelo.casillas.map(d => d.texto ?? d.v), [1, '4b', '4a']);
});

// ---- Datos preparados y dibujo -------------------------------------------------------

test('los datos preparados son lo que dicen ser', () => {
	for (let i = 0; i < 40; i++) {
		const sesion = new Sesion(simple, { variante: 'insercion' });
		const pedir = tipo => {
			sesion.ejecutar('generar', { tipo });
			return valores(sesion.modelo.casillas);
		};
		for (let k = 0; k < i; k++) {
			sesion.modelo.azar(9);
		}
		assert.equal(new Set(pedir('azar')).size, 7);
		assert.equal(inversiones(pedir('ordenados')), 0);
		assert.equal(inversiones(pedir('reves')), 21);
		const casi = inversiones(pedir('casi'));
		assert.ok(casi >= 1 && casi <= 2, `casi ordenados con ${casi} parejas al revés`);
		const repetidos = pedir('repetidos');
		assert.equal(repetidos.length, 7);
		assert.equal(new Set(repetidos).size, 3);
	}
});

test('el dibujo enseña cada valor en su casilla, y el que está en alto encima del hueco', () => {
	for (const variante of VARIANTES) {
		for (const lista of [[6, 3, 8, 2, 7, 4], [5, 5, 1], [2, 1]]) {
			for (const cuadro of ordenar(variante, lista).sesion.traza) {
				const piezas = [...cuadro.figura.piezas.values()];
				const barras = piezas.filter(p => p.tipo === 'barra');
				assert.equal(barras.length, lista.length, cuadro.clave);
				assert.equal(new Set(barras.map(b => b.x)).size, lista.length, `${cuadro.clave}: dos barras en la misma columna`);
				const enAlto = barras.filter(b => b.y + b.h / 2 !== 0);
				assert.equal(enAlto.length, ['insercion.saca', 'insercion.corre'].includes(cuadro.clave) ? 1 : 0, cuadro.clave);
				const usados = piezas.map(p => p.estado).filter(Boolean);
				usados.forEach(e => assert.ok(simple.variantes[variante].estados.includes(e), `${variante}: ${e} no está en la leyenda`));
			}
		}
	}
});
