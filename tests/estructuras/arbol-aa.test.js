import test from 'node:test';
import assert from 'node:assert/strict';
import arbolAA from '../../sitio/app/estructuras/equilibrados/arbol-aa/index.js';
import inclinado from '../../sitio/app/estructuras/equilibrados/rojo-negro-izquierdo/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { crearAzar } from '../../sitio/app/nucleo/azar.js';
import { alAzar } from '../kit/bateria.js';

// ---- Referencia: el algoritmo recursivo de Andersson -------------------------------
// Sin enlaces al padre y sin paradas: en cada nodo del camino se intenta todo.

const nivel = n => (n ? n.nivel : 0);

function torcer(t) {
	if (!t || !t.izq || t.izq.nivel !== t.nivel) {
		return t;
	}
	const l = t.izq;
	t.izq = l.der;
	l.der = t;
	return l;
}

function partir(t) {
	if (!t || !t.der || !t.der.der || t.der.der.nivel !== t.nivel) {
		return t;
	}
	const r = t.der;
	t.der = r.izq;
	r.izq = t;
	r.nivel++;
	return r;
}

function meter(t, v) {
	if (!t) {
		return { v, nivel: 1, izq: null, der: null };
	}
	const lado = v < t.v ? 'izq' : 'der';
	t[lado] = meter(t[lado], v);
	return partir(torcer(t));
}

function rebajar(t) {
	const debido = 1 + Math.min(nivel(t.izq), nivel(t.der));
	if (debido < t.nivel) {
		t.nivel = debido;
		if (t.der && debido < t.der.nivel) {
			t.der.nivel = debido;
		}
	}
	t = torcer(t);
	t.der = torcer(t.der);
	if (t.der) {
		t.der.der = torcer(t.der.der);
	}
	t = partir(t);
	t.der = partir(t.der);
	return t;
}

/** Devuelve [mayor, resto]. */
function sacarMayor(t) {
	if (!t.der) {
		return [t.v, t.izq];
	}
	const [mayor, resto] = sacarMayor(t.der);
	t.der = resto;
	return [mayor, rebajar(t)];
}

function sacar(t, v) {
	if (!t) {
		return null;
	}
	if (v < t.v) {
		t.izq = sacar(t.izq, v);
	}
	else if (v > t.v) {
		t.der = sacar(t.der, v);
	}
	else if (!t.izq) {
		return t.der;
	}
	else {
		[t.v, t.izq] = sacarMayor(t.izq);
	}
	return rebajar(t);
}

// ---- Ayudas ----------------------------------------------------------------------

const forma = n => (n ? [n.v, n.nivel, forma(n.izq), forma(n.der)] : null);
const altura = n => (n ? 1 + Math.max(altura(n.izq), altura(n.der)) : 0);
const contar = (claves, prefijo) => claves.filter(c => c.startsWith(prefijo)).length;
const clavesDe = sesion => sesion.traza.map(c => c.clave);

/** Las normas del árbol AA, una por una. */
function revisar(n, padre, contexto) {
	if (!n) {
		return;
	}
	const donde = `${contexto}: ${n.v}`;
	assert.equal(n.padre, padre, `${donde}, padre`);
	assert.equal(nivel(n.izq), n.nivel - 1, `${donde}, nivel del hijo izquierdo`);
	assert.ok([n.nivel, n.nivel - 1].includes(nivel(n.der)), `${donde}, nivel del hijo derecho`);
	assert.ok(nivel(n.der?.der) < n.nivel, `${donde}, dos horizontales seguidos`);
	if (n.nivel > 1) {
		assert.ok(n.izq && n.der, `${donde}, le falta un hijo`);
	}
	revisar(n.izq, n, contexto);
	revisar(n.der, n, contexto);
}

function sesionCon(valores, estructura = arbolAA) {
	const sesion = new Sesion(estructura);
	valores.forEach(valor => sesion.ejecutar('insertar', { valor }));
	return sesion;
}

// ---- Pruebas ---------------------------------------------------------------------

