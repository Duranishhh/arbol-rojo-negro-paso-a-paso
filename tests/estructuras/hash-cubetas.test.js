import test from 'node:test';
import assert from 'node:assert/strict';
import cubetas from '../../sitio/app/estructuras/hash/hash-cubetas/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 24;
const ENCONTRADA = ['buscar.enCubeta', 'buscar.enZona', 'buscar.enPagina'];

// ---- Referencias: listas de números, sin plazas vacías ----------------------------

/** El último pasa al sitio del que se va. */
function quitarDe(lista, clave) {
	const i = lista.indexOf(clave);
	const ultima = lista.pop();
	if (i < lista.length) {
		lista[i] = ultima;
	}
}

class ReferenciaZona {
	constructor({ cubetas: m, plazas, sobra }) {
		Object.assign(this, { m, plazas, sobra });
		this.vaciar();
	}

	vaciar() {
		this.listas = Array.from({ length: this.m }, () => []);
		this.zona = [];
	}

	esta(k) {
		return this.listas[k % this.m].includes(k) || this.zona.includes(k);
	}

	insertar(k) {
		const lista = this.listas[k % this.m];
		if (this.esta(k)) { return; }
		if (lista.length < this.plazas) { lista.push(k); }
		else if (this.zona.length < this.sobra) { this.zona.push(k); }
	}

	eliminar(k) {
		const lista = this.listas[k % this.m];
		if (!this.esta(k)) { return; }
		if (this.zona.includes(k)) {
			quitarDe(this.zona, k);
			return;
		}
		const espera = this.zona.find(z => z % this.m === k % this.m);
		if (espera === undefined) {
			quitarDe(lista, k);
			return;
		}
		lista[lista.indexOf(k)] = espera;
		quitarDe(this.zona, espera);
	}

	forma() {
		return [...this.listas, this.zona];
	}
}

/** Cada cubeta es una sola lista; las páginas son trozos de ella. */
class ReferenciaPaginas {
	constructor({ cubetas: m, plazas }) {
		Object.assign(this, { m, plazas, tope: plazas === 1 ? 4 : 3 });
		this.vaciar();
	}

	vaciar() {
		this.listas = Array.from({ length: this.m }, () => []);
	}

	esta(k) {
		return this.listas[k % this.m].includes(k);
	}

	insertar(k) {
		const lista = this.listas[k % this.m];
		if (!this.esta(k) && lista.length < this.plazas * this.tope) { lista.push(k); }
	}

	eliminar(k) {
		if (this.esta(k)) { quitarDe(this.listas[k % this.m], k); }
	}

	forma() {
		return this.listas.map(lista => {
			const paginas = [lista.slice(0, this.plazas)];
			for (let i = this.plazas; i < lista.length; i += this.plazas) {
				paginas.push(lista.slice(i, i + this.plazas));
			}
			return paginas;
		});
	}
}

const REFERENCIA = { zona: ReferenciaZona, paginas: ReferenciaPaginas };

/** Las claves de unas plazas. Comprueba de paso que no haya huecos en medio. */
function valores(plazas) {
	const usadas = plazas.filter(Boolean);
	assert.ok(plazas.slice(0, usadas.length).every(Boolean), 'hay un hueco en medio');
	return usadas.map(d => d.v);
}

function forma(variante, modelo) {
	if (variante === 'zona') {
		return [...modelo.cubetas.map(c => valores(c.claves)), valores(modelo.zona)];
	}
	return modelo.cubetas.map(c => {
		const paginas = [];
		for (let p = c; p; p = p.sig) { paginas.push(valores(p.claves)); }
		return paginas;
	});
}

for (const variante of Object.keys(cubetas.variantes)) {
	test(`${variante}: la tabla queda igual, plaza a plaza, que la de referencia`, () => {
		let buenas = 0;
		let fallidas = 0;
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			let referencia = null;
			alAzar(cubetas, variante, { semilla, operaciones: 60, revisar(sesion, contexto, nombre, args) {
				referencia ??= new REFERENCIA[variante](sesion.parametros);
				if (nombre === 'buscar') {
					const esta = referencia.esta(args.clave);
					assert.equal(ENCONTRADA.includes(sesion.traza.at(-1).clave), esta, contexto);
					if (esta) { buenas++; }
					else { fallidas++; }
				}
				if (nombre === 'insertar') { referencia.insertar(args.clave); }
				if (nombre === 'eliminar') { referencia.eliminar(args.clave); }
				if (nombre === 'cargar') { args.claves.forEach(k => referencia.insertar(k)); }
				if (nombre === 'vaciar') { referencia.vaciar(); }
				assert.deepEqual(forma(variante, sesion.modelo), referencia.forma(), contexto);
				if (nombre === 'cargar') {
					const { dentro, desbordadas } = sesion.traza.at(-1).datos;
					const propias = referencia.listas.reduce((suma, l) => suma + Math.min(l.length, referencia.plazas), 0);
					const todas = referencia.forma().flat(2).length;
					assert.deepEqual([dentro.texto, desbordadas.texto], [String(propias), String(todas - propias)], contexto);
				}
			} });
		}
		assert.ok(buenas > 0 && fallidas > 0);
	});
}

// ---- Lo que promete cada una --------------------------------------------------------

