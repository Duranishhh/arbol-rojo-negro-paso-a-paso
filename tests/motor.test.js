import test from 'node:test';
import assert from 'node:assert/strict';
import { Lapiz } from '../sitio/app/vista/figura.js';
import { colocarArbol } from '../sitio/app/vista/disposicion.js';
import { conciliar } from '../sitio/app/motor/conciliar.js';
import { borde, puerto, trazar } from '../sitio/app/motor/trazado.js';
import { crearAzar } from '../sitio/app/nucleo/azar.js';

const dibujar = (fn, estados) => {
	const l = new Lapiz(estados);
	fn(l);
	return l.terminar();
};
const d = (id, v) => ({ id, v });

test('dos datos que cambian de casilla son un movimiento, no un borrado', () => {
	const [a, b] = [d('d1', 5), d('d2', 9)];
	const antes = dibujar(l => l.fila('a', [a, b]));
	const despues = dibujar(l => l.fila('a', [b, a]));
	const cambio = conciliar(antes, despues);
	assert.equal(cambio.entran.length, 0);
	assert.equal(cambio.salen.length, 0);
	assert.equal(cambio.distancia, 48);
	assert.ok(cambio.cambia);
	assert.equal(conciliar(antes, antes).cambia, false);
});

test('conciliar al revés deshace: lo que entraba sale', () => {
	const vacia = dibujar(l => l.fila('a', [null]));
	const llena = dibujar(l => l.fila('a', [d('d1', 1)]));
	const claves = lista => lista.map(p => p.clave);
	assert.deepEqual(claves(conciliar(vacia, llena).entran), ['d1']);
	assert.deepEqual(claves(conciliar(llena, vacia).salen), ['d1']);
	assert.equal(conciliar(null, llena).entran.length, llena.piezas.size);
});

test('una arista que cambia de destino sigue siendo la misma', () => {
	const con = destino => dibujar(l => {
		['n1', 'n2', 'n3'].forEach((n, i) => l.nodo(n, i * 80, 0, { texto: i }));
		l.arista('n1.sig', 'n1', destino);
	});
	const cambio = conciliar(con('n2'), con('n3'));
	assert.ok(cambio.cambia);
	assert.equal(cambio.entran.length + cambio.salen.length, 0);
});

test('los árboles al azar no se pisan y cada hijo queda a su lado', () => {
	for (let semilla = 1; semilla <= 60; semilla++) {
		const azar = crearAzar(semilla);
		let id = 0;
		const crecer = hondo => (hondo > 5 || azar.real() < 0.28 ? null : { id: ++id, w: azar.entre(20, 90), izq: crecer(hondo + 1), der: crecer(hondo + 1) });
		const raiz = { id: 0, w: 44, izq: crecer(1), der: crecer(1) };
		const puestos = colocarArbol(raiz, n => [n.izq, n.der], n => n.w, 12);
		const x = new Map(puestos.map(p => [p.nodo, p.x]));
		for (const p of puestos) {
			for (const q of puestos) {
				if (p !== q && p.nivel === q.nivel) {
					assert.ok(Math.abs(p.x - q.x) >= (p.nodo.w + q.nodo.w) / 2 + 12 - 1e-6, `semilla ${semilla}: ${p.nodo.id} y ${q.nodo.id} se pisan`);
				}
			}
			if (p.nodo.izq) { assert.ok(x.get(p.nodo.izq) < p.x); }
			if (p.nodo.der) { assert.ok(x.get(p.nodo.der) > p.x); }
		}
	}
});

test('la lista dibuja los enlaces que hay, no los que debería haber', () => {
	const c = { id: 'n3', v: 3, sig: null };
	const b = { id: 'n2', v: 2, sig: c };
	const a = { id: 'n1', v: 1, sig: c };
	const { piezas } = dibujar(l => l.lista([a, c], { sueltos: [{ nodo: b, junto: c }] }));
	assert.equal(piezas.get('n1.sig').a, 'n3');
	assert.equal(piezas.get('n2.sig').a, 'n3');
	assert.ok(piezas.get('n2').y < piezas.get('n1').y, 'el nodo suelto va encima');
	assert.ok(piezas.get('n3').campos.at(-1).nulo);
	a.sig = a;
	assert.equal(dibujar(l => l.lista([a])).piezas.get('n1.sig').ruta, 'bajo');
});

