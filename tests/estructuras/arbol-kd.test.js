import test from 'node:test';
import assert from 'node:assert/strict';
import arbolKd from '../../sitio/app/estructuras/espaciales/arbol-kd/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { crearAzar } from '../../sitio/app/nucleo/azar.js';
import { alAzar } from '../kit/bateria.js';

// La referencia es una lista de puntos sueltos: el más cercano se busca midiendo
// todas las distancias y el rectángulo, mirando los puntos de uno en uno.

const SEMILLAS = 20;
const numeroDe = dato => Number(dato.texto.replace('−', '-').replace(',', '.'));
const leer = texto => texto.match(/\d+/g).map(Number);
const distancia = (p, [x, y]) => Math.hypot(p.x - x, p.y - y);
const escrito = puntos => puntos.map(p => `${p.v}:${p.x},${p.y}`).sort();
const letras = texto => (texto.match(/[A-L]/g) || []).join('');

const con = puntos => {
	const sesion = new Sesion(arbolKd);
	puntos.forEach(([x, y]) => sesion.ejecutar('insertar', { valor: `${x}, ${y}` }));
	return sesion;
};

/** Cada punto cae en el lado que le toca de todos los cortes que tiene encima. */
function revisarOrden(n, porX, limites, contexto) {
	if (!n) {
		return 0;
	}
	assert.ok(n.p, `${contexto}: queda un hueco sin rellenar`);
	const { x, y } = n.p;
	assert.ok(limites.x1 <= x && x < limites.x2 && limites.y1 <= y && y < limites.y2, `${contexto}: ${n.p.v} está fuera de su trozo`);
	const [menores, mayores] = porX ? [{ x2: x }, { x1: x }] : [{ y2: y }, { y1: y }];
	return 1 + revisarOrden(n.izq, !porX, { ...limites, ...menores }, contexto) + revisarOrden(n.der, !porX, { ...limites, ...mayores }, contexto);
}

const TODO = { x1: -Infinity, x2: Infinity, y1: -Infinity, y2: Infinity };

/** Lleva la lista de referencia al día y compara lo que contesta cada operación. */
function comparar(sesion, lista, nombre, args, contexto) {
	const m = sesion.modelo;
	const ultimo = sesion.traza.at(-1);
	const dentro = m.puntos();
	if (nombre === 'insertar') {
		const [x, y] = leer(args.valor);
		const cabe = lista.length < 12 && !lista.some(p => p.x === x && p.y === y);
		if (cabe) {
			lista.push({ v: dentro.find(p => p.x === x && p.y === y)?.v, x, y });
		}
	}
	if (nombre === 'eliminar') {
		const i = lista.findIndex(p => p.v === args.punto);
		if (i >= 0) {
			lista.splice(i, 1);
		}
	}
	if (nombre === 'vaciar') {
		lista.length = 0;
	}
	if (nombre === 'cercano' && lista.length > 0) {
		const marca = leer(args.valor);
		const mejor = Math.min(...lista.map(p => distancia(p, marca)));
		const elegido = lista.find(p => p.v === ultimo.datos.mejor.texto);
		assert.equal(distancia(elegido, marca), mejor, `${contexto}: hay un punto más cerca que ${elegido.v}`);
		assert.ok(ultimo.cuenta.distancias <= lista.length, `${contexto}: mide más de una vez el mismo punto`);
	}
	if (nombre === 'rectangulo' && lista.length > 0) {
		const [x1, x2] = [Math.min(args.x1, args.x2), Math.max(args.x1, args.x2)];
		const [y1, y2] = [Math.min(args.y1, args.y2), Math.max(args.y1, args.y2)];
		const esperados = lista.filter(p => x1 <= p.x && p.x <= x2 && y1 <= p.y && p.y <= y2);
		assert.equal(ultimo.clave, esperados.length ? 'rango.fin' : 'rango.nadie', contexto);
		assert.equal(letras(ultimo.datos.lista.texto), esperados.map(p => p.v).sort().join(''), contexto);
	}
	assert.deepEqual(escrito(m.puntos()), escrito(lista), `${contexto}: no están los mismos puntos`);
	assert.equal(revisarOrden(m.raiz, true, TODO, contexto), lista.length, contexto);
}

test('hace lo mismo que una lista de puntos', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		const lista = [];
		alAzar(arbolKd, 'puntos', { semilla, operaciones: 70, revisar: (sesion, contexto, nombre, args) => comparar(sesion, lista, nombre, args, contexto) });
	}
});

test('también con muchas coordenadas repetidas', () => {
	for (let semilla = 1; semilla <= 30; semilla++) {
		const azar = crearAzar(semilla * 131);
		const sesion = new Sesion(arbolKd);
		const lista = [];
		for (let k = 0; k < 50; k++) {
			const valor = `${azar.entre(1, 4) * 20}, ${azar.entre(1, 4) * 20}`;
			const [nombre, args] = azar.elegir([
				['insertar', { valor }], ['insertar', { valor }], ['insertar', { valor }], ['cercano', { valor: `${azar.entre(0, 99)}, ${azar.entre(0, 99)}` }],
				['rectangulo', { x1: azar.entre(0, 5) * 20, x2: azar.entre(0, 5) * 20, y1: azar.entre(0, 5) * 20, y2: azar.entre(0, 5) * 20 }],
				...(lista.length ? [['eliminar', { punto: azar.elegir(lista).v }], ['eliminar', { punto: azar.elegir(lista).v }]] : []), ['equilibrar', {}]
			]);
			sesion.ejecutar(nombre, args);
			comparar(sesion, lista, nombre, args, `semilla ${semilla}, operación ${k + 1}: ${nombre} ${JSON.stringify(args)}`);
		}
	}
});

