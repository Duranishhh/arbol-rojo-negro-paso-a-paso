import test from 'node:test';
import assert from 'node:assert/strict';
import chivo from '../../sitio/app/estructuras/equilibrados/chivo-expiatorio/index.js';
import { limiteDe } from '../../sitio/app/estructuras/equilibrados/chivo-expiatorio/modelo.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { crearAzar } from '../../sitio/app/nucleo/azar.js';
import { alAzar } from '../kit/bateria.js';

const TOLERANCIAS = [55, 60, 70, 80, 90];

// ---- Referencia: el mismo árbol con listas y sin ahorrarse ninguna cuenta ----------

const tamano = n => (n ? 1 + tamano(n.izq) + tamano(n.der) : 0);
const altura = n => (n ? 1 + Math.max(altura(n.izq), altura(n.der)) : 0);
const enOrden = n => (n ? [...enOrden(n.izq), n.v, ...enOrden(n.der)] : []);
const forma = n => (n ? [n.v, forma(n.izq), forma(n.der)] : null);

function repartir(valores) {
	if (valores.length === 0) {
		return null;
	}
	const medio = Math.floor(valores.length / 2);
	return { v: valores[medio], izq: repartir(valores.slice(0, medio)), der: repartir(valores.slice(medio + 1)) };
}

class Referencia {
	constructor(alfa) {
		this.alfa = alfa / 100;
		this.vaciar();
	}

	vaciar() {
		this.raiz = null;
		this.q = 0;
	}

	/** Devuelve el valor del chivo expiatorio, o undefined si no ha hecho falta. */
	insertar(v) {
		const camino = [];
		for (let n = this.raiz; n; n = v < n.v ? n.izq : n.der) {
			camino.push(n);
		}
		const nuevo = { v, izq: null, der: null };
		this.colgar(camino.at(-1), v < camino.at(-1)?.v ? 'izq' : 'der', nuevo);
		this.q = Math.max(this.q, tamano(this.raiz));
		if (camino.length <= Math.log(this.q) / Math.log(1 / this.alfa)) {
			return undefined;
		}
		camino.push(nuevo);
		const i = camino.findLastIndex((n, k) => k < camino.length - 1 && tamano(camino[k + 1]) > this.alfa * tamano(n) + 1e-9);
		const [padre, malo] = [camino[i - 1], camino[i]];
		this.colgar(padre, padre?.izq === malo ? 'izq' : 'der', repartir(enOrden(malo)));
		if (!padre) {
			this.q = tamano(this.raiz);
		}
		return malo.v;
	}

	colgar(padre, lado, n) {
		if (padre) {
			padre[lado] = n;
		}
		else {
			this.raiz = n;
		}
	}

	eliminar(v) {
		const quitar = n => {
			if (n.v !== v) {
				return v < n.v ? { ...n, izq: quitar(n.izq) } : { ...n, der: quitar(n.der) };
			}
			if (!n.izq || !n.der) {
				return n.izq || n.der;
			}
			const sinMayor = r => (r.der ? { ...r, der: sinMayor(r.der) } : r.izq);
			return { v: enOrden(n.izq).at(-1), izq: sinMayor(n.izq), der: n.der };
		};
		this.raiz = quitar(this.raiz);
		if (tamano(this.raiz) < this.alfa * this.q - 1e-9) {
			this.raiz = repartir(enOrden(this.raiz));
			this.q = tamano(this.raiz);
		}
	}
}

// ---- Ayudas ----------------------------------------------------------------------------

const clavesDe = sesion => sesion.traza.map(c => c.clave);

function sesionCon(valores, alfa) {
	const sesion = new Sesion(chivo, { parametros: { alfa } });
	valores.forEach(valor => sesion.ejecutar('insertar', { valor }));
	return sesion;
}

function revisarPadres(n, padre, contexto) {
	if (n) {
		assert.equal(n.padre, padre, `${contexto}: padre de ${n.v}`);
		revisarPadres(n.izq, n, contexto);
		revisarPadres(n.der, n, contexto);
	}
}

/** Lo que promete el artículo: altura y récord siempre dentro de sus cotas. */
function revisarPromesas({ raiz, record, tamano: nodos, alfa }, contexto) {
	assert.ok(altura(raiz) - 1 <= Math.log(Math.max(1, record)) / Math.log(100 / alfa) + 1e-9, `${contexto}: demasiado alto`);
	assert.ok(alfa * record <= 100 * nodos && nodos <= record, `${contexto}: ${nodos} nodos con récord ${record}`);
}

