import { Memoria, casillas, fin } from './modelo.js';

/** La potencia de 2 más pequeña en la que cabe n. */
export function redondear(n) {
	let potencia = 1;
	while (potencia < n) {
		potencia *= 2;
	}
	return potencia;
}

/** Solo hay tamaños que son potencias de 2, y cada bloque sale de partir otro por la mitad. */
export class Companeros extends Memoria {
	reservar({ valor }) {
		const bloque = this.pedir(valor);
		if (!bloque) {
			return;
		}
		this.paso('compa.pedir', { bloque, tam: casillas(valor), tamanos: this.tamanos() });
		bloque.tam = redondear(valor);
		const datos = { bloque, tam: casillas(valor), justo: bloque.tam };
		this.paso(bloque.tam === valor ? 'compa.exacto' : 'compa.redondea', datos, { activo: [bloque] }, { respuesta: this.opcionesDeTamano(valor) });

		const hueco = this.elegir(bloque.tam);
		if (!hueco) {
			this.rechazar(this.primero === null ? 'falla.llena' : this.libres < bloque.tam ? 'compa.falta' : 'compa.separados', { justo: bloque.tam });
			return;
		}
		this.prueba = hueco;
		const iguales = this.huecos.filter(h => h.tam === hueco.tam).length;
		const sirven = this.huecos.filter(h => h.tam >= bloque.tam).length;
		const clave = iguales > 1 ? 'compa.empate' : sirven === 1 ? 'compa.unico' : 'compa.elige';
		this.paso(clave, { ...datos, hueco: this.donde(hueco), hay: hueco.tam, iguales }, { encontrado: [hueco] }, iguales > 1 ? {} : this.opcionesDeHueco(hueco));
		while (hueco.tam > bloque.tam) {
			this.partir(hueco, datos);
		}
		this.ocupar(bloque, hueco);
		this.repasar();
		this.paso(bloque.usa < bloque.tam ? 'compa.sobra' : 'compa.entra', { ...datos, hay: bloque.tam, sobra: casillas(bloque.tam - valor) }, { nuevo: [bloque] }, { respuesta: 1 });
	}

	tamanos() {
		const lista = [];
		for (let t = 1; t <= this.total; t *= 2) {
			lista.push(t);
		}
		return `${lista.slice(0, -1).join(', ')} o ${lista.at(-1)}`;
	}

	/** Se ofrecen el tamaño de abajo, lo pedido tal cual, el bueno y el de arriba. */
	opcionesDeTamano(valor) {
		const justo = redondear(valor);
		const lista = [...new Set([justo / 2, valor, justo, justo * 2])].filter(t => Number.isInteger(t) && t <= this.total).sort((a, b) => a - b);
		return { correcta: lista.indexOf(justo), opciones: lista.map(t => casillas(t)) };
	}

	/** Como mucho cuatro huecos, con el bueno entre ellos y en el orden del dibujo. */
	opcionesDeHueco(elegido) {
		const otros = this.huecos.filter(h => h !== elegido).slice(0, 3);
		const huecos = this.huecos.filter(h => h === elegido || otros.includes(h));
		return huecos.length < 2 ? {} : { respuesta: { correcta: huecos.indexOf(elegido), opciones: huecos.map(h => `El de la ${h.inicio}, de ${casillas(h.tam)}`) } };
	}

	/** El menor hueco que sirva y, si hay varios iguales, el que esté antes. */
	elegir(tam) {
		return this.huecos.filter(h => h.tam >= tam).sort((a, b) => a.tam - b.tam || a.inicio - b.inicio)[0] || null;
	}

	partir(hueco, datos) {
		const hay = hueco.tam;
		hueco.tam /= 2;
		const mitad = this.hueco(fin(hueco), hueco.tam);
		this.trozos.splice(this.trozos.indexOf(hueco) + 1, 0, mitad);
		this.repasar();
		this.contar('divisiones');
		this.paso('compa.parte', { ...datos, hay, mitad: hueco.tam, a: this.donde(hueco), b: this.donde(mitad) }, { activo: [hueco, mitad] }, { respuesta: 0 });
	}

	/** Los huecos se enlazan en orden, como en las otras formas de repartir. */
	repasar() {
		const { huecos } = this;
		huecos.forEach((h, i) => { h.sig = huecos[i + 1] || null; });
		this.primero = huecos[0] || null;
	}

