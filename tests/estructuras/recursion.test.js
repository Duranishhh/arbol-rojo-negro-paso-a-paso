import test from 'node:test';
import assert from 'node:assert/strict';
import recursion from '../../sitio/app/estructuras/fundamentos/recursion/index.js';
import { TOPE } from '../../sitio/app/estructuras/fundamentos/recursion/modelo-factorial.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { crearAzar } from '../../sitio/app/nucleo/azar.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = Array.from({ length: 20 }, (_, i) => i + 1);

// ---- Ayudas -----------------------------------------------------------------------

function hacer(variante, operaciones, parametros) {
	const sesion = new Sesion(recursion, { variante, parametros });
	operaciones.forEach(([nombre, args = {}]) => sesion.ejecutar(nombre, args));
	return sesion;
}

const claves = sesion => sesion.traza.map(c => c.clave);
const veces = (sesion, clave) => claves(sesion).filter(c => c === clave).length;

/** Ejecuta con un espía que ve el modelo en cada paso, no solo al final. */
function espiar(variante, operaciones, mirar, parametros) {
	const sesion = new Sesion(recursion, { variante, parametros });
	const { fotograma } = sesion;
	sesion.fotograma = (clave, ...resto) => {
		mirar(sesion.modelo, clave, ...resto);
		return fotograma.call(sesion, clave, ...resto);
	};
	operaciones.forEach(([nombre, args = {}]) => sesion.ejecutar(nombre, args));
	return sesion;
}

/** En una pila, entre un paso y el siguiente solo entra o sale la cima. */
function revisarPila(antes, ahora, contexto) {
	const comunes = antes.filter((id, i) => ahora[i] === id).length;
	assert.equal(comunes, Math.min(antes.length, ahora.length), `${contexto}: se ha tocado un marco que no era la cima`);
	// Solo se quitan dos a la vez cuando la frase lo dice.
	const cuantos = contexto.startsWith('hanoi.vuelven') ? 2 : 1;
	assert.ok(Math.abs(antes.length - ahora.length) <= cuantos, `${contexto}: de ${antes.length} a ${ahora.length} marcos de golpe`);
}

// ---- Factorial --------------------------------------------------------------------

const factorial = n => Array.from({ length: n }, (_, i) => i + 1).reduce((a, b) => a * b, 1);

test('el factorial es el producto, con recursión y con bucle', () => {
	for (const semilla of SEMILLAS) {
		alAzar(recursion, 'factorial', { semilla, revisar(sesion, contexto, nombre, { n } = {}) {
			const { pedido, marcos } = sesion.modelo;
			const { cuenta } = sesion.traza.at(-1);
			assert.equal(marcos.length, 0, `${contexto}: la pila tiene que acabar vacía`);
			if (nombre === 'bucle') {
				assert.equal(pedido.respuesta.v, factorial(n), contexto);
				assert.deepEqual([cuenta.llamadas, cuenta.altura], [1, 1], contexto);
				return;
			}
			const cabe = nombre === 'calcular' && n <= TOPE;
			assert.equal(claves(sesion).includes('desborda'), !cabe, contexto);
			if (cabe) {
				assert.equal(pedido.respuesta.v, factorial(n), contexto);
				assert.deepEqual([cuenta.llamadas, cuenta.altura], [Math.max(1, n), Math.max(1, n)], contexto);
			}
			else {
				assert.equal(pedido.respuesta, null, contexto);
				assert.equal(cuenta.altura, TOPE, contexto);
			}
		} });
	}
});

test('la cuenta escrita da siempre lo mismo y sigue a la pila', () => {
	for (let n = 0; n <= TOPE; n++) {
		const { modelo } = hacer('factorial', [['calcular', { n }]]);
		for (const linea of modelo.lineas) {
			const valor = linea.split(' × ').map(t => (t.startsWith('factorial de ') ? factorial(Number(t.slice(13))) : Number(t))).reduce((a, b) => a * b, 1);
			assert.equal(valor, factorial(n), `${n}: «${linea}»`);
		}
		assert.equal(modelo.lineas.length, n < 2 ? 2 : 2 * n, `renglones de ${n}`);
	}
});