// ---- Pruebas ---------------------------------------------------------------------------

test('el límite es la parte entera del logaritmo en base 100 / alfa', () => {
	for (const alfa of TOLERANCIAS) {
		for (let nodos = 1; nodos <= 500; nodos++) {
			assert.equal(limiteDe(nodos, alfa), Math.floor(Math.log(nodos) / Math.log(100 / alfa)), `${nodos} nodos, alfa ${alfa}`);
		}
	}
});

for (const alfa of TOLERANCIAS) {
	test(`con alfa ${alfa} % queda el mismo árbol, con el mismo culpable, que en la referencia`, () => {
		let rehechos = 0;
		for (let semilla = 1; semilla <= 25; semilla++) {
			const referencia = new Referencia(alfa);
			let valores = [];
			alAzar(chivo, 'clasico', { semilla, operaciones: 90, parametros: { alfa }, revisar(sesion, contexto, nombre, { valor } = {}) {
				const { traza, modelo } = sesion;
				let culpable;
				if (nombre === 'insertar' && traza[0].clave !== 'lleno') {
					culpable = referencia.insertar(valor);
					valores.push(valor);
				}
				if (nombre === 'eliminar' && valores.includes(valor)) {
					referencia.eliminar(valor);
					valores.splice(valores.indexOf(valor), 1);
				}
				if (nombre === 'vaciar') {
					referencia.vaciar();
					valores = [];
				}
				if (nombre === 'buscar' && valores.length > 0) {
					assert.equal(traza.at(-1).clave, valores.includes(valor) ? 'buscar.si' : 'buscar.no', contexto);
				}
				const senalado = traza.find(c => c.clave === 'subir.culpable')?.datos.nodo.texto;
				assert.equal(senalado, culpable === undefined ? undefined : String(culpable).replace('-', '−'), `${contexto}: culpable`);
				rehechos += culpable === undefined ? 0 : 1;

				valores.sort((a, b) => a - b);
				assert.deepEqual(modelo.valores(), valores, contexto);
				assert.equal(modelo.tamano, valores.length, contexto);
				assert.deepEqual(forma(modelo.raiz), forma(referencia.raiz), contexto);
				assert.equal(modelo.record, referencia.q, `${contexto}: récord`);
				revisarPadres(modelo.raiz, null, contexto);
				revisarPromesas(modelo, contexto);
			} });
		}
		assert.ok(rehechos > 0 || alfa >= 80, 'la prueba tiene que haber rehecho alguna rama');
	});
}

test('rehacer una rama no crea nodos ni toca lo que hay fuera de ella, y la deja repartida', () => {
	const azar = crearAzar(11);
	let revisadas = 0;
	for (let vuelta = 0; vuelta < 300; vuelta++) {
		const sesion = sesionCon(Array.from({ length: 5 + azar.entero(12) }, () => azar.entre(1, 99)), 60);
		const { modelo } = sesion;
		const antes = new Map(modelo.nodos().map(n => [n.id, [n.izq?.id, n.der?.id]]));
		const valor = azar.entre(1, 99);
		sesion.ejecutar('insertar', { valor });
		const culpable = sesion.traza.find(c => c.clave === 'subir.culpable');
		if (!culpable) {
			continue;
		}
		const fila = sesion.traza.find(c => c.clave.startsWith('rehacer.fila'));
		const enFila = new Set([...fila.figura.piezas.values()].filter(p => p.tipo === 'nodo').map(p => p.id));
		assert.equal(modelo.nodos().filter(n => !antes.has(n.id)).length, 1, 'solo hay un nodo nuevo');
		const centro = sesion.traza.find(c => c.clave.startsWith('rehacer.centro')).datos.centro.id;
		const rama = modelo.nodos(modelo.nodos().find(n => n.id === centro));
		const dentro = new Set(rama.map(n => n.id));
		assert.equal(rama.length, Number(fila.datos.cuantos.texto));
		assert.ok(rama.every(n => enFila.has(n.id)));
		rama.forEach(n => assert.ok(Math.abs(tamano(n.izq) - tamano(n.der)) <= 1, `${n.v} reparte mal`));
		modelo.nodos().filter(n => !dentro.has(n.id)).forEach(n => {
			const [izq, der] = antes.get(n.id);
			const sigue = (id, hijo) => id === hijo?.id || dentro.has(hijo?.id);
			assert.ok(sigue(izq, n.izq) && sigue(der, n.der), `${n.v} no debería haber cambiado`);
		});
		revisadas++;
	}
	assert.ok(revisadas > 50, `solo se han revisado ${revisadas}`);
});

