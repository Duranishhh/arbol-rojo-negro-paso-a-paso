import test from 'node:test';
import assert from 'node:assert/strict';
import cache from '../../sitio/app/estructuras/conjuntos/cache-lru/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { seLogra } from '../../sitio/app/nucleo/reto.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 20;
const vistas = sesion => sesion.traza.map(c => c.clave);

/** Referencia de LRU y FIFO: un arreglo de [clave, dato], con la próxima en irse al principio. */
class EnArreglo {
	constructor(capacidad, mueveAlUsar) {
		Object.assign(this, { capacidad, mueveAlUsar, parejas: [], olvidadas: [] });
	}

	usar(clave, valor) {
		const i = this.parejas.findIndex(([c]) => c === clave);
		if (i < 0) {
			return false;
		}
		if (valor !== undefined) {
			this.parejas[i][1] = valor;
		}
		if (this.mueveAlUsar) {
			this.parejas.push(...this.parejas.splice(i, 1));
		}
		return true;
	}

	guardar(clave, valor) {
		if (this.usar(clave, valor)) {
			return;
		}
		if (this.parejas.length === this.capacidad) {
			this.olvidadas.push(this.parejas.shift()[0]);
		}
		this.parejas.push([clave, valor]);
	}

	contenido() {
		return [...this.parejas].reverse();
	}
}

/** Referencia del reloj: una cola en la que la que tiene marca la pierde y vuelve a ponerse al final. */
class ColaConMarcas {
	constructor(capacidad) {
		Object.assign(this, { capacidad, cola: [], olvidadas: [] });
	}

	usar(clave, valor) {
		const entrada = this.cola.find(e => e.clave === clave);
		if (!entrada) {
			return false;
		}
		entrada.marca = true;
		entrada.valor = valor ?? entrada.valor;
		return true;
	}

	guardar(clave, valor) {
		if (this.usar(clave, valor)) {
			return;
		}
		if (this.cola.length === this.capacidad) {
			while (this.cola[0].marca) {
				this.cola.push({ ...this.cola.shift(), marca: false });
			}
			this.olvidadas.push(this.cola.shift().clave);
		}
		this.cola.push({ clave, valor, marca: true });
	}

	contenido() {
		return this.cola.map(e => [e.clave, e.valor, e.marca]);
	}
}

const REFERENCIAS = {
	lru: capacidad => new EnArreglo(capacidad, true),
	fifo: capacidad => new EnArreglo(capacidad, false),
	reloj: capacidad => new ColaConMarcas(capacidad)
};

/** Lo que guarda el modelo, en el mismo formato que su referencia. */
function contenido(modelo) {
	if (!modelo.casillas) {
		return modelo.entradas().map(e => [e.v, e.valor.v]);
	}
	const { casillas, mano } = modelo;
	const desdeLaMano = casillas.map((_, k) => casillas[(mano + k) % casillas.length]).filter(Boolean);
	return desdeLaMano.map(e => [e.v, e.valor.v, e.usada]);
}

function comprobarTabla(modelo, contexto) {
	const anotadas = modelo.tabla.filter(Boolean);
	assert.deepEqual(anotadas.map(t => t.v).sort(), modelo.claves().sort(), contexto);
	anotadas.forEach(t => assert.equal(t.entrada.v, t.v, contexto));
	assert.ok(anotadas.length <= modelo.tabla.length, contexto);
	assert.equal(modelo.peticion, null, contexto);
}

/** La lista se lee igual hacia delante que hacia atrás. */
function comprobarLista(modelo, contexto) {
	if (modelo.casillas) {
		return;
	}
	const alReves = [];
	for (let e = modelo.fin.ant; e !== modelo.inicio; e = e.ant) {
		alReves.unshift(e.v);
	}
	assert.deepEqual(alReves, modelo.claves(), contexto);
	assert.equal(modelo.visibles, null, contexto);
	assert.equal(modelo.suelta, null, contexto);
}

for (const [variante, crear] of Object.entries(REFERENCIAS)) {
	test(`${variante}: guarda, olvida y acierta igual que la referencia`, () => {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			let referencia = null;
			let [aciertos, fallos] = [0, 0];
			const consultar = clave => {
				const esta = referencia.usar(clave);
				aciertos += esta ? 1 : 0;
				fallos += esta ? 0 : 1;
				return esta;
			};
			alAzar(cache, variante, { semilla, operaciones: 80, revisar(sesion, contexto, nombre, args) {
				const { modelo } = sesion;
				referencia ??= crear(modelo.tabla.length);
				const antes = referencia.olvidadas.length;
				if (nombre === 'guardar') {
					referencia.guardar(args.clave, args.valor);
					assert.equal(vistas(sesion).includes('guardar.llena'), referencia.olvidadas.length > antes, contexto);
				}
				if (nombre === 'consultar') {
					const esta = consultar(args.clave);
					assert.equal(vistas(sesion).includes('consultar.fallo'), !esta, contexto);
				}
				if (nombre === 'pedir') {
					// El dato que trae el almacén lento lo decide la estructura: aquí solo se comprueba que sea siempre el mismo.
					args.claves.forEach(clave => consultar(clave) || referencia.guardar(clave, delAlmacen(clave)));
					const olvidadas = sesion.traza.filter(c => c.clave === 'pedir.expulsa').map(c => Number(c.datos.olvidada.texto));
					assert.deepEqual(olvidadas, referencia.olvidadas.slice(antes), contexto);
				}
				if (nombre === 'vaciar') {
					referencia = crear(modelo.tabla.length);
					[aciertos, fallos] = [0, 0];
				}
				assert.deepEqual(contenido(modelo), referencia.contenido(), contexto);
				assert.deepEqual([modelo.aciertos, modelo.fallos], [aciertos, fallos], contexto);
				comprobarTabla(modelo, contexto);
				comprobarLista(modelo, contexto);
			} });
		}
	});
}

