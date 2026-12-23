import test from 'node:test';
import assert from 'node:assert/strict';
import enhebrado from '../../sitio/app/estructuras/arboles/arbol-enhebrado/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { rellenar } from '../../sitio/app/nucleo/textos.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 24;
const MAXIMO = 15;

// ---- Referencia: un arreglo ordenado y un árbol de búsqueda sin hilos -------------

const ordenado = valores => [...valores].sort((a, b) => a - b);
const colgar = (n, v) => (n === null ? { v, izq: null, der: null } : v < n.v ? { ...n, izq: colgar(n.izq, v) } : { ...n, der: colgar(n.der, v) });
/** Quita el primero que encuentra; con dos hijos, lo sustituye el menor de su derecha. */
function quitar(n, v) {
	if (!n) { return null; }
	if (v !== n.v) { return v < n.v ? { ...n, izq: quitar(n.izq, v) } : { ...n, der: quitar(n.der, v) }; }
	if (!n.izq || !n.der) { return n.izq || n.der; }
	let menor = n.der;
	while (menor.izq) { menor = menor.izq; }
	return { v: menor.v, izq: n.izq, der: sinElMenor(n.der) };
}
const sinElMenor = n => (n.izq ? { ...n, izq: sinElMenor(n.izq) } : n.der);
const forma = n => (n ? `(${forma(n.izq)}${n.v}${forma(n.der)})` : '·');
const formaReal = n => (n ? `(${formaReal(n.izq)}${n.v}${formaReal(n.hilo ? null : n.der)})` : '·');

/** En orden, bajando solo por hijos y con la recursión de siempre. */
const enOrden = n => (n ? [...enOrden(n.izq), n, ...(n.hilo ? [] : enOrden(n.der))] : []);

/** Avanza con la regla de los hilos, sin mirar nada más, y con un tope por si hay un bucle. */
function siguiendoHilos(raiz) {
	const salida = [];
	let n = raiz;
	while (n?.izq) { n = n.izq; }
	while (n && salida.length <= MAXIMO) {
		salida.push(n.v);
		const porHilo = n.hilo;
		n = n.der;
		while (!porHilo && n?.izq) { n = n.izq; }
	}
	return salida;
}

function comprobarHilos(raiz, contexto) {
	const nodos = enOrden(raiz);
	nodos.forEach((n, i) => {
		if (n.hilo) {
			assert.equal(n.der, nodos[i + 1] ?? null, `${contexto}: el hilo de ${n.v} no lleva al siguiente`);
		}
		assert.ok(n.der || (n.hilo && i === nodos.length - 1), `${contexto}: ${n.v} tiene vacío el enlace derecho`);
	});
}

const clavesDe = sesion => sesion.traza.map(c => c.clave);
const hacer = (variante, ...acciones) => {
	const sesion = new Sesion(enhebrado, { variante });
	acciones.forEach(([nombre, args]) => sesion.ejecutar(nombre, args));
	return sesion;
};
const insertar = (...valores) => valores.map(valor => ['insertar', { valor }]);

// ---- Hilos a la derecha -----------------------------------------------------------

test('con hilos: guarda lo mismo que un arreglo ordenado y ningún hilo se equivoca', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		let esperado = [];
		alAzar(enhebrado, 'derecha', { semilla, operaciones: 80, revisar({ modelo, traza }, contexto, nombre, args) {
			if (nombre === 'insertar' && esperado.length < MAXIMO) { esperado = ordenado([...esperado, args.valor]); }
			if (nombre === 'eliminar' && esperado.includes(args.valor)) { esperado.splice(esperado.indexOf(args.valor), 1); }
			if (nombre === 'vaciar') { esperado = []; }
			assert.deepEqual(modelo.valores(), esperado, contexto);
			assert.deepEqual(siguiendoHilos(modelo.raiz), esperado, `${contexto}: siguiendo los hilos no sale lo mismo`);
			comprobarHilos(modelo.raiz, contexto);
			assert.equal(modelo.suelto, null, contexto);
			if (nombre === 'recorrer' && esperado.length) {
				assert.match(traza.at(-1).descripcion, new RegExp(`Han salido: ${esperado.join(', ')}\\.$`), contexto);
				assert.equal(traza.at(-1).cuenta.visitas, esperado.length, contexto);
				assert.ok((traza.at(-1).cuenta.saltos || 0) <= 2 * esperado.length, `${contexto}: demasiados saltos`);
			}
		} });
	}
});