	// ---- Liberar --------------------------------------------------------------

	liberar({ bloque: nombre }) {
		const bloque = this.senalar(nombre);
		if (!bloque) {
			return;
		}
		let hueco = this.soltar(bloque);
		this.repasar();
		if (hueco.tam === this.total) {
			this.paso('compa.entera', { bloque: { texto: nombre }, total: this.total }, { nuevo: [hueco] });
			return;
		}
		const otro = this.companero(hueco);
		this.paso('compa.libre', { bloque: { texto: nombre }, tam: hueco.tam, a: hueco.inicio, b: otro.donde }, { nuevo: [hueco], comparando: otro.trozos });
		for (let veces = 0; hueco && hueco.tam < this.total; veces++) {
			hueco = this.unirConCompanero(hueco, veces);
		}
	}

	/** La otra mitad del trozo del que salió este: qué hay ahora en esas casillas. */
	companero({ inicio, tam }) {
		const desde = Math.floor(inicio / tam) % 2 === 0 ? inicio + tam : inicio - tam;
		const trozos = this.trozos.filter(t => t.inicio < desde + tam && fin(t) > desde);
		return { trozos, donde: { texto: desde, id: trozos[0].id }, entero: trozos.length === 1 };
	}

	/** Devuelve el hueco que resulta, o null si no se puede unir. */
	unirConCompanero(hueco, veces) {
		const otro = this.companero(hueco);
		const datos = { b: otro.donde, tam: hueco.tam, doble: hueco.tam * 2 };
		if (otro.entero && otro.trozos[0].libre) {
			const [izquierdo, derecho] = [hueco, otro.trozos[0]].sort((p, q) => p.inicio - q.inicio);
			this.juntar(izquierdo, derecho);
			this.repasar();
			this.paso(veces === 0 ? 'compa.une' : 'compa.sigue', { ...datos, b: { texto: datos.b.texto } }, { activo: [izquierdo] }, { respuesta: 0 });
			return izquierdo;
		}
		const vecino = this.falsoCompanero(hueco, otro);
		const clave = vecino ? 'compa.vecino' : otro.entero ? 'compa.enUso' : 'compa.partido';
		this.paso(clave, { ...datos, vecino: vecino && this.donde(vecino), estado: otro.entero ? 'en uso' : 'partido' }, { activo: [hueco], comparando: otro.trozos, descartado: vecino ? [vecino] : [] }, { respuesta: otro.entero ? 1 : 2 });
		return null;
	}

	/** Un hueco igual de grande que lo toca por el otro lado, pero que salió de otra mitad. */
	falsoCompanero(hueco, otro) {
		return this.huecos.find(h => h.tam === hueco.tam && !otro.trozos.includes(h) && (fin(h) === hueco.inicio || h.inicio === fin(hueco)));
	}

	// ---- Explicar y dibujar ---------------------------------------------------

	/** Los trozos que se partieron: { inicio, tam }, de mayor a menor. */
	partidos() {
		const lista = [];
		for (let tam = this.total; tam > 1; tam /= 2) {
			for (let inicio = 0; inicio < this.total; inicio += tam) {
				if (this.trozos.some(t => t.tam < tam && t.inicio >= inicio && t.inicio < inicio + tam)) {
					lista.push({ id: `p${inicio}.${tam}`, inicio, tam });
				}
			}
		}
		return lista;
	}

	explicar() {
		this.paso('explicar.tira', { total: casillas(this.total), ultima: this.total - 1 });
		this.paso('compa.explicar.tamanos', { tamanos: this.tamanos() });
		const partidos = this.partidos();
		if (partidos.length > 0) {
			const ultimo = partidos.at(-1);
			this.paso('compa.explicar.arbol', { tam: { texto: ultimo.tam, id: ultimo.id }, mitad: ultimo.tam / 2 }, { activo: [ultimo], comparando: this.trozos.filter(t => t.inicio >= ultimo.inicio && fin(t) <= ultimo.inicio + ultimo.tam) });
		}
		const conSobra = this.bloques.find(b => b.usa < b.tam);
		if (conSobra) {
			this.paso('compa.explicar.sobra', { bloque: conSobra, tam: conSobra.tam, usa: conSobra.usa }, { activo: [conSobra] });
		}
	}
}