test('queda exactamente el mismo árbol, niveles incluidos, que con el algoritmo de Andersson', () => {
	for (let semilla = 1; semilla <= 40; semilla++) {
		let esperado = null;
		let valores = [];
		alAzar(arbolAA, 'clasico', { semilla, operaciones: 80, revisar(sesion, contexto, nombre, { valor } = {}) {
			const { modelo, traza } = sesion;
			const estaba = valores.includes(valor);
			if (nombre === 'insertar' && traza[0].clave !== 'lleno') {
				esperado = meter(esperado, valor);
				valores.push(valor);
			}
			if (nombre === 'eliminar' && estaba) {
				esperado = sacar(esperado, valor);
				valores.splice(valores.indexOf(valor), 1);
			}
			if (nombre === 'vaciar') {
				esperado = null;
				valores = [];
			}
			if (nombre === 'buscar' && valores.length > 0) {
				assert.equal(traza.at(-1).clave, estaba ? 'buscar.si' : 'buscar.no', contexto);
			}
			valores.sort((a, b) => a - b);
			assert.deepEqual(modelo.valores(), valores, contexto);
			assert.equal(modelo.tamano, valores.length, contexto);
			assert.deepEqual(forma(modelo.raiz), forma(esperado), contexto);
			revisar(modelo.raiz, null, contexto);
			assert.ok(altura(modelo.raiz) <= 2 * Math.log2(valores.length + 1), `${contexto}: demasiado alto`);
		} });
	}
});

test('el orden no se rompe en ningún paso y un nodo nunca queda por debajo de un hijo', () => {
	const regla = arbolAA.variantes.clasico.reglas.findIndex(r => r.texto.startsWith('Leídos'));
	const sesion = new Sesion(arbolAA);
	const { fotograma } = sesion;
	sesion.fotograma = (clave, ...resto) => {
		sesion.modelo.nodos().forEach(n => assert.ok(Math.max(nivel(n.izq), nivel(n.der)) <= n.nivel, `${clave}: ${n.v} está por debajo de un hijo`));
		const cuadro = fotograma.call(sesion, clave, ...resto);
		assert.ok(cuadro.reglas[regla].cumple, `${clave}: ${cuadro.descripcion}`);
		return cuadro;
	};
	const azar = crearAzar(23);
	for (let i = 0; i < 500; i++) {
		const { modelo } = sesion;
		const quitar = modelo.tamano > 22 || (modelo.tamano > 0 && azar.entero(2) === 0);
		sesion.ejecutar(quitar ? 'eliminar' : 'insertar', { valor: quitar ? azar.elegir(modelo.valores()) : azar.entre(-99, 99) });
	}
});

test('lo que dice cada paso es cierto en ese momento', () => {
	const sesion = new Sesion(arbolAA);
	const { fotograma } = sesion;
	const azar = crearAzar(7);
	const vistos = new Set();
	const debido = n => 1 + Math.min(nivel(n.izq), nivel(n.der));
	const comprobar = {
		'horizontal.sigue': d => d.nodo.der === d.hijo && d.hijo.nivel === d.nodo.nivel && d.nodo.padre === d.padre && d.padre.nivel === d.nodo.nivel,
		'horizontal.para': d => d.nodo.der === d.hijo && d.hijo.nivel === d.nodo.nivel && !(d.nodo.padre?.nivel === d.nodo.nivel),
		'torcer.ver': d => d.nodo.izq === d.izq && d.izq.nivel === d.nodo.nivel,
		'torcer.hace': d => d.izq.der === d.nodo && !d.nodo.izq,
		'torcer.hace.medio': d => d.izq.der === d.nodo && d.nodo.izq === d.medio,
		'partir.ver': d => d.nodo.der === d.centro && d.centro.der === d.der && d.nodo.nivel === d.der.nivel && nivel(d.nodo.izq) < d.nodo.nivel,
		'partir.hace': d => d.centro.izq === d.nodo && d.centro.der === d.der && d.centro.nivel === d.nivel && d.der.nivel === d.nivel - 1,
		'partir.hace.medio': d => d.centro.izq === d.nodo && d.nodo.der === d.medio && d.centro.nivel === d.nivel,
		'subir.para': d => d.nodo.padre === d.padre && d.padre.nivel === d.nivelPadre && d.nodo.nivel === d.nivel && d.nivelPadre > d.nivel,
		'subir.raiz': d => !d.nodo.padre && d.nodo.nivel === d.nivel,
		'eliminar.menores.uno': d => !d.nodo.izq && !d.nodo.der && d.nodo.padre.izq === d.nodo,
		'nivel.bien': d => debido(d.nodo) === d.nodo.nivel,
		'nivel.baja': d => debido(d.nodo) === d.nodo.nivel && d.nivelHijo === d.nivel - 1 && d.nivel === d.nodo.nivel,
		'nivel.bajan': d => d.nodo.nivel === d.nivel && d.der === d.nodo.der && d.der.nivel === d.nivel,
		'bajar.igual': d => d.nodo.nivel === d.nivel,
		'bajar.raiz': d => !d.nodo.padre && d.nodo.nivel === d.nivel
	};
	sesion.fotograma = (clave, datos, ...resto) => {
		if (comprobar[clave]) {
			assert.ok(comprobar[clave](datos), `${clave}: ${sesion.modelo.describir()}`);
			vistos.add(clave);
		}
		return fotograma.call(sesion, clave, datos, ...resto);
	};
	for (let i = 0; i < 700; i++) {
		const { modelo } = sesion;
		const quitar = modelo.tamano > 20 || (modelo.tamano > 0 && azar.entero(2) === 0);
		sesion.ejecutar(quitar ? 'eliminar' : 'insertar', { valor: quitar ? azar.elegir(modelo.valores()) : azar.entre(-99, 99) });
	}
	assert.deepEqual(Object.keys(comprobar).filter(c => !vistos.has(c)), [], 'la prueba tiene que haber visto todos los pasos');
});