test('lo que se descarta al buscar el más cercano no podía ganar', () => {
	const azar = crearAzar(7);
	for (let vez = 0; vez < 120; vez++) {
		const puntos = Array.from({ length: azar.entre(4, 12) }, () => [azar.entre(0, 99), azar.entre(0, 99)]);
		const sesion = con(puntos);
		const total = sesion.modelo.puntos().length;
		const marca = [azar.entre(0, 99), azar.entre(0, 99)];
		sesion.ejecutar('cercano', { valor: marca.join(', ') });
		let descartados = 0;
		for (const cuadro of sesion.traza.filter(c => c.clave === 'cerca.poda')) {
			const radio = numeroDe(cuadro.datos.radio);
			const suyos = sesion.modelo.puntos(sesion.modelo.nodos().find(n => n.p.v === cuadro.datos.hijo.texto));
			suyos.forEach(p => assert.ok(distancia(p, marca) >= radio - 0.01, `se descarta ${p.v}, que estaba más cerca`));
			descartados += suyos.length;
		}
		const fin = sesion.traza.at(-1);
		if (numeroDe(fin.datos.radio) > 0) {
			assert.equal(numeroDe(fin.datos.medidos) + descartados, total, 'cada punto se mide o se descarta');
		}
	}
});

test('el más cercano puede no ser el punto del trozo donde cae la marca', () => {
	const { escenarios } = arbolKd.variantes.puntos;
	const sesion = new Sesion(arbolKd);
	const { preparar, mostrar } = escenarios.find(e => e.muestra.includes('cerca.entra'));
	sesion.ejecutarVarias([...preparar, ...mostrar], preparar.length);
	const claves = sesion.traza.map(c => c.clave);
	const primerCruce = claves.indexOf('cerca.entra');
	assert.ok(claves.lastIndexOf('cerca.mejor') > primerCruce, 'el mejor aparece después de cruzar un corte');
	assert.ok(sesion.traza.at(-1).cuenta.distancias < sesion.modelo.puntos().length);
});

test('al eliminar sube el menor de la derecha y, si no la hay, el menor de la izquierda', () => {
	// B corta por y y no tiene a nadie encima: C y D empatan abajo, en y = 10.
	const sesion = con([[50, 50], [20, 60], [10, 10], [30, 10], [80, 80]]);
	const m = sesion.modelo;
	assert.equal(m.raiz.izq.der, null);
	sesion.ejecutar('eliminar', { punto: 'B' });
	const subido = m.raiz.izq;
	assert.equal(subido.p.y, 10);
	assert.equal(subido.izq, null, 'nadie tiene una y menor');
	assert.equal(subido.der.p.y, 10, 'el que empata queda a la derecha');
	assert.equal(sesion.traza.some(c => c.clave === 'eliminar.pasa'), true);

	// La raíz corta por x: su sustituto es el de x menor, aunque cuelgue de un nivel que corta por y.
	const otra = con([[40, 50], [70, 40], [60, 20], [55, 70], [90, 90]]);
	otra.ejecutar('eliminar', { punto: 'A' });
	assert.equal(otra.modelo.raiz.p.v, 'D');
});

test('equilibrar deja el árbol tan bajo como se puede', () => {
	for (let n = 3; n <= 12; n++) {
		const sesion = con(Array.from({ length: n }, (_, i) => [i * 8 + 1, i * 7 + 2]));
		assert.equal(sesion.modelo.altura(), n, 'en orden, el árbol es una lista');
		sesion.ejecutar('equilibrar');
		assert.equal(sesion.modelo.altura(), Math.ceil(Math.log2(n + 1)), `${n} puntos`);
		assert.equal(revisarOrden(sesion.modelo.raiz, true, TODO, `${n} puntos`), n);
	}
});

test('con empates, equilibrar elige la raíz que reparte mejor', () => {
	const sesion = con([[20, 10], [20, 30], [20, 50], [20, 70], [60, 20], [80, 40]]);
	sesion.ejecutar('equilibrar');
	// Con x = 20 quedarían 0 y 5; con x = 60, 4 y 1.
	assert.equal(sesion.modelo.raiz.p.x, 60);
	assert.ok(sesion.traza.some(c => c.clave === 'equilibrar.raizEmpate'));
	assert.equal(revisarOrden(sesion.modelo.raiz, true, TODO, 'empates'), 6);
});

test('un árbol que ya es lo más bajo posible no se rehace', () => {
	const sesion = con([[50, 50], [20, 20], [80, 80]]);
	sesion.ejecutar('equilibrar');
	assert.deepEqual(sesion.traza.map(c => c.clave), ['equilibrar.yaEsta']);
	assert.equal(sesion.modelo.raiz.p.v, 'A');
});

test('un sitio repetido no entra dos veces, y un trozo entero se acepta sin mirarlo', () => {
	const sesion = con([[30, 30], [30, 30]]);
	assert.equal(sesion.modelo.puntos().length, 1);
	assert.equal(sesion.traza.at(-1).clave, 'insertar.repetido');
	sesion.ejecutar('rectangulo', { x1: 0, x2: 100, y1: 0, y2: 100 });
	assert.deepEqual(sesion.traza.map(c => c.clave), ['rango.empieza', 'rango.entero', 'rango.fin']);
});
