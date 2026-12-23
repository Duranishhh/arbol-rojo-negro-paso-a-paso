import { Modelo } from '../../../nucleo/modelo.js';

// Sin la O, que se confunde con el 0 de las posiciones.
const LETRAS = 'ABCDEFGHIJKLMNPQRSTUVWXYZ';

export const casillas = n => (n === 1 ? '1 casilla' : `${n} casillas`);
export const fin = trozo => trozo.inicio + trozo.tam;

/**
 * La memoria es una tira de trozos seguidos, sin nada en medio. Cada trozo es un
 * bloque en uso o un hueco:
 *   bloque: { id: 'A', v: 'A', inicio, tam, usa, libre: false }
 *   hueco:  { id, inicio, tam, libre: true, sig: siguiente hueco }
 * «usa» es lo que se pidió; solo es menor que «tam» si se dan tamaños fijos.
 */
export class Memoria extends Modelo {
	crear({ casillas: total = 16 } = {}) {
		this.total = total;
		this.trozos = [this.hueco(0, total)];
		this.primero = this.trozos[0];
		this.letras = 0;
		// El bloque que busca sitio y el hueco en el que se está probando.
		this.peticion = null;
		this.prueba = null;
	}

	hueco(inicio, tam) {
		return { id: this.id('h'), inicio, tam, libre: true, sig: null };
	}

	get huecos() {
		return this.trozos.filter(t => t.libre);
	}

	get bloques() {
		return this.trozos.filter(t => !t.libre);
	}

	get libres() {
		return this.huecos.reduce((suma, h) => suma + h.tam, 0);
	}

	get mayor() {
		return Math.max(0, ...this.huecos.map(h => h.tam));
	}

	/** Para nombrar un hueco en una frase: por la casilla en la que empieza. */
	donde(hueco) {
		return { texto: hueco.inicio, id: hueco.id };
	}

	/** La letra siguiente que no lleve nadie. Si están todas en uso, se le añade un 2. */
	nombreLibre() {
		const enUso = this.bloques.map(b => b.v);
		const letras = Array.from(LETRAS, (_, i) => LETRAS[(this.letras + i) % LETRAS.length]);
		const nombre = [...letras, ...letras.map(letra => `${letra}2`)].find(n => !enUso.includes(n));
		this.letras = LETRAS.indexOf(nombre[0]) + 1;
		return nombre;
	}

	/** Un bloque nuevo, todavía sin sitio. Cada petición gasta una letra, también si no cabe. */
	pedir(tam) {
		const nombre = this.nombreLibre();
		const bloque = { id: nombre, v: nombre, inicio: 0, tam, usa: tam, libre: false };
		if (tam > this.total) {
			this.paso('falla.imposible', { bloque: { texto: nombre }, tam: casillas(tam), total: casillas(this.total) });
			return null;
		}
		this.peticion = bloque;
		return bloque;
	}

	rechazar(clave, datos = {}) {
		const { v, usa } = this.peticion;
		this.peticion = null;
		this.prueba = null;
		this.paso(clave, { bloque: { texto: v }, tam: casillas(usa), libres: casillas(this.libres), mayor: casillas(this.mayor), ...datos }, clave === 'falla.llena' ? {} : { descartado: this.huecos });
	}

	/** El bloque deja de esperar y ocupa el principio del hueco. */
	ocupar(bloque, hueco) {
		this.peticion = null;
		this.prueba = null;
		bloque.inicio = hueco.inicio;
		this.trozos.splice(this.trozos.indexOf(hueco), 0, bloque);
		hueco.inicio += bloque.tam;
		hueco.tam -= bloque.tam;
		if (hueco.tam === 0) {
			this.trozos = this.trozos.filter(t => t !== hueco);
		}
	}

	/** El bloque que se quiere devolver, ya señalado, o null si no existe. */
	senalar(nombre) {
		const bloque = this.bloques.find(b => b.id === nombre);
		if (!bloque) {
			this.paso('liberar.noEsta', { bloque: { texto: nombre } });
			return null;
		}
		this.paso('liberar.elegido', { bloque, tam: casillas(bloque.usa) }, { borrar: [bloque] });
		return bloque;
	}

