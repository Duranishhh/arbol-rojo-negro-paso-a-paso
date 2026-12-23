import test from 'node:test';
import assert from 'node:assert/strict';
import mezcla from '../../sitio/app/estructuras/ordenacion/ordenacion-mezcla/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { crearAzar } from '../../sitio/app/nucleo/azar.js';
import { seLogra } from '../../sitio/app/nucleo/reto.js';
import { alAzar } from '../kit/bateria.js';

const VARIANTES = { arribaAbajo: 8, abajoArriba: 10 };

// ---- Referencias ----------------------------------------------------------------

/** El sort de JavaScript respeta a los iguales, así que también sirve para comprobar eso. */
const ordenados = datos => [...datos].sort((a, b) => a.v - b.v);
const valores = datos => datos.map(d => d.v);
const ids = datos => datos.map(d => d.id);
const crecientes = numeros => [...numeros].sort((a, b) => a - b);

/** Comparaciones que cuesta mezclar dos tramos en orden: una por cada valor que pasa mientras quede alguien en los dos. */
function costeDeMezclar(izquierda, derecha) {
	const [i, d] = [crecientes(izquierda), crecientes(derecha)];
	const ultimoDeI = i.at(-1);
	const ultimoDeD = d.at(-1);
	// El tramo que se acaba primero es el que tiene el último más pequeño (si empatan, el izquierdo).
	return ultimoDeI <= ultimoDeD ? i.length + d.filter(v => v < ultimoDeI).length : d.length + i.filter(v => v <= ultimoDeD).length;
}

/** Partiendo por la mitad, con uno más a la izquierda si son impares. */
function comparacionesPartiendo(lista) {
	if (lista.length < 2) {
		return 0;
	}
	const medio = Math.ceil(lista.length / 2);
	const [izquierda, derecha] = [lista.slice(0, medio), lista.slice(medio)];
	return comparacionesPartiendo(izquierda) + comparacionesPartiendo(derecha) + costeDeMezclar(izquierda, derecha);
}

function comparacionesDoblando(lista) {
	let total = 0;
	for (let t = 1; t < lista.length; t *= 2) {
		for (let i = 0; i + t < lista.length; i += 2 * t) {
			total += costeDeMezclar(lista.slice(i, i + t), lista.slice(i + t, i + 2 * t));
		}
	}
	return total;
}

const COMPARACIONES = { arribaAbajo: comparacionesPartiendo, abajoArriba: comparacionesDoblando };

function sesionCon(variante, lista) {
	const sesion = new Sesion(mezcla, { variante });
	sesion.ejecutar('cargar', { valores: lista });
	return sesion;
}

function ordenar(variante, lista) {
	const sesion = sesionCon(variante, lista);
	sesion.ejecutar('ordenar');
	const claves = sesion.traza.map(c => c.clave);
	return { sesion, modelo: sesion.modelo, traza: sesion.traza, claves, cuenta: sesion.traza.at(-1).cuenta };
}

function listasAlAzar(cuantas, maximo) {
	const azar = crearAzar(2025);
	return Array.from({ length: cuantas }, (_, k) => {
		const tope = k % 3 === 0 ? 4 : 99;
		return Array.from({ length: azar.entre(2, maximo) }, () => azar.entre(1, tope));
	});
}

// ---- Al azar --------------------------------------------------------------------

