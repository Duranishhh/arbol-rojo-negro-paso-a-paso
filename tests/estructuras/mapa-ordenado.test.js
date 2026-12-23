import test from 'node:test';
import assert from 'node:assert/strict';
import mapa from '../../sitio/app/estructuras/conjuntos/mapa-ordenado/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';
import { enumerar } from '../../sitio/app/nucleo/textos.js';

const SEMILLAS = 20;
const LAPIDA = 'lapida';
const MAXIMO = { lista: 7, compacto: 10 };

const claves = sesion => sesion.traza.map(c => c.clave);
const parejas = sesion => sesion.modelo.entradas.map(e => [e.v, e.valor.v]);
const poner = (...datos) => Array.from({ length: datos.length / 2 }, (_, k) => ['poner', { clave: datos[2 * k], valor: datos[2 * k + 1] }]);
const quitar = (...cuales) => cuales.map(clave => ['quitar', { clave }]);

const hacer = (variante, acciones, parametros) => {
	const sesion = new Sesion(mapa, { variante, parametros });
	acciones.forEach(([nombre, args]) => sesion.ejecutar(nombre, args));
	return sesion;
};

/** Referencia: una lista de parejas en orden, recorrida siempre de principio a fin. */
class ListaDeParejas {
	constructor(maximo, porUso) {
		Object.assign(this, { maximo, porUso, datos: [] });
	}

	indice(clave) {
		return this.datos.findIndex(([c]) => c === clave);
	}

	usar(k) {
		if (this.porUso) {
			this.datos.push(...this.datos.splice(k, 1));
		}
	}

	poner({ clave, valor }) {
		const k = this.indice(clave);
		if (k >= 0) {
			this.datos[k] = [clave, valor];
			this.usar(k);
		}
		else if (this.datos.length < this.maximo) {
			this.datos.push([clave, valor]);
		}
	}

	buscar({ clave }) {
		const k = this.indice(clave);
		if (k >= 0) {
			this.usar(k);
		}
	}

	quitar({ clave }) {
		this.datos = this.datos.filter(([c]) => c !== clave);
	}

	vaciar() {
		this.datos = [];
	}

	recorrer() {}
}

function comparar(variante, revisarForma, parametros) {
	const vistas = new Set();
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		let esperado = null;
		alAzar(mapa, variante, { semilla, operaciones: 90, parametros, revisar(sesion, contexto, nombre, args) {
			esperado ??= new ListaDeParejas(MAXIMO[variante], sesion.modelo.orden === 'uso');
			const estaba = esperado.indice(args.clave) >= 0;
			esperado[nombre](args);
			assert.deepEqual(parejas(sesion), esperado.datos, contexto);
			if (nombre === 'buscar') {
				assert.equal(claves(sesion).some(c => c === 'buscar.si' || c === 'buscar.valor'), estaba, contexto);
			}
			if (nombre === 'recorrer' && esperado.datos.length > 0) {
				assert.equal(sesion.traza.at(-1).datos.claves.texto, enumerar(esperado.datos.map(([c]) => c)), contexto);
			}
			revisarForma(sesion.modelo, contexto);
			claves(sesion).forEach(c => vistas.add(c));
		} });
	}
	return vistas;
}

/** La fila se lee igual en los dos sentidos y cada entrada está en su cubeta. */
function revisarLista(modelo, contexto) {
	const ida = modelo.entradas;
	const vuelta = [];
	for (let e = modelo.ultima; e; e = e.ant) {
		vuelta.unshift(e);
	}
	assert.deepEqual(vuelta.map(e => e.id), ida.map(e => e.id), contexto);
	const m = modelo.cubetas.length;
	modelo.cubetas.forEach((_, i) => {
		assert.deepEqual(modelo.cadena(i).map(e => e.v).sort(), ida.filter(e => e.v % m === i).map(e => e.v).sort(), contexto);
	});
	assert.equal(modelo.visibles, null, contexto);
	assert.equal(modelo.calculo, null, contexto);
}

