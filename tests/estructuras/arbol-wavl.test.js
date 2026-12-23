import test from 'node:test';
import assert from 'node:assert/strict';
import wavl from '../../sitio/app/estructuras/equilibrados/arbol-wavl/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { crearAzar } from '../../sitio/app/nucleo/azar.js';
import { alAzar } from '../kit/bateria.js';

// ---- Referencia: el artículo de 2015, recursivo y sin modificar nodos --------------
// Con su convenio: rango −1 en los huecos y 0 en las hojas.

const rango = n => (n ? n.r : -1);
const nodo = (v, izq, der, r) => ({ v, izq, der, r });

/** Un nodo visto desde un lado, para no escribir cada caso y su simétrico. */
const cerca = (n, espejo) => (espejo ? n.der : n.izq);
const lejos = (n, espejo) => (espejo ? n.izq : n.der);
const unir = (v, a, b, r, espejo) => (espejo ? nodo(v, b, a, r) : nodo(v, a, b, r));

function traerInsercion(z, espejo) {
	const x = cerca(z, espejo);
	const y = lejos(z, espejo);
	if (z.r !== rango(x)) {
		return z;
	}
	if (z.r - rango(y) === 1) {
		return { ...z, r: z.r + 1 };
	}
	const [fuera, dentro] = [cerca(x, espejo), lejos(x, espejo)];
	if (x.r - rango(dentro) === 2) {
		return unir(x.v, fuera, unir(z.v, dentro, y, z.r - 1, espejo), x.r, espejo);
	}
	return unir(dentro.v, unir(x.v, fuera, cerca(dentro, espejo), x.r - 1, espejo), unir(z.v, lejos(dentro, espejo), y, z.r - 1, espejo), dentro.r + 1, espejo);
}

const bajarHoja = z => (z.r === 1 && !z.izq && !z.der ? { ...z, r: 0 } : z);

/** espejo: falso si lo que ha menguado es la rama izquierda. */
function traerBorrado(z0, espejo) {
	const z = bajarHoja(z0);
	const x = cerca(z, espejo);
	const y = lejos(z, espejo);
	if (z.r - rango(x) < 3) {
		return z;
	}
	if (z.r - y.r === 2) {
		return { ...z, r: z.r - 1 };
	}
	const [dentro, fuera] = [cerca(y, espejo), lejos(y, espejo)];
	if (y.r - rango(dentro) === 2 && y.r - rango(fuera) === 2) {
		return unir(z.v, x, { ...y, r: y.r - 1 }, z.r - 1, espejo);
	}
	if (y.r - rango(fuera) === 1) {
		return unir(y.v, bajarHoja(unir(z.v, x, dentro, z.r - 1, espejo)), fuera, y.r + 1, espejo);
	}
	return unir(dentro.v, unir(z.v, x, cerca(dentro, espejo), z.r - 2, espejo), unir(y.v, lejos(dentro, espejo), fuera, y.r - 1, espejo), dentro.r + 2, espejo);
}

function meter(n, v) {
	if (!n) {
		return nodo(v, null, null, 0);
	}
	return v < n.v ? traerInsercion({ ...n, izq: meter(n.izq, v) }, false) : traerInsercion({ ...n, der: meter(n.der, v) }, true);
}

function sacar(n, v) {
	if (v < n.v) {
		return traerBorrado({ ...n, izq: sacar(n.izq, v) }, false);
	}
	if (v > n.v) {
		return traerBorrado({ ...n, der: sacar(n.der, v) }, true);
	}
	if (!n.izq || !n.der) {
		return n.izq || n.der;
	}
	const [mayor, resto] = sacarMayor(n.izq);
	return traerBorrado({ ...n, v: mayor, izq: resto }, false);
}

function sacarMayor(n) {
	if (!n.der) {
		return [n.v, n.izq];
	}
	const [mayor, resto] = sacarMayor(n.der);
	return [mayor, traerBorrado({ ...n, der: resto }, true)];
}

// ---- Ayudas ----------------------------------------------------------------------

const formaReferencia = n => (n ? [n.v, n.r + 1, formaReferencia(n.izq), formaReferencia(n.der)] : null);
const forma = n => (n ? [n.v, n.rango, forma(n.izq), forma(n.der)] : null);
const altura = n => (n ? 1 + Math.max(altura(n.izq), altura(n.der)) : 0);
const diferencias = n => [n.izq, n.der].map(h => n.rango - (h ? h.rango : 0));
const cuantas = (traza, prefijo) => traza.filter(c => c.clave.startsWith(prefijo)).length;