const almacen = new Map();
function delAlmacen(clave) {
	if (!almacen.has(clave)) {
		const sesion = new Sesion(cache, { variante: 'lru' });
		sesion.ejecutar('pedir', { claves: [clave] });
		almacen.set(clave, sesion.modelo.entradas()[0].valor.v);
	}
	return almacen.get(clave);
}

const preparar = (variante, acciones, capacidad = 4) => {
	const sesion = new Sesion(cache, { variante, parametros: { capacidad } });
	acciones.forEach(([nombre, args]) => sesion.ejecutar(nombre, args));
	return sesion;
};
const guardar = (...claves) => claves.map(clave => ['guardar', { clave, valor: 'Ana' }]);
const consultar = clave => ['consultar', { clave }];

const fallosCon = (variante, capacidad, claves) => preparar(variante, [['pedir', { claves }]], capacidad).modelo.fallos;

test('consultar salva a una clave en LRU, pero no en FIFO', () => {
	const acciones = [...guardar(1, 2, 3), consultar(1), ...guardar(4)];
	assert.deepEqual(preparar('lru', acciones, 3).modelo.claves(), [4, 1, 3]);
	assert.deepEqual(preparar('fifo', acciones, 3).modelo.claves(), [4, 3, 2]);
});

test('pedir en círculo una clave más de las que caben falla siempre en LRU', () => {
	assert.equal(fallosCon('lru', 3, [1, 2, 3, 4, 1, 2, 3, 4, 1, 2, 3, 4]), 12);
});

test('la anomalía de Belady ocurre en FIFO y no en LRU', () => {
	const claves = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5];
	assert.deepEqual([3, 4].map(c => fallosCon('fifo', c, claves)), [9, 10]);
	assert.deepEqual([3, 4].map(c => fallosCon('lru', c, claves)), [10, 8]);
});

test('mover al principio cuesta seis enlaces, haya las que haya', () => {
	for (let capacidad = 2; capacidad <= 6; capacidad++) {
		const claves = Array.from({ length: capacidad }, (_, k) => k + 1);
		const sesion = preparar('lru', [...guardar(...claves), consultar(1)], capacidad);
		assert.equal(sesion.traza.at(-1).cuenta.enlaces, 6);
		sesion.ejecutar('consultar', { clave: 1 });
		assert.equal(sesion.traza.at(-1).cuenta.enlaces || 0, 0);
	}
});

test('la manecilla da, como mucho, una vuelta entera y una entrada más', () => {
	const sesion = preparar('reloj', guardar(1, 2, 3, 4, 5));
	assert.equal(sesion.traza.at(-1).cuenta.visitas, 5);
	assert.ok(vistas(sesion).includes('reloj.vuelta'));
	assert.deepEqual(sesion.modelo.casillas.map(e => [e.v, e.usada]), [[5, true], [2, false], [3, false], [4, false]]);
	sesion.ejecutar('guardar', { clave: 6, valor: 'Leo' });
	assert.equal(sesion.traza.at(-1).cuenta.visitas, 1);
	assert.deepEqual(sesion.modelo.casillas.map(e => e.v), [5, 6, 3, 4]);
});

test('en ningún paso se pierde una entrada que no se está olvidando', () => {
	const sesion = preparar('lru', [...guardar(3, 8, 5, 6), consultar(8)]);
	sesion.traza.forEach(c => [3, 5, 6].forEach(v => assert.match(c.descripcion, new RegExp(`\\b${v}\\b`), c.clave)));
	assert.deepEqual(sesion.modelo.claves(), [8, 6, 5, 3]);
});

test('los retos no se dan por buenos si la clave se olvida y vuelve a entrar', () => {
	const intento = (variante, acciones) => {
		const [reto] = cache.variantes[variante].retos;
		return seLogra(reto, preparar(variante, [...reto.preparar, ...acciones]), reto.preparar.length);
	};
	const pedir = (...claves) => ['pedir', { claves }];
	assert.equal(intento('lru', guardar(9, 3)), false);
	assert.equal(intento('lru', [pedir(9, 3)]), false);
	assert.equal(intento('lru', [['vaciar', {}], pedir(3, 9)]), false);
	assert.equal(intento('lru', [pedir(3, 9)]), true);
	assert.equal(intento('reloj', guardar(2, 8)), false);
	assert.equal(intento('reloj', [pedir(8, 2)]), true);
	assert.equal(intento('fifo', [pedir(3), ...guardar(9)]), true);
	assert.equal(intento('fifo', guardar(9)), false);
});
