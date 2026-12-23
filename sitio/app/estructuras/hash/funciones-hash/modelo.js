import { Modelo } from '../../../nucleo/modelo.js';

/** Claves que admite el dibujo. */
const MAXIMO = 12;
/** La constante de la multiplicación, en milésimas, para que las cuentas salgan exactas. */
export const MILESIMAS = 618;
/** Por cuánto se multiplica lo que llevamos antes de sumar cada letra. */
export const BASE = 31;

const ALFABETO = 'abcdefghijklmnñopqrstuvwxyz';

/** Lo que vale una letra: su puesto en el alfabeto, contando desde 1. */
export const valorDe = letra => ALFABETO.indexOf(letra) + 1;

const vacias = m => Array.from({ length: m }, () => []);
const suma = numeros => numeros.reduce((s, n) => s + n, 0);
const divisorComun = (a, b) => (b === 0 ? a : divisorComun(b, a % b));
const mismasLetras = (a, b) => [...a].sort().join('') === [...b].sort().join('');
/** Milésimas escritas con coma y sin ceros de sobra: 934 es 0,934 y 9340 es 9,34. */
const decimales = milesimas => (milesimas / 1000).toFixed(3).replace(/\.?0+$/, '').replace('.', ',');

/**
 * Lo común a todas: una tabla en la que se va apuntando dónde cae cada clave.
 * No es todavía una tabla hash: si dos claves coinciden, aquí solo se ve que
 * han chocado.
 *
 * Cada función define numeros(clave), con todos los números de su cálculo, y
 * explicar(), que los va enseñando paso a paso.
 */
class FuncionHash extends Modelo {
	crear({ casillas = 11 } = {}) {
		this.casillas = vacias(casillas);
		// Las que esperan turno. Al colocar una, su hueco se queda vacío.
		this.pendientes = [];
		// { dato, fase, …numeros }: fase dice hasta dónde se ha llegado.
		this.calculo = null;
	}

	get m() {
		return this.casillas.length;
	}

	get claves() {
		return this.casillas.flat();
	}

	get maximo() {
		return MAXIMO;
	}

	indiceDe(clave) {
		return this.numeros(clave).casilla;
	}

	empezar(dato, fase) {
		this.calculo = { dato, fase, ...this.numeros(dato.v) };
		return this.calculo;
	}

	/** Cuántas cuentas cuesta una clave, para cuando se hacen todas de golpe. */
	cuentas() {
		return 1;
	}

	// ---- Una clave ------------------------------------------------------------

	calcular({ valor: clave }) {
		if (this.claves.length >= this.maximo && !this.claves.some(d => d.v === clave)) {
			this.paso('lleno', { maximo: this.maximo });
			return;
		}
		const dato = this.dato(clave);
		if (this.explicar(dato) !== false) {
			this.caer(dato, 'cae');
		}
		this.calculo = null;
	}

	/** Apunta la clave en su casilla. Con momento «cargar» se cuenta más corto. */
	caer(dato, momento) {
		const i = this.calculo.casilla;
		const enCasilla = this.casillas[i];
		const igual = enCasilla.find(d => d.v === dato.v);
		if (igual) {
			this.paso('cae.repetida', { clave: igual, i }, { encontrado: [igual] });
			return;
		}
		const otras = [...enCasilla];
		const gemela = momento === 'cae' ? this.anagramaDe(dato, otras) : null;
		enCasilla.push(dato);
		if (gemela) {
			this.paso('cae.anagrama', { clave: dato, otra: gemela }, { nuevo: [dato], comparando: [gemela] });
			return;
		}
		const como = otras.length === 0 ? 'libre' : 'colision';
		this.paso(`${momento}.${como}`, { clave: dato, i, otras, cuantas: otras.length }, { nuevo: [dato], comparando: otras });
	}

	/** De las que ya estaban, la que choca por tener las mismas letras. Solo pasa al sumar letras. */
	anagramaDe() {
		return null;
	}

	// ---- Muchas claves --------------------------------------------------------

	cargar({ claves }) {
		this.casillas = vacias(this.m);
		this.repartir(claves.map(v => this.dato(v)), this.aviso);
	}

	get aviso() {
		return 'cargar.inicio';
	}

	/** Cambia el número de casillas y vuelve a hacer la cuenta de todas las claves. */
	cambiar({ casillas }) {
		if (casillas === this.m) {
			this.paso('cambiar.igual', { m: this.m });
			return;
		}
		const { claves, m: antes } = this;
		this.casillas = vacias(casillas);
		if (claves.length === 0) {
			this.paso('cambiar.vacia', { m: this.m });
			return;
		}
		this.repartir(claves, 'cambiar.tamano', { antes });
	}