function revisarRangos(n, padre, contexto) {
	if (!n) {
		return;
	}
	assert.ok(diferencias(n).every(d => d === 1 || d === 2), `${contexto}: diferencias ${diferencias(n)} en ${n.v}`);
	assert.ok(n.izq || n.der || n.rango === 1, `${contexto}: ${n.v} no tiene hijos y su rango es ${n.rango}`);
	assert.equal(n.padre, padre, `${contexto}: padre de ${n.v}`);
	revisarRangos(n.izq, n, contexto);
	revisarRangos(n.der, n, contexto);
}

function sesionCon(valores) {
	const sesion = new Sesion(wavl);
	valores.forEach(valor => sesion.ejecutar('insertar', { valor }));
	return sesion;
}

// ---- Pruebas ---------------------------------------------------------------------

test('queda el mismo árbol, con los mismos rangos, que con el algoritmo del artículo', () => {
	for (let semilla = 1; semilla <= 40; semilla++) {
		let esperado = null;
		let valores = [];
		alAzar(wavl, 'ascendente', { semilla, operaciones: 80, revisar(sesion, contexto, nombre, { valor } = {}) {
			const { modelo, traza } = sesion;
			if (nombre === 'insertar' && traza[0].clave !== 'lleno') {
				esperado = meter(esperado, valor);
				valores.push(valor);
			}
			if (nombre === 'eliminar' && valores.includes(valor)) {
				esperado = sacar(esperado, valor);
				valores.splice(valores.indexOf(valor), 1);
			}
			if (nombre === 'vaciar') {
				esperado = null;
				valores = [];
			}
			if (nombre === 'buscar' && valores.length > 0) {
				assert.equal(traza.at(-1).clave, valores.includes(valor) ? 'buscar.si' : 'buscar.no', contexto);
			}
			valores.sort((a, b) => a - b);
			assert.deepEqual(modelo.valores(), valores, contexto);
			assert.equal(modelo.tamano, valores.length, contexto);
			assert.deepEqual(forma(modelo.raiz), formaReferencia(esperado), contexto);
			assert.deepEqual(modelo.conHuecos, [], contexto);
			revisarRangos(modelo.raiz, null, contexto);
			if (modelo.raiz) {
				assert.ok(altura(modelo.raiz) <= modelo.raiz.rango, `${contexto}: más niveles que rango`);
				assert.ok(modelo.raiz.rango <= 2 * Math.log2(valores.length) + 1, `${contexto}: demasiado alto`);
			}
		} });
	}
});

test('nunca hay más de dos giros, y tras girar se termina', () => {
	for (let semilla = 1; semilla <= 40; semilla++) {
		alAzar(wavl, 'ascendente', { semilla: semilla + 100, operaciones: 80, revisar({ traza }, contexto) {
			const giros = cuantas(traza, 'giro.');
			assert.ok(giros <= 2, `${contexto}: ${giros} giros`);
			assert.equal(traza.at(-1).cuenta.rotaciones || 0, giros, contexto);
			assert.equal(giros, traza.reduce((s, c) => s + (c.clave.endsWith('caso.recto') ? 1 : c.clave.endsWith('caso.codo') ? 2 : 0), 0), contexto);
			if (giros > 0) {
				assert.match(traza.at(-1).clave, /\.rangos\./, contexto);
				assert.match(traza.at(-2).clave, /^giro\./, contexto);
			}
		} });
	}
});

test('mientras solo se inserta, el rango es la altura y el árbol es un AVL', () => {
	for (let semilla = 1; semilla <= 20; semilla++) {
		const azar = crearAzar(semilla);
		const { modelo } = sesionCon(Array.from({ length: 31 }, () => azar.entre(-99, 99)));
		for (const n of modelo.nodos()) {
			assert.equal(n.rango, altura(n), `semilla ${semilla}, nodo ${n.v}`);
			assert.ok(Math.abs(altura(n.izq) - altura(n.der)) <= 1, `semilla ${semilla}, nodo ${n.v}`);
		}
	}
});