test('insertar y eliminar dan la misma forma que un árbol de búsqueda sin hilos', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		for (const variante of ['derecha', 'morris']) {
			let referencia = null;
			let cuantos = 0;
			alAzar(enhebrado, variante, { semilla, operaciones: 60, revisar({ modelo }, contexto, nombre, args) {
				if (nombre === 'insertar' && cuantos < MAXIMO) {
					referencia = colgar(referencia, args.valor);
					cuantos++;
				}
				if (nombre === 'eliminar' || nombre === 'vaciar') {
					referencia = nombre === 'vaciar' ? null : quitar(referencia, args.valor);
					cuantos = enOrden(referencia).length;
				}
				assert.equal(formaReal(modelo.raiz), forma(referencia), contexto);
			} });
		}
	}
});

test('el siguiente de cada nodo es el que toca en orden', () => {
	for (let semilla = 1; semilla <= 15; semilla++) {
		const { modelo, historial } = alAzar(enhebrado, 'derecha', { semilla, operaciones: 25 });
		const acciones = historial.map(e => [e.nombre, e.args]);
		enOrden(modelo.raiz).forEach((n, i, todos) => {
			const cuadro = hacer('derecha', ...acciones, ['siguiente', { nodo: n.id }]).traza.at(-1);
			const respuesta = cuadro.datos.sig ?? cuadro.datos.hijo;
			assert.equal(respuesta.id, todos[i + 1]?.id, `semilla ${semilla}: siguiente de ${n.v}`);
		});
	}
});

test('poner los hilos desde cero deja el árbol exactamente igual', () => {
	for (let semilla = 1; semilla <= 15; semilla++) {
		const sesion = alAzar(enhebrado, 'derecha', { semilla, operaciones: 25 });
		const antes = sesion.modelo.describir();
		sesion.ejecutar('enhebrar');
		assert.equal(sesion.modelo.describir(), antes);
		comprobarHilos(sesion.modelo.raiz, `semilla ${semilla}`);
	}
});

test('al insertar a la derecha se hereda el hilo antes de cambiar el del padre', () => {
	const sesion = hacer('derecha', ...insertar(40, 20, 60, 30));
	const [, , hereda, cuelga] = sesion.traza;
	assert.deepEqual([hereda.clave, cuelga.clave], ['insertar.hereda', 'insertar.cuelgaDer']);
	const destino = (cuadro, id) => cuadro.figura.piezas.get(`${id}.der`).a;
	assert.deepEqual([destino(hereda, 'n4'), destino(hereda, 'n2')], ['n1', 'n1'], 'por un momento los dos hilos llevan a 40');
	assert.deepEqual([destino(cuelga, 'n4'), destino(cuelga, 'n2')], ['n1', 'n4']);
});

test('cada caso de eliminar cuida sus hilos', () => {
	const arbol = insertar(40, 20, 70, 10, 30, 50, 80, 60);
	const casos = [
		[arbol, 10, 'eliminar.hojaIzq'], [arbol, 30, 'eliminar.hojaDer'], [arbol, 80, 'eliminar.hojaDerFin'], [arbol, 50, 'eliminar.subeDer'],
		[insertar(40, 20, 10, 15), 20, 'eliminar.redirige'], [insertar(40, 20), 40, 'eliminar.redirigeFin'],
		[arbol, 40, 'eliminar.dejaHijo'], [insertar(40, 20, 70, 50), 40, 'eliminar.deja'], [arbol, 20, 'eliminar.ocupaCerca'], [insertar(5), 5, 'eliminar.unico'], [arbol, 55, 'eliminar.noEsta']
	];
	for (const [preparar, valor, clave] of casos) {
		const sesion = hacer('derecha', ...preparar, ['eliminar', { valor }]);
		assert.ok(clavesDe(sesion).includes(clave), `eliminar ${valor}: ${clavesDe(sesion)}`);
		assert.deepEqual(siguiendoHilos(sesion.modelo.raiz), ordenado(preparar.map(([, a]) => a.valor).filter(v => v !== valor)));
	}
});

test('en las preguntas de elegir nodo, la respuesta buena es la que toca', () => {
	const opcion = cuadro => rellenar(enhebrado.textos[cuadro.clave].pregunta.opciones[cuadro.respuesta], cuadro.datos);
	const buena = (sesion, clave) => opcion(sesion.traza.find(c => c.clave === clave));
	const arbol = insertar(40, 20, 70, 10, 30, 50, 80, 60);
	assert.equal(buena(hacer('derecha', ...arbol, ['siguiente', { nodo: 'n1' }]), 'siguiente.abajo'), '50');
	assert.equal(buena(hacer('derecha', ...arbol, ['recorrer', {}]), 'recorrer.hijo'), '50');
	assert.equal(buena(hacer('derecha', ...arbol, ['eliminar', { valor: 40 }]), 'eliminar.dos'), '50');
	assert.equal(buena(hacer('derecha', ...arbol, ['eliminar', { valor: 30 }]), 'eliminar.hojaDer'), 'Un hilo hacia 40');
	assert.equal(buena(hacer('morris', ...arbol, ['recorrer', {}]), 'morris.busca'), '30');
});