test('los marcos se quitan en orden inverso al de llegada, uno a uno', () => {
	let antes = [];
	const mirar = (modelo, clave) => {
		const ahora = modelo.marcos.map(m => m.id);
		if (!clave.startsWith('desborda.')) {
			revisarPila(antes, ahora, clave);
		}
		antes = ahora;
	};
	espiar('factorial', [['calcular', { n: 6 }], ['calcular', { n: 9 }], ['sinBase'], ['bucle', { n: 5 }]], mirar);
	antes = [];
	espiar('fibonacci', [['calcular', { n: 6 }], ['recordar', { n: 6 }]], mirar);
	antes = [];
	espiar('hanoi', [['resolver']], mirar, { discos: 5 });
});

test('el caso base no multiplica nada, salvo que se haya olvidado', () => {
	const mirar = seVe => ({ marcos }, clave) => {
		marcos.filter(m => m.n < 2 && !m.lleva).forEach(m => assert.equal(m.multiplica, seVe, `${clave}, marco de ${m.n}`));
	};
	espiar('factorial', [0, 1, 4, 7].map(n => ['calcular', { n }]), mirar(false));
	espiar('factorial', [['sinBase']], mirar(true));
});

test('sin caso base siempre se desborda, y antes pasa de largo por el 1', () => {
	const sesion = hacer('factorial', [['sinBase']]);
	assert.deepEqual(claves(sesion), ['sinBase.pide', 'sinBase.encarga', 'sinBase.encarga', 'sinBase.pasa', 'sinBase.baja', 'sinBase.baja', 'desborda', 'desborda.sinBase']);
	assert.equal(sesion.modelo.pedido.respuesta, null);
});

// ---- Fibonacci --------------------------------------------------------------------

/** La serie, sumando de abajo arriba. */
function fibonacci(n) {
	let [a, b] = [0, 1];
	for (let i = 0; i < n; i++) {
		[a, b] = [b, a + b];
	}
	return a;
}

test('fibonacci da el número de la serie y gasta las llamadas que tocan', () => {
	for (const semilla of SEMILLAS) {
		alAzar(recursion, 'fibonacci', { semilla, revisar(sesion, contexto, nombre, { n }) {
			const { modelo } = sesion;
			const { llamadas, repetidas = 0, lecturas = 0, altura } = sesion.traza.at(-1).cuenta;
			assert.equal(modelo.raiz.valor, fibonacci(n), contexto);
			assert.equal(modelo.marcos.length, 0, contexto);
			assert.equal(altura, Math.max(1, n), `${contexto}: altura de la pila`);
			assert.equal(modelo.hechas().length, llamadas, `${contexto}: el árbol tiene una llamada por nodo`);
			if (nombre === 'calcular') {
				assert.equal(llamadas, 2 * fibonacci(n + 1) - 1, contexto);
				assert.equal(lecturas, 0, contexto);
			}
			else {
				assert.equal(llamadas, n < 2 ? 1 : 2 * n - 1, contexto);
				assert.equal(repetidas, 0, contexto);
				assert.equal(lecturas, Math.max(0, n - 3), contexto);
				assert.deepEqual(modelo.cuaderno.map(nota => nota?.v ?? null), n < 2 ? [null] : Array.from({ length: n - 1 }, (_, i) => fibonacci(i + 2)), contexto);
			}
		} });
	}
});

test('cada llamada del árbol vale lo que dice la serie, y pide las dos anteriores', () => {
	for (let n = 0; n <= 6; n++) {
		for (const operacion of ['calcular', 'recordar']) {
			const { modelo } = hacer('fibonacci', [[operacion, { n }]]);
			for (const nodo of modelo.hechas()) {
				assert.equal(nodo.valor, fibonacci(nodo.n));
				assert.deepEqual(nodo.hijos.map(h => h.n), nodo.n < 2 || nodo.clase === 'apuntada' ? [] : [nodo.n - 1, nodo.n - 2]);
			}
		}
	}
});

test('se llama trabajo repetido solo a lo que ya se había calculado', () => {
	for (let n = 0; n <= 6; n++) {
		const { modelo } = hacer('fibonacci', [['calcular', { n }]]);
		const vistos = new Set();
		// En el orden en que terminan: primero lo que cuelga de cada una.
		(function recorrer(nodo) {
			nodo.hijos.forEach(recorrer);
			if (nodo.n >= 2) {
				assert.equal(nodo.clase === 'repetida', vistos.has(nodo.n), `puesto ${nodo.n} al calcular ${n}`);
				vistos.add(nodo.n);
			}
		})(modelo.raiz);
	}
});