	repartir(claves, aviso, datos = {}) {
		this.pendientes = [...claves];
		this.paso(aviso, { cuantas: claves.length, m: this.m, ...datos });
		claves.forEach((dato, k) => {
			this.pendientes[k] = null;
			this.contar('calculos', this.cuentas(this.empezar(dato, 'casilla')));
			this.caer(dato, 'cargar');
		});
		this.pendientes = [];
		this.calculo = null;
		this.valorar();
	}

	/** Cómo ha quedado el reparto y, si se sabe, por qué. */
	valorar() {
		const usadas = this.casillas.filter(c => c.length > 0).length;
		const choques = this.claves.length - usadas;
		if (choques === 0) {
			this.paso('reparto.limpio', { cuantas: this.claves.length, m: this.m });
			return;
		}
		const mayor = this.casillas.reduce((a, b) => (b.length > a.length ? b : a));
		if (!this.porQueChocan(mayor)) {
			this.paso('reparto.colisiones', { choques, libres: this.m - usadas }, { comparando: this.casillas.flatMap(c => c.slice(1)) });
		}
	}

	porQueChocan() {
		return false;
	}

	vaciar() {
		const habia = this.claves.length > 0;
		this.casillas = vacias(this.m);
		this.paso(habia ? 'vaciar' : 'vaciar.nada');
	}

	// ---- Ayudas ---------------------------------------------------------------

	/** Opciones de la pregunta «¿en qué casilla cae?»: la buena y dos despistes típicos. */
	candidatas(buena, ...despistes) {
		const posibles = [buena, ...despistes, (buena + 1) % this.m, (buena + 2) % this.m].filter(c => c >= 0 && c < this.m);
		const elegidas = [...new Set(posibles)].slice(0, 3).sort((a, b) => a - b);
		return { correcta: elegidas.indexOf(buena), opciones: elegidas.map(c => `En la ${c}`) };
	}

	describir() {
		const llenas = this.casillas.flatMap((c, i) => (c.length > 0 ? [`Casilla ${i}: ${c.map(d => d.v).join(', ')}.`] : []));
		return `Tabla de ${this.m} casillas${llenas.length === 0 ? ', todas libres.' : `. ${llenas.join(' ')}`}`;
	}
}

/** clave = veces × casillas + resto, y el resto es la casilla. */
export class PorDivision extends FuncionHash {
	numeros(clave) {
		return { veces: Math.floor(clave / this.m), casilla: clave % this.m };
	}

	explicar(dato) {
		const c = this.empezar(dato, 'clave');
		const datos = { clave: dato, m: this.m, ultima: this.m - 1, veces: c.veces, producto: c.veces * this.m, i: c.casilla };
		this.paso('division.clave', datos, { activo: [dato] });
		c.fase = 'veces';
		this.contar('calculos');
		this.paso(c.veces === 0 ? 'division.noCabe' : 'division.cabe', datos, { activo: ['veces'] });
		c.fase = 'casilla';
		this.paso('division.resto', datos, { activo: ['resto', `t[${c.casilla}]`] }, { respuesta: this.candidatas(c.casilla, c.veces, dato.v % 10) });
	}

	/** Si las claves van de g en g y el tamaño también es múltiplo de g, sobran casillas. */
	porQueChocan(mayor) {
		const valores = this.claves.map(d => d.v);
		const g = valores.reduce((d, v) => divisorComun(d, Math.abs(v - valores[0])), this.m);
		if (g === 1 || valores.length < 3) {
			return false;
		}
		this.paso(g === this.m ? 'reparto.mismoResto' : 'reparto.patron', { g, m: this.m, posibles: this.m / g }, { comparando: mayor });
		return true;
	}
}

/** Los decimales de clave × 0,618 dicen en qué punto de la tabla se cae. */
export class PorMultiplicacion extends FuncionHash {
	cuentas() {
		return 2;
	}

	numeros(clave) {
		const producto = clave * MILESIMAS;
		const parte = producto % 1000;
		const punto = parte * this.m;
		return {
			producto: decimales(producto), entera: Math.floor(producto / 1000), parte: decimales(parte), fraccion: parte / 1000,
			punto: decimales(punto), casilla: Math.floor(punto / 1000)
		};
	}

