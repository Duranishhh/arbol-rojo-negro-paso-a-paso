import test from 'node:test';
import assert from 'node:assert/strict';
import bicola from '../../sitio/app/estructuras/colas/bicola/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { rellenar } from '../../sitio/app/nucleo/textos.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 25;

/** Hace una serie de operaciones y devuelve la sesión. Cada una es [nombre, valor]. */
function hacer(variante, parametros, acciones) {
	const sesion = new Sesion(bicola, { variante, parametros });
	acciones.forEach(([nombre, valor]) => sesion.ejecutar(nombre, valor === undefined ? {} : { valor }));
	return sesion;
}

const claves = sesion => sesion.traza.map(c => c.clave);

/** La referencia: un arreglo normal, con el frente en el principio. Devuelve al que sale. */
function aplicar(referencia, nombre, args, { caben, cerradas = [] }) {
	if (cerradas.includes(nombre)) {
		return undefined;
	}
	switch (nombre) {
		case 'insertarFrente': return void (referencia.length < caben && referencia.unshift(args.valor));
		case 'insertarFinal': return void (referencia.length < caben && referencia.push(args.valor));
		case 'quitarFrente': return referencia.shift();
		case 'quitarFinal': return referencia.pop();
		case 'vaciar': return void (referencia.length = 0);
		case 'capicua': return void quitarParejas(referencia);
		default: return undefined;
	}
}

function quitarParejas(referencia) {
	while (referencia.length > 1 && referencia.shift() === referencia.pop()) {
		// Se siguen quitando parejas mientras coincidan.
	}
}

const LIMITES = {
	arreglo: m => ({ caben: m.casillas.length }),
	lista: () => ({ caben: 8 }),
	entradaRestringida: () => ({ caben: 7, cerradas: ['insertarFrente'] }),
	salidaRestringida: () => ({ caben: 7, cerradas: ['quitarFinal'] })
};

for (const variante of Object.keys(bicola.variantes)) {
	test(`${variante}: guarda lo mismo y en el mismo orden que un arreglo`, () => {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			const referencia = [];
			alAzar(bicola, variante, { semilla, operaciones: 80, revisar(sesion, contexto, nombre, args) {
				const sale = aplicar(referencia, nombre, args, LIMITES[variante](sesion.modelo));
				assert.deepEqual(sesion.modelo.valores, referencia, contexto);
				const paso = sesion.traza.find(c => /sale\./.test(c.clave));
				assert.equal(paso?.datos.valor.texto, sale === undefined ? undefined : String(sale), `${contexto}: sale otro`);
			} });
		}
	});
}

test('arreglo: los punteros y el contador casan después de cada operación', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(bicola, 'arreglo', { semilla, operaciones: 80, revisar({ modelo: m }, contexto) {
			const n = m.casillas.length;
			assert.ok(m.frente >= 0 && m.frente < n && m.final >= 0 && m.final < n, `${contexto}: puntero fuera del arreglo`);
			assert.equal((m.frente + m.contador + n - 1) % n, m.final, `${contexto}: el final no está donde dice el contador`);
		} });
	}
});

test('arreglo: insertar y quitar nunca mueve a los que ya estaban', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		const casillaDe = new Map();
		alAzar(bicola, 'arreglo', { semilla, operaciones: 80, revisar({ modelo: m }, contexto) {
			m.casillas.forEach((d, i) => {
				if (d) {
					assert.equal(casillaDe.get(d.id) ?? i, i, `${contexto}: ${d.v} ha cambiado de casilla`);
					casillaDe.set(d.id, i);
				}
			});
		} });
	}
});

test('arreglo: ejercicio clásico, capacidad 9 con el frente en 5 y el final en 7', () => {
	// Los datos A, C, E, F, K, R, W, V y M del enunciado, con su número de letra.
	const [A, C, E, F, K, R, W, V, M] = [1, 3, 5, 6, 11, 18, 23, 22, 13];
	const preparada = hacer('arreglo', { capacidad: 9 }, [...[0, E, C, A].map(v => ['insertarFrente', v]), ['quitarFinal']]);
	assert.deepEqual([preparada.modelo.frente, preparada.modelo.final, preparada.modelo.valores], [5, 7, [A, C, E]]);
	[['insertarFinal', F], ['insertarFinal', K], ['insertarFrente', R], ['insertarFrente', W], ['insertarFrente', V], ['insertarFinal', M]]
		.forEach(([nombre, valor]) => preparada.ejecutar(nombre, { valor }));
	const m = preparada.modelo;
	assert.deepEqual(m.casillas.map(d => d.v), [K, M, V, W, R, A, C, E, F]);
	assert.deepEqual([m.frente, m.final, m.contador], [2, 1, 9]);
	preparada.ejecutar('insertarFrente', { valor: 99 });
	assert.deepEqual(claves(preparada), ['arreglo.llega', 'arreglo.llena']);
	assert.equal(m.contador, 9);
});