test('los punteros del mismo sitio se apilan y los que sobran avisan', () => {
	const { piezas } = dibujar(l => {
		l.nodo('n1', 0, 0, { texto: 1 });
		l.puntero('cabeza', 'n1', { fijo: true });
		l.puntero('cola', 'n1', { fijo: true });
		l.puntero('actual', 'n1');
		assert.equal(l.puntero('otro', null), null);
	});
	const y = nombre => piezas.get(`puntero:${nombre}`).y;
	assert.ok(y('cola') < y('cabeza') && y('cabeza') < 0 && y('actual') > 0);
	assert.throws(() => dibujar(l => l.puntero('i', 'nadie')), /no está en la figura/);
	assert.throws(() => dibujar(l => { l.nodo('n1', 0, 0); l.nodo('n1', 9, 9); }), /mismo id/);
	assert.throws(() => dibujar(l => l.nodo('n1', NaN, 0)), /tiene x = NaN/);
});

test('un grupo se coloca al lado y sus piezas llevan su nombre', () => {
	const f = dibujar(l => {
		l.nodo('n1', 0, 0, { texto: 1 });
		l.grupo('cola', 'En espera', g => g.fila('q', [d('d1', 4)]));
	}, new Map([['d1', 'activo']]));
	const valor = f.piezas.get('cola/d1');
	assert.equal(valor.id, 'd1');
	assert.equal(valor.estado, 'activo');
	assert.ok(valor.y - valor.h / 2 > 22);
});

test('las flechas salen y llegan exactamente al borde', () => {
	const circulo = { tipo: 'nodo', forma: 'circulo' };
	const caja = { x: 0, y: 0, w: 44, h: 44 };
	for (let g = 0; g < 360; g += 15) {
		const [hx, hy] = [500 * Math.cos(g * Math.PI / 180), 500 * Math.sin(g * Math.PI / 180)];
		const [x, y] = borde(circulo, caja, hx, hy);
		assert.ok(Math.abs(Math.hypot(x, y) - 22) < 1e-6, `círculo a ${g}°`);
		// Cápsula de 90 × 44: el punto está en el contorno y en la dirección pedida.
		const [cx, cy] = borde(circulo, { ...caja, w: 90 }, hx, hy);
		const fuera = Math.abs(cx) <= 23 + 1e-6 ? Math.abs(Math.abs(cy) - 22) : Math.abs(Math.hypot(Math.abs(cx) - 23, cy) - 22);
		assert.ok(fuera < 1e-6, `cápsula a ${g}°: ${cx}, ${cy}`);
		assert.ok(Math.abs(cx * hy - cy * hx) < 1e-3, `cápsula a ${g}°: se desvía`);
		const [rx, ry] = borde({ tipo: 'ficha' }, { ...caja, w: 90 }, hx, hy);
		assert.ok(Math.abs(Math.max(Math.abs(rx) / 45, Math.abs(ry) / 22) - 1) < 1e-6, `ficha a ${g}°`);
	}
	const ficha = { tipo: 'ficha', clave: 'n1', campos: [{ nombre: 'sig', dx: 26 }] };
	assert.deepEqual(puerto(ficha, caja, 'sig'), [26, 0]);
	assert.throws(() => puerto(ficha, caja, 'nada'), /no tiene el puerto/);
});

test('todos los trazados dan números válidos aunque los nodos coincidan', () => {
	const o = { tipo: 'nodo', forma: 'circulo' };
	const sitios = [[0, 0], [100, 0], [0, 100], [-80, 60]];
	for (const ruta of ['recta', 'arco', 'bajo', 'sobre', 'izq', 'der', 'lazo', 'salto']) {
		for (const [x, y] of sitios) {
			for (const avance of [0, 0.5, 1]) {
				const r = trazar({ ruta, curva: ruta === 'arco' ? 0.2 : 0, flecha: true, ...(ruta === 'salto' ? { puerto: 'centro', puertoFin: 'arriba' } : {}) }, o, { x: 0, y: 0, w: 44, h: 44 }, o, { x, y, w: 44, h: 44 }, avance);
				assert.doesNotMatch(r.d, /NaN|Infinity|undefined/, `${ruta} a ${x},${y}`);
				assert.ok([...r.fin, r.angulo, ...r.medio].every(Number.isFinite), `${ruta} a ${x},${y}`);
			}
		}
	}
});
