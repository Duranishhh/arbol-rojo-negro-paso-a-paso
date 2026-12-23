import { Modelo } from '../../../nucleo/modelo.js';
import { enumerar } from '../../../nucleo/textos.js';

export const MAX_LETRAS = 9;

/**
 * Saca un árbol de su inorden y de otro recorrido.
 *
 * Mientras se arma, el árbol mezcla nodos ya puestos, que tienen letra (v), con
 * trozos por colocar, que todavía no la tienen. Cada uno recuerda qué tramo le
 * toca en los dos recorridos: { ino: [desde, hasta], otro: [desde, hasta] }.
 *
 * Cada variante dice cómo se llama el otro recorrido y dónde lleva la raíz.
 */
class Reconstruccion extends Modelo {
	crear() {
		this.otro = [];
		this.ino = [];
		this.raiz = null;
		// El trozo que se está mirando y si ya se ha partido también el otro recorrido.
		this.actual = null;
		this.repartido = false;
		// Cuando falta el inorden: el árbol a medias y los dos que podrían ser.
		this.enigma = null;
		this.dudas = [];
	}

	reconstruir({ [this.recorrido]: otro, inorden }) {
		this.crear();
		const [a, b] = [separar(otro), separar(inorden)];
		if (Math.max(a.length, b.length) > MAX_LETRAS) {
			this.paso('mal.muchas', { maximo: MAX_LETRAS });
			return;
		}
		this.otro = a.map(v => this.dato(v));
		this.ino = b.map(v => this.dato(v));
		if (!this.sonCompatibles()) {
			return;
		}
		const todo = [0, a.length - 1];
		this.raiz = this.trozo({ ino: todo, otro: todo });
		this.paso('inicio', { letras: this.letrasDe(this.raiz), recorrido: this.recorrido });
		if (this.armar(this.raiz)) {
			this.actual = null;
			this.paso('fin', {}, this.marcas());
		}
	}

	/** Los dos recorridos pasan por los mismos nodos: han de tener las mismas letras. */
	sonCompatibles() {
		const { otro, ino, recorrido } = this;
		if (otro.length + ino.length === 0) {
			this.paso('sinLetras');
			return false;
		}
		if (otro.length !== ino.length) {
			this.paso('mal.cuantas', { recorrido, a: otro.length, b: ino.length });
			return false;
		}
		for (const [lista, donde] of [[otro, recorrido], [ino, 'inorden']]) {
			const repetida = lista.find((d, i) => lista.findIndex(e => e.v === d.v) < i);
			if (repetida) {
				this.paso('mal.repetida', { letra: repetida, donde }, { error: lista.filter(d => d.v === repetida.v) });
				return false;
			}
		}
		const falta = otro.find(d => !ino.some(e => e.v === d.v));
		if (falta) {
			this.paso('mal.falta', { letra: falta, recorrido }, { error: [falta] });
			return false;
		}
		return true;
	}

	// ---- Armar ----------------------------------------------------------------

	/** Convierte un trozo en un subárbol. Devuelve false si los recorridos no encajan. */
	armar(n, padre = null, lado = '') {
		const letra = this.otro[this.sitioDeLaRaiz(n.trozo.otro)];
		const corte = this.ino.findIndex(d => d.v === letra.v);
		const [desde, hasta] = n.trozo.ino;
		const datos = { trozo: this.letrasDe(n), raiz: letra, letra, padre, lado: LADOS[lado] };
		this.actual = n;
		this.repartido = false;
		if (desde === hasta) {
			n.v = letra.v;
			this.contar('comparaciones');
			this.paso(padre ? 'hoja' : 'unica', datos, { ...this.marcas(), nuevo: [n], activo: [letra, this.ino[corte]] });
			return true;
		}
		this.paso(`${this.clave}.${padre ? 'raiz' : 'primera'}`, datos, { ...this.marcas(), activo: [n, letra] }, preguntarRaiz(datos.trozo, letra.v));

		n.v = letra.v;
		this.contar('comparaciones', corte - desde + 1);
		this.partir(n, corte);
		this.explicarCorte(n, letra, this.ino[corte]);
		if (n.izq && n.der && !this.repartir(n)) {
			return false;
		}
		return this.orden.every(l => !n[l] || this.armar(n[l], n, l));
	}