test('del cuaderno solo se lee lo que ya está apuntado', () => {
	let apuntado = [];
	const mirar = (modelo, clave, datos) => {
		if (clave === 'memo.mira') {
			const puesto = modelo.cima.n;
			assert.ok(apuntado[puesto - 2], `F${puesto} aún no estaba apuntado`);
			assert.equal(datos.v, fibonacci(puesto));
		}
		apuntado = (modelo.cuaderno || []).map(Boolean);
	};
	const sesion = espiar('fibonacci', [2, 3, 4, 5, 6].map(n => ['recordar', { n }]), mirar);
	assert.equal(veces(sesion, 'memo.mira'), 3);
});

// ---- Torres de Hanói --------------------------------------------------------------

const POSTES = ['A', 'B', 'C'];

/** Una partida como texto: el poste de cada disco, del 1 en adelante. */
const partida = modelo => Array.from({ length: modelo.discos }, (_, i) => POSTES.find(p => modelo.postes[p].some(d => d.v === i + 1))).join('');

function* jugadas(estado) {
	for (const de of POSTES) {
		const disco = estado.indexOf(de);
		for (const a of POSTES) {
			const encima = estado.indexOf(a);
			if (a !== de && disco >= 0 && (encima < 0 || encima > disco)) {
				yield [de, a, estado.slice(0, disco) + a + estado.slice(disco + 1)];
			}
		}
	}
}

/** Movimientos que faltan desde cualquier partida, por fuerza bruta: en anchura desde el final. */
function distancias(discos) {
	const meta = 'C'.repeat(discos);
	const faltan = new Map([[meta, 0]]);
	const cola = [meta];
	for (const estado of cola) {
		for (const [, , vecino] of jugadas(estado)) {
			if (!faltan.has(vecino)) {
				faltan.set(vecino, faltan.get(estado) + 1);
				cola.push(vecino);
			}
		}
	}
	return faltan;
}

test('las torres de Hanói se resuelven con los movimientos mínimos y todos son legales', () => {
	for (let discos = 1; discos <= 5; discos++) {
		const minimo = distancias(discos).get('A'.repeat(discos));
		assert.equal(minimo, 2 ** discos - 1);
		for (const operacion of ['resolver', 'movimientos']) {
			let estado = 'A'.repeat(discos);
			let hechos = 0;
			const sesion = espiar('hanoi', [[operacion]], (modelo, clave) => {
				const ahora = partida(modelo);
				if (ahora !== estado) {
					assert.ok([...jugadas(estado)].some(j => j[2] === ahora), `${clave}: de ${estado} a ${ahora} no se puede pasar`);
					hechos++;
				}
				estado = ahora;
			}, { discos });
			assert.equal(estado, 'C'.repeat(discos));
			assert.equal(hechos, minimo);
			const { movimientos, llamadas, altura } = sesion.traza.at(-1).cuenta;
			assert.deepEqual([movimientos, llamadas, altura], [minimo, minimo, discos], 'un movimiento y un marco por encargo');
		}
	}
});

test('el primer movimiento que se da por bueno es el único que acerca al final', () => {
	for (let discos = 2; discos <= 5; discos++) {
		const faltan = distancias(discos);
		const resto = 'A'.repeat(discos - 1);
		const paso = hacer('hanoi', [['movimientos']], { discos }).traza.find(c => c.clave === 'corto.primero');
		const buenos = ['B', 'C'].filter(poste => faltan.get(poste + resto) === 2 ** discos - 2);
		assert.deepEqual(buenos, [paso.datos.a.texto]);
		assert.equal(paso.respuesta, buenos[0] === 'B' ? 0 : 1);
	}
});

test('al volver a un encargo, la respuesta buena es lo que pasa después', () => {
	for (let discos = 2; discos <= 5; discos++) {
		const { traza } = hacer('hanoi', [['resolver']], { discos });
		traza.forEach(({ clave, datos, respuesta }, i) => {
			if (!clave.startsWith('hanoi.vuelve')) {
				return;
			}
			const siguiente = traza[i + 1];
			if (respuesta === 1) {
				assert.equal(siguiente.clave, 'hanoi.mueve');
				assert.equal(siguiente.datos.d.texto, datos.n.texto);
			}
			else {
				assert.equal(respuesta, 2);
				assert.match(siguiente.clave, /^hanoi\.(vuelve|fin)/);
			}
		});
	}
});

