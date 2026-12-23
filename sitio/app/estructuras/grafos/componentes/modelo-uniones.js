import { enumerar } from '../../../nucleo/textos.js';
import { Componentes, pieza } from './modelo.js';

/** Los que sabe pintar el dibujo. Con doce vértices no salen más grupos de dos o más. */
const COLORES = 6;

/**
 * Con conjuntos disjuntos: todos empiezan separados y cada arista junta los
 * grupos de sus extremos. Cada grupo es un árbol y su raíz lo representa.
 */
export class PorUniones extends Componentes {
	olvidar() {
		// Vértice → el que tiene encima en su árbol. La raíz se señala a sí misma.
		this.padre = {};
		// Solo cuentan los de las raíces: cuántos hay en su árbol y de qué color.
		this.tamano = {};
		this.color = {};
		// Aristas ya miradas: las que juntaron dos grupos y las que no hacían falta.
		this.unen = [];
		this.sobran = [];
	}

	buscar() {
		this.limpiar();
		this.contado = true;
		if (this.vertices.length === 0) {
			this.paso('vacio');
			return;
		}
		this.vertices.forEach(v => this.separar(v));
		this.paso('une.inicio', { cuantas: this.cuantas() });
		const porMirar = [...this.aristas];
		while (porMirar.length > 0 && this.cuantas() > 1) {
			this.mirar(porMirar.shift());
		}
		if (porMirar.length > 0) {
			this.sobran.push(...porMirar.map(e => e.id));
			this.paso('une.resto', { cuantas: porMirar.length });
		}
		this.paso(this.cuantas() === 1 ? 'une.finUna' : 'une.fin', { vertices: this.vertices.length, uniones: this.unen.length, cuantas: this.cuantas() });
	}

	/** Una arista: se busca la raíz de cada extremo y, si son distintas, se juntan. */
	mirar(arista) {
		const [v, w] = [this.vertice(arista.de), this.vertice(arista.a)];
		const [raizV, raizW] = [this.raizDe(v.id), this.raizDe(w.id)].map(id => this.vertice(id));
		const datos = { arista: this.nombrar(arista), v, w, raizV, raizW };
		this.contar('aristas');
		this.paso('une.mira', datos, { activo: [arista], comparando: [v, w, pieza(v), pieza(w)], encontrado: [pieza(raizV), pieza(raizW)] });
		if (raizV === raizW) {
			this.sobran.push(arista.id);
			this.paso('une.sobra', { ...datos, cuantas: this.cuantas() }, { encontrado: [pieza(raizV)] }, { respuesta: 1 });
			return;
		}
		const [madre, hija] = this.tamano[raizV.id] >= this.tamano[raizW.id] ? [raizV, raizW] : [raizW, raizV];
		this.colgar(hija, madre);
		this.unen.push(arista.id);
		this.contar('uniones');
		this.paso('une.junta', { ...datos, madre, hija, cuantas: this.cuantas() }, { nuevo: [arista, `${pieza(hija)}.padre`], activo: [pieza(hija)], encontrado: [pieza(madre)] }, { respuesta: 0 });
	}

	/** El grupo pequeño se cuelga del grande y toma su color. */
	colgar(hija, madre) {
		this.padre[hija.id] = madre.id;
		this.tamano[madre.id] += this.tamano[hija.id];
		this.color[madre.id] ??= this.color[hija.id] ?? this.colorLibre();
		delete this.tamano[hija.id];
		delete this.color[hija.id];
	}

	colorLibre() {
		const usados = Object.values(this.color);
		return Array.from({ length: COLORES }, (_, i) => i + 1).find(c => !usados.includes(c));
	}

	raizDe(id) {
		let actual = id;
		while (this.padre[actual] !== actual) {
			actual = this.padre[actual];
		}
		return actual;
	}

	// ---- Después de editar ----------------------------------------------------

	/** Una arista nueva no obliga a empezar de cero: se mira y ya está. */
	trasUnir(arista) {
		this.mirar(arista);
	}

	/** Separar es otra cosa: los árboles no recuerdan cómo eran antes de juntarse. */
	trasCortar(arista) {
		const datos = { arista: { texto: this.nombrar(arista).texto }, cuantas: this.cuantas() };
		if (this.sobran.includes(arista.id)) {
			this.sobran = this.sobran.filter(id => id !== arista.id);
			this.paso('une.cortarSobrante', datos);
			return;
		}
		this.limpiar();
		this.paso('une.caducaCortar', datos, { comparando: [arista.de, arista.a] });
	}

	/** Tampoco se puede sacar un vértice de su árbol: otros pueden estar señalándolo. */
	trasQuitar(v) {
		this.limpiar();
		this.paso('une.caducaQuitar', { vertice: v.id });
	}

	separar(v) {
		this.padre[v.id] = v.id;
		this.tamano[v.id] = 1;
	}

	sacar(v) {
		delete this.padre[v.id];
		delete this.tamano[v.id];
	}

	// ---- Consultas ------------------------------------------------------------

	comparar(v, w) {
		const [raizV, raizW] = [this.raizDe(v.id), this.raizDe(w.id)].map(id => this.vertice(id));
		const si = raizV === raizW;
		this.paso(si ? 'juntos.raizSi' : 'juntos.raizNo', { v, w, raizV, raizW }, { comparando: [v, w, pieza(v), pieza(w)], encontrado: [pieza(raizV), pieza(raizW)] }, { respuesta: 0 });
	}

	raices() {
		return Object.keys(this.padre).filter(id => this.padre[id] === id).sort();
	}

	cuantas() {
		return this.raices().length;
	}

	miembros(raiz) {
		return Object.keys(this.padre).filter(id => this.raizDe(id) === raiz).sort();
	}

	/** Mientras está solo no tiene color: lo estrena al juntarse con alguien. */
	grupoDe(id) {
		if (!(id in this.padre)) {
			return undefined;
		}
		const color = this.color[this.raizDe(id)];
		return { color, solo: color === undefined };
	}

	marcasFijas() {
		return { solucion: this.unen, descartado: this.sobran };
	}

	describir() {
		if (this.cuantas() === 0) {
			return super.describir();
		}
		return `Componentes: ${this.cuantas()}. ${this.raices().map(r => `${enumerar(this.miembros(r))} (raíz ${r})`).join('; ')}.`;
	}
}
