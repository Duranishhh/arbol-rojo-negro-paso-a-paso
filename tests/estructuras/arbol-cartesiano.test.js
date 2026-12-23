import test from 'node:test';
import assert from 'node:assert/strict';
import cartesiano from '../../sitio/app/estructuras/arboles/arbol-cartesiano/index.js';
import { rellenar } from '../../sitio/app/nucleo/textos.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 24;
const MAXIMO = 12;

// ---- Referencia: la definición, sin pila ------------------------------------------

/** La raíz es el menor (en un empate, el de más a la izquierda) y cada lado, otro árbol igual. */
function porDefinicion(valores, desde = 0) {
	if (valores.length === 0) {
		return '·';
	}
	const k = valores.indexOf(Math.min(...valores));
	return `(${porDefinicion(valores.slice(0, k), desde)}${valores[k]}@${desde + k}${porDefinicion(valores.slice(k + 1), desde + k + 1)})`;
}

const forma = n => (n ? `(${forma(n.izq)}${n.v}@${n.i}${forma(n.der)})` : '·');
const enOrden = n => (n ? [...enOrden(n.izq), n, ...enOrden(n.der)] : []);
const clavesDe = sesion => sesion.traza.map(c => c.clave);
const piezas = (cuadro, tipo) => [...cuadro.figura.piezas.values()].filter(p => p.tipo === tipo);

function construido(...valores) {
	const sesion = new Sesion(cartesiano, { variante: 'minimos' });
	sesion.ejecutar('construir', { valores });
	return sesion;
}

// ---- Pruebas ----------------------------------------------------------------------

test('con la pila sale el mismo árbol que con la definición', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		let esperados = [];
		alAzar(cartesiano, 'minimos', { semilla, operaciones: 60, revisar({ modelo, traza }, contexto, nombre, args) {
			if (nombre === 'construir') { esperados = [...args.valores]; }
			if (nombre === 'agregar' && esperados.length < MAXIMO) { esperados.push(args.valor); }
			if (nombre === 'vaciar') { esperados = []; }
			assert.equal(forma(modelo.raiz), porDefinicion(esperados), contexto);
			assert.deepEqual(modelo.valores.map(d => d.v), esperados, contexto);
			assert.deepEqual([modelo.nuevo, modelo.pedido], [null, null], contexto);
			if (nombre === 'construir') {
				const { apilados, desapilados = 0, comparaciones = 0 } = traza.at(-1).cuenta;
				assert.equal(apilados, esperados.length, contexto);
				assert.equal(apilados - desapilados, modelo.pila.length, contexto);
				assert.ok(comparaciones <= 2 * esperados.length, `${contexto}: ${comparaciones} comparaciones`);
			}
		} });
	}
});

test('la pila es la rama derecha, de la raíz al último valor', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(cartesiano, 'minimos', { semilla, operaciones: 40, revisar({ modelo }, contexto) {
			const rama = [];
			for (let n = modelo.raiz; n; n = n.der) { rama.push(n.i); }
			assert.deepEqual(modelo.pila.map(n => n.i), rama, contexto);
			assert.equal(rama.at(-1), modelo.raiz ? modelo.valores.length - 1 : undefined, contexto);
		} });
	}
});

test('el menor de cualquier tramo es el que sale mirándolos todos', () => {
	for (let semilla = 1; semilla <= 16; semilla++) {
		const { modelo } = alAzar(cartesiano, 'minimos', { semilla, operaciones: 12 });
		const valores = modelo.valores.length ? modelo.valores.map(d => d.v) : [7, 3, 9];
		const sesion = construido(...valores);
		for (let desde = 0; desde < valores.length; desde++) {
			for (let hasta = desde; hasta < valores.length; hasta++) {
				sesion.ejecutar('minimo', { desde, hasta });
				const { clave, datos } = sesion.traza.at(-1);
				const tramo = valores.slice(desde, hasta + 1);
				assert.equal(clave, 'minimo.fin');
				assert.equal(datos.nodo.texto, String(Math.min(...tramo)).replace('-', '−'), `${valores}: de ${desde} a ${hasta}`);
				// Entre iguales responde el primero, que es el que está por encima.
				assert.equal(Number(datos.posicion.texto), desde + tramo.indexOf(Math.min(...tramo)), `${valores}: de ${desde} a ${hasta}`);
				// Baja por un solo camino.
				assert.ok(sesion.traza.at(-1).cuenta.visitas <= sesion.modelo.altura());
			}
		}
	}
});

