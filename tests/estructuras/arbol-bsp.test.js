import test from 'node:test';
import assert from 'node:assert/strict';
import arbolBsp from '../../sitio/app/estructuras/espaciales/arbol-bsp/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { crearAzar } from '../../sitio/app/nucleo/azar.js';
import { alAzar } from '../kit/bateria.js';

// La referencia no sabe nada de árboles: lanza miradas desde el observador y, en cada
// una, calcula a qué distancia está cada trozo. El más cercano es el que se tiene que ver.

const SEMILLAS = 20;
const cruz = (ax, ay, bx, by) => ax * by - ay * bx;

/** A qué distancia corta la mirada al segmento, o infinito si no lo toca. */
function distanciaEnMirada(ojo, angulo, { p, q }) {
	const [dx, dy] = [Math.cos(angulo), Math.sin(angulo)];
	const [ex, ey] = [q.x - p.x, q.y - p.y];
	const d = cruz(dx, dy, ex, ey);
	if (Math.abs(d) < 1e-9) {
		return Infinity;
	}
	const t = cruz(p.x - ojo.x, p.y - ojo.y, ex, ey) / d;
	const s = cruz(p.x - ojo.x, p.y - ojo.y, dx, dy) / d;
	return t > 1e-6 && s > 1e-6 && s < 1 - 1e-6 ? t : Infinity;
}

const lado = ({ p, q }, c) => cruz(q.x - p.x, q.y - p.y, c.x - p.x, c.y - p.y);

/** En cada mirada, el último trozo pintado es también el más cercano, y los de antes van de lejos a cerca. */
function comprobarOrden(ojo, orden, contexto) {
	for (let k = 0; k < 240; k++) {
		const angulo = k * 0.0261803 + 0.00137;
		const tocados = orden.map(t => distanciaEnMirada(ojo, angulo, t)).filter(Number.isFinite);
		tocados.slice(1).forEach((d, i) => assert.ok(d <= tocados[i] + 1e-6, `${contexto}: con la mirada ${angulo} se pinta lejos encima de cerca`));
	}
}

/** Lo que enseña la franja coincide con lanzar miradas una a una. */
function comprobarVista(ojo, vista, orden, contexto) {
	const frente = ojo.x === 50 && ojo.y === 50 ? Math.PI / 2 : Math.atan2(50 - ojo.y, 50 - ojo.x);
	for (let k = 0; k < 240; k++) {
		const sitio = (k + 0.3713) / 240;
		if (vista.some(v => Math.min(Math.abs(v.de - sitio), Math.abs(v.a - sitio)) < 1e-4)) {
			continue;
		}
		const angulo = frente - (sitio - 0.5) * 2 * Math.PI;
		const lejos = orden.map(t => distanciaEnMirada(ojo, angulo, t));
		const minimo = Math.min(...lejos);
		const visto = vista.filter(v => v.de < sitio && sitio < v.a);
		assert.ok(visto.length <= 1, `${contexto}: dos trozos en el mismo sitio de la franja`);
		if (minimo === Infinity) {
			assert.equal(visto.length, 0, `${contexto}: se ve algo donde no hay nada`);
		}
		else {
			assert.equal(visto.length, 1, `${contexto}: falta un trozo en la franja`);
			assert.ok(Math.abs(lejos[orden.indexOf(visto[0].quien)] - minimo) < 1e-6, `${contexto}: la franja no enseña el más cercano`);
		}
	}
}

