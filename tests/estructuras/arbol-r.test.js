import test from 'node:test';
import assert from 'node:assert/strict';
import arbolR from '../../sitio/app/estructuras/espaciales/arbol-r/index.js';
import { TOPE } from '../../sitio/app/estructuras/espaciales/arbol-r/modelo.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { crearAzar } from '../../sitio/app/nucleo/azar.js';
import { alAzar } from '../kit/bateria.js';

// La referencia es un árbol R escrito otra vez, sobre listas: una hoja es una lista
// de letras; cualquier otro nodo, una lista de nodos. Las cajas no se guardan: se
// calculan cada vez a partir de las letras que hay dentro.

const SEMILLAS = Array.from({ length: 20 }, (_, i) => i + 1);
const [MAXIMO, MINIMO] = [4, 2];

const letrasDe = arbol => [arbol].flat(Infinity);
const alturaDe = arbol => (Array.isArray(arbol) ? 1 + Math.max(-1, ...arbol.map(alturaDe)) : -1);
const envolver = (rects, arbol) => letrasDe(arbol).map(l => rects.get(l)).reduce((a, b) => [Math.min(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.max(a[3], b[3])]);
const area = ([a, b, c, d]) => (b - a) * (d - c);

/** Los índices que dan el valor más pequeño. */
const minimos = (lista, valor) => {
	const v = lista.map(valor);
	return lista.map((_, i) => i).filter(i => v[i] === Math.min(...v));
};

function crecer(rects, arbol, nuevo) {
	return area(envolver(rects, [arbol, nuevo])) - area(envolver(rects, arbol));
}

/** Reparte cinco entradas en dos nodos con la división cuadrática. */
function partir(rects, entradas) {
	const parejas = entradas.flatMap((a, i) => entradas.slice(i + 1).map((b, j) => [i, i + 1 + j]));
	const vacio = ([i, j]) => area(envolver(rects, [entradas[i], entradas[j]])) - area(envolver(rects, entradas[i])) - area(envolver(rects, entradas[j]));
	const [i, j] = parejas[minimos(parejas, p => -vacio(p))[0]];
	const grupos = [[entradas[i]], [entradas[j]]];
	let quedan = entradas.filter((_, k) => k !== i && k !== j);
	while (quedan.length) {
		const corto = grupos.find(g => g.length + quedan.length <= MINIMO);
		if (corto) {
			corto.push(...quedan);
			break;
		}
		const k = minimos(quedan, e => -Math.abs(crecer(rects, grupos[0], e) - crecer(rects, grupos[1], e)))[0];
		const e = quedan[k];
		quedan = quedan.filter((_, q) => q !== k);
		// Menos crecimiento; si empatan, menos área; si empatan, menos entradas.
		const clave = g => [crecer(rects, g, e), area(envolver(rects, g)), g.length];
		const [a, b] = grupos.map(clave);
		const distinto = a.findIndex((v, q) => v !== b[q]);
		grupos[distinto >= 0 && b[distinto] < a[distinto] ? 1 : 0].push(e);
	}
	return grupos;
}

/** Mete una entrada en un nodo de la altura pedida. Devuelve uno o dos nodos. */
function meter(rects, nodo, entrada, altura) {
	let nuevo;
	if (alturaDe(nodo) === altura) {
		nuevo = [...nodo, entrada];
	}
	else {
		const crecen = minimos(nodo, h => crecer(rects, h, entrada));
		const i = crecen[minimos(crecen.map(k => nodo[k]), h => area(envolver(rects, h)))[0]];
		nuevo = nodo.flatMap((h, k) => (k === i ? meter(rects, h, entrada, altura) : [h]));
	}
	return nuevo.length > MAXIMO ? partir(rects, nuevo) : [nuevo];
}

function insertar(rects, raiz, entrada, altura = 0) {
	const partes = meter(rects, raiz, entrada, altura);
	return partes.length === 1 ? partes[0] : partes;
}

/** Quita una letra. Lo que cuelga de los nodos cortos se apunta en huerfanos, con su altura. */
function quitar(nodo, letra, huerfanos) {
	if (alturaDe(nodo) === 0) {
		return nodo.filter(l => l !== letra);
	}
	return nodo.flatMap(h => {
		if (!letrasDe(h).includes(letra)) {
			return [h];
		}
		const resto = quitar(h, letra, huerfanos);
		if (resto.length >= MINIMO) {
			return [resto];
		}
		huerfanos.push(...resto.map(e => [e, alturaDe(h)]));
		return [];
	});
}

function eliminar(rects, raiz, letra) {
	const huerfanos = [];
	let arbol = quitar(raiz, letra, huerfanos);
	huerfanos.sort((a, b) => b[1] - a[1]).forEach(([e, altura]) => { arbol = insertar(rects, arbol, e, altura); });
	return alturaDe(arbol) > 0 && arbol.length === 1 ? arbol[0] : arbol;
}

// ---- Leer el modelo sin fiarse de él ----------------------------------------------------

const forma = n => n.entradas.map(e => (n.altura > 0 ? forma(e) : e.v));
const ladosDe = r => [r.x1, r.x2, r.y1, r.y2];
const clavesDe = sesion => sesion.traza.map(c => c.clave);

/** Alturas, ocupación y cajas de todo el árbol. */
function revisar(modelo, rects, contexto) {
	const nombres = [];
	const mirar = (n, altura) => {
		assert.equal(n.altura, altura, `${contexto}: altura`);
		assert.ok(n.entradas.length <= MAXIMO, `${contexto}: un nodo tiene ${n.entradas.length}`);
		assert.ok(n === modelo.raiz || n.entradas.length >= MINIMO, `${contexto}: un nodo tiene ${n.entradas.length}`);
		if (n === modelo.raiz) {
			assert.equal(n.caja, null, `${contexto}: la raíz no lleva caja`);
		}
		else {
			assert.deepEqual(ladosDe(n.caja), envolver(rects, forma(n)), `${contexto}: la caja ${n.caja.v} no es la justa`);
			nombres.push(n.caja.v);
		}
		if (altura > 0) {
			assert.ok(n.entradas.length >= 2, `${contexto}: una raíz con hijos tiene al menos dos`);
			n.entradas.forEach(h => mirar(h, altura - 1));
		}
	};
	mirar(modelo.raiz, modelo.raiz.altura);
	assert.equal(new Set(nombres).size, nombres.length, `${contexto}: dos cajas se llaman igual (${nombres.join(', ')})`);
	assert.deepEqual(modelo.fuera, [], `${contexto}: se ha quedado alguien fuera`);
}

const seTocan = (a, b) => !(a[1] < b[0] || b[1] < a[0] || a[3] < b[2] || b[3] < a[2]);
const ordenar = ([a, b, c, d]) => [Math.min(a, b), Math.max(a, b), Math.min(c, d), Math.max(c, d)];
const lista = texto => (texto === '' ? [] : texto.split(/, | y /)).sort();

/** Los nodos que hay que abrir: la raíz y todos aquellos cuya caja toca la zona. */
function abiertos(rects, arbol, zona) {
	return 1 + (alturaDe(arbol) > 0 ? arbol.filter(h => seTocan(envolver(rects, h), zona)).reduce((s, h) => s + abiertos(rects, h, zona), 0) : 0);
}

/** Aplica una operación a la referencia y la compara con lo que ha hecho el modelo. */
function crearReferencia() {
	const rects = new Map();
	let arbol = [];
	return (sesion, contexto, nombre, args) => {
		const { modelo, traza } = sesion;
		const ultimo = traza.at(-1);
		if (nombre === 'insertar') {
			const lados = ordenar([args.izquierda, args.derecha, args.abajo, args.arriba]);
			const sirve = rects.size < TOPE && area(lados) > 0 && ![...rects.values()].some(r => String(r) === String(lados));
			assert.equal(traza.length > 1, sirve, `${contexto}: ¿entra?`);
			if (sirve) {
				const letra = traza[0].datos.nuevo.texto;
				assert.ok(!rects.has(letra), `${contexto}: la letra ${letra} ya se usaba`);
				rects.set(letra, lados);
				arbol = insertar(rects, arbol, letra);
			}
		}
		if (nombre === 'eliminar' && rects.has(args.cual)) {
			arbol = eliminar(rects, arbol, args.cual);
			rects.delete(args.cual);
		}
		if (nombre === 'vaciar') {
			rects.clear();
			arbol = [];
		}
		if (nombre === 'buscar' && rects.size > 0) {
			const zona = ordenar([args.desdeX, args.hastaX, args.desdeY, args.hastaY]);
			const esperados = [...rects].filter(([, r]) => seTocan(r, zona)).map(([l]) => l).sort();
			assert.equal(ultimo.clave, esperados.length ? 'buscar.fin' : 'buscar.nada', contexto);
			assert.deepEqual(lista(ultimo.datos.cuales.texto), esperados, contexto);
			assert.equal(Number(ultimo.datos.abiertos.texto), abiertos(rects, arbol, zona), `${contexto}: nodos abiertos`);
		}
		assert.deepEqual(forma(modelo.raiz), arbol, contexto);
		assert.deepEqual(new Map(modelo.rectangulos().map(r => [r.v, ladosDe(r)]).sort()), new Map([...rects].sort()), contexto);
		if (rects.size > 0) {
			revisar(modelo, rects, contexto);
		}
	};
}

test('hace lo mismo que un árbol R escrito sobre listas', () => {
	for (const semilla of SEMILLAS) {
		alAzar(arbolR, 'guttman', { semilla, operaciones: 90, revisar: crearReferencia() });
	}
});

test('también con rectángulos grandes que se pisan mucho', () => {
	const vistas = new Set();
	for (const semilla of SEMILLAS) {
		const azar = crearAzar(semilla * 101);
		const comparar = crearReferencia();
		const sesion = new Sesion(arbolR, {});
		for (let k = 0; k < 60; k++) {
			const [x, y] = [azar.entre(0, 12), azar.entre(0, 8)];
			const [ancho, alto] = [azar.entre(1, 8), azar.entre(1, 6)];
			const dado = azar.real();
			const letras = sesion.modelo.rectangulos().map(r => r.id);
			const [nombre, args] = dado < 0.5 ? ['insertar', { izquierda: x, derecha: x + ancho, abajo: y, arriba: y + alto }]
				: dado < 0.65 || letras.length === 0 ? ['buscar', { desdeX: x + ancho, hastaX: x, desdeY: y, hastaY: y + alto }]
				: ['eliminar', { cual: azar.elegir(letras) }];
			sesion.ejecutar(nombre, args);
			clavesDe(sesion).forEach(c => vistas.add(c));
			comparar(sesion, `semilla ${semilla}, operación ${k + 1}: ${nombre} ${JSON.stringify(args)}`, nombre, args);
		}
	}
	const raras = ['elegir.empate', 'dividir.raiz', 'hallar.varias', 'hallar.noEsta', 'hallar.siEsta', 'deshacer.sigue', 'reinsertar.nodo', 'eliminar.bajaNivel', 'buscar.hueco'];
	assert.deepEqual(raras.filter(c => !vistas.has(c)), []);
});

test('al eliminar, solo se asegura que está en una caja si está de verdad', () => {
	const azar = crearAzar(7);
	const dentro = (sesion, caja) => letrasDe(forma(sesion.modelo.nodos().find(n => n.caja?.v === caja)));
	let dudas = 0;
	for (let vuelta = 0; vuelta < 60; vuelta++) {
		const lados = Array.from({ length: 13 }, () => {
			const grande = azar.real() < 0.5;
			return [azar.entre(0, 12), grande ? 8 : 1, azar.entre(0, 8), grande ? 6 : 1];
		});
		const sesion = con(...lados.map(([x, ancho, y, alto]) => [x, x + ancho, y, y + alto]));
		const cual = azar.elegir(sesion.modelo.rectangulos().filter(r => r.x2 - r.x1 === 1)).id;
		const cajas = new Map(sesion.modelo.nodos().filter(n => n.caja).map(n => [n.caja.v, dentro(sesion, n.caja.v)]));
		sesion.ejecutar('eliminar', { cual });
		for (const { clave, datos } of sesion.traza) {
			if (clave === 'hallar.una') {
				assert.ok(cajas.get(datos.cuales.texto).includes(cual), `${cual} no está en ${datos.cuales.texto}`);
			}
			dudas += clave === 'hallar.siEsta' && !cajas.get(datos.cuales.texto).includes(cual) ? 1 : 0;
		}
	}
	assert.ok(dudas > 0, 'ninguna búsqueda ha pasado por una rama equivocada');
});

test('las preguntas tienen la respuesta correcta y los números son ciertos', () => {
	const numero = dato => Number(dato.texto.replace('−', '-'));
	const comprobar = {
		'elegir.menos': ({ datos, respuesta }) => {
			const crecen = datos.crecen.texto.split('; ').map(t => t.split(', '));
			const menor = Math.min(...crecen.map(([, n]) => Number(n)));
			assert.deepEqual(crecen.filter(([, n]) => Number(n) === menor).map(([c]) => c), [datos.elegida.texto]);
			assert.equal(respuesta.opciones[respuesta.correcta], datos.elegida.texto);
		},
		'dividir.semillas': ({ datos, respuesta }) => {
			assert.ok(numero(datos.sobra) > 0);
			assert.ok(!respuesta || respuesta.opciones[respuesta.correcta] === `${datos.a.texto} y ${datos.b.texto}`);
		},
		'dividir.siguiente': ({ datos, respuesta }) => {
			assert.equal(respuesta, numero(datos.enA) < numero(datos.enB) ? 0 : 1);
			assert.equal(datos.semilla.texto, [datos.a, datos.b][respuesta].texto);
		},
		'dividir.empate': ({ datos, respuesta }) => {
			assert.equal(datos.enA.texto, datos.enB.texto);
			assert.equal(respuesta, undefined);
		},
		'quitar.corto': ({ respuesta }) => assert.equal(respuesta, 1),
		'quitar.basta': ({ datos, respuesta }) => {
			assert.ok(numero(datos.quedan) >= MINIMO);
			assert.equal(respuesta, 0);
		}
	};
	comprobar['dividir.ultima'] = comprobar['dividir.siguiente'];
	for (const semilla of SEMILLAS) {
		alAzar(arbolR, 'guttman', { semilla: semilla + 100, operaciones: 80, revisar: ({ traza }, contexto) => traza.forEach((c, i) => {
			assert.doesNotThrow(() => comprobar[c.clave]?.(c), `${contexto}, paso ${i + 1} (${c.clave})`);
		}) });
	}
});

const con = (...rectangulos) => {
	const sesion = new Sesion(arbolR, {});
	rectangulos.forEach(([izquierda, derecha, abajo, arriba]) => sesion.ejecutar('insertar', { izquierda, derecha, abajo, arriba }));
	return sesion;
};

test('una división hecha a mano', () => {
	// Dos pegados a la izquierda, dos a la derecha y uno en medio, más cerca de la derecha.
	const sesion = con([0, 2, 0, 2], [0, 2, 3, 5], [16, 18, 0, 2], [16, 18, 3, 5], [12, 14, 1, 3]);
	assert.deepEqual(clavesDe(sesion), ['insertar.llega', 'colocar.noCabe', 'dividir.semillas', 'dividir.siguiente', 'dividir.siguiente', 'dividir.ultima', 'dividir.raiz']);
	// A y D dejan 18 × 5 − 8 = 82 cuadros vacíos, los mismos que B y C: gana la primera pareja.
	assert.equal(sesion.traza[2].datos.sobra.texto, '82');
	assert.deepEqual(forma(sesion.modelo.raiz), [['A', 'B'], ['D', 'C', 'E']]);
	assert.deepEqual(sesion.modelo.raiz.entradas.map(n => ladosDe(n.caja)), [[0, 2, 0, 5], [12, 18, 0, 5]]);
});

test('los empates se deshacen por área, por cantidad o por orden', () => {
	const casos = [
		['que ocupa menos', [[10, 12, 2, 7], [9, 17, 5, 10], [2, 5, 4, 5], [10, 18, 0, 6], [9, 17, 2, 8], [1, 3, 2, 4], [9, 10, 2, 6], [0, 6, 1, 3], [2, 4, 3, 9], [2, 10, 0, 2]]],
		['que tiene menos', [[7, 8, 4, 6], [6, 10, 3, 4], [1, 5, 5, 7], [10, 12, 3, 5], [4, 5, 7, 8], [3, 5, 5, 6], [5, 9, 6, 8], [3, 7, 8, 10]]],
		['por elegir uno', [[2, 4, 1, 2], [3, 7, 7, 9], [3, 5, 5, 6], [1, 4, 3, 5], [9, 10, 2, 3]]]
	];
	for (const [motivo, rectangulos] of casos) {
		const comparar = crearReferencia();
		const sesion = new Sesion(arbolR, {});
		const motivos = [];
		for (const [izquierda, derecha, abajo, arriba] of rectangulos) {
			const args = { izquierda, derecha, abajo, arriba };
			sesion.ejecutar('insertar', args);
			comparar(sesion, motivo, 'insertar', args);
			motivos.push(...sesion.traza.filter(c => c.clave === 'dividir.empate').map(c => c.datos.motivo.texto));
		}
		assert.ok(motivos.includes(motivo), `${motivo}: ${motivos}`);
	}
});

test('una zona puede tocar solo un borde, ser un punto o ir al revés', () => {
	const sesion = con([2, 4, 2, 4], [8, 10, 2, 4]);
	const buscar = (desdeX, hastaX, desdeY, hastaY) => {
		sesion.ejecutar('buscar', { desdeX, hastaX, desdeY, hastaY });
		return lista(sesion.traza.at(-1).datos.cuales.texto);
	};
	assert.deepEqual(buscar(4, 8, 4, 9), ['A', 'B']);
	assert.deepEqual(buscar(3, 3, 3, 3), ['A']);
	assert.deepEqual(buscar(9, 5, 3, 0), ['B']);
	assert.deepEqual(buscar(5, 7, 0, 14), []);
});

test('de lleno a vacío, en cualquier orden', () => {
	for (const semilla of SEMILLAS) {
		const azar = crearAzar(semilla * 53);
		const comparar = crearReferencia();
		const sesion = new Sesion(arbolR, {});
		const hacer = (nombre, args) => {
			sesion.ejecutar(nombre, args);
			comparar(sesion, `semilla ${semilla}, ${nombre} ${JSON.stringify(args)}`, nombre, args);
		};
		while (sesion.modelo.rectangulos().length < TOPE) {
			const [x, y] = [azar.entre(0, 17), azar.entre(0, 11)];
			hacer('insertar', { izquierda: x, derecha: x + azar.entre(1, 3), abajo: y, arriba: y + azar.entre(1, 3) });
		}
		hacer('insertar', { izquierda: 0, derecha: 20, abajo: 0, arriba: 14 });
		assert.deepEqual(clavesDe(sesion), ['lleno']);
		while (sesion.modelo.rectangulos().length > 0) {
			hacer('eliminar', { cual: azar.elegir(sesion.modelo.rectangulos()).id });
		}
		assert.equal(sesion.modelo.raiz.altura, 0);
	}
});