test('resolver empieza siempre de cero, aunque la torre ya esté en su sitio', () => {
	for (const previos of ['', 'AC CA', 'AC AB', 'AC AB CB AC BA BC AC']) {
		const mover = previos.split(' ').filter(Boolean).map(([de, a]) => ['mover', { de, a }]);
		for (const operacion of ['resolver', 'movimientos']) {
			const sesion = hacer('hanoi', [...mover, [operacion]]);
			assert.equal(sesion.traza.at(-1).datos.movimientos.texto, '7', `${operacion} después de «${previos}»`);
			assert.equal(claves(sesion).includes('hanoi.desdeA'), !['', 'AC CA'].includes(previos));
		}
		const corta = claves(hacer('hanoi', [...mover, ['movimientos']])).filter(c => /primero|despeja|mayor|monta/.test(c));
		assert.deepEqual(corta, ['corto.primero', 'corto.despeja', 'corto.despeja', 'corto.mayor', 'corto.monta', 'corto.monta', 'corto.monta']);
	}
});

test('a mano solo se admiten los movimientos legales', () => {
	for (const semilla of SEMILLAS) {
		let estado = null;
		alAzar(recursion, 'hanoi', { semilla, operaciones: 80, revisar(sesion, contexto, nombre, { de, a } = {}) {
			const { modelo } = sesion;
			estado ??= 'A'.repeat(modelo.discos);
			if (nombre === 'mover') {
				const legal = [...jugadas(estado)].find(j => j[0] === de && j[1] === a);
				estado = legal ? legal[2] : estado;
				assert.equal(['mover.va', 'mover.encima'].includes(claves(sesion)[0]), Boolean(legal), contexto);
			}
			if (nombre === 'resolver' || nombre === 'movimientos') {
				estado = 'C'.repeat(modelo.discos);
			}
			if (nombre === 'reiniciar') {
				estado = 'A'.repeat(modelo.discos);
			}
			assert.equal(partida(modelo), estado, contexto);
			POSTES.forEach(p => {
				const torre = modelo.postes[p].map(d => d.v);
				assert.deepEqual(torre, [...torre].sort((x, y) => y - x), `${contexto}: poste ${p}`);
			});
		} });
	}
});

test('la pista acerca siempre al final, esté como esté la partida', () => {
	for (let discos = 1; discos <= 5; discos++) {
		const faltan = distancias(discos);
		assert.equal(faltan.size, 3 ** discos, 'se llega a todas las partidas');
		for (const semilla of SEMILLAS) {
			const azar = crearAzar(semilla * 31 + discos);
			const sesion = new Sesion(recursion, { variante: 'hanoi', parametros: { discos } });
			for (let i = 0; i < 25; i++) {
				const [de, a] = azar.elegir([...jugadas(partida(sesion.modelo))]);
				sesion.ejecutar('mover', { de, a });
			}
			for (let quedan = faltan.get(partida(sesion.modelo)); quedan > 0; quedan--) {
				sesion.ejecutar('pista');
				const { clave, datos } = sesion.traza.at(-1);
				assert.equal(clave, 'pista.ahora');
				sesion.ejecutar('mover', { de: datos.de.texto, a: datos.a.texto });
				assert.equal(faltan.get(partida(sesion.modelo)), quedan - 1, `con ${discos} discos, a ${quedan} del final`);
			}
			sesion.ejecutar('pista');
			assert.deepEqual(claves(sesion), ['pista.nada']);
		}
	}
});

test('terminar a mano distingue si se ha hecho con los mínimos movimientos', () => {
	const mover = texto => texto.split(' ').map(([de, a]) => ['mover', { de, a }]);
	assert.equal(claves(hacer('hanoi', mover('AB AC BC'), { discos: 2 })).at(-1), 'mover.perfecto');
	assert.equal(claves(hacer('hanoi', mover('AC AB'), { discos: 2 })).at(-1), 'mover.va');
	assert.equal(claves(hacer('hanoi', mover('AC CB AC BC'), { discos: 2 })).at(-1), 'mover.listo');
});