	/** Lo que en el inorden va antes de la raíz cuelga a su izquierda; lo de después, a su derecha. */
	partir(n, corte) {
		const [desde, hasta] = n.trozo.ino;
		const cuantas = corte - desde;
		const inicio = this.sitioDeLosHijos(n.trozo.otro);
		if (cuantas > 0) {
			n.izq = this.trozo({ ino: [desde, corte - 1], otro: [inicio, inicio + cuantas - 1] });
		}
		if (corte < hasta) {
			n.der = this.trozo({ ino: [corte + 1, hasta], otro: [inicio + cuantas, inicio + hasta - desde - 1] });
		}
	}

	explicarCorte(n, letra, enInorden) {
		const [izq, der] = [this.letrasDe(n.izq), this.letrasDe(n.der)];
		const caso = izq.length && der.length ? 'dos' : izq.length ? 'soloIzq' : 'soloDer';
		this.paso(`partir.${caso}`, { raiz: letra, izq, der }, { ...this.marcas(), nuevo: [n], activo: [letra, enInorden, 'busca'] }, preguntarIzquierda(izq, der));
	}

	/** Reparte el otro recorrido contando letras, y comprueba que son las que tocan. */
	repartir(n) {
		this.repartido = true;
		const de = ([a, b]) => this.otro.slice(a, b + 1);
		const [enIzq, enDer] = [de(n.izq.trozo.otro), de(n.der.trozo.otro)];
		const izq = this.letrasDe(n.izq);
		const intrusa = enIzq.find(d => !izq.some(e => e.v === d.v));
		if (intrusa) {
			const aLaDerecha = this.ino.find(d => d.v === intrusa.v);
			this.paso(`${this.clave}.noEncaja`, { raiz: n, debidas: izq, intrusa }, { ...this.marcas(), activo: [n], error: [intrusa, aLaDerecha] });
			return false;
		}
		this.paso(`${this.clave}.repartir`, { raiz: n, izq: enIzq, der: enDer, cuantas: izq.length }, { ...this.marcas(), activo: [n] });
		return true;
	}

	trozo(trozo) {
		return { id: this.id(), v: null, trozo, izq: null, der: null };
	}

	// ---- Otras operaciones ----------------------------------------------------

	/** Inventa un árbol, lo recorre y se queda solo con los recorridos. */
	inventar() {
		const { otro, ino } = this.recorridosDe(arbolAlAzar(5 + this.azar(4), n => this.azar(n)));
		this.reconstruir({ [this.recorrido]: otro, inorden: ino });
	}

	/** Los dos recorridos de un árbol suelto, como texto. */
	recorridosDe(raiz) {
		return { otro: this.leer(raiz).join(''), ino: leerInorden(raiz).join('') };
	}

	/** Con dos letras basta para ver que un solo recorrido no dice a qué lado va cada una. */
	dudar() {
		this.crear();
		const con = lado => ({ ...this.hoja('A'), [lado]: this.hoja('B') });
		const letras = this.leer(con('izq'));
		this.otro = letras.map(v => this.dato(v));
		const datos = { letras: this.otro, recorrido: this.recorrido };
		this.enigma = { ...this.hoja('A'), izq: this.hoja('?'), der: this.hoja('?') };
		this.paso('duda.inicio', datos);
		this.dudas.push(con('izq'));
		this.paso('duda.izq', datos);
		this.dudas.push(con('der'));
		this.paso('duda.der', datos);
		this.dudas.forEach(d => { d.inorden = leerInorden(d).join(' '); });
		const [una, otra] = this.dudas;
		this.paso('duda.fin', { una: una.inorden, otra: otra.inorden });
	}

	hoja(v) {
		return { id: this.id(), v, izq: null, der: null };
	}

	// ---- Consultas ------------------------------------------------------------

	/** Las letras de un trozo, en el orden del inorden. */
	letrasDe(n) {
		return n ? this.ino.slice(n.trozo.ino[0], n.trozo.ino[1] + 1) : [];
	}

	nodos(n = this.raiz) {
		return n ? [n, ...this.nodos(n.izq), ...this.nodos(n.der)] : [];
	}

	/** Las letras que ya tienen su nodo, en los dos recorridos. */
	marcas() {
		const puestas = new Set(this.nodos().filter(n => n.v !== null).map(n => n.v));
		const casillas = (lista, nombre) => lista.flatMap((d, i) => (puestas.has(d.v) ? [`${nombre}[${i}]`] : []));
		return { visitado: [...casillas(this.otro, 'otro'), ...casillas(this.ino, 'ino')] };
	}

	/** El inorden que da el árbol, con cada trozo pendiente en su sitio. */
	inordenActual(n = this.raiz) {
		return leerInorden(n, t => this.letrasDe(t).map(d => d.v));
	}

