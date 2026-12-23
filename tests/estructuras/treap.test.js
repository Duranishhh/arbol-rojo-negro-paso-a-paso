import test from 'node:test';
import assert from 'node:assert/strict';
import treap from '../../sitio/app/estructuras/equilibrados/treap/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { crearAzar } from '../../sitio/app/nucleo/azar.js';
import { alAzar } from '../kit/bateria.js';

// ---- Referencia ------------------------------------------------------------------
//
// Con prioridades distintas solo hay un treap: arriba, el de más prioridad; a su
// izquierda, los que van antes en orden, y a su derecha, los que van después.

function unico(fila) {
	if (fila.length === 0) {
		return null;
	}
	const i = fila.findIndex(x => x.p === Math.max(...fila.map(y => y.p)));
	return [fila[i].v, fila[i].p, unico(fila.slice(0, i)), unico(fila.slice(i + 1))];
}

const forma = n => (n ? [n.v, n.prioridad, forma(n.izq), forma(n.der)] : null);
const altura = f => (f ? 1 + Math.max(altura(f[2]), altura(f[3])) : 0);
const claves = sesion => sesion.traza.map(c => c.clave);

/** Los iguales entran detrás de los que ya estaban. */
function meter(fila, v, p) {
	fila.splice(fila.filter(x => x.v <= v).length, 0, { v, p });
}

/** Entre iguales, se va el de más prioridad: es el primero que se encuentra al bajar. */
function sacar(fila, v) {
	const iguales = fila.filter(x => x.v === v);
	if (iguales.length) {
		fila.splice(fila.indexOf(iguales.reduce((a, b) => (a.p > b.p ? a : b))), 1);
	}
}

function revisarPadres(n, padre, contexto) {
	if (n) {
		assert.equal(n.padre, padre, `${contexto}: padre de ${n.v}`);
		revisarPadres(n.izq, n, contexto);
		revisarPadres(n.der, n, contexto);
	}
}

/** Repite cada operación sobre la referencia y compara el árbol entero. */
function comparar(variante, semilla) {
	let fila = [];
	let corte = null;
	alAzar(treap, variante, { semilla, operaciones: 90, revisar(sesion, contexto, nombre, args) {
		const { modelo } = sesion;
		const [primero] = sesion.traza;
		const partido = corte !== null;
		if (nombre === 'vaciar') {
			fila = [];
			corte = null;
		}
		else if (nombre === 'unir') {
			assert.equal(claves(sesion)[0] === 'unir.nada', !partido, contexto);
			corte = null;
		}
		else if (partido) {
			assert.deepEqual(claves(sesion), ['dos.arboles'], contexto);
		}
		else if (nombre === 'partir') {
			corte = fila.length ? args.valor : null;
		}
		else if (nombre === 'insertar' || nombre === 'insertarCon') {
			const repetida = fila.some(x => x.p === args.prioridad);
			if (fila.length >= 20) {
				assert.equal(primero.clave, 'lleno', contexto);
			}
			else if (repetida) {
				assert.equal(primero.clave, 'elegida.repetida', contexto);
			}
			else {
				const p = Number(primero.datos.prioridad.texto);
				assert.ok(p >= 1 && p <= 99 && !fila.some(x => x.p === p), `${contexto}: prioridad ${p}`);
				assert.equal(args.prioridad ?? p, p, contexto);
				meter(fila, args.valor, p);
			}
		}
		else if (nombre === 'eliminar') {
			sacar(fila, args.valor);
		}
		else if (nombre === 'buscar' && fila.length) {
			assert.equal(claves(sesion).at(-1), fila.some(x => x.v === args.valor) ? 'buscar.si' : 'buscar.no', contexto);
		}
		const [izq, der] = corte === null ? [fila, []] : [fila.filter(x => x.v <= corte), fila.filter(x => x.v > corte)];
		assert.deepEqual(forma(modelo.raiz), unico(izq), contexto);
		assert.deepEqual(forma(modelo.mayores), unico(der), contexto);
		assert.deepEqual(modelo.valores(), fila.map(x => x.v), contexto);
		assert.equal(modelo.tamano, fila.length, contexto);
		revisarPadres(modelo.raiz, null, contexto);
		revisarPadres(modelo.mayores, null, contexto);
		assert.ok(!modelo.suelto && !modelo.resto && !modelo.hueco, `${contexto}: no queda nada suelto`);
		const nodos = [...modelo.nodos(), ...modelo.nodos(modelo.mayores)];
		assert.deepEqual(modelo.fila.filter(id => id !== 'corte'), nodos.map(n => n.id), `${contexto}: columnas`);
	} });
}

