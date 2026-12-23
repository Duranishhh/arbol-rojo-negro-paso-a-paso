import test from 'node:test';
import assert from 'node:assert/strict';
import torneo from '../../sitio/app/estructuras/monticulos/arbol-torneo/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = Array.from({ length: 20 }, (_, i) => i + 1);
const LETRAS = 'ABCDEFGH';

// ---- Referencia: las listas en arreglos y mirar todos los primeros cada vez ------

const leer = escrito => escrito.split('/').map(t => (t.match(/-?\d+/g) || []).map(Number).sort((a, b) => a - b));

/** Quita y devuelve [valor, lista] del menor de los primeros; en un empate, la lista que va antes. */
function sacarMenor(listas) {
	let mejor = -1;
	listas.forEach((lista, f) => {
		if (lista.length && (mejor < 0 || lista[0] < listas[mejor][0])) {
			mejor = f;
		}
	});
	return mejor < 0 ? null : [listas[mejor].shift(), mejor];
}

const potenciaDesde = n => 2 ** Math.max(1, Math.ceil(Math.log2(n)));

/** El que gana entre las hojas que caen bajo el nodo i, por fuerza bruta. */
function mejorBajo(m, i) {
	let hojas = [i];
	while (hojas[0] < m.ancho) {
		hojas = hojas.flatMap(k => [2 * k, 2 * k + 1]);
	}
	return hojas.map(k => m.hojas[k - m.ancho]).reduce((a, b) => (b.v < a.v ? b : a));
}

const igual = (a, b) => a.v === b.v && (a.v === Infinity || a.lista === b.lista);

function revisarNodos(m, idVariante, contexto) {
	for (let i = 1; i < m.ancho; i++) {
		const [a, b] = [mejorBajo(m, 2 * i), mejorBajo(m, 2 * i + 1)];
		const esperado = idVariante === 'ganadores' ? mejorBajo(m, i) : igual(mejorBajo(m, i), a) ? b : a;
		assert.ok(igual(m.nodos[i], esperado), `${contexto}: en el nodo ${i} hay ${m.nodos[i].v} y debería haber ${esperado.v}`);
	}
	if (m.ancho) {
		assert.ok(igual(m.campeon, mejorBajo(m, 1)), `${contexto}: el campeón no es el menor`);
	}
}

// ---- Pruebas ---------------------------------------------------------------------

for (const idVariante of ['ganadores', 'perdedores']) {
	test(`el torneo de ${idVariante} saca siempre al menor de los primeros`, () => {
		for (const semilla of SEMILLAS) {
			let listas = [];
			let salida = [];
			alAzar(torneo, idVariante, { semilla, operaciones: 60, revisar(sesion, contexto, nombre, args) {
				const m = sesion.modelo;
				if (nombre === 'jugar' || nombre === 'vaciar') {
					listas = nombre === 'jugar' ? leer(args.listas) : [];
					salida = [];
				}
				if (nombre === 'cambiar') {
					listas[LETRAS.indexOf(args.lista)][0] = args.valor;
				}
				for (let quedan = nombre === 'extraer' ? 1 : nombre === 'mezclar' ? Infinity : 0; quedan > 0; quedan--) {
					const sale = sacarMenor(listas);
					if (!sale) {
						break;
					}
					salida.push(sale);
				}
				assert.deepEqual(m.salida.map(d => [d.v, d.lista]), salida, contexto);
				assert.deepEqual(m.listas.map((lista, f) => [m.hojas[f], ...lista].map(d => d.v).filter(Number.isFinite)), listas, contexto);
				revisarNodos(m, idVariante, contexto);
			} });
		}
	});

	test(`el torneo de ${idVariante} compara una vez por ronda al sacar y listas menos una al empezar`, () => {
		for (const semilla of SEMILLAS) {
			alAzar(torneo, idVariante, { semilla, operaciones: 40, revisar(sesion, contexto, nombre) {
				const { ancho } = sesion.modelo;
				const { comparaciones, nodos } = sesion.traza.at(-1).cuenta;
				if (nombre === 'jugar') {
					assert.equal(ancho, potenciaDesde(sesion.modelo.listas.length), contexto);
					assert.equal(comparaciones, ancho - 1, contexto);
				}
				if (nombre === 'extraer' && sesion.traza.length > 1) {
					assert.equal(comparaciones, Math.log2(ancho), contexto);
					assert.equal(nodos, Math.log2(ancho) * (idVariante === 'ganadores' ? 2 : 1), contexto);
				}
			} });
		}
	});
}