test('el culpable no tiene por qué ser el padre ni la raíz', () => {
	const sesion = sesionCon([35, 90, 20, 80, 30, 15, 45, 40, 50, 60], 60);
	const { nodo } = sesion.traza.find(c => c.clave === 'subir.culpable').datos;
	assert.equal(nodo.texto, '80');
	assert.deepEqual(clavesDe(sesion).filter(c => c.startsWith('subir.')), ['subir.bien', 'subir.bien', 'subir.culpable']);
});

test('insertar en orden cuesta poco de media, aunque alguna vez se rehaga mucho', () => {
	for (const alfa of [55, 60, 70]) {
		let recolocados = 0;
		const sesion = new Sesion(chivo, { parametros: { alfa } });
		for (let valor = 1; valor <= 31; valor++) {
			sesion.ejecutar('insertar', { valor });
			recolocados += sesion.traza.at(-1).cuenta.recolocados || 0;
		}
		assert.ok(recolocados <= 31 * Math.log2(31) * 2, `alfa ${alfa}: ${recolocados} nodos recolocados`);
	}
});

test('la reconstrucción por borrados llega justo cuando los nodos bajan de alfa por el récord', () => {
	for (const alfa of TOLERANCIAS) {
		const sesion = sesionCon([16, 8, 24, 4, 12, 20, 28, 2, 6, 10, 14, 18, 22, 26, 30], alfa);
		const record = sesion.modelo.record;
		assert.equal(record, 15);
		for (let quedan = record - 1; quedan >= 2; quedan--) {
			sesion.ejecutar('eliminar', { valor: sesion.modelo.valores()[0] });
			const toca = 100 * quedan < alfa * record;
			assert.equal(clavesDe(sesion).includes('record.noLlega'), toca, `alfa ${alfa}, quedan ${quedan}`);
			if (toca) {
				assert.equal(sesion.modelo.record, quedan);
				assert.equal(altura(sesion.modelo.raiz), Math.floor(Math.log2(quedan)) + 1);
				break;
			}
		}
	}
});

test('los repetidos se eliminan de uno en uno hasta vaciar el árbol', () => {
	const sesion = sesionCon([7, 7, 7, 7, 7, 7], 60);
	for (let quedan = 5; quedan >= 0; quedan--) {
		sesion.ejecutar('eliminar', { valor: 7 });
		assert.deepEqual(sesion.modelo.valores(), Array(quedan).fill(7));
	}
	assert.equal(sesion.modelo.record, 0);
	sesion.ejecutar('eliminar', { valor: 7 });
	assert.deepEqual(clavesDe(sesion), ['vacio']);
});

test('para hallar al culpable se cuenta su rama entera, y ni un nodo más', () => {
	const sesion = sesionCon([35, 90, 20, 80, 30, 15, 45, 40, 50, 60], 60);
	const culpable = sesion.traza.find(c => c.clave === 'subir.culpable');
	assert.equal(culpable.datos.total.texto, '5');
	assert.equal(culpable.cuenta.contados, 5);
});

test('no se pregunta por el centro si dos respuestas serían la misma', () => {
	const centroDe = sesion => sesion.traza.find(c => c.clave.startsWith('rehacer.centro'));
	const repetidos = sesionCon([7, 7, 7, 7], 60);
	assert.ok(centroDe(repetidos));
	assert.equal(centroDe(repetidos).respuesta, undefined);
	const dos = sesionCon([20, 10, 30, 40], 55);
	[40, 10].forEach(valor => dos.ejecutar('eliminar', { valor }));
	assert.equal(centroDe(dos).datos.trozos.texto, '1');
	assert.equal(centroDe(dos).respuesta, undefined);
	assert.equal(centroDe(sesionCon([1, 2, 3, 4], 60)).respuesta, 1, 'con valores distintos sí se pregunta');
});