for (const variante of Object.keys(VARIANTES)) {
	test(`${variante}: ordena lo mismo que el sort de siempre y respeta a los iguales`, () => {
		for (let semilla = 1; semilla <= 20; semilla++) {
			let llegada = new Sesion(mezcla, { variante }).modelo.casillas;
			alAzar(mezcla, variante, { semilla, operaciones: 50, revisar(sesion, contexto, nombre) {
				const { modelo: m } = sesion;
				if (nombre === 'cargar' || nombre === 'generar') {
					llegada = [...m.casillas];
					assert.equal(m.terminado, false, contexto);
					return;
				}
				assert.ok(m.auxiliar.every(d => d === null), `${contexto}: queda algo en el auxiliar`);
				assert.deepEqual(ids(m.casillas).sort(), ids(llegada).sort(), `${contexto}: se ha perdido algún valor`);
				if (nombre === 'ordenar') {
					assert.equal(m.terminado, true, contexto);
				}
				if (m.terminado) {
					assert.deepEqual(ids(m.casillas), ids(ordenados(llegada)), contexto);
				}
			} });
		}
	});

	test(`${variante}: hace justo las comparaciones que salen a mano`, () => {
		for (const lista of listasAlAzar(150, VARIANTES[variante])) {
			const { cuenta, modelo } = ordenar(variante, lista);
			assert.deepEqual(valores(modelo.casillas), crecientes(lista), `${lista}`);
			assert.equal(cuenta.comparaciones, COMPARACIONES[variante](lista), `${lista}`);
			// El tope de los libros partiendo por la mitad es n·⌈log n⌉ − 2^⌈log n⌉ + 1.
			// Por vueltas puede pasarse un poco, porque los tramos no siempre son parejos.
			const niveles = Math.ceil(Math.log2(lista.length));
			const tope = variante === 'arribaAbajo' ? lista.length * niveles - 2 ** niveles + 1 : (lista.length - 1) * niveles;
			assert.ok(cuenta.comparaciones <= tope, `${lista}`);
		}
	});

	test(`${variante}: en ningún paso se pierde un valor, y lo que se dibuja es lo que hay`, () => {
		for (const lista of [[5, 2, 8, 6, 7, 1, 4, 3], [9, 4, 7, 1, 6], [5, 5, 1], [2, 1], [7]]) {
			const { traza } = ordenar(variante, lista);
			for (const { figura, clave } of traza) {
				const piezas = [...figura.piezas.values()];
				const dibujados = piezas.filter(p => p.tipo === 'valor');
				assert.equal(new Set(dibujados.map(p => p.id)).size, lista.length, `${lista}, ${clave}`);
				const casillas = piezas.filter(p => p.tipo === 'casilla');
				for (const v of dibujados) {
					const debajo = casillas.filter(c => c.x === v.x && c.y === v.y);
					assert.equal(debajo.length, 1, `${lista}, ${clave}: ${v.texto} no está en una casilla`);
					assert.notEqual(debajo[0].tono, 'vacio', `${lista}, ${clave}: ${v.texto} está en una casilla pintada como vacía`);
				}
			}
		}
	});
}

// ---- Lo que promete cada variante ---------------------------------------------------

test('de abajo arriba: tras k vueltas, cada tramo de 2 elevado a k está en orden', () => {
	for (const lista of listasAlAzar(60, 10)) {
		const sesion = sesionCon('abajoArriba', lista);
		for (let tamano = 2; !sesion.modelo.terminado; tamano *= 2) {
			sesion.ejecutar('vuelta');
			const esperado = Array.from({ length: Math.ceil(lista.length / tamano) }, (_, k) => crecientes(lista.slice(k * tamano, (k + 1) * tamano))).flat();
			assert.deepEqual(valores(sesion.modelo.casillas), esperado, `${lista}, tramos de ${tamano}`);
			assert.equal(sesion.modelo.terminado, tamano >= lista.length, `${lista}, tramos de ${tamano}`);
			// Todos van al auxiliar y vuelven, estén como estén.
			assert.equal(sesion.traza.at(-1).cuenta.movimientos, 2 * lista.length, `${lista}`);
		}
	}
});

test('de arriba abajo: se parte una vez menos que valores hay, y siempre primero la izquierda', () => {
	for (let n = 2; n <= 8; n++) {
		const alReves = Array.from({ length: n }, (_, i) => n - i);
		const { sesion, claves, traza } = ordenar('arribaAbajo', alReves);
		assert.equal(claves.filter(c => c.startsWith('parte.')).length, n - 1, `${n} valores`);
		assert.equal(claves.filter(c => c === 'mezcla.vuelve' || c.startsWith('pareja.')).length, n - 1, `${n} valores`);
		assert.deepEqual(sesion.modelo.raiz, { desde: 0, hasta: n - 1, enOrden: true, partes: null });
		// Las parejas se van encontrando de izquierda a derecha, así que bajan de valor.
		const parejas = traza.filter(c => c.clave.startsWith('pareja.')).map(c => Number(c.datos.a.texto));
		assert.deepEqual(parejas, crecientes(parejas).reverse(), `${n} valores`);
		if (n > 2) {
			const vuelta = traza.findLast(c => c.clave === 'mezcla.vuelve').datos.valores.texto;
			assert.deepEqual(vuelta.split(/, | y /).map(Number), crecientes(alReves), `${n} valores`);
		}
	}
});