const jugar = (idVariante, listas, acciones = []) => {
	const sesion = new Sesion(torneo, { variante: idVariante });
	sesion.ejecutarVarias([['jugar', { listas }], ...acciones], Infinity);
	return sesion;
};

test('la mezcla completa sale ordenada y los empates respetan el orden de las listas', () => {
	for (const idVariante of ['ganadores', 'perdedores']) {
		const { modelo } = jugar(idVariante, '3 3 8 / 1 3 / 3 5 / 0 9 9', [['mezclar', {}]]);
		assert.deepEqual(modelo.salida.map(d => `${d.v}${LETRAS[d.lista]}`), ['0D', '1B', '3A', '3A', '3B', '3C', '5C', '8A', '9D', '9D']);
		assert.equal(modelo.campeon.v, Infinity);
	}
});

test('en el de perdedores nadie está dos veces, y el campeón no está en ningún nodo', () => {
	for (const semilla of SEMILLAS) {
		alAzar(torneo, 'perdedores', { semilla, operaciones: 40, revisar({ modelo: m }, contexto) {
			const guardados = [...m.nodos.slice(1), m.campeon].filter(Boolean).map(d => d.lista);
			assert.deepEqual(guardados.sort((a, b) => a - b), m.hojas.map((_, f) => f), contexto);
			assert.ok(m.pasan.every(d => !d), `${contexto}: alguien se ha quedado a medio camino`);
		} });
	}
});

test('al sacar solo cambian los nodos del camino del campeón', () => {
	const { modelo: antes } = jugar('ganadores', '7 21 / 12 14 / 9 30 / 4 11 / 16 18 / 5 25 / 13 19 / 8 10');
	const { modelo: despues } = jugar('ganadores', '7 21 / 12 14 / 9 30 / 4 11 / 16 18 / 5 25 / 13 19 / 8 10', [['extraer', {}]]);
	const cambian = antes.nodos.flatMap((d, i) => (d && despues.nodos[i].id !== d.id ? [i] : []));
	assert.deepEqual(cambian, [1, 2, 5]);
});

test('las listas desordenadas se ordenan antes de empezar', () => {
	const sesion = jugar('ganadores', '9 2 5 / 7 / 3 1');
	assert.equal(sesion.trazaDe(0)[0].clave, 'jugar.ordena');
	assert.equal(sesion.trazaDe(0)[0].datos.listas.texto, 'A y C');
	assert.equal(sesion.modelo.campeon.v, 1);
});

test('cambiar una hoja avisa cuando la salida ya no va a quedar ordenada', () => {
	const cambiar = (listas, sacados, lista, valor) => {
		const sesion = jugar('ganadores', listas, [...Array(sacados).fill(['extraer', {}]), ['cambiar', { lista, valor }]]);
		return sesion.trazaDe(sacados + 1).map(paso => paso.clave);
	};
	assert.ok(cambiar('4 6 / 5', 0, 'A', 9).includes('cambiar.desordena'));
	assert.ok(cambiar('4 6 / 5', 1, 'B', 1).includes('cambiar.tarde'));
	assert.deepEqual(cambiar('4 6 / 5', 0, 'A', 4), ['cambiar.igual']);
	assert.deepEqual(cambiar('4 6 / 5', 0, 'A', 5), ['cambiar.hoja', 'repetir.empateFinal']);
});

test('al sacarlos a todos solo se cuentan los valores que salen en ese momento', () => {
	const sesion = jugar('perdedores', '1 4 / 2 / 3', [['extraer', {}], ['mezclar', {}]]);
	const { clave, datos } = sesion.trazaDe(2).at(-1);
	assert.equal(clave, 'mezclar.fin');
	assert.equal(Number(datos.cuantos.texto ?? datos.cuantos), 3);
	assert.equal(Number(datos.comparaciones.texto ?? datos.comparaciones), 6);
});