test('del 1 al 7 en orden se parte en cascada y queda un árbol perfecto', () => {
	const sesion = sesionCon([1, 2, 3, 4, 5, 6, 7]);
	const claves = clavesDe(sesion);
	assert.equal(contar(claves, 'partir.hace'), 2);
	assert.equal(contar(claves, 'torcer.hace'), 0);
	const hoja = v => [v, 1, null, null];
	assert.deepEqual(forma(sesion.modelo.raiz), [4, 3, [2, 2, hoja(1), hoja(3)], [6, 2, hoja(5), hoja(7)]]);
});

test('hay borrados que necesitan torcer dos veces y partir otras dos en el mismo nodo', () => {
	const sesion = sesionCon([20, 10, 50, 30, 60, 40, 70]);
	sesion.ejecutar('eliminar', { valor: 10 });
	const claves = clavesDe(sesion);
	assert.deepEqual([contar(claves, 'nivel.'), contar(claves, 'torcer.hace'), contar(claves, 'partir.hace')], [1, 2, 2]);
	revisar(sesion.modelo.raiz, null, 'seis en fila');
});

test('insertando lo mismo, un árbol AA y un rojo-negro inclinado son el mismo árbol 2-3', () => {
	// Junta los nodos unidos por enlaces horizontales (o rojos): [valores, hijos].
	const agrupar = (raiz, unidos) => {
		const [valores, hijos] = [[], []];
		(function recorrer(n) {
			const seguir = hijo => {
				if (hijo && unidos(n, hijo)) { recorrer(hijo); }
				else if (hijo) { hijos.push(agrupar(hijo, unidos)); }
			};
			seguir(n.izq);
			valores.push(n.v);
			seguir(n.der);
		})(raiz);
		return [valores, hijos];
	};
	for (let semilla = 1; semilla <= 20; semilla++) {
		const azar = crearAzar(semilla * 17);
		const valores = [...new Set(Array.from({ length: 24 }, () => azar.entre(1, 99)))];
		const aa = agrupar(sesionCon(valores).modelo.raiz, (padre, hijo) => padre.nivel === hijo.nivel);
		const rn = agrupar(sesionCon(valores, inclinado).modelo.raiz, (padre, hijo) => hijo.rojo);
		assert.deepEqual(aa, rn, String(valores));
	}
});

test('las dos vistas se dibujan sin que ningún nodo pise a otro', () => {
	for (const vista of ['niveles', 'corriente']) {
		const azar = crearAzar(3);
		const sesion = new Sesion(arbolAA, { ajustes: { vista } });
		for (let i = 0; i < 160; i++) {
			const { modelo } = sesion;
			const quitar = modelo.tamano > 16 || (modelo.tamano > 0 && azar.entero(5) < 2);
			sesion.ejecutar(quitar ? 'eliminar' : 'insertar', { valor: quitar ? azar.elegir(modelo.valores()) : azar.entre(-999, 999) });
			for (const { figura, clave } of sesion.traza) {
				const nodos = [...figura.piezas.values()].filter(p => p.tipo === 'nodo');
				nodos.forEach((a, k) => nodos.slice(k + 1).forEach(b => {
					const separados = Math.abs(a.x - b.x) >= (a.w + b.w) / 2 || Math.abs(a.y - b.y) >= (a.h + b.h) / 2;
					assert.ok(separados, `${vista}, ${clave}: ${a.texto} pisa a ${b.texto}`);
				}));
			}
		}
	}
});