	explicar(dato) {
		const c = this.empezar(dato, 'producto');
		const datos = { clave: dato, constante: decimales(MILESIMAS), m: this.m, producto: c.producto, entera: c.entera, parte: c.parte, punto: c.punto, i: c.casilla };
		this.contar('calculos');
		this.paso('multiplicacion.producto', datos, { activo: ['producto'] });
		c.fase = 'parte';
		this.paso('multiplicacion.parte', datos, { activo: ['parte'] });
		c.fase = 'casilla';
		this.contar('calculos');
		this.paso('multiplicacion.casilla', datos, { activo: ['punto', `t[${c.casilla}]`] }, { respuesta: this.candidatas(c.casilla, Math.floor(c.fraccion * 10), dato.v % this.m) });
	}
}

/** La clave se corta en trozos, los trozos se suman y del total se toma el resto. */
export class PorPlegado extends FuncionHash {
	crear({ casillas = 5, trozo = 3, modo = 'desplazamiento' } = {}) {
		super.crear({ casillas });
		this.trozo = trozo;
		this.modo = modo;
	}

	cortar(clave) {
		const cifras = String(clave);
		return Array.from({ length: Math.ceil(cifras.length / this.trozo) }, (_, k) => cifras.slice(k * this.trozo, (k + 1) * this.trozo));
	}

	/** En el plegado por frontera, uno sí y otro no se leen al revés. */
	girado(trozo, k) {
		return this.modo === 'frontera' && k % 2 === 0 ? [...trozo].reverse().join('') : trozo;
	}

	numeros(clave) {
		const total = suma(this.cortar(clave).map((t, k) => Number(this.girado(t, k))));
		return { total, veces: Math.floor(total / this.m), casilla: total % this.m };
	}

	cuentas({ cifras }) {
		return cifras.length > 1 ? 2 : 1;
	}

	/** Cada cifra es un dato propio, para verla cambiar de sitio al dar la vuelta. */
	empezar(dato, fase) {
		const c = super.empezar(dato, fase);
		c.cifras = this.cortar(dato.v).map(t => [...t].map(cifra => this.dato(cifra)));
		if (fase === 'casilla') {
			this.girar(c);
		}
		return c;
	}

	girar(c) {
		c.cifras.forEach((trozo, k) => {
			if (this.girado('12', k) === '21') {
				trozo.reverse();
			}
		});
	}

	explicar(dato) {
		dato.desde = 'tira';
		const c = this.empezar(dato, 'trozos');
		const leidos = () => c.cifras.map(t => t.map(d => d.v).join('')).join(', ');
		const datos = { clave: dato.v, trozo: this.trozo, m: this.m, total: c.total, i: c.casilla };
		const varios = c.cifras.length > 1;
		this.paso(varios ? 'plegado.trozos' : 'plegado.unTrozo', { ...datos, trozos: leidos() });
		if (this.modo === 'frontera') {
			this.girar(c);
			this.paso(varios ? 'plegado.giro' : 'plegado.giroUnico', { ...datos, trozos: leidos() }, { activo: c.cifras.filter((_, k) => k % 2 === 0).flat() });
		}
		if (varios) {
			c.fase = 'total';
			this.contar('calculos');
			this.paso('plegado.suma', datos, { activo: ['total'] });
		}
		c.fase = 'casilla';
		this.contar('calculos');
		this.paso('plegado.resto', datos, { activo: ['resto', `t[${c.casilla}]`] }, { respuesta: this.candidatas(c.casilla, c.total % 10, c.veces) });
	}
}

/** Una palabra: cada letra vale un número y se van acumulando. */
export class PorLetras extends FuncionHash {
	crear({ casillas = 11, metodo = 'posicion' } = {}) {
		super.crear({ casillas });
		this.metodo = metodo;
	}

	cargar({ palabras }) {
		super.cargar({ claves: palabras.split(/[ ,]+/) });
	}

	numeros(clave) {
		const letras = [...clave].map(letra => ({ letra, valor: valorDe(letra) }));
		return { letras, ...(this.metodo === 'suma' ? this.sumar(letras) : this.acumular(letras)) };
	}

	cuentas({ letras }) {
		return this.metodo === 'suma' ? 2 : letras.length;
	}

	sumar(letras) {
		const total = suma(letras.map(l => l.valor));
		return { total, veces: Math.floor(total / this.m), casilla: total % this.m };
	}

	/** Antes de cada letra, lo que llevamos se multiplica: así cuenta el orden. */
	acumular(letras) {
		const vueltas = [];
		let lleva = 0;
		for (const { valor } of letras) {
			const total = lleva * BASE + valor;
			vueltas.push({ lleva, valor, total, resto: total % this.m });
			lleva = total % this.m;
		}
		return { vueltas, k: vueltas.length - 1, casilla: lleva };
	}

	explicar(dato) {
		dato.desde = 'tira';
		return this.metodo === 'suma' ? this.explicarSuma(dato) : this.explicarVueltas(dato);
	}

