import test from 'node:test';
import assert from 'node:assert/strict';
import inclinado from '../../sitio/app/estructuras/equilibrados/rojo-negro-izquierdo/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { crearAzar } from '../../sitio/app/nucleo/azar.js';
import { alAzar } from '../kit/bateria.js';

// ---- Referencia: el algoritmo recursivo del libro de Sedgewick y Wayne -------------
// Sin enlaces al padre, sin paradas y sin saber nada del modelo. Un nodo es
// { v, rojo, izq, der }. Solo admite valores distintos, como en el libro.

const rojo = n => Boolean(n?.rojo);

function girarIzquierda(h) {
	const x = h.der;
	h.der = x.izq;
	x.izq = h;
	x.rojo = h.rojo;
	h.rojo = true;
	return x;
}

function girarDerecha(h) {
	const x = h.izq;
	h.izq = x.der;
	x.der = h;
	x.rojo = h.rojo;
	h.rojo = true;
	return x;
}

function invertir(h) {
	for (const n of [h, h.izq, h.der]) {
		n.rojo = !n.rojo;
	}
}

function equilibrar(h) {
	if (rojo(h.der) && !rojo(h.izq)) { h = girarIzquierda(h); }
	if (rojo(h.izq) && rojo(h.izq.izq)) { h = girarDerecha(h); }
	if (rojo(h.izq) && rojo(h.der)) { invertir(h); }
	return h;
}

function meter(h, v) {
	if (!h) {
		return { v, rojo: true, izq: null, der: null };
	}
	const lado = v < h.v ? 'izq' : 'der';
	h[lado] = meter(h[lado], v);
	return equilibrar(h);
}

function moverRojoIzquierda(h) {
	invertir(h);
	if (rojo(h.der.izq)) {
		h.der = girarDerecha(h.der);
		h = girarIzquierda(h);
		invertir(h);
	}
	return h;
}

function moverRojoDerecha(h) {
	invertir(h);
	if (rojo(h.izq.izq)) {
		h = girarDerecha(h);
		invertir(h);
	}
	return h;
}

function sacarMenor(h) {
	if (!h.izq) {
		return null;
	}
	if (!rojo(h.izq) && !rojo(h.izq.izq)) { h = moverRojoIzquierda(h); }
	h.izq = sacarMenor(h.izq);
	return equilibrar(h);
}

function sacar(h, v) {
	if (v < h.v) {
		if (!rojo(h.izq) && !rojo(h.izq.izq)) { h = moverRojoIzquierda(h); }
		h.izq = sacar(h.izq, v);
		return equilibrar(h);
	}
	if (rojo(h.izq)) { h = girarDerecha(h); }
	if (v === h.v && !h.der) {
		return null;
	}
	if (!rojo(h.der) && !rojo(h.der.izq)) { h = moverRojoDerecha(h); }
	if (v === h.v) {
		let menor = h.der;
		while (menor.izq) {
			menor = menor.izq;
		}
		h.v = menor.v;
		h.der = sacarMenor(h.der);
	}
	else {
		h.der = sacar(h.der, v);
	}
	return equilibrar(h);
}

const conRaizNegra = raiz => {
	if (raiz) {
		raiz.rojo = false;
	}
	return raiz;
};

const quitarCon = (raiz, quitar) => {
	if (!rojo(raiz.izq) && !rojo(raiz.der)) {
		raiz.rojo = true;
	}
	return conRaizNegra(quitar(raiz));
};

// ---- Ayudas ----------------------------------------------------------------------

const forma = n => (n ? [n.v, n.rojo, forma(n.izq), forma(n.der)] : null);

function sesionCon(valores) {
	const sesion = new Sesion(inclinado);
	valores.forEach(valor => sesion.ejecutar('insertar', { valor }));
	return sesion;
}

const clavesDe = sesion => sesion.traza.map(c => c.clave);

/** Comprueba las normas de un rojo-negro inclinado y devuelve su altura negra. */
function revisar(n, padre, contexto) {
	if (!n) {
		return 0;
	}
	assert.equal(n.padre, padre, `${contexto}: padre de ${n.v}`);
	assert.ok(!rojo(n.der), `${contexto}: ${n.v} tiene un rojo a la derecha`);
	assert.ok(!(n.rojo && rojo(n.izq)), `${contexto}: dos rojos seguidos en ${n.v}`);
	const [izq, der] = [revisar(n.izq, n, contexto), revisar(n.der, n, contexto)];
	assert.equal(izq, der, `${contexto}: negros desiguales bajo ${n.v}`);
	return izq + (n.rojo ? 0 : 1);
}

const altura = n => (n ? 1 + Math.max(altura(n.izq), altura(n.der)) : 0);

// ---- Pruebas ---------------------------------------------------------------------