	/** Donde estaba el bloque queda un hueco igual de grande. */
	soltar(bloque) {
		const hueco = this.hueco(bloque.inicio, bloque.tam);
		this.trozos[this.trozos.indexOf(bloque)] = hueco;
		return hueco;
	}

	/** El de la izquierda crece hasta el final del otro, que desaparece. */
	juntar(izquierdo, derecho) {
		izquierdo.tam += derecho.tam;
		this.trozos = this.trozos.filter(t => t !== derecho);
		this.contar('fusiones');
	}

	vaciar() {
		if (this.bloques.length === 0) {
			this.paso('vaciar.nada', { total: casillas(this.total) });
			return;
		}
		this.trozos = [this.hueco(0, this.total)];
		this.primero = this.trozos[0];
		this.paso('vaciar', { total: casillas(this.total) });
	}

	describir() {
		const tramo = t => (t.tam === 1 ? `en la ${t.inicio}` : `de la ${t.inicio} a la ${fin(t) - 1}`);
		const partes = this.trozos.map(t => `${t.libre ? 'hueco' : t.v} ${tramo(t)}${!t.libre && t.usa < t.tam ? ` (usa ${t.usa})` : ''}`);
		return `Memoria de ${this.total} casillas: ${partes.join('; ')}.`;
	}
}

/** Los huecos van en una lista enlazada, por orden de posición. */
class ConLista extends Memoria {
	reservar({ valor }) {
		const bloque = this.pedir(valor);
		if (!bloque) {
			return;
		}
		if (!this.primero) {
			this.rechazar('falla.llena');
			return;
		}
		this.anunciar(bloque);
		const hueco = this.elegir(bloque);
		if (!hueco) {
			this.rechazar(this.libres < valor ? 'falla.falta' : 'falla.separados');
			return;
		}
		this.colocar(bloque, hueco);
	}

	/** Lo que hace falta para contar cómo le va al bloque en un hueco. */
	probar(bloque, hueco) {
		this.prueba = hueco;
		this.contar('mirados');
		return { bloque, tam: casillas(bloque.tam), hueco: this.donde(hueco), hay: casillas(hueco.tam) };
	}

	colocar(bloque, hueco) {
		const anterior = this.anteriorA(hueco);
		this.ocupar(bloque, hueco);
		if (hueco.tam > 0) {
			this.contar('divisiones');
			this.paso('colocar.sobra', { bloque, sobra: casillas(hueco.tam) }, { nuevo: [bloque] });
			return;
		}
		this.enlazar(anterior, hueco.sig);
		this.paso('colocar.justo', { bloque }, { nuevo: [bloque] });
	}

	/** El último hueco de la lista que empieza antes que este. */
	anteriorA(hueco) {
		let anterior = null;
		for (let h = this.primero; h && h.inicio < hueco.inicio; h = h.sig) {
			anterior = h;
		}
		return anterior;
	}

	enlazar(anterior, siguiente) {
		if (anterior) {
			anterior.sig = siguiente;
		}
		else {
			this.primero = siguiente;
		}
	}

	liberar({ bloque: nombre }) {
		const bloque = this.senalar(nombre);
		if (!bloque) {
			return;
		}
		const hueco = this.soltar(bloque);
		const anterior = this.anteriorA(hueco);
		hueco.sig = anterior ? anterior.sig : this.primero;
		this.enlazar(anterior, hueco);
		this.paso('liberar.hueco', { bloque: { texto: bloque.v } }, { nuevo: [hueco] });
		this.unirConVecinos(hueco, anterior, bloque.v);
	}