test('arreglo: retroceder desde la posición 0 lleva a la última', () => {
	const alEntrar = hacer('arreglo', { capacidad: 5 }, [['insertarFinal', 1], ['insertarFrente', 2]]);
	assert.equal(alEntrar.modelo.frente, 4);
	assert.ok(claves(alEntrar).includes('arreglo.entrar.frente.vuelta'));
	const llenas = [1, 2, 3, 4].map(v => ['insertarFinal', v]);
	const alSalir = hacer('arreglo', { capacidad: 4 }, [...llenas, ['quitarFrente'], ['insertarFinal', 5], ['quitarFinal']]);
	assert.equal(alSalir.modelo.final, 3);
	assert.ok(claves(alSalir).includes('arreglo.salir.final.vuelta'));
});

/** Lo que dice la opción que se da por buena en una pregunta. */
const respuestaBuena = ({ clave, datos, respuesta }) => rellenar(bicola.textos[clave].pregunta.opciones[respuesta], datos);

test('las preguntas dan por buena la opción que después ocurre', () => {
	const loQueOcurre = {
		arreglo: ({ datos }) => new RegExp(`posición ${datos.posicion.texto}$`),
		lista: () => /enlace anterior/,
		entradaRestringida: ({ clave }) => (clave.endsWith('frente') ? /más tiempo/ : /menos tiempo/),
		salidaRestringida: ({ datos }) => new RegExp(`^${datos.valor.texto}$`)
	};
	for (const [variante, esperada] of Object.entries(loQueOcurre)) {
		let preguntas = 0;
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			alAzar(bicola, variante, { semilla, operaciones: 60, revisar(sesion, contexto) {
				for (const cuadro of sesion.traza.filter(c => c.respuesta !== undefined)) {
					preguntas++;
					assert.match(respuestaBuena(cuadro), esperada(cuadro), contexto);
				}
			} });
		}
		assert.ok(preguntas > 0, `${variante}: no se pregunta nada`);
	}
});

test('lista: se lee igual hacia delante que hacia atrás, y no sobra ningún enlace', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(bicola, 'lista', { semilla, operaciones: 80, revisar({ modelo: m }, contexto) {
			const alReves = [];
			for (let n = m.final; n; n = n.ant) {
				alReves.push(n.v);
			}
			assert.deepEqual(alReves.reverse(), m.valores, contexto);
			assert.ok(!m.frente || (m.frente.ant === null && m.final.sig === null), `${contexto}: un extremo tiene vecino por fuera`);
		} });
	}
});

test('lista: quitar por el final cuesta lo mismo con dos nodos que con ocho', () => {
	const enlaces = [2, 5, 8].map(n => {
		const sesion = hacer('lista', {}, [...Array.from({ length: n }, (_, i) => ['insertarFinal', i]), ['quitarFinal']]);
		return sesion.traza.at(-1).cuenta.enlaces;
	});
	assert.deepEqual(enlaces, [2, 2, 2]);
});

test('arreglo: la regla de las casillas seguidas también vigila el final', () => {
	const { modelo } = hacer('arreglo', { capacidad: 5 }, [['insertarFinal', 1], ['insertarFinal', 2]]);
	const regla = bicola.variantes.arreglo.reglas.find(r => r.texto.includes('casillas seguidas'));
	assert.equal(regla.revisar(modelo), true);
	modelo.final = 3;
	assert.deepEqual(regla.revisar(modelo), ['a[3]']);
});

test('lista: con dos nodos no se pregunta por el camino más corto, porque los dos valen', () => {
	const preguntas = n => {
		const sesion = hacer('lista', {}, [...Array.from({ length: n }, (_, i) => ['insertarFinal', i]), ['quitarFinal']]);
		return sesion.traza.filter(c => c.respuesta !== undefined).length;
	};
	assert.deepEqual([1, 2, 3].map(preguntas), [0, 0, 1]);
});

test('restringidas: mientras alguien sale, no se le cuenta entre los que ya salieron', () => {
	const { modelo } = hacer('entradaRestringida', {}, [['insertarFinal', 1], ['insertarFinal', 2]]);
	modelo.sacar('frente');
	assert.match(modelo.describir(), /En la puerta de salida: 1\.$/);
	modelo.despedir();
	assert.match(modelo.describir(), /Han salido, en este orden: 1\.$/);
});