for (const variante of ['giros', 'partir']) {
	test(`${variante}: queda siempre el único treap posible`, () => {
		for (let semilla = 1; semilla <= 40; semilla++) {
			comparar(variante, semilla);
		}
	});

	test(`${variante}: ningún nodo se pierde ni se desordena a mitad de una operación`, () => {
		for (let semilla = 101; semilla <= 115; semilla++) {
			const sesion = new Sesion(treap, { variante });
			const azar = crearAzar(semilla);
			const { fotograma } = sesion;
			sesion.fotograma = (...datos) => {
				const { modelo } = sesion;
				const vistos = modelo.arboles().flatMap(a => modelo.nodos(a.raiz)).length + (modelo.suelto ? 1 : 0);
				assert.equal(vistos, modelo.tamano, datos[0]);
				const cuadro = fotograma.apply(sesion, datos);
				assert.ok(cuadro.reglas[0].cumple, datos[0]);
				if (variante === 'partir') {
					assert.ok(cuadro.reglas[1].cumple, `${datos[0]}: partiendo, las prioridades no se rompen nunca`);
				}
				return cuadro;
			};
			for (let i = 0; i < 60; i++) {
				const { modelo } = sesion;
				const quitar = modelo.tamano > 15 || (modelo.tamano > 3 && azar.entero(2) === 0);
				if (variante === 'partir' && azar.entero(4) === 0) {
					sesion.ejecutar('partir', { valor: azar.entre(1, 99) });
					sesion.ejecutar('unir');
				}
				sesion.ejecutar(quitar ? 'eliminar' : 'insertar', { valor: quitar ? azar.elegir(modelo.valores()) : azar.entre(1, 99) });
			}
		}
	});
}

test('partir y unir devuelve exactamente el mismo árbol, con cualquier corte', () => {
	const sesion = new Sesion(treap, { variante: 'partir' });
	[50, 20, 70, 20, 90, 35, 60, 20, 10].forEach(valor => sesion.ejecutar('insertar', { valor }));
	const antes = forma(sesion.modelo.raiz);
	for (let valor = 0; valor <= 100; valor += 5) {
		sesion.ejecutar('partir', { valor });
		assert.ok(claves(sesion).filter(c => c.startsWith('repartir.')).length <= altura(antes), 'solo se baja por un camino');
		sesion.ejecutar('unir');
		assert.deepEqual(forma(sesion.modelo.raiz), antes, `corte en ${valor}`);
	}
});

test('las dos variantes llegan al mismo árbol, y solo una gira', () => {
	const azar = crearAzar(3);
	const [giros, partir] = ['giros', 'partir'].map(variante => new Sesion(treap, { variante }));
	for (let i = 0; i < 300; i++) {
		const { modelo } = giros;
		const quitar = modelo.tamano > 14 || (modelo.tamano > 0 && azar.entero(2) === 0);
		const accion = [quitar ? 'eliminar' : 'insertar', { valor: quitar ? azar.elegir(modelo.valores()) : azar.entre(1, 40) }];
		[giros, partir].forEach(s => s.ejecutar(...accion));
		assert.deepEqual(forma(giros.modelo.raiz), forma(partir.modelo.raiz));
		assert.equal(giros.traza.at(-1).cuenta.rotaciones || 0, claves(giros).filter(c => /giro|hundir/.test(c)).length);
		assert.equal(partir.traza.at(-1).cuenta.rotaciones, undefined);
	}
});

test('con valores en orden, el sorteo lo mantiene bajo; con prioridades a mala idea, es una lista', () => {
	const sesion = new Sesion(treap, { variante: 'giros' });
	let suma = 0;
	for (let vuelta = 0; vuelta < 60; vuelta++) {
		sesion.ejecutar('vaciar');
		for (let valor = 1; valor <= 20; valor++) {
			sesion.ejecutar('insertar', { valor });
		}
		suma += sesion.modelo.altura();
	}
	// La altura media de un árbol barajado de 20 nodos ronda los 7,5 niveles.
	assert.ok(suma / 60 > 6 && suma / 60 < 9, `altura media ${suma / 60}`);

	sesion.ejecutar('vaciar');
	for (let valor = 1; valor <= 20; valor++) {
		sesion.ejecutar('insertarCon', { valor, prioridad: 99 - valor });
	}
	assert.equal(sesion.modelo.altura(), 20);
});

/** Dos círculos se pisan si sus centros están más cerca que un diámetro. */
function sinPisarse(cuadro, contexto) {
	const nodos = [...cuadro.figura.piezas.values()].filter(p => p.tipo === 'nodo');
	nodos.forEach((a, i) => nodos.slice(i + 1).forEach(b => {
		assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 43, `${contexto}: ${a.clave} y ${b.clave} se pisan`);
	}));
}

test('ningún nodo se dibuja encima de otro, en ninguna vista ni en el móvil', () => {
	for (const variante of ['giros', 'partir']) {
		for (let semilla = 1; semilla <= 3; semilla++) {
			const { acciones } = alAzar(treap, variante, { semilla, operaciones: 50 });
			for (const ajustes of [{ vista: 'niveles', estrecho: true }, { vista: 'alturas', estrecho: true }, { vista: 'alturas' }]) {
				const sesion = new Sesion(treap, { variante, ajustes });
				sesion.ejecutarVarias(acciones, Infinity);
				sesion.historial.forEach((_, i) => sesion.trazaDe(i).forEach(c => sinPisarse(c, `${variante}, ${JSON.stringify(ajustes)}, ${c.clave}`)));
			}
		}
	}
});

test('entre valores iguales no se pregunta cuál sube ni cuál baja', () => {
	for (const variante of ['giros', 'partir']) {
		const sesion = new Sesion(treap, { variante });
		sesion.ejecutar('insertarCon', { valor: 7, prioridad: 40 });
		for (const prioridad of [20, 60]) {
			sesion.ejecutar('insertarCon', { valor: 7, prioridad });
			const dudosos = sesion.traza.filter(c => /^(subir|llegar|insertar)/.test(c.clave));
			assert.ok(dudosos.length && dudosos.every(c => c.respuesta === undefined), `${variante}, prioridad ${prioridad}`);
		}
	}
});