function hacer(variante, parametros, acciones) {
	const sesion = new Sesion(cubetas, { variante, parametros });
	const traza = [];
	for (const [nombre, dato] of acciones) {
		sesion.ejecutar(nombre, Array.isArray(dato) ? { claves: dato } : { clave: dato });
		traza.push(...sesion.traza);
	}
	return { sesion, traza, vistos: traza.map(c => c.clave), ultimo: sesion.traza.at(-1), forma: forma(variante, sesion.modelo) };
}
const insertar = (...claves) => claves.map(k => ['insertar', k]);

test('zona: solo se mira la zona si la cubeta está llena', () => {
	const base = insertar(0, 5, 10, 15, 1);
	const conSitio = hacer('zona', {}, [...base, ['buscar', 6]]);
	assert.equal(conSitio.ultimo.clave, 'buscar.conSitio');
	assert.equal(conSitio.ultimo.cuenta.comparaciones, 1);
	const llena = hacer('zona', {}, [...base, ['buscar', 20]]);
	assert.equal(llena.ultimo.clave, 'buscar.zonaFin');
	assert.equal(llena.ultimo.cuenta.comparaciones, 4);
});

test('zona: al eliminar en una cubeta llena, la desbordada vuelve y se sigue encontrando', () => {
	const { forma: queda, vistos } = hacer('zona', {}, [...insertar(0, 5, 10, 15, 20), ['eliminar', 5]]);
	assert.deepEqual(queda[0], [0, 15, 10]);
	assert.deepEqual(queda.at(-1), [20]);
	assert.ok(vistos.includes('eliminar.vuelve'));
	assert.equal(hacer('zona', {}, [...insertar(0, 5, 10, 15), ['eliminar', 5], ['buscar', 15]]).ultimo.clave, 'buscar.enCubeta');
});

test('zona: una clave se queda fuera aunque haya cubetas vacías', () => {
	const { ultimo, forma: queda } = hacer('zona', { cubetas: 5, plazas: 1, sobra: 3 }, insertar(0, 5, 10, 15, 20));
	assert.equal(ultimo.clave, 'insertar.fuera');
	assert.deepEqual(queda, [[0], [], [], [], [], [5, 10, 15]]);
});

test('zona: las mismas claves y las mismas plazas se desbordan menos con cubetas grandes', () => {
	const lote = [5, 12, 20, 9, 31, 17, 26, 13];
	const desbordadas = [[8, 1], [2, 4]].map(([m, plazas]) => hacer('zona', { cubetas: m, plazas }, [['cargar', lote]]).forma.at(-1).length);
	assert.deepEqual(desbordadas, [3, 1]);
});

test('paginas: buscar cuesta una lectura por página, hasta la de la clave', () => {
	const claves = [2, 7, 12, 17, 22];
	claves.forEach((k, i) => {
		const { ultimo } = hacer('paginas', {}, [...insertar(...claves), ['buscar', k]]);
		assert.equal(ultimo.cuenta.lecturas, Math.floor(i / 2) + 1);
	});
	assert.equal(hacer('paginas', {}, [...insertar(...claves), ['buscar', 27]]).ultimo.cuenta.lecturas, 3);
	assert.equal(hacer('paginas', {}, [...insertar(...claves), ['buscar', 3]]).ultimo.cuenta.lecturas, 1);
});

test('paginas: la página que se vacía desaparece, y la primera nunca', () => {
	const { forma: queda, vistos } = hacer('paginas', {}, [...insertar(2, 7, 12), ['eliminar', 2]]);
	assert.deepEqual(queda[2], [[12, 7]]);
	assert.equal(vistos.at(-1), 'pagina.suelta');
	const vacia = hacer('paginas', {}, [...insertar(2), ['eliminar', 2]]);
	assert.deepEqual(vacia.forma[2], [[]]);
	assert.equal(vacia.vistos.at(-1), 'eliminar.sale');
});

test('las respuestas correctas son las que pasan de verdad', () => {
	let preguntas = 0;
	for (const variante of Object.keys(cubetas.variantes)) {
		for (let semilla = 1; semilla <= 15; semilla++) {
			alAzar(cubetas, variante, { semilla, revisar(sesion, contexto) {
				const vistos = sesion.traza.map(c => c.clave);
				for (const { clave, respuesta, datos } of sesion.traza) {
					if (respuesta === undefined) { continue; }
					preguntas++;
					if (clave === 'natural') { assert.equal(respuesta.opciones[respuesta.correcta], `En la ${datos.i.texto}`, contexto); }
					if (clave === 'hueco.cierra') { assert.equal(respuesta.opciones[respuesta.correcta], datos.otra.texto, contexto); }
					if (clave === 'eliminar.vuelve') { assert.equal(respuesta.correcta ?? respuesta, 0, contexto); }
					if (clave === 'eliminar.nadieVuelve') { assert.equal(respuesta.correcta ?? respuesta, 1, contexto); }
					if (clave === 'insertar.llena') { assert.ok(['insertar.desborda', 'insertar.zonaVacia'].includes(vistos.at(-1)), contexto); }
					if (respuesta.opciones) { assert.equal(new Set(respuesta.opciones).size, respuesta.opciones.length, contexto); }
				}
			} });
		}
	}
	assert.ok(preguntas > 200);
});
