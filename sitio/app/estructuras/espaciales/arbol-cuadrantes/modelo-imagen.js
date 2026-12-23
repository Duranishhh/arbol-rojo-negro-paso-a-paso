import { Modelo } from '../../../nucleo/modelo.js';
import { NOMBRES } from './plano.js';

export const PIXELES = 8;

/** Dibujos de 8 por 8. La almohadilla es tinta y el punto, papel en blanco. */
export const DIBUJOS = {
	barco: ['....####', '....####', '....####', '....####', '########', '########', '.######.', '..####..'],
	corazon: ['.##..##.', '########', '########', '########', '.######.', '..####..', '...##...', '........'],
	casa: ['...##...', '..####..', '.######.', '########', '########', '##..####', '##..####', '##..####'],
	ajedrez: ['#.#.#.#.', '.#.#.#.#', '#.#.#.#.', '.#.#.#.#', '#.#.#.#.', '.#.#.#.#', '#.#.#.#.', '.#.#.#.#']
};

const decirColor = tinta => (tinta ? 'con tinta' : 'en blanco');
const CUANTOS = ['ninguna', 'una', 'dos', 'tres', 'las cuatro'];

/** El id con el que se señala un píxel en el dibujo. */
export const idPixel = (f, c) => `f${f + 1}c${c + 1}`;
export const escribirPixel = (f, c) => `${f + 1}, ${c + 1}`;

/**
 * Árbol de cuadrantes de una imagen. Un cuadro de un solo color es una hoja con
 * tinta true o false; si mezcla los dos, se parte en cuatro. Mientras se
 * construye, un cuadro sin mirar tiene tinta null y ningún hijo.
 */
export class CuadrantesImagen extends Modelo {
	crear() {
		this.pixeles = Array.from({ length: PIXELES }, () => Array(PIXELES).fill(false));
		this.raiz = this.cuadro(0, 0, PIXELES, false);
	}

	cuadro(f, c, lado, tinta) {
		return { id: this.id('c'), f, c, lado, tinta, hijos: null };
	}

	cuartos({ f, c, lado }, tintaDe) {
		const m = lado / 2;
		return [[f, c], [f, c + m], [f + m, c], [f + m, c + m]].map(([f2, c2]) => this.cuadro(f2, c2, m, tintaDe(f2, c2, m)));
	}

	/** true, false, o null si mezcla los dos. */
	colorDe(f, c, lado) {
		const suyos = this.pixeles.slice(f, f + lado).flatMap(fila => fila.slice(c, c + lado));
		return suyos.every(p => p) ? true : suyos.some(p => p) ? null : false;
	}

	// ---- Comprimir ------------------------------------------------------------

	comprimir({ dibujo }) {
		this.pixeles = DIBUJOS[dibujo].map(fila => [...fila].map(letra => letra === '#'));
		this.raiz = this.cuadro(0, 0, PIXELES, null);
		this.paso('comprimir.empieza', {}, { frontera: [this.raiz] });
		// Los cuadros grandes, de uno en uno; los de cuatro píxeles, todos a la vez.
		let mezclados = [this.raiz];
		while (mezclados.length > 0 && mezclados[0].lado > 2) {
			this.mirarNivel(mezclados);
			mezclados = mezclados.flatMap(n => n.hijos.filter(h => h.tinta === null));
		}
		if (mezclados.length > 0) {
			mezclados.forEach(n => {
				n.hijos = this.cuartos(n, (f, c) => this.pixeles[f][c]);
			});
			this.contar('divisiones', mezclados.length);
			this.paso('comprimir.pixeles', { cuantos: mezclados.length }, { activo: mezclados });
		}
		const hojas = this.hojas().length;
		const nodos = this.nodos().length;
		this.paso(hojas < PIXELES ** 2 ? 'comprimir.fin' : 'comprimir.peor', { hojas, pixeles: PIXELES ** 2, dePaso: nodos - hojas });
	}

	/** Parte los cuadros mezclados de un nivel; si a todos les pasa lo mismo, en un solo paso. */
	mirarNivel(mezclados) {
		const partes = new Map(mezclados.map(n => [n, this.cuartos(n, (f, c, lado) => this.colorDe(f, c, lado))]));
		const nadaLiso = [...partes.values()].flat().every(h => h.tinta === null);
		if (mezclados.length < 2 || !nadaLiso) {
			mezclados.forEach(n => this.mirarPartes(n, partes.get(n)));
			return;
		}
		mezclados.forEach(n => {
			n.hijos = partes.get(n);
		});
		this.contar('divisiones', mezclados.length);
		this.paso('comprimir.todos', { cuantos: mezclados.length, lado: mezclados[0].lado }, { activo: mezclados });
	}