test('la respuesta es el ancestro común más bajo de los dos extremos', () => {
	const sesion = construido(9, 3, 7, 1, 8, 12, 10, 20, 15, 18, 5);
	const { raiz, valores } = sesion.modelo;
	const cuelgan = n => enOrden(n).map(x => x.i);
	for (let desde = 0; desde < valores.length; desde++) {
		for (let hasta = desde; hasta < valores.length; hasta++) {
			const comunes = enOrden(raiz).filter(n => cuelgan(n).includes(desde) && cuelgan(n).includes(hasta));
			const masBajo = comunes.sort((a, b) => cuelgan(a).length - cuelgan(b).length)[0];
			sesion.ejecutar('minimo', { desde: hasta, hasta: desde });
			assert.equal(sesion.traza.at(-1).datos.nodo.id, masBajo.id);
		}
	}
});

test('casos con nombre propio', () => {
	assert.equal(forma(construido(1, 2, 3, 4).modelo.raiz), '(·1@0(·2@1(·3@2(·4@3·))))', 'creciente: cadena a la derecha');
	assert.ok(!clavesDe(construido(1, 2, 3, 4)).includes('saca'), 'creciente: no sale nadie de la pila');
	assert.equal(forma(construido(4, 3, 2, 1).modelo.raiz), '((((·4@0·)3@1·)2@2·)1@3·)', 'decreciente: cadena a la izquierda');
	assert.equal(forma(construido(5, 5, 5).modelo.raiz), '(·5@0(·5@1(·5@2·)))', 'empates: manda el que estaba antes');
	const once = construido(9, 3, 7, 1, 8, 12, 10, 20, 15, 18, 5).modelo;
	assert.equal(forma(once.raiz), '(((·9@0·)3@1(·7@2·))1@3((·8@4((·12@5·)10@6((·20@7·)15@8(·18@9·))))5@10·))');
});

test('con un solo valor o una sola posición, las frases hablan en singular', () => {
	const frases = sesion => sesion.traza.map(c => rellenar(cartesiano.textos[c.clave].t, c.datos));
	assert.equal(frases(construido(5)).at(-1), 'Árbol terminado. Arriba está el menor, 5, que es el único.');
	const sesion = construido(4, 2);
	assert.ok(frases(sesion).includes('El que ha salido, 4, pasa a ser el hijo izquierdo de 2, con todo lo que cuelgue de él.'));
	sesion.ejecutar('minimo', { desde: 0, hasta: 0 });
	assert.deepEqual(clavesDe(sesion), ['minimo.una', 'minimo.izq', 'minimo.fin']);
	assert.equal(frases(sesion).at(-1), '4 viene de la posición 0, dentro del tramo. No hay nadie más en él, así que es el menor.');
});

test('primero se engancha la izquierda y después se cambia el enlace del padre', () => {
	const { traza } = construido(2, 6, 9, 4);
	const izquierda = traza.find(c => c.clave === 'izquierda');
	const hueco = traza.find(c => c.clave === 'hueco');
	const enlaces = cuadro => piezas(cuadro, 'arista').map(p => {
		const valor = id => cuadro.figura.piezas.get(id).texto;
		return `${valor(p.de)}→${valor(p.a)}`;
	}).sort();
	assert.deepEqual(enlaces(izquierda), ['2→6', '4→6', '6→9'], 'por un momento, 6 tiene dos padres');
	assert.deepEqual(enlaces(hueco), ['2→4', '4→6', '6→9']);
});

test('cada nodo cae debajo de su casilla y se dibujan los enlaces que hay, en las dos vistas', () => {
	for (let semilla = 1; semilla <= 15; semilla++) {
		for (const vista of ['niveles', 'valor']) {
			const { historial, modelo } = alAzar(cartesiano, 'minimos', { semilla, operaciones: 10 });
			const sesion = new Sesion(cartesiano, { variante: 'minimos', ajustes: { vista } });
			historial.forEach(({ nombre, args }) => sesion.ejecutar(nombre, args));
			sesion.historial.flatMap((_, i) => sesion.trazaDe(i)).forEach(cuadro => {
				const casillas = piezas(cuadro, 'casilla').filter(p => p.clave.startsWith('a['));
				piezas(cuadro, 'nodo').forEach(n => assert.ok(casillas.some(c => c.x === n.x), `semilla ${semilla}: ${n.texto} no está bajo ninguna casilla`));
			});
			const reales = enOrden(modelo.raiz).flatMap(n => [n.izq, n.der].filter(Boolean).map(h => `${n.id}→${h.id}`)).sort();
			assert.deepEqual(piezas(sesion.traza.at(-1), 'arista').map(p => `${p.de}→${p.a}`).sort(), reales);
		}
	}
});
