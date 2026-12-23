import test from 'node:test';
import assert from 'node:assert/strict';
import cache from '../../sitio/app/estructuras/conjuntos/cache-lfu/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 25;
const claves = sesion => sesion.traza.map(c => c.clave);

/** Referencia: una lista sin orden en la que, para echar, se miran todas. */
class Referencia {
	constructor(capacidad) {
		this.capacidad = capacidad;
		this.vaciar();
	}

	vaciar() {
		this.entradas = [];
		this.momento = 0;
	}

	usar(e) {
		e.usos++;
		e.cuando = ++this.momento;
	}

	obtener(clave) {
		const e = this.entradas.find(x => x.clave === clave);
		if (e) { this.usar(e); }
		return e?.valor;
	}

	peor() {
		return [...this.entradas].sort((a, b) => a.usos - b.usos || a.cuando - b.cuando)[0];
	}

	/** Devuelve la clave expulsada, si la hay. */
	poner(clave, valor) {
		const e = this.entradas.find(x => x.clave === clave);
		if (e) {
			e.valor = valor;
			this.usar(e);
			return undefined;
		}
		if (this.capacidad === 0) {
			return undefined;
		}
		const fuera = this.entradas.length === this.capacidad ? this.peor() : undefined;
		this.entradas = this.entradas.filter(x => x !== fuera);
		this.entradas.push({ clave, valor, usos: 1, cuando: ++this.momento });
		return fuera?.clave;
	}

	/** [usos, clave, valor], en el orden en que irían saliendo. */
	contenido() {
		return [...this.entradas].sort((a, b) => a.usos - b.usos || a.cuando - b.cuando).map(e => [e.usos, e.clave, e.valor]);
	}
}

const contenido = m => m.listaDeGrupos().flatMap(g => m.fichasDe(g).map(f => [g.usos, f.v, f.valor]));

/** Los enlaces hacia atrás y los extremos casan con los de ida. */
function listaSana(lista, nodos, contexto) {
	nodos.forEach((n, i) => {
		assert.equal(n.ant, nodos[i - 1] ?? null, contexto);
		assert.equal(n.sig, nodos[i + 1] ?? null, contexto);
	});
	assert.equal(lista.primera, nodos[0] ?? null, contexto);
	assert.equal(lista.ultima, nodos.at(-1) ?? null, contexto);
}

function comprobarForma(m, contexto) {
	const grupos = m.listaDeGrupos();
	listaSana(m.grupos, grupos, contexto);
	grupos.forEach((g, i) => {
		assert.ok(g.primera, `${contexto}: grupo vacío`);
		assert.ok(i === 0 || grupos[i - 1].usos < g.usos, `${contexto}: grupos desordenados`);
		listaSana(g, m.fichasDe(g), contexto);
		m.fichasDe(g).forEach(f => assert.ok(f.grupo === g && f.usos === g.usos, contexto));
	});
	const enGrupos = grupos.flatMap(g => m.fichasDe(g).map(f => f.v)).sort();
	assert.deepEqual(m.fichas().map(f => f.v).sort(), enGrupos, `${contexto}: el índice no casa con los grupos`);
	assert.ok(m.tamano === enGrupos.length && m.tamano <= m.indice.length, contexto);
	assert.ok(m.consulta === null && m.suelta === null, contexto);
}

test('guarda, cuenta y expulsa lo mismo que una lista en la que se miran todas', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		let referencia = null;
		alAzar(cache, 'grupos', { semilla, operaciones: 80, revisar(sesion, contexto, nombre, args) {
			const { modelo } = sesion;
			referencia ??= new Referencia(modelo.indice.length);
			const vistas = claves(sesion);
			if (nombre === 'obtener') {
				const valor = referencia.obtener(args.clave);
				assert.equal(vistas[0], valor === undefined ? 'obtener.no' : 'obtener.si', contexto);
				if (valor !== undefined) { assert.equal(String(sesion.traza[0].datos.valor?.texto ?? sesion.traza[0].datos.valor), String(valor), contexto); }
			}
			if (nombre === 'poner') {
				const fuera = referencia.poner(args.clave, args.valor);
				const paso = sesion.traza.find(c => /^expulsar\.(unica|empate)/.test(c.clave));
				assert.equal(paso?.datos.ficha.texto, fuera, contexto);
			}
			if (nombre === 'minima') {
				assert.equal(sesion.traza[0].datos.ficha?.texto, referencia.peor()?.clave, contexto);
			}
			if (nombre === 'vaciar') { referencia.vaciar(); }
			assert.deepEqual(contenido(modelo), referencia.contenido(), contexto);
			comprobarForma(modelo, contexto);
		} });
	}
});