	/** Parte un cuadro mezclado. Las partes de un solo color ya no se tocan más. */
	mirarPartes(n, partes) {
		n.hijos = partes;
		const mezcladas = partes.filter(h => h.tinta === null).length;
		this.contar('divisiones');
		this.paso(n === this.raiz ? 'comprimir.raiz' : 'comprimir.parte', { lado: n.lado, lisos: CUANTOS[4 - mezcladas], mezcladas: CUANTOS[mezcladas] },
			{ activo: [n], frontera: this.hojas().filter(h => h.tinta === null) }, { respuesta: mezcladas });
	}

	// ---- Cambiar un píxel -----------------------------------------------------

	/** valor: «fila, columna», contando desde 1. */
	pintar({ valor }) {
		const [f, c] = valor.match(/\d+/g).map(v => Number(v) - 1);
		const pixel = idPixel(f, c);
		const camino = this.caminoA(f, c);
		let n = camino.at(-1);
		const antes = n.tinta;
		const donde = { fila: f + 1, columna: c + 1 };
		this.paso(n.lado > 1 ? 'pintar.liso' : 'pintar.suelto', { ...donde, lado: n.lado, color: decirColor(antes) }, { activo: [n, pixel] });
		while (n.lado > 1) {
			n.hijos = this.cuartos(n, () => antes);
			n.tinta = null;
			const i = (f >= n.f + n.lado / 2 ? 2 : 0) + (c >= n.c + n.lado / 2 ? 1 : 0);
			this.contar('divisiones');
			this.paso('pintar.parte', { color: decirColor(antes), cuadro: { texto: NOMBRES[i], id: n.hijos[i].id } }, { activo: [n.hijos[i], pixel] });
			n = n.hijos[i];
			camino.push(n);
		}
		n.tinta = !antes;
		this.pixeles[f][c] = n.tinta;
		this.paso('pintar.cambia', { ...donde, color: decirColor(n.tinta) }, { nuevo: [n, pixel] });
		this.fundir(camino.slice(0, -1), n.tinta);
	}

	/** Sube juntando de cuatro en cuatro los hermanos que hayan quedado iguales. */
	fundir(camino, tinta) {
		while (camino.length > 0) {
			const n = camino.pop();
			if (!n.hijos.every(h => h.tinta === tinta)) {
				this.paso('pintar.queda', {}, { comparando: n.hijos }, { respuesta: 1 });
				return;
			}
			n.hijos = null;
			n.tinta = tinta;
			this.contar('fusiones');
			this.paso('pintar.funde', { color: decirColor(tinta), lado: n.lado }, { activo: [n] }, { respuesta: 0 });
		}
	}

	// ---- Contar la tinta ------------------------------------------------------

	contarTinta() {
		const conTinta = this.hojas().filter(h => h.tinta);
		if (conTinta.length === 0) {
			this.paso('tinta.nada');
			return;
		}
		let total = 0;
		for (let lado = PIXELES; lado >= 1; lado /= 2) {
			const suyos = conTinta.filter(h => h.lado === lado);
			if (suyos.length > 0) {
				total += suyos.length * lado * lado;
				this.contar('sumas', suyos.length);
				this.paso(lado > 1 ? 'tinta.tamano' : 'tinta.pixeles', { lado, cuantos: suyos.length, vale: lado * lado, total }, { activo: suyos });
			}
		}
		this.paso('tinta.fin', { total, hojas: conTinta.length }, { solucion: conTinta });
	}

	vaciar() {
		this.crear();
		this.paso('vaciar.imagen');
	}

	// ---- Consultas ------------------------------------------------------------

	nodos(n = this.raiz) {
		return [n, ...(n.hijos || []).flatMap(h => this.nodos(h))];
	}

	hojas() {
		return this.nodos().filter(n => !n.hijos);
	}

	/** De la raíz a la hoja que contiene ese píxel. */
	caminoA(f, c) {
		const camino = [this.raiz];
		while (camino.at(-1).hijos) {
			camino.push(camino.at(-1).hijos.find(h => h.f <= f && f < h.f + h.lado && h.c <= c && c < h.c + h.lado));
		}
		return camino;
	}

	describir() {
		const decir = n => (n.hijos ? `partido en cuatro (${n.hijos.map((h, i) => `${NOMBRES[i]}: ${decir(h)}`).join('; ')})` : n.tinta === null ? 'sin mirar' : decirColor(n.tinta));
		return `Dibujo ${decir(this.raiz)}.`;
	}
}