test('queda exactamente el mismo árbol, colores incluidos, que con el algoritmo del libro', () => {
	for (let semilla = 1; semilla <= 25; semilla++) {
		const azar = crearAzar(semilla * 101);
		const sesion = new Sesion(inclinado);
		let esperado = null;
		let dentro = [];
		for (let k = 0; k < 80; k++) {
			const contexto = `semilla ${semilla}, operación ${k + 1}`;
			const quitar = dentro.length > 0 && (dentro.length > 22 || azar.entero(100) < 45);
			if (quitar && azar.entero(3) === 0) {
				sesion.ejecutar('eliminarMenor');
				esperado = quitarCon(esperado, sacarMenor);
				dentro.splice(dentro.indexOf(Math.min(...dentro)), 1);
			}
			else if (quitar) {
				const valor = azar.elegir(dentro);
				sesion.ejecutar('eliminar', { valor });
				esperado = quitarCon(esperado, raiz => sacar(raiz, valor));
				dentro = dentro.filter(v => v !== valor);
			}
			else {
				const valor = azar.entre(-99, 99);
				if (dentro.includes(valor)) {
					continue;
				}
				sesion.ejecutar('insertar', { valor });
				esperado = conRaizNegra(meter(esperado, valor));
				dentro.push(valor);
			}
			assert.deepEqual(forma(sesion.modelo.raiz), forma(esperado), contexto);
		}
	}
});

test('guarda los mismos valores que un arreglo ordenado, también con repetidos', () => {
	for (let semilla = 1; semilla <= 30; semilla++) {
		let valores = [];
		alAzar(inclinado, 'clasico', { semilla, operaciones: 80, revisar(sesion, contexto, nombre, { valor } = {}) {
			const { modelo, traza } = sesion;
			const estaba = valores.includes(valor);
			if (nombre === 'insertar' && traza[0].clave !== 'lleno') {
				valores.push(valor);
			}
			if (nombre === 'eliminar' && estaba) {
				valores.splice(valores.indexOf(valor), 1);
			}
			if (nombre === 'eliminarMenor') {
				valores.shift();
			}
			if (nombre === 'vaciar') {
				valores = [];
			}
			if (nombre === 'buscar' && valores.length > 0) {
				assert.equal(traza.at(-1).clave, estaba ? 'buscar.si' : 'buscar.no', contexto);
			}
			valores.sort((a, b) => a - b);
			assert.deepEqual(modelo.valores(), valores, contexto);
			assert.equal(modelo.tamano, valores.length, contexto);
			assert.ok(!rojo(modelo.raiz), `${contexto}: raíz roja`);
			revisar(modelo.raiz, null, contexto);
			assert.ok(altura(modelo.raiz) <= 2 * Math.log2(valores.length + 1), `${contexto}: demasiado alto`);
		} });
	}
});

test('ningún paso rompe el orden ni la cuenta de negros, tampoco a mitad de un borrado', () => {
	const { reglas } = inclinado.variantes.clasico;
	const siempre = reglas.map((r, i) => (/^(Todos|Leídos)/.test(r.texto) ? i : -1)).filter(i => i >= 0);
	assert.equal(siempre.length, 2);
	for (let semilla = 1; semilla <= 15; semilla++) {
		alAzar(inclinado, 'clasico', { semilla: semilla + 300, operaciones: 60, revisar(sesion, contexto) {
			sesion.traza.forEach((c, k) => siempre.forEach(i => assert.ok(c.reglas[i].cumple, `${contexto}, paso ${k + 1} (${c.clave}): ${reglas[i].texto}`)));
		} });
	}
});