test('en cada mezcla, el resto pasa sin comparar y ya estaba en orden', () => {
	for (const variante of Object.keys(VARIANTES)) {
		for (const lista of listasAlAzar(60, VARIANTES[variante])) {
			const { traza } = ordenar(variante, lista);
			traza.forEach((cuadro, i) => {
				if (cuadro.clave.startsWith('mezcla.resto')) {
					assert.equal(cuadro.cuenta.comparaciones, traza[i - 1].cuenta.comparaciones, `${variante}, ${lista}`);
				}
			});
		}
	}
});

test('lo que se cuenta al elegir y al acabar cada vuelta es verdad, y la respuesta también', () => {
	for (const variante of Object.keys(VARIANTES)) {
		for (const lista of listasAlAzar(60, VARIANTES[variante])) {
			for (const { clave, datos, respuesta } of ordenar(variante, lista).traza) {
				const valor = nombre => Number.parseInt(datos[nombre].texto, 10);
				if (['mezcla.elige', 'mezcla.agota', 'mezcla.igual'].includes(clave)) {
					const pasa = valor('a') <= valor('b') ? 'a' : 'b';
					assert.equal(datos.menor.id, datos[pasa].id, `${variante}, ${lista}, ${clave}`);
					assert.equal(respuesta, pasa === 'a' ? 0 : 1, `${variante}, ${lista}, ${clave}`);
					assert.equal(clave === 'mezcla.igual', valor('a') === valor('b'), `${variante}, ${lista}, ${clave}`);
				}
				if (clave === 'vuelta.fin' || clave === 'vuelta.ultima') {
					assert.equal(clave === 'vuelta.ultima', 2 * valor('antes') >= lista.length, `${lista}, ${clave}`);
					assert.equal(respuesta, clave === 'vuelta.ultima' ? 1 : 0, `${lista}, ${clave}`);
				}
			}
		}
	}
});

test('los retos aceptan cualquier respuesta que cumpla lo que piden, y no las que hacen trampa', () => {
	const intentar = (variante, reto, lista) => seLogra(mezcla.variantes[variante].retos[reto], ordenar(variante, lista).sesion);
	assert.ok(intentar('arribaAbajo', 0, [1, 2, 3, 4, 5, 7, 6, 8]), 'desordenados sin que cambie ninguna pareja');
	assert.ok(intentar('arribaAbajo', 0, [5, 6, 7, 8, 1, 2, 3, 4]), 'la mitad derecha pasa entera primero');
	assert.ok(!intentar('arribaAbajo', 0, [1, 2, 3, 4, 5, 6, 7, 8]), 'ya estaban ordenados');
	assert.ok(intentar('abajoArriba', 1, [3, 4, 1, 2, 5, 6, 7, 8]), 'desordenados sin que cambie ninguna pareja');
	assert.ok(!intentar('abajoArriba', 1, [1, 2, 3, 4, 5, 6, 7, 8]), 'ya estaban ordenados');
});

test('con dos iguales, el que llegó antes sigue delante', () => {
	for (const variante of Object.keys(VARIANTES)) {
		const { modelo, claves } = ordenar(variante, [5, 8, 5, 2]);
		assert.deepEqual(modelo.casillas.map(d => d.texto ?? d.v), [2, '5a', '5b', 8]);
		assert.ok(claves.includes('mezcla.igual') && claves.includes('repetidos.conservan'));
	}
});

test('ya ordenados, hace menos comparaciones pero los mismos movimientos', () => {
	for (const variante of Object.keys(VARIANTES)) {
		const enOrden = ordenar(variante, [1, 2, 3, 4, 5, 6, 7, 8]).cuenta;
		const peor = ordenar(variante, [1, 5, 3, 7, 2, 6, 4, 8]).cuenta;
		assert.equal(enOrden.comparaciones, 12);
		assert.equal(peor.comparaciones, 17);
		assert.equal(enOrden.movimientos, 48);
		assert.equal(peor.movimientos, 48);
	}
});