/** Los trozos de cada pared caen sobre ella y la cubren entera, sin huecos ni solapes. */
function comprobarTrozos(m, contexto) {
	for (const pared of m.paredes) {
		const total = Math.hypot(pared.q.x - pared.p.x, pared.q.y - pared.p.y);
		const avance = c => ((c.x - pared.p.x) * (pared.q.x - pared.p.x) + (c.y - pared.p.y) * (pared.q.y - pared.p.y)) / total;
		const suyos = m.trozos().filter(t => t.pared === pared.v).map(t => [avance(t.p), avance(t.q)]).sort((a, b) => a[0] - b[0]);
		let hasta = 0;
		for (const [de, a] of suyos) {
			assert.ok(Math.abs(de - hasta) < 1e-6 && a > de, `${contexto}: los trozos de ${pared.v} no encajan`);
			hasta = a;
		}
		assert.ok(Math.abs(hasta - total) < 1e-6, `${contexto}: ${pared.v} está incompleta`);
	}
}

function comprobarLados(m, n, contexto) {
	if (!n) {
		return;
	}
	assert.equal(n.pendientes.length, 0, `${contexto}: quedan paredes sin repartir`);
	assert.ok(n.tiene.length > 0, `${contexto}: un nodo sin pared`);
	for (const [rama, signo] of [[n.delante, 1], [n.detras, -1]]) {
		for (const t of m.trozos(rama)) {
			[t.p, t.q].forEach(c => assert.ok(signo * lado(n.tiene[0].recta, c) > -1e-6, `${contexto}: ${t.v} está al otro lado de ${n.tiene[0].v}`));
		}
		comprobarLados(m, rama, contexto);
	}
}

/** Pinta capturando el modelo justo en el último paso, antes de que se olvide la vista. */
function pintar(sesion, x, y, contexto) {
	const m = sesion.modelo;
	const arbol = JSON.stringify(m.raiz);
	const original = m.soltar;
	let final = null;
	Object.defineProperty(m, 'soltar', {
		configurable: true, enumerable: false, value() {
			if (this.ojo) {
				final = { ojo: this.ojo, orden: this.pintadas, vista: this.vista };
			}
			original.call(this);
		}
	});
	sesion.ejecutar('pintar', { valor: `${x}, ${y}` });
	delete m.soltar;
	assert.equal(JSON.stringify(m.raiz), arbol, `${contexto}: pintar cambia el árbol`);
	assert.deepEqual(final.orden.map(t => t.v).sort(), m.trozos().map(t => t.v).sort(), `${contexto}: cada trozo se pinta una vez`);
	comprobarOrden(final.ojo, final.orden, contexto);
	comprobarVista(final.ojo, final.vista, final.orden, contexto);
	return final;
}

const con = (paredes, eleccion = 'primera') => {
	const sesion = new Sesion(arbolBsp);
	paredes.forEach(p => sesion.ejecutar('anadir', { extremos: p.join(', ') }));
	sesion.ejecutar('construir', { eleccion });
	return sesion;
};

test('la escena se lleva como una lista de paredes y el árbol siempre la representa', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		const escena = new Map();
		alAzar(arbolBsp, 'paredes', { semilla, operaciones: 60, revisar(sesion, contexto, nombre, args) {
			const m = sesion.modelo;
			const { clave, datos } = sesion.traza.at(-1);
			if (nombre === 'anadir' && ['anadir', 'anadir.rehacer'].includes(clave)) {
				escena.set(datos.pared.texto, args.extremos);
			}
			if (nombre === 'quitar') {
				escena.delete(args.pared);
			}
			if (nombre === 'vaciar') {
				escena.clear();
			}
			assert.deepEqual(m.paredes.map(t => [t.v, `${t.p.x}, ${t.p.y}, ${t.q.x}, ${t.q.y}`]), [...escena].sort(), contexto);
			if (m.raiz) {
				comprobarLados(m, m.raiz, contexto);
				comprobarTrozos(m, contexto);
			}
			assert.equal(Boolean(m.raiz) && ['anadir', 'quitar'].includes(nombre) && clave.endsWith('rehacer'), false, contexto);
		} });
	}
});

