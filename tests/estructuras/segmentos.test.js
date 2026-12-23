import test from 'node:test';
import assert from 'node:assert/strict';
import segmentos from '../../sitio/app/estructuras/rangos/segmentos/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

// La referencia es un arreglo normal: cada pregunta se contesta recorriendo el
// tramo entero y cada suma a un tramo toca todas sus posiciones.

const SEMILLAS = 20;

const numeroDe = dato => Number(dato.texto.replace('−', '-'));
const entre = (a, b) => [Math.min(a, b), Math.max(a, b)];
const sumar = lista => lista.reduce((s, v) => s + v, 0);
const RESUMEN = { suma: sumar, minimo: lista => Math.min(...lista), perezosa: sumar };

const con = (variante, valores) => {
	const sesion = new Sesion(segmentos, { variante });
	sesion.ejecutar('construir', { valores });
	return sesion;
};

/** Lo que vale cada posición, contando las etiquetas que tiene por encima. */
function valoresDe(m) {
	return m.hojas().map(h => h.dato.v + sumar(m.caminoA(h.desde).map(n => n.pendiente?.v ?? 0)));
}

/** Cada nodo guarda el resumen de su tramo, si se le suma lo que deben los de arriba. */
function revisarArbol(m, valores, resumen, contexto) {
	assert.deepEqual(valoresDe(m), valores, `${contexto}: hojas`);
	const bajar = (n, debido) => {
		const largo = n.hasta - n.desde + 1;
		assert.equal(n.dato.v + debido * largo, resumen(valores.slice(n.desde, n.hasta + 1)), `${contexto}: nodo de ${n.desde} a ${n.hasta}`);
		if (n.izq) {
			assert.ok(Math.abs((n.izq.hasta - n.izq.desde) - (n.der.hasta - n.der.desde)) <= 1, `${contexto}: mitades desiguales`);
			bajar(n.izq, debido + (n.pendiente?.v ?? 0));
			bajar(n.der, debido + (n.pendiente?.v ?? 0));
		}
		else {
			assert.equal(n.pendiente, null, `${contexto}: una hoja no debe nada a nadie`);
		}
	};
	bajar(m.raiz, 0);
	assert.equal(m.nodos().length, 2 * valores.length - 1, contexto);
}

for (const variante of Object.keys(RESUMEN)) {
	test(`${variante}: todo sale igual que recorriendo el arreglo`, () => {
		const resumen = RESUMEN[variante];
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			let valores = null;
			alAzar(segmentos, variante, { semilla, operaciones: 60, revisar(sesion, contexto, nombre, args) {
				valores ??= valoresDe(new Sesion(segmentos, { variante, parametros: sesion.parametros }).modelo);
				const [desde, hasta] = entre(args.desde, args.hasta);
				const ultimo = sesion.traza.at(-1);
				if (nombre === 'construir') {
					valores = [...args.valores];
				}
				if (nombre === 'cambiar') {
					valores[args.posicion] = args.valor;
				}
				if (nombre === 'sumarTramo') {
					valores = valores.map((v, i) => (desde <= i && i <= hasta ? v + args.valor : v));
				}
				if (nombre === 'consultar') {
					assert.equal(numeroDe(ultimo.datos.respuesta), resumen(valores.slice(desde, hasta + 1)), contexto);
				}
				if (nombre === 'buscar') {
					const primera = valores.findIndex(v => v <= args.valor);
					assert.equal(ultimo.clave === 'buscar.no' ? -1 : numeroDe(ultimo.datos.posicion), primera, contexto);
				}
				revisarArbol(sesion.modelo, valores, resumen, contexto);
			} });
		}
	});
}

test('todos los tramos con todos los tamaños, tomando dos nodos por nivel como mucho', () => {
	for (let n = 1; n <= 10; n++) {
		const valores = Array.from({ length: n }, (_, i) => ((i * 13) % 11) - 4);
		for (const variante of ['suma', 'minimo']) {
			const sesion = con(variante, valores);
			for (let desde = 0; desde < n; desde++) {
				for (let hasta = desde; hasta < n; hasta++) {
					sesion.ejecutar('consultar', { desde, hasta });
					const { datos, cuenta } = sesion.traza.at(-1);
					assert.equal(numeroDe(datos.respuesta), RESUMEN[variante](valores.slice(desde, hasta + 1)), `${variante}, ${n} valores, de ${desde} a ${hasta}`);
					const niveles = Math.ceil(Math.log2(n)) + 1;
					assert.ok(numeroDe(datos.tomados) <= Math.max(1, 2 * (niveles - 1)), `${n} valores, de ${desde} a ${hasta}: toma ${datos.tomados.texto}`);
					assert.ok(cuenta.visitas <= 4 * niveles, `${n} valores, de ${desde} a ${hasta}: visita ${cuenta.visitas}`);
				}
			}
		}
	}
});