	/** Lo mismo con el otro recorrido. */
	otroActual(n = this.raiz) {
		return this.leer(n, t => this.otro.slice(t.trozo.otro[0], t.trozo.otro[1] + 1).map(d => d.v));
	}

	describir() {
		if (this.enigma) {
			const posibles = this.dudas.map(d => decir(d)).join(' y ') || 'todavía ninguno';
			return `${this.recorrido === 'preorden' ? 'Preorden' : 'Postorden'}: ${this.otro.map(d => d.v).join(', ')}. Árboles posibles: ${posibles}.`;
		}
		if (this.otro.length + this.ino.length === 0) {
			return 'Todavía no hay recorridos.';
		}
		const en = lista => lista.map(d => d.v).join(', ') || 'sin letras';
		const pendiente = n => `por colocar: ${this.letrasDe(n).map(d => d.v).join(', ')}`;
		return `${this.recorrido === 'preorden' ? 'Preorden' : 'Postorden'}: ${en(this.otro)}. Inorden: ${en(this.ino)}. ${this.raiz ? `Árbol: ${decir(this.raiz, pendiente)}.` : 'Sin árbol.'}`;
	}
}

export class DesdePreorden extends Reconstruccion {
	get recorrido() { return 'preorden'; }
	get clave() { return 'pre'; }
	get orden() { return ['izq', 'der']; }

	sitioDeLaRaiz([desde]) { return desde; }
	sitioDeLosHijos([desde]) { return desde + 1; }

	leer(n, trozo) {
		return n ? n.v === null ? trozo(n) : [n.v, ...this.leer(n.izq, trozo), ...this.leer(n.der, trozo)] : [];
	}
}

export class DesdePostorden extends Reconstruccion {
	get recorrido() { return 'postorden'; }
	get clave() { return 'post'; }
	/** De atrás hacia delante, el postorden da la raíz, la derecha y la izquierda. */
	get orden() { return ['der', 'izq']; }

	sitioDeLaRaiz([, hasta]) { return hasta; }
	sitioDeLosHijos([desde]) { return desde; }

	leer(n, trozo) {
		return n ? n.v === null ? trozo(n) : [...this.leer(n.izq, trozo), ...this.leer(n.der, trozo), n.v] : [];
	}
}

// ---- Ayudas -------------------------------------------------------------------

const LADOS = { izq: 'izquierda', der: 'derecha' };

/** «d, b a» → ['D', 'B', 'A'] */
const separar = escrito => [...String(escrito).toUpperCase()].filter(c => !/[\s,]/.test(c));

function leerInorden(n, trozo) {
	return n ? n.v === null ? trozo(n) : [...leerInorden(n.izq, trozo), n.v, ...leerInorden(n.der, trozo)] : [];
}

function decir(n, pendiente) {
	if (n.v === null) {
		return pendiente(n);
	}
	const hijos = Object.keys(LADOS).filter(lado => n[lado]).map(lado => `a la ${LADOS[lado]}, ${decir(n[lado], pendiente)}`);
	return n.v + (hijos.length ? ` (${hijos.join('; ')})` : '');
}

/** Árbol de forma y letras al azar. sortear(n) da un entero de 0 a n − 1. */
export function arbolAlAzar(cuantas, sortear) {
	const letras = [...'ABCDEFGHI'].slice(0, cuantas);
	const armar = n => {
		if (n === 0) {
			return null;
		}
		const aLaIzquierda = sortear(n);
		const [v] = letras.splice(sortear(letras.length), 1);
		return { v, izq: armar(aLaIzquierda), der: armar(n - 1 - aLaIzquierda) };
	};
	return armar(cuantas);
}

// ---- Preguntas ----------------------------------------------------------------

/** ¿Cuál es la raíz? Se ofrece junto a la primera y la última del trozo en el inorden. */
function preguntarRaiz(trozo, raiz) {
	const letras = trozo.map(d => d.v);
	const opciones = [...new Set([raiz, letras[0], letras.at(-1), ...letras])].slice(0, 3).sort();
	return { respuesta: { correcta: opciones.indexOf(raiz), opciones } };
}

/** ¿Qué cuelga a la izquierda? */
function preguntarIzquierda(izq, der) {
	const opciones = [izq, der].filter(l => l.length > 0).map(l => enumerar(l)).sort();
	const correcta = izq.length ? opciones.indexOf(enumerar(izq)) : opciones.length;
	return { respuesta: { correcta, opciones: [...opciones, 'Ninguna'] } };
}