	unirConVecinos(hueco, anterior, nombre) {
		const derecho = hueco.sig?.inicio === fin(hueco) ? hueco.sig : null;
		const izquierdo = anterior && fin(anterior) === hueco.inicio ? anterior : null;
		const respuesta = (izquierdo ? 1 : 0) + (derecho ? 2 : 0);
		const bloque = { texto: nombre };
		if (derecho) {
			const otro = casillas(derecho.tam);
			this.juntar(hueco, derecho);
			hueco.sig = derecho.sig;
			this.paso('unir.derecha', { bloque, otro, total: casillas(hueco.tam) }, { activo: [hueco] }, { respuesta });
		}
		if (izquierdo) {
			const otro = casillas(izquierdo.tam);
			this.juntar(izquierdo, hueco);
			izquierdo.sig = hueco.sig;
			this.paso(derecho ? 'unir.tambien' : 'unir.izquierda', { bloque, otro, total: casillas(izquierdo.tam) }, { activo: [izquierdo] }, derecho ? {} : { respuesta });
		}
		if (!derecho && !izquierdo) {
			this.paso('unir.nadie', { bloque, hay: casillas(hueco.tam) }, { activo: [hueco] }, { respuesta });
		}
	}

	explicar() {
		this.paso('explicar.tira', { total: casillas(this.total), ultima: this.total - 1 });
		const [bloque] = this.bloques;
		if (bloque) {
			this.paso('explicar.bloque', { bloque, tam: casillas(bloque.tam) }, { activo: [bloque] });
		}
		if (!this.primero) {
			this.paso('explicar.sinHuecos');
			return;
		}
		this.paso('explicar.hueco', { hueco: this.donde(this.primero), hay: casillas(this.primero.tam) }, { activo: [this.primero] });
		this.paso('explicar.lista', {}, { activo: ['lista.sig', ...this.huecos.map(h => `${h.id}.sig`)] });
	}
}

/** Primer ajuste: el primer hueco donde quepa. */
export class PrimerAjuste extends ConLista {
	anunciar(bloque) {
		this.paso('primero.pedir', { bloque, tam: casillas(bloque.tam) });
	}

	elegir(bloque) {
		for (let hueco = this.primero; hueco; hueco = hueco.sig) {
			const datos = this.probar(bloque, hueco);
			if (hueco.tam >= bloque.tam) {
				this.paso('primero.cabe', datos, { encontrado: [hueco] }, { respuesta: 0 });
				return hueco;
			}
			this.paso(hueco.sig ? 'primero.corto' : 'primero.cortoUltimo', datos, { descartado: [hueco] }, hueco.sig ? { respuesta: 1 } : {});
		}
		return null;
	}
}

/** Mejor ajuste: el hueco en el que menos sobra. */
export class MejorAjuste extends ConLista {
	crear(parametros) {
		super.crear(parametros);
		this.mejor = null;
	}

	anunciar(bloque) {
		this.paso('mejor.pedir', { bloque, tam: casillas(bloque.tam) });
	}

	elegir(bloque) {
		for (let hueco = this.primero; hueco; hueco = hueco.sig) {
			if (this.juzgar(bloque, hueco)) {
				this.mejor = null;
				return hueco;
			}
		}
		const elegido = this.mejor;
		this.mejor = null;
		if (elegido) {
			this.prueba = elegido;
			this.paso('mejor.elegido', { bloque, hueco: this.donde(elegido), hay: casillas(elegido.tam) }, { encontrado: [elegido] });
		}
		return elegido;
	}

	/** Compara un hueco con el mejor visto. Devuelve true si ya no puede haber otro mejor. */
	juzgar(bloque, hueco) {
		const datos = { ...this.probar(bloque, hueco), antes: this.mejor && this.donde(this.mejor) };
		if (hueco.tam < bloque.tam) {
			this.paso('mejor.corto', datos, { descartado: [hueco] }, { respuesta: 1 });
			return false;
		}
		if (hueco.tam === bloque.tam) {
			this.mejor = hueco;
			this.paso('mejor.justo', datos, { encontrado: [hueco] }, { respuesta: 2 });
			return true;
		}
		if (this.mejor && hueco.tam >= this.mejor.tam) {
			this.paso('mejor.pierde', datos, { descartado: [hueco] }, { respuesta: 1 });
			return false;
		}
		const clave = this.mejor ? 'mejor.gana' : 'mejor.primero';
		this.mejor = hueco;
		// En el último hueco no se pregunta: ya no queda nada que seguir mirando.
		this.paso(clave, datos, { activo: [hueco] }, hueco.sig ? { respuesta: 0 } : {});
		return false;
	}
}