test('cambiar un valor rehace un nodo por nivel y ninguno más', () => {
	const sesion = con('suma', [1, 2, 3, 4, 5, 6, 7, 8]);
	const antes = new Map(sesion.modelo.nodos().map(n => [n.id, n.dato.v]));
	sesion.ejecutar('cambiar', { posicion: 5, valor: 100 });
	const cambiados = sesion.modelo.nodos().filter(n => n.dato.v !== antes.get(n.id));
	assert.deepEqual(cambiados.map(n => [n.desde, n.hasta]), [[0, 7], [4, 7], [4, 5], [5, 5]]);
	assert.equal(sesion.traza.at(-1).cuenta.calculos, 3);
});

test('la suma a un tramo no llega a las hojas si no hace falta, y la etiqueta se entrega al bajar', () => {
	const sesion = con('perezosa', Array(8).fill(1));
	sesion.ejecutar('sumarTramo', { valor: 5, desde: 0, hasta: 7 });
	const nodo = (desde, hasta) => sesion.modelo.nodos().find(n => n.desde === desde && n.hasta === hasta);
	assert.deepEqual([nodo(0, 7).dato.v, nodo(0, 7).pendiente.v, nodo(0, 3).dato.v, nodo(3, 3).dato.v], [48, 5, 4, 1]);
	sesion.ejecutar('consultar', { desde: 3, hasta: 3 });
	assert.equal(sesion.traza.at(-1).cuenta.entregas, 3);
	assert.equal(nodo(3, 3).dato.v, 6);
	assert.deepEqual([nodo(0, 7), nodo(0, 3), nodo(2, 3)].map(n => n.pendiente), [null, null, null]);
	assert.deepEqual([nodo(0, 1), nodo(4, 7)].map(n => n.pendiente.v), [5, 5]);
	// Una pregunta que se contesta arriba no obliga a entregar nada.
	sesion.ejecutar('consultar', { desde: 4, hasta: 7 });
	assert.equal(sesion.traza.at(-1).cuenta.entregas, undefined);
});

test('dos sumas pendientes en el mismo nodo se juntan, y si se anulan no queda etiqueta', () => {
	const sesion = con('perezosa', [1, 2, 3, 4]);
	sesion.ejecutar('sumarTramo', { valor: 5, desde: 0, hasta: 1 });
	sesion.ejecutar('sumarTramo', { valor: 3, desde: 0, hasta: 1 });
	const nodo = () => sesion.modelo.nodos().find(n => n.desde === 0 && n.hasta === 1);
	assert.equal(nodo().pendiente.v, 8);
	sesion.ejecutar('sumarTramo', { valor: -8, desde: 0, hasta: 1 });
	assert.equal(nodo().pendiente, null);
	assert.deepEqual(valoresDe(sesion.modelo), [1, 2, 3, 4]);
});

test('en un arreglo, los hijos de cada nodo están en el doble y en el doble más uno, y caben en cuatro por valor', () => {
	for (let n = 1; n <= 10; n++) {
		const nodos = con('suma', Array(n).fill(1)).modelo.nodos();
		assert.equal(new Set(nodos.map(p => p.lugar)).size, nodos.length);
		assert.ok(nodos.every(p => p.lugar < 4 * n && (!p.izq || (p.izq.lugar === 2 * p.lugar && p.der.lugar === 2 * p.lugar + 1))));
	}
});

test('con un solo valor no hay nodos de encima que rehacer', () => {
	const sesion = con('suma', [5]);
	sesion.ejecutar('cambiar', { posicion: 0, valor: 7 });
	assert.deepEqual(sesion.traza.map(c => c.clave), ['cambiar.unico']);
	assert.equal(sesion.modelo.raiz.dato.v, 7);
});