/** Índices y entradas concuerdan, y a cada clave se llega sin cruzar una casilla vacía. */
function revisarCompacto(modelo, contexto) {
	const { indices, guardadas } = modelo;
	const m = indices.length;
	const senaladas = indices.filter(Number.isInteger).sort((a, b) => a - b);
	assert.deepEqual(senaladas, guardadas.flatMap((e, p) => (e ? [p] : [])), contexto);
	assert.ok(guardadas.length <= Math.floor(2 * m / 3), contexto);
	assert.ok(indices.includes(null), `${contexto}: sin casillas vacías la búsqueda no acabaría`);
	guardadas.filter(Boolean).forEach(e => {
		let i = e.v % m;
		while (indices[i] === LAPIDA || (indices[i] !== null && guardadas[indices[i]] !== e)) {
			i = (i + 1) % m;
		}
		assert.notEqual(indices[i], null, `${contexto}: no se llega a ${e.v}`);
	});
}

test('la fila enlazada recuerda el orden de llegada', () => {
	const vistas = comparar('lista', revisarLista, { orden: 'llegada', cubetas: 5 });
	for (const clave of ['poner.cambia', 'cadena.salta', 'cadena.termina', 'cubeta.salta', 'cubeta.vacia', 'fila.saltaAnterior', 'fila.nuevaPrimera', 'fila.nuevaUltima', 'lleno']) {
		assert.ok(vistas.has(clave), `en ninguna semilla ha salido ${clave}`);
	}
});

test('con orden de uso, lo que se toca pasa al final', () => {
	const vistas = comparar('lista', revisarLista, { orden: 'uso', cubetas: 3 });
	assert.ok(vistas.has('uso.anterior') && vistas.has('uso.yaEsLaUltima'));
});

test('la fila enlazada funciona con cualquier número de cubetas', () => comparar('lista', revisarLista));

test('las entradas seguidas recuerdan el orden de llegada', () => {
	const vistas = comparar('compacto', revisarCompacto);
	for (const clave of ['indices.lapida', 'indices.vuelta', 'indices.apuntaEnLapida', 'rehacer.sinHuecos', 'rehacer.copia', 'poner.cambia', 'entradas.salta']) {
		assert.ok(vistas.has(clave), `en ninguna semilla ha salido ${clave}`);
	}
});

for (const variante of ['lista', 'compacto']) {
	test(`${variante}: volver a poner una clave no la mueve; quitarla y ponerla, sí`, () => {
		const sesion = hacer(variante, poner(30, 'Ana', 10, 'Leo', 20, 'Eva'));
		const [primera] = sesion.modelo.entradas;
		sesion.ejecutar('poner', { clave: 30, valor: 'Noa' });
		assert.deepEqual(parejas(sesion), [[30, 'Noa'], [10, 'Leo'], [20, 'Eva']]);
		assert.equal(sesion.modelo.entradas[0].id, primera.id);
		sesion.ejecutar('quitar', { clave: 30 });
		sesion.ejecutar('poner', { clave: 30, valor: 'Noa' });
		assert.deepEqual(parejas(sesion), [[10, 'Leo'], [20, 'Eva'], [30, 'Noa']]);
	});

	test(`${variante}: mientras se pone o se quita una, no se pierde ninguna otra`, () => {
		const acciones = [['poner', { clave: 60, valor: 'Teo' }], ...[10, 25, 45].map(clave => ['quitar', { clave }])];
		for (const accion of acciones) {
			const sesion = hacer(variante, [...poner(10, 'Ana', 15, 'Leo', 25, 'Eva', 32, 'Luz', 45, 'Noa'), accion]);
			for (const cuadro of sesion.traza) {
				[10, 15, 25, 32, 45].filter(c => c !== accion[1].clave).forEach(c => assert.match(cuadro.descripcion, new RegExp(`\\b${c}\\b`), `${JSON.stringify(accion)}, ${cuadro.clave}`));
			}
		}
	});
}

test('soltar de la fila cuesta lo mismo, esté donde esté', () => {
	const datos = [1, 'Ana', 2, 'Leo', 3, 'Eva', 4, 'Luz', 6, 'Noa'];
	for (const clave of [1, 2, 3, 4, 6]) {
		const sesion = hacer('lista', [...poner(...datos), ...quitar(clave)], { cubetas: 7 });
		// Un enlace en la tabla y dos en la fila.
		assert.equal(sesion.traza.at(-1).cuenta.enlaces, 3, `quitar ${clave}`);
		assert.equal(sesion.traza.at(-1).cuenta.visitas, undefined);
	}
});