test('desde cualquier sitio, lo cercano se pinta encima de lo lejano', () => {
	for (let semilla = 1; semilla <= 40; semilla++) {
		const azar = crearAzar(semilla * 977);
		// Con coordenadas de diez en diez abundan las rectas compartidas y los extremos que se tocan.
		const paso = semilla % 2 ? 10 : 1;
		const al = () => Math.min(99, azar.entre(0, Math.floor(99 / paso)) * paso);
		const paredes = Array.from({ length: azar.entre(2, 8) }, () => [al(), al(), al(), al()]);
		for (const eleccion of ['primera', 'menos']) {
			const sesion = con(paredes, eleccion);
			if (!sesion.modelo.raiz) {
				continue;
			}
			comprobarLados(sesion.modelo, sesion.modelo.raiz, `semilla ${semilla}`);
			comprobarTrozos(sesion.modelo, `semilla ${semilla}`);
			for (let k = 0; k < 6; k++) {
				const [x, y] = [al(), al()];
				pintar(sesion, x, y, `semilla ${semilla}, ${eleccion}, desde ${x}, ${y}`);
			}
		}
	}
});

test('elegir bien el corte evita partir paredes', () => {
	const paredes = [[10, 50, 32, 50], [48, 30, 48, 72], [62, 36, 62, 66], [76, 28, 76, 74], [90, 34, 90, 64]];
	assert.equal(con(paredes, 'primera').modelo.trozos().length, 9);
	assert.equal(con(paredes, 'menos').modelo.trozos().length, 5);
});

test('en la raíz se elige una pared que parte las menos posibles', () => {
	for (let semilla = 1; semilla <= 30; semilla++) {
		const azar = crearAzar(semilla * 31);
		const m = con(Array.from({ length: 7 }, () => [0, 0, 0, 0].map(() => azar.entre(0, 99))), 'menos').modelo;
		const parte = a => m.paredes.filter(b => lado(a, b.p) * lado(a, b.q) < 0).length;
		const raiz = m.paredes.find(t => t.v === m.raiz.tiene[0].v);
		assert.equal(parte(raiz), Math.min(...m.paredes.map(parte)), `semilla ${semilla}`);
	}
});

test('una sala convexa no parte nada y sale como una lista', () => {
	const m = con([[25, 15, 75, 15], [75, 15, 90, 55], [90, 55, 50, 88], [50, 88, 10, 55], [10, 55, 25, 15]]).modelo;
	assert.equal(m.trozos().length, 5);
	assert.equal(m.niveles(), 5);
	assert.ok(m.nodos().every(n => !n.detras));
});

test('las paredes de la misma recta comparten nodo, y de canto no se ven', () => {
	const sesion = con([[15, 50, 38, 50], [60, 50, 88, 50]]);
	assert.deepEqual(sesion.modelo.raiz.tiene.map(t => t.v), ['A', 'B']);
	assert.equal(pintar(sesion, 50, 50, 'de canto').vista.length, 0);
	assert.equal(sesion.traza.at(-1).clave, 'pintar.nada');
	assert.equal(pintar(sesion, 50, 20, 'de lado').vista.length, 2);
});

test('dos paredes no pueden montarse una sobre otra, pero sí tocarse', () => {
	const sesion = con([[20, 20, 60, 20], [30, 20, 80, 20], [40, 20, 50, 20], [60, 20, 20, 20], [60, 20, 90, 20], [20, 40, 60, 40]]);
	assert.deepEqual(sesion.modelo.paredes.map(t => t.q.x), [60, 90, 60]);
	assert.equal(pintar(sesion, 50, 60, 'en fila').vista.length, 2);
});

test('el orden depende del observador y el árbol no', () => {
	const sesion = con([[40, 10, 40, 90], [60, 10, 60, 90]]);
	const letras = r => r.orden.map(t => t.v).join('');
	assert.equal(letras(pintar(sesion, 10, 50, 'izquierda')), 'BA');
	assert.equal(letras(pintar(sesion, 90, 50, 'derecha')), 'AB');
});
