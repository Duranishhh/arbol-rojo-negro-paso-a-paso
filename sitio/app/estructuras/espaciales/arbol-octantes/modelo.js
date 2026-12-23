import { Modelo } from '../../../nucleo/modelo.js';
import { LADO, centroDe, escribirPunto, leerPunto, mismoSitio, mitadesDe, octanteDe, octavos } from './espacio.js';

export const MAXIMO = 10;
const LETRAS = 'ABCDEFGHIJ';

const entreParentesis = p => `(${escribirPunto(p)})`;
const porNombre = (p, q) => (p.v < q.v ? -1 : 1);

/**
 * Árbol de octantes de puntos. En cada cubo cabe un punto; si llega otro, el cubo
 * se parte en ocho iguales. Solo guardan puntos los cubos sin partir. Como dos
 * puntos nunca comparten casilla, tres divisiones bastan siempre para separarlos.
 */
export class ArbolOctantes extends Modelo {
	crear() {
		this.raiz = this.cubo({ x: 0, y: 0, z: 0, lado: LADO });
		this.soltar();
	}

	cubo({ x, y, z, lado }) {
		return { id: this.id('c'), x, y, z, lado, punto: null, hijos: null };
	}

	/** Olvida lo que solo hace falta mientras dura una operación. */
	soltar() {
		this.nuevo = null;
		this.buscado = null;
		this.calculo = null;
	}

	// ---- Insertar -------------------------------------------------------------

	insertar({ valor }) {
		this.soltar();
		if (this.puntos().length >= MAXIMO) {
			this.paso('lleno', { maximo: MAXIMO });
			return;
		}
		const letra = this.letraLibre();
		const nuevo = this.nuevo = { id: letra, v: letra, ...leerPunto(valor) };
		this.prepararCalculo(this.raiz, nuevo, letra);
		this.paso(this.raiz.hijos ? 'insertar.empieza' : 'insertar.entero', { nuevo, sitio: entreParentesis(nuevo) }, { nuevo: [nuevo], activo: [this.raiz] });
		let n = this.raiz;
		while (n.hijos || n.punto) {
			if (n.punto && mismoSitio(n.punto, nuevo)) {
				this.soltar();
				this.paso('insertar.repetido', { punto: n.punto, sitio: entreParentesis(n.punto) }, { encontrado: [n.punto] });
				return;
			}
			if (n.punto) {
				this.partir(n);
			}
			n = this.bajar(n, nuevo);
		}
		n.punto = nuevo;
		this.soltar();
		this.paso(n === this.raiz ? 'entra.solo' : 'entra', { nuevo }, { nuevo: [nuevo], activo: [n] });
	}

	/** Un cubo ocupado se parte en ocho, y el punto que tenía pasa a su octante. */
	partir(n) {
		const otro = n.punto;
		const i = octanteDe(n, otro);
		n.hijos = octavos(n).map(c => this.cubo(c));
		n.hijos[i].punto = otro;
		n.punto = null;
		this.contar('divisiones');
		this.prepararCalculo(n, this.nuevo, this.nuevo.v);
		this.paso('partir', { otro, nuevo: this.nuevo, octante: this.nombrar(n, i) }, { activo: [n], comparando: [otro], nuevo: [this.nuevo] });
	}

	/** Pasa de un cubo partido al octante en el que cae el punto nuevo. */
	bajar(n, nuevo) {
		const { hijo, datos, extra } = this.elegir(n, nuevo, nuevo.v);
		const otro = hijo.punto;
		const juntos = otro && !mismoSitio(otro, nuevo);
		this.paso(juntos ? 'bajar.ocupado' : 'bajar', { nuevo, otro, ...datos }, { nuevo: [nuevo], activo: [hijo], comparando: juntos ? [otro] : [] }, extra);
		return hijo;
	}

	// ---- Elegir octante -------------------------------------------------------

	/** Deja a la vista el sitio y el corte, todavía sin resolver. */
	prepararCalculo(n, p, nombre) {
		this.calculo = { nombre, x: p.x, y: p.y, z: p.z, centro: centroDe(n), mitades: null, octante: null };
	}