test('lista: el primero en entrar y el último en salir cambian los dos punteros, uno por paso', () => {
	const sesion = hacer('lista', {}, [['insertarFinal', 4]]);
	assert.deepEqual(claves(sesion), ['lista.nuevo', 'lista.entrar.unico', 'lista.entrar.unico.otro']);
	assert.ok(sesion.modelo.frente === sesion.modelo.final && sesion.modelo.frente.v === 4);
	sesion.ejecutar('quitarFrente');
	assert.deepEqual(claves(sesion), ['sale.frente', 'lista.salir.unico', 'lista.salir.unico.otro', 'lista.salir.libera']);
	assert.deepEqual([sesion.modelo.frente, sesion.modelo.final], [null, null]);
});

test('restringidas: solo se dibujan los últimos en salir, y entonces se dice', () => {
	const pares = n => Array.from({ length: n }, (_, i) => [['insertarFinal', i], ['quitarFrente']]).flat();
	const { modelo: pocos } = hacer('salidaRestringida', {}, pares(10));
	assert.equal(pocos.tituloDeSalidas, 'Han salido, en este orden');
	const { modelo: muchos } = hacer('salidaRestringida', {}, pares(12));
	assert.deepEqual(muchos.salieron.map(d => d.v), [2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
	assert.equal(muchos.tituloDeSalidas, 'Los 10 últimos en salir, en orden');
});

test('restringidas: la puerta cerrada no cambia nada', () => {
	for (const [variante, prohibida] of [['entradaRestringida', ['insertarFrente', 5]], ['salidaRestringida', ['quitarFinal']]]) {
		const sesion = hacer(variante, {}, [['insertarFinal', 1], ['insertarFinal', 2]]);
		const quien = () => JSON.stringify([sesion.modelo.enOrden, sesion.modelo.salieron, sesion.modelo.enPuerta, sesion.modelo.llegadas]);
		const antes = quien();
		sesion.ejecutar(prohibida[0], { valor: prohibida[1] });
		assert.equal(quien(), antes, variante);
	}
});

/** Todos los órdenes en que pueden salir 1, 2, 3 y 4 si llegan en ese orden. */
function ordenesPosibles(variante) {
	const posibles = new Set();
	const probar = acciones => {
		const { modelo } = hacer(variante, {}, acciones);
		if (modelo.salieron.length === 4) {
			posibles.add(modelo.salieron.map(d => d.v).join(''));
			return;
		}
		const { entra, sale } = modelo.puertas;
		if (modelo.llegadas < 4) {
			entra.forEach(e => probar([...acciones, [e === 'frente' ? 'insertarFrente' : 'insertarFinal', modelo.llegadas + 1]]));
		}
		if (modelo.enOrden.length > 0) {
			sale.forEach(e => probar([...acciones, [e === 'frente' ? 'quitarFrente' : 'quitarFinal']]));
		}
	};
	probar([]);
	return posibles;
}

test('restringidas: los órdenes de salida posibles son los que da Knuth', () => {
	// The Art of Computer Programming, vol. 1, 2.2.1: con cuatro datos, cada una
	// deja fuera dos de los 24 órdenes, y solo 4231 es imposible con las dos.
	const entrada = ordenesPosibles('entradaRestringida');
	const salida = ordenesPosibles('salidaRestringida');
	assert.equal(entrada.size, 22);
	assert.equal(salida.size, 22);
	assert.ok(entrada.has('4132') && !salida.has('4132'));
	assert.ok(salida.has('4213') && !entrada.has('4213'));
	assert.ok(!entrada.has('4231') && !salida.has('4231'));
});

test('entrada restringida: si no es capicúa, se para en la primera pareja distinta', () => {
	const sesion = hacer('entradaRestringida', {}, [...[3, 8, 5, 6, 3].map(v => ['insertarFinal', v]), ['capicua']]);
	assert.deepEqual(claves(sesion), ['capicua.inicio', 'capicua.iguales', 'capicua.no']);
	assert.deepEqual(sesion.modelo.valores, [5]);
	const iguales = hacer('entradaRestringida', {}, [...[-2, 0, 0, -2].map(v => ['insertarFinal', v]), ['capicua']]);
	assert.deepEqual(claves(iguales), ['capicua.inicio', 'capicua.iguales', 'capicua.iguales', 'capicua.parejas']);
});

test('entrada restringida: capicúa acierta siempre', () => {
	for (let semilla = 1; semilla <= 60; semilla++) {
		const valores = Array.from({ length: 1 + (semilla % 7) }, (_, i) => (semilla * (i + 3) * 7) % 2);
		const sesion = hacer('entradaRestringida', {}, [...valores.map(v => ['insertarFinal', v]), ['capicua']]);
		const loEs = valores.join() === [...valores].reverse().join();
		assert.equal(!claves(sesion).includes('capicua.no'), loEs, valores.join());
	}
});