test('lo que dice cada paso es cierto en ese momento', () => {
	const sesion = new Sesion(inclinado);
	const { fotograma } = sesion;
	const azar = crearAzar(11);
	const vistos = new Set();
	const comprobar = {
		'derecho.ver': d => rojo(d.der) && d.nodo.der === d.der && !rojo(d.nodo.izq),
		'derecho.gira': d => d.sube.izq === d.baja && rojo(d.baja),
		'seguidos.ver': d => rojo(d.izq) && rojo(d.nieto) && d.nodo.izq === d.izq && d.izq.izq === d.nieto,
		'seguidos.gira': d => d.sube.izq === d.otro && d.sube.der === d.baja && rojo(d.otro) && rojo(d.baja),
		'colores': d => rojo(d.nodo) && !rojo(d.izq) && !rojo(d.der),
		'volver.nada': d => !rojo(d.nodo) && rojo(d.hijo) && d.nodo.izq === d.hijo && !rojo(d.nodo.der),
		'volver.sigue': d => rojo(d.nodo) && rojo(d.hijo) && d.nodo.padre === d.padre,
		'volver.para': d => !rojo(d.nodo),
		'eliminar.raizRoja': d => rojo(d.raiz) && !rojo(d.raiz.izq) && !rojo(d.raiz.der),
		'ir.izq': d => d.valor.v < d.actual.v && d.actual.izq === d.hijo,
		'ir.der': d => d.valor.v > d.actual.v && d.actual.der === d.hijo,
		'enfrente.ver': d => rojo(d.izq) && !rojo(d.nodo.der),
		'fundir': d => !rojo(d.nodo) && rojo(d.hijo) && rojo(d.hermano) && !rojo(d.hijo.izq) && !rojo(d.hermano.izq),
		'prestar.colores': d => !rojo(d.nodo) && rojo(d.hijo) && rojo(d.hermano) && !rojo(d.hijo.izq) && rojo(d.sobra),
		'prestar.fin': d => rojo(d.sube) && !rojo(d.izq) && !rojo(d.der) && rojo(d.hijo),
		'raiz.negra': d => !d.raiz.padre && !rojo(d.raiz),
		'aqui.unHijo': d => rojo(d.izq) && !d.nodo.der
	};
	sesion.fotograma = (clave, datos, marcas, ...resto) => {
		const { borrar = [], activo = [] } = marcas ?? {};
		assert.ok(!borrar.some(n => activo.includes(n)), `${clave}: el nodo que se va a quitar pierde su marca`);
		if (comprobar[clave]) {
			assert.ok(comprobar[clave](datos), `${clave}: ${sesion.modelo.describir()}`);
			vistos.add(clave);
		}
		return fotograma.call(sesion, clave, datos, marcas, ...resto);
	};
	for (let i = 0; i < 500; i++) {
		const { modelo } = sesion;
		const quitar = modelo.tamano > 18 || (modelo.tamano > 0 && azar.entero(2) === 0);
		sesion.ejecutar(quitar ? 'eliminar' : 'insertar', { valor: quitar ? azar.elegir(modelo.valores()) : azar.entre(-99, 99) });
	}
	assert.deepEqual(Object.keys(comprobar).filter(c => !vistos.has(c)), [], 'la prueba tiene que haber visto todos los pasos');
});

test('un tercer valor en un nodo de dos: tres sitios, tres recorridos y el mismo árbol', () => {
	const arreglos = sesion => clavesDe(sesion).filter(c => /^(derecho|seguidos)\.gira$|^colores$/.test(c));
	const casos = [
		[[20, 10, 30], ['colores']],
		[[30, 20, 10], ['seguidos.gira', 'colores']],
		[[30, 10, 20], ['derecho.gira', 'seguidos.gira', 'colores']]
	];
	for (const [valores, esperados] of casos) {
		const sesion = sesionCon(valores);
		assert.deepEqual(arreglos(sesion), esperados, String(valores));
		assert.deepEqual(forma(sesion.modelo.raiz), [20, false, [10, false, null, null], [30, false, null, null]]);
	}
});

test('quitar siempre el menor vacía el árbol en orden', () => {
	const sesion = sesionCon([50, 20, 70, 10, 30, 60, 80, 40, 25, 35, 5]);
	const salida = [];
	while (sesion.modelo.tamano > 0) {
		salida.push(sesion.modelo.valores()[0]);
		sesion.ejecutar('eliminarMenor');
		revisar(sesion.modelo.raiz, null, `tras quitar ${salida.at(-1)}`);
	}
	assert.deepEqual(salida, [5, 10, 20, 25, 30, 35, 40, 50, 60, 70, 80]);
	sesion.ejecutar('eliminarMenor');
	assert.deepEqual(clavesDe(sesion), ['vacio']);
});

test('todas las vistas se dibujan sin que ningún nodo pise a otro', () => {
	for (const ajustes of [{ vista: 'arbol' }, { vista: 'arbol', horizontales: true }, { vista: 'doble', horizontales: true }]) {
		const azar = crearAzar(3);
		const sesion = new Sesion(inclinado, { ajustes });
		for (let i = 0; i < 160; i++) {
			const { modelo } = sesion;
			const quitar = modelo.tamano > 16 || (modelo.tamano > 0 && azar.entero(5) < 2);
			sesion.ejecutar(quitar ? 'eliminar' : 'insertar', { valor: quitar ? azar.elegir(modelo.valores()) : azar.entre(-999, 999) });
			for (const { figura, clave } of sesion.traza) {
				const nodos = [...figura.piezas.values()].filter(p => p.tipo === 'nodo');
				nodos.forEach((a, k) => nodos.slice(k + 1).forEach(b => {
					const separados = Math.abs(a.x - b.x) >= (a.w + b.w) / 2 || Math.abs(a.y - b.y) >= (a.h + b.h) / 2;
					assert.ok(separados, `${JSON.stringify(ajustes)}, ${clave}: ${a.texto} pisa a ${b.texto}`);
				}));
			}
		}
	}
});