	/** Suma lo que aporta cada eje. Devuelve el octante y lo que hace falta para contarlo. */
	elegir(n, p, nombre) {
		const mitades = mitadesDe(n, p);
		const i = octanteDe(n, p);
		this.prepararCalculo(n, p, nombre);
		Object.assign(this.calculo, { mitades, octante: i });
		this.contar('comparaciones', 3);
		const [ancho, fondo, alto] = mitades.map(m => m.mitad);
		const datos = {
			sitio: entreParentesis(p), centro: entreParentesis(centroDe(n)), donde: `a la ${ancho}, ${fondo} y ${alto}`,
			suma: mitades.map(m => m.suma).join(' + '), octante: this.nombrar(n, i)
		};
		// Las otras opciones son equivocarse en un solo eje.
		const opciones = [i, i ^ 1, i ^ 2, i ^ 4].sort((a, b) => a - b);
		return { hijo: n.hijos[i], datos, extra: { respuesta: { correcta: opciones.indexOf(i), opciones: opciones.map(o => `El octante ${o}`) } } };
	}

	// ---- Buscar ---------------------------------------------------------------

	buscar({ valor }) {
		this.soltar();
		const p = this.buscado = leerPunto(valor);
		const sitio = entreParentesis(p);
		this.prepararCalculo(this.raiz, p, 'buscado');
		this.paso('buscar.empieza', { sitio }, { activo: [this.raiz] });
		let n = this.raiz;
		while (n.hijos) {
			const { hijo, datos, extra } = this.elegir(n, p, 'buscado');
			n = hijo;
			this.paso('buscar.baja', datos, { activo: [n] }, extra);
		}
		this.calculo = null;
		this.terminarBusqueda(n, p, sitio);
		this.soltar();
	}

	terminarBusqueda(n, p, sitio) {
		if (!n.punto) {
			this.paso('buscar.vacio', { sitio }, { activo: [n] });
			return;
		}
		this.contar('mirados');
		if (mismoSitio(n.punto, p)) {
			this.paso('buscar.esta', { punto: n.punto, sitio }, { encontrado: [n.punto], activo: [n] });
			return;
		}
		this.paso('buscar.otro', { punto: n.punto, suyo: entreParentesis(n.punto), sitio }, { comparando: [n.punto], activo: [n] });
	}

	// ---- Eliminar -------------------------------------------------------------

	eliminar({ punto }) {
		this.soltar();
		const camino = this.caminoA(punto);
		if (!camino) {
			this.paso('noEsta', { punto });
			return;
		}
		const n = camino.pop();
		const p = n.punto;
		this.paso('eliminar.elegido', { punto: p }, { borrar: [p], activo: [n] });
		n.punto = null;
		this.paso(camino.length ? 'eliminar.sale' : 'eliminar.entero', { punto: { texto: p.v } }, { activo: [n] });
		this.fundir(camino);
	}

	/** Sube deshaciendo divisiones mientras entre los ocho octantes quede un solo punto. */
	fundir(camino) {
		for (let veces = 0; camino.length > 0; veces++) {
			const n = camino.pop();
			const quedan = this.puntos(n).sort(porNombre);
			if (quedan.length > 1) {
				this.paso('fundir.no', { lista: quedan }, { comparando: [n] }, { respuesta: 1 });
				return;
			}
			n.hijos = null;
			n.punto = quedan[0];
			this.contar('fusiones');
			this.paso(veces ? 'fundir.otra' : 'fundir', { punto: n.punto }, { activo: [n] }, { respuesta: 0 });
		}
	}

	vaciar() {
		this.crear();
		this.paso('vaciar');
	}

	// ---- Consultas ------------------------------------------------------------

	/** Un octante se dice por su número, y va enlazado con el dibujo. */
	nombrar(n, i) {
		return { texto: String(i), id: n.hijos[i].id };
	}

	letraLibre() {
		const usadas = new Set(this.puntos().map(p => p.id));
		return [...LETRAS].find(l => !usadas.has(l));
	}

	nodos(n = this.raiz) {
		return [n, ...(n.hijos || []).flatMap(h => this.nodos(h))];
	}

	puntos(n = this.raiz) {
		return this.nodos(n).map(k => k.punto).filter(Boolean);
	}

	/** De la raíz al cubo que guarda ese punto, o null. */
	caminoA(punto, n = this.raiz) {
		if (!n.hijos) {
			return n.punto?.id === punto ? [n] : null;
		}
		const resto = n.hijos.map(h => this.caminoA(punto, h)).find(Boolean);
		return resto ? [n, ...resto] : null;
	}

	describir() {
		const decir = n => (n.hijos
			? `partido en ocho (${n.hijos.map((h, i) => [i, h]).filter(([, h]) => h.hijos || h.punto).map(([i, h]) => `octante ${i}: ${decir(h)}`).join('; ')})`
			: n.punto ? `${n.punto.v} en ${entreParentesis(n.punto)}` : 'vacío');
		return `Cubo ${this.raiz.punto ? 'con ' : ''}${decir(this.raiz)}.`;
	}
}