test('en total no hay más pasos de bajar rangos que borrados', () => {
	for (let semilla = 1; semilla <= 20; semilla++) {
		const azar = crearAzar(semilla);
		const sesion = new Sesion(wavl);
		let borrados = 0;
		let bajadas = 0;
		for (let i = 0; i < 150; i++) {
			const { modelo } = sesion;
			const quitar = modelo.tamano > 28 || (modelo.tamano > 0 && azar.entero(2) === 0);
			sesion.ejecutar(quitar ? 'eliminar' : 'insertar', { valor: quitar ? azar.elegir(modelo.valores()) : azar.entre(-99, 99) });
			borrados += quitar ? 1 : 0;
			bajadas += cuantas(sesion.traza, 'baja.uno') + cuantas(sesion.traza, 'baja.dos');
			assert.ok(bajadas <= borrados, `semilla ${semilla}: ${bajadas} bajadas con ${borrados} borrados`);
		}
	}
});

test('lo que dice cada paso es cierto en ese momento', () => {
	const sesion = new Sesion(wavl);
	const { fotograma } = sesion;
	const azar = crearAzar(7);
	const vistas = new Set();
	const entre = (padre, hijo) => padre.rango - (hijo.id === undefined ? 0 : hijo.rango);

	sesion.fotograma = (clave, datos, ...resto) => {
		vistas.add(clave);
		const [que, cambio, final] = clave.split('.');
		if (['sube', 'baja'].includes(que) && final && ['uno', 'dos', 'hoja'].includes(cambio)) {
			const { nodo: n, arriba } = datos;
			assert.equal(datos.rango, n.rango, clave);
			assert.equal(arriba, n.padre, clave);
			assert.ok(diferencias(n).every(d => d === 1 || d === 2), clave);
			if (arriba) {
				const esperada = que === 'sube' ? { para: 1, sigue: 0 } : { para: 2, sigue: 3 };
				assert.equal(entre(arriba, n), esperada[final], clave);
			}
		}
		if (cambio === 'caso') {
			const { padre, hijo, nieto } = datos;
			assert.equal(nieto.padre, hijo, clave);
			assert.equal(hijo.padre, padre, clave);
			assert.equal(entre(hijo, nieto), 1, clave);
			assert.equal(entre(padre, hijo), que === 'sube' ? 0 : 1, clave);
			assert.deepEqual(diferencias(padre).sort(), que === 'sube' ? [0, 2] : [1, 3], clave);
		}
		if (clave === 'quitado.cabe' || clave === 'quitado.tres') {
			assert.equal(entre(datos.padre, datos.hijo), clave === 'quitado.cabe' ? 2 : 3, clave);
		}
		if (/^eliminar\.unHijo/.test(clave)) {
			assert.equal(datos.hijo.rango, 1, clave);
		}
		if (cambio === 'rangos') {
			sesion.modelo.nodos().forEach(n => assert.ok(diferencias(n).every(d => d === 1 || d === 2), clave));
			if (final === 'codo') {
				assert.equal(datos.rangoPadre, datos.rangoHijo, clave);
			}
			if (final === 'hoja') {
				assert.deepEqual(diferencias(datos.arriba), [2, 2], clave);
				assert.equal(datos.rango, 1, clave);
			}
		}
		return fotograma.call(sesion, clave, datos, ...resto);
	};
	for (let i = 0; i < 1500; i++) {
		const { modelo } = sesion;
		const quitar = modelo.tamano > 28 || (modelo.tamano > 0 && azar.entero(2) === 0);
		sesion.ejecutar(quitar ? 'eliminar' : 'insertar', { valor: quitar ? azar.elegir(modelo.valores()) : azar.entre(-99, 99) });
	}
	for (const clave of ['sube.caso.recto', 'sube.caso.codo', 'baja.caso.recto', 'baja.caso.codo', 'baja.rangos.hoja', 'baja.rangos.recto', 'baja.dos.para', 'baja.uno.sigue', 'quitado.cabe']) {
		assert.ok(vistas.has(clave), `no ha salido ${clave}`);
	}
});

test('un borrado puede dejar diferencia 2 a los dos lados', () => {
	const sesion = sesionCon([40, 20, 60, 10]);
	sesion.ejecutar('eliminar', { valor: 60 });
	assert.deepEqual(forma(sesion.modelo.raiz), [20, 3, [10, 1, null, null], [40, 1, null, null]]);
});