/** Ejecuta en una caché pequeña con muchas repeticiones, para que haya expulsiones sin parar. */
function flujo(semilla, capacidad, ver) {
	const sesion = new Sesion(cache, { variante: 'grupos', parametros: { capacidad } });
	const referencia = new Referencia(capacidad);
	let s = semilla;
	for (let k = 0; k < 120; k++) {
		s = (s * 1103515245 + 12345) % 2147483648;
		const clave = 'ABCDEFGH'[(s >> 8) % (capacidad + 2)];
		const antes = referencia.contenido();
		if ((s >> 16) % 3 === 0) {
			sesion.ejecutar('poner', { clave, valor: k });
			referencia.poner(clave, k);
		}
		else {
			sesion.ejecutar('obtener', { clave });
			referencia.obtener(clave);
		}
		ver(sesion, referencia, `semilla ${semilla}, capacidad ${capacidad}, operación ${k + 1}`, antes);
	}
}

test('también con cualquier capacidad, de 0 a 6', () => {
	for (let capacidad = 0; capacidad <= 6; capacidad++) {
		for (let semilla = 1; semilla <= 15; semilla++) {
			flujo(semilla, capacidad, (sesion, referencia, contexto) => {
				assert.deepEqual(contenido(sesion.modelo), referencia.contenido(), contexto);
				comprobarForma(sesion.modelo, contexto);
			});
		}
	}
});

test('la respuesta correcta es la única opción que sale', () => {
	let preguntas = 0;
	for (let semilla = 1; semilla <= 15; semilla++) {
		flujo(semilla, 4, (sesion, _, contexto, antes) => {
			const paso = sesion.traza.find(c => /^expulsar\.(unica|empate)/.test(c.clave));
			if (!paso?.respuesta) {
				return;
			}
			preguntas++;
			const { opciones, correcta } = paso.respuesta;
			assert.equal(new Set(opciones).size, opciones.length, contexto);
			assert.equal(opciones[correcta], `La clave ${antes[0][1]}`, contexto);
		});
	}
	assert.ok(preguntas > 50);
});

test('el trabajo no depende de cuántas claves haya', () => {
	for (let semilla = 1; semilla <= 15; semilla++) {
		flujo(semilla, 6, (sesion, _, contexto) => {
			assert.ok((sesion.traza.at(-1).cuenta.enlaces || 0) <= 12, contexto);
		});
	}
});

const preparar = (capacidad, ...pedidos) => {
	const sesion = new Sesion(cache, { variante: 'grupos', parametros: { capacidad } });
	pedidos.forEach(([clave, valor]) => sesion.ejecutar(valor === undefined ? 'obtener' : 'poner', { clave, valor }));
	return sesion;
};

test('el caso clásico de capacidad 2: primero decide el uso y después la antigüedad', () => {
	const sesion = preparar(2, ['A', 1], ['B', 2], ['A'], ['C', 3]);
	assert.deepEqual(sesion.modelo.resumen(), [[1, ['C']], [2, ['A']]]);
	sesion.ejecutar('obtener', { clave: 'C' });
	sesion.ejecutar('poner', { clave: 'D', valor: 4 });
	assert.ok(claves(sesion).includes('expulsar.empate'));
	assert.deepEqual(sesion.modelo.resumen(), [[1, ['D']], [2, ['C']]]);
});

test('cambiar el valor cuenta como uso y no echa a nadie', () => {
	const sesion = preparar(2, ['A', 1], ['B', 2], ['A', 9]);
	assert.deepEqual(contenido(sesion.modelo), [[1, 'B', 2], [2, 'A', 9]]);
});

test('una clave expulsada vuelve con un solo uso', () => {
	const sesion = preparar(1, ['A', 1], ['A'], ['A'], ['B', 2], ['A', 3]);
	assert.deepEqual(sesion.modelo.resumen(), [[1, ['A']]]);
});