	explicarSuma(dato) {
		const c = this.empezar(dato, 'letras');
		const datos = { clave: dato.v, letras: c.letras.length, valores: c.letras.map(l => l.valor), m: this.m, total: c.total, i: c.casilla };
		this.paso('suma.letras', datos);
		c.fase = 'total';
		this.contar('calculos');
		this.paso('suma.total', datos, { activo: ['total'] });
		c.fase = 'casilla';
		this.contar('calculos');
		const marcas = { activo: ['resto', `t[${c.casilla}]`] };
		const otra = this.casillas[c.casilla].find(d => d.v !== dato.v && mismasLetras(d.v, dato.v));
		if (otra) {
			this.paso('suma.mismoResto', { ...datos, otra }, marcas, { respuesta: 0 });
		}
		else {
			this.paso('suma.resto', datos, marcas, { respuesta: this.candidatas(c.casilla, c.total % 10, c.veces) });
		}
	}

	explicarVueltas(dato) {
		const c = this.empezar(dato, 'letras');
		const ultima = c.vueltas.length - 1;
		c.vueltas.forEach((v, k) => {
			Object.assign(c, { k, fase: k === ultima ? 'casilla' : 'letras' });
			const clave = ultima === 0 ? 'texto.unica' : k === 0 ? 'texto.primera' : k === ultima ? 'texto.ultima' : 'texto.letra';
			const vistas = c.letras.slice(0, k).map((_, j) => `letra${j}`);
			this.contar('calculos');
			this.paso(clave, { clave: dato.v, letra: { texto: c.letras[k].letra, id: `letra${k}` }, base: BASE, m: this.m, ...v },
				{ activo: [`letra${k}`, 'resto'], visitado: vistas }, k === ultima && k > 0 ? { respuesta: this.candidatas(c.casilla, v.total % 10) } : {});
		});
	}

	anagramaDe(dato, otras) {
		return this.metodo === 'suma' ? otras.find(d => mismasLetras(d.v, dato.v)) : null;
	}

	/** El primer grupo de palabras con las mismas letras que ha caído junto. */
	anagramasJuntos() {
		for (const enCasilla of this.casillas) {
			for (const dato of enCasilla) {
				const grupo = enCasilla.filter(d => mismasLetras(d.v, dato.v));
				if (grupo.length > 1) {
					return grupo;
				}
			}
		}
		return null;
	}

	porQueChocan() {
		const juntas = this.anagramasJuntos();
		if (!juntas) {
			return false;
		}
		const datos = { palabras: juntas, m: this.m, base: BASE };
		if (this.metodo === 'suma') {
			this.paso('reparto.anagramas', datos, { comparando: juntas });
			return true;
		}
		if (BASE % this.m === 1) {
			this.paso('reparto.base', datos, { comparando: juntas });
			return true;
		}
		return false;
	}
}

/** Sin cuenta: hay una casilla para cada clave posible. */
export class Directa extends FuncionHash {
	crear({ casillas = 12, primera = 0 } = {}) {
		super.crear({ casillas });
		this.primera = primera;
	}

	numeros(clave) {
		return { casilla: clave - this.primera };
	}

	/** Restar la primera es la única cuenta que puede hacer falta. */
	cuentas() {
		return this.primera > 0 ? 1 : 0;
	}

	/** Una casilla para cada clave posible: nunca se queda sin sitio. */
	get maximo() {
		return Infinity;
	}

	get aviso() {
		return 'directa.inicio';
	}

	cabe(clave) {
		return clave >= this.primera && clave < this.primera + this.m;
	}

	explicar(dato) {
		const c = this.empezar(dato, 'casilla');
		this.contar('calculos', this.cuentas());
		if (!this.cabe(dato.v)) {
			this.rechazar(dato);
			return false;
		}
		this.paso(this.primera > 0 ? 'directa.resta' : 'directa.clave', { clave: dato, primera: this.primera, i: c.casilla }, { activo: [dato, `t[${c.casilla}]`] });
		return true;
	}

	rechazar(dato) {
		const datos = { clave: dato, primera: this.primera, ultima: this.primera + this.m - 1, m: this.m, harian: dato.v - this.primera + 1 };
		this.paso(dato.v < this.primera ? 'directa.antes' : 'directa.fuera', datos, { error: [dato] }, { respuesta: 1 });
	}

	caer(dato, momento) {
		if (this.cabe(dato.v)) {
			super.caer(dato, momento);
			return;
		}
		this.rechazar(dato);
	}

	valorar() {
		this.paso('directa.fin', { usadas: this.claves.length, libres: this.m - this.claves.length });
	}
}