test('el reto del hilo hasta la raíz admite cualquier solución y ninguna más', () => {
	const reto = enhebrado.variantes.derecha.retos[0];
	const logrado = valor => reto.logrado({ modelo: hacer('derecha', ...reto.preparar, ...insertar(valor)).modelo });
	assert.deepEqual([30, 35, 49].map(logrado), [true, true, true]);
	assert.deepEqual([10, 25, 50, 90].map(logrado), [false, false, false, false]);
});

test('los enlaces dibujados son los que existen', () => {
	for (let semilla = 1; semilla <= 15; semilla++) {
		for (const variante of ['derecha', 'morris']) {
			alAzar(enhebrado, variante, { semilla, operaciones: 40, revisar({ modelo, traza }, contexto) {
				const dibujados = [...traza.at(-1).figura.piezas.values()].filter(p => p.tipo === 'arista' && !p.a.endsWith('.vacio')).map(p => `${p.clave}→${p.a}${p.trazo === 'discontinuo' ? ' hilo' : ''}`);
				const reales = enOrden(modelo.raiz).flatMap(n => [n.izq && `${n.id}.izq→${n.izq.id}`, n.der && `${n.id}.der→${n.der.id}${n.hilo ? ' hilo' : ''}`]).filter(Boolean);
				assert.deepEqual(dibujados.sort(), reales.sort(), contexto);
			} });
		}
	}
});

test('la pila que se ahorra es la de un recorrido normal', () => {
	const esperado = [];
	const pila = [];
	const sesion = new Sesion(enhebrado, { variante: 'derecha', ajustes: { pila: true } });
	insertar(50, 30, 70, 20, 40, 35, 80, 60).forEach(a => sesion.ejecutar(...a));
	for (let n = sesion.modelo.raiz; n || pila.length;) {
		for (; n; n = n.izq) { pila.push(n); }
		n = pila.pop();
		esperado.push(pila.map(p => p.v));
		n = n.hilo ? null : n.der;
	}
	sesion.ejecutar('recorrer');
	const dibujada = sesion.traza.slice(0, -1).map(c => [...c.figura.piezas.values()].filter(p => p.tipo === 'valor' && p.clave.startsWith('pila/')).map(p => Number(p.texto)));
	assert.deepEqual(dibujada, esperado);
});

// ---- Morris -----------------------------------------------------------------------

test('Morris recorre en orden, sin tocar el árbol y pasando poco por cada enlace', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		let antes = '·';
		alAzar(enhebrado, 'morris', { semilla, operaciones: 40, revisar({ modelo, traza }, contexto, nombre) {
			const nodos = enOrden(modelo.raiz);
			assert.ok(nodos.every(n => !n.hilo), `${contexto}: ha quedado un hilo`);
			assert.deepEqual(nodos.map(n => n.v), ordenado(nodos.map(n => n.v)), contexto);
			if (nombre === 'recorrer' && nodos.length) {
				assert.equal(formaReal(modelo.raiz), antes, `${contexto}: el árbol ha cambiado`);
				const { cuenta, descripcion } = traza.at(-1);
				assert.match(descripcion, new RegExp(`Han salido: ${nodos.map(n => n.v).join(', ')}\\.$`), contexto);
				assert.ok((cuenta.saltos || 0) <= 4 * nodos.length, `${contexto}: ${cuenta.saltos} saltos con ${nodos.length} nodos`);
				// Tres pasadas por enlace, como mucho, y una por cada hilo. Un hilo puesto y quitado por cada nodo con algo a la izquierda.
				const conIzquierda = nodos.filter(n => n.izq).length;
				assert.equal(cuenta.enlaces || 0, 2 * conIzquierda, contexto);
				assert.equal(traza.filter(c => c.clave === 'morris.pone').length, conIzquierda, contexto);
			}
			antes = formaReal(modelo.raiz);
		} });
	}
});

test('Morris: los hilos puestos a la vez son las izquierdas que faltan por cerrar', () => {
	const { modelo } = hacer('morris', ...insertar(50, 40, 30, 20, 10, 60), ['recorrer', {}]);
	assert.equal(modelo.maximo, 4);
	assert.equal(hacer('morris', ...insertar(1, 2, 3), ['recorrer', {}]).modelo.maximo, 0);
});