test('el tamaño de la tabla nueva depende de las entradas que siguen vivas', () => {
	const cinco = poner(1, 'Ana', 2, 'Leo', 3, 'Eva', 4, 'Luz', 5, 'Noa');
	const casos = [[[], 16, 'rehacer.copia'], [[1, 2], 16, 'rehacer.sinHuecos'], [[1, 2, 3], 8, 'rehacer.sinHuecos'], [[1, 2, 3, 4, 5], 8, 'rehacer.desdeCero']];
	for (const [fuera, casillas, texto] of casos) {
		const sesion = hacer('compacto', [...cinco, ...quitar(...fuera), ...poner(9, 'Teo')]);
		assert.ok(claves(sesion).includes(texto), `${fuera}: ${claves(sesion)}`);
		assert.equal(sesion.modelo.indices.length, casillas);
		assert.equal(sesion.modelo.guardadas.length, 6 - fuera.length);
		assert.ok(!sesion.modelo.indices.includes(LAPIDA) && !sesion.modelo.guardadas.includes(null));
	}
});

test('quitar no mueve ninguna entrada ni cambia los índices de las demás', () => {
	const sesion = hacer('compacto', poner(8, 'Ana', 16, 'Leo', 24, 'Eva', 3, 'Luz'));
	const antes = [...sesion.modelo.indices];
	const guardadas = sesion.modelo.guardadas.map(e => e.id);
	sesion.ejecutar('quitar', { clave: 16 });
	assert.deepEqual(sesion.modelo.guardadas.map(e => e?.id ?? null), [guardadas[0], null, guardadas[2], guardadas[3]]);
	assert.deepEqual(sesion.modelo.indices, antes.map(p => (p === 1 ? LAPIDA : p)));
	sesion.ejecutar('buscar', { clave: 24 });
	assert.deepEqual(claves(sesion), ['indices.natural', 'indices.otra', 'indices.lapida', 'indices.esta', 'buscar.valor']);
});

test('la lápida solo se aprovecha después de comprobar que la clave no está', () => {
	const sesion = hacer('compacto', [...poner(8, 'Ana', 16, 'Leo', 24, 'Eva'), ...quitar(8), ...poner(24, 'Noa')]);
	assert.equal(claves(sesion).at(-1), 'poner.cambia');
	assert.deepEqual(parejas(sesion), [[16, 'Leo'], [24, 'Noa']]);
	sesion.ejecutar('poner', { clave: 32, valor: 'Teo' });
	assert.equal(claves(sesion).at(-1), 'indices.apuntaEnLapida');
	assert.equal(sesion.modelo.indices[0], 3);
});

test('la pregunta de dónde se guarda acierta con la posición de verdad', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(mapa, 'compacto', { semilla, operaciones: 60, revisar(sesion, contexto) {
			sesion.traza.filter(c => c.clave === 'entradas.alFinal').forEach(({ datos, respuesta }) => {
				assert.equal(respuesta.opciones[respuesta.correcta], `En la ${datos.posicion.texto}`, contexto);
				assert.equal(new Set(respuesta.opciones).size, 3, contexto);
				assert.equal(Number(datos.posicion.texto), sesion.modelo.guardadas.length - 1, contexto);
			});
		} });
	}
});

test('no se pregunta cuando dos opciones serían ciertas', () => {
	for (const variante of ['lista', 'compacto']) {
		const respuesta = clave => hacer(variante, [...poner(30, 'Ana', 10, 'Leo'), ...poner(clave, 'Noa')]).traza.at(-1).respuesta;
		assert.equal(respuesta(30), 0, 'la primera podría irse al final');
		assert.ok(respuesta(10) == null, 'la última ya está al final');
	}
	const alQuitar = clave => claves(hacer('compacto', [...poner(1, 'Ana', 2, 'Leo'), ...quitar(clave)]));
	assert.ok(alQuitar(1).includes('entradas.hueco'));
	assert.ok(alQuitar(2).includes('entradas.huecoFinal'));
});

test('con una sola entrada, el recorrido no habla en plural', () => {
	for (const variante of ['lista', 'compacto']) {
		const sesion = hacer(variante, [...poner(30, 'Ana', 10, 'Leo'), ...quitar(30), ['recorrer', {}]]);
		assert.equal(claves(sesion).at(-1), 'recorrer.finUna');
	}
});
