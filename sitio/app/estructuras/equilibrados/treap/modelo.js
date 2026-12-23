import { ArbolBusqueda } from '../../_comun/arbol.js';

export const MAXIMO = 20;
export const PRIORIDAD_MAXIMA = 99;

const NOMBRE = { izq: 'izquierda', der: 'derecha' };
const CONTRARIO = { izq: 'der', der: 'izq' };

/**
 * Lo que comparten los dos treaps: el sorteo de la prioridad y lo que hace falta
 * para dibujar los nodos en columnas.
 *
 * Las prioridades no se repiten. Así, para unos mismos nodos solo hay un treap
 * posible y ningún desempate cambia la forma.
 */
class Treap extends ArbolBusqueda {
	crear() {
		super.crear();
		// El segundo árbol, cuando el treap está partido en dos.
		this.mayores = null;
		this.corte = null;
		// El nodo que llega y todavía no cuelga de nadie.
		this.suelto = null;
		// Identificadores de izquierda a derecha: cada uno tiene su columna.
		this.fila = [];
	}

	// ---- Insertar -------------------------------------------------------------

	insertar({ valor }) {
		if (this.admite()) {
			this.entrar(valor, this.sortear(), 'sorteo');
		}
	}

	insertarCon({ valor, prioridad }) {
		if (!this.admite()) {
			return;
		}
		const otro = this.nodos().find(n => n.prioridad === prioridad);
		if (otro) {
			this.paso('elegida.repetida', { nodo: otro, prioridad }, { error: [otro] });
			return;
		}
		this.entrar(valor, prioridad, 'elegida');
	}

	admite() {
		if (this.separado()) {
			return false;
		}
		if (this.tamano >= MAXIMO) {
			this.paso('lleno', { maximo: MAXIMO });
			return false;
		}
		return true;
	}

	/** Solo el treap que se parte puede tener dos árboles. */
	separado() {
		return false;
	}

	/** Una prioridad al azar entre las que no tiene nadie. */
	sortear() {
		const usadas = new Set(this.nodos().map(n => n.prioridad));
		const libres = Array.from({ length: PRIORIDAD_MAXIMA }, (_, i) => i + 1).filter(p => !usadas.has(p));
		return libres[this.azar(libres.length)];
	}

	entrar(valor, prioridad, clave) {
		const nuevo = this.nodo(valor, { prioridad });
		this.fila.splice(this.nodos().filter(n => n.v <= valor).length, 0, nuevo.id);
		this.suelto = nuevo;
		this.tamano++;
		this.paso(clave, { nuevo, prioridad }, { nuevo: [nuevo] });
		if (this.raiz) {
			this.colocar(nuevo);
			return;
		}
		this.suelto = null;
		this.raiz = nuevo;
		this.paso('insertar.raiz', { nuevo }, { nuevo: [nuevo] });
	}

	// ---- Piezas ---------------------------------------------------------------

	/** Quita de las columnas y de la cuenta un nodo que ya no cuelga de nadie. */
	olvidar(n) {
		this.fila = this.fila.filter(id => id !== n.id);
		this.tamano--;
	}

	quitarHoja(n, clave) {
		this.enganchar(n.padre, this.ladoDe(n), null);
		this.olvidar(n);
		this.paso(this.raiz ? clave : 'eliminar.vacio', { nodo: n.v });
	}

	/** Todos los árboles que hay ahora mismo: { raiz, nivel }. */
	arboles() {
		return [{ raiz: this.raiz, nivel: 0 }, { raiz: this.mayores, nivel: 0 }].filter(a => a.raiz);
	}

	valores() {
		return [...this.nodos(), ...this.nodos(this.mayores)].map(n => n.v);
	}

	describir() {
		const decir = n => {
			const hijos = [n.izq, n.der].filter(Boolean).map(decir);
			return `${n.v} con prioridad ${n.prioridad}${hijos.length ? ` (${hijos.join('; ')})` : ''}`;
		};
		const frases = this.arboles().map(a => `Raíz ${decir(a.raiz)}.`);
		if (this.suelto) {
			frases.push(`Llega ${decir(this.suelto)}.`);
		}
		return frases.join(' ') || 'Árbol vacío.';
	}
}

/** Se arregla girando: al insertar, el nodo sube; al eliminar, baja. */
export class TreapGiros extends Treap {
	colocar(nuevo) {
		let padre = null;
		let lado = null;
		for (let n = this.raiz; n; n = n[lado]) {
			padre = n;
			lado = this.comparar(nuevo.v, n);
		}
		this.suelto = null;
		this.enganchar(padre, lado, nuevo);
		this.paso('insertar.hoja', { nuevo, padre, lado: NOMBRE[lado] }, { nuevo: [nuevo] });
		this.subir(nuevo);
	}

	subir(n) {
		while (n.padre) {
			const { padre } = n;
			const datos = { nodo: n, prioridad: n.prioridad, padre, suya: padre.prioridad };
			this.contar('comparaciones');
			if (n.prioridad < padre.prioridad) {
				this.paso('subir.para', datos, { encontrado: [n] }, preguntar(n, padre, false));
				return;
			}
			this.girar(n, 'subir.giro', datos, preguntar(n, padre, true));
		}
		this.paso('subir.raiz', { nodo: n }, { encontrado: [n] });
	}

	/** Un giro que pone a sube en el sitio de su padre. */
	girar(sube, clave, datos, extra = {}) {
		const baja = sube.padre;
		const lado = this.ladoDe(sube);
		this.rotar(baja, lado === 'der');
		// La rama que estaba entre los dos es la única que cambia de padre.
		const medio = baja[lado];
		this.paso(medio ? `${clave}.medio` : clave, { ...datos, lado: NOMBRE[CONTRARIO[lado]], medio, baja },
			{ activo: [sube, medio && `${baja.id}.${lado}`] }, extra);
	}

	eliminar({ valor }) {
		const n = this.localizar(valor);
		if (!n) {
			return;
		}
		if (!n.izq && !n.der) {
			this.paso('eliminar.elegido', { nodo: n }, { borrar: [n] });
			this.quitarHoja(n, 'eliminar.hoja');
			return;
		}
		n.prioridad = 0;
		this.paso('eliminar.cero', { nodo: n }, { borrar: [n] });
		while (n.izq || n.der) {
			this.hundir(n);
		}
		this.quitarHoja(n, 'eliminar.abajo');
	}

	/** Baja n un nivel: sube el hijo que gana por prioridad. */
	hundir(n) {
		const { izq, der } = n;
		if (!izq || !der) {
			const sube = izq || der;
			this.girar(sube, 'hundir.uno', { nodo: n, sube });
			return;
		}
		this.contar('comparaciones');
		const ganaIzq = izq.prioridad > der.prioridad;
		const datos = { nodo: n, izq, der, suyaIzq: izq.prioridad, suyaDer: der.prioridad, sube: ganaIzq ? izq : der };
		this.girar(datos.sube, 'hundir.dos', datos, preguntar(izq, der, ganaIzq));
	}
}

/** Con dos valores iguales no se sabría de cuál habla cada opción: no se pregunta. */
const preguntar = (a, b, ganaA) => (a.v === b.v ? {} : { respuesta: ganaA ? 0 : 1 });

/**
 * Se arregla partiendo y uniendo, sin girar.
 *
 * Un «gancho» es el enlace que espera a su próximo nodo: { padre, campo }. Sin
 * padre, el enlace es del propio treap: su raíz o la del segundo árbol.
 */
export class TreapPartir extends Treap {
	crear() {
		super.crear();
		this.partido = false;
		// Lo que falta por repartir: { raiz, nivel }.
		this.resto = null;
		// El sitio por el que compiten dos ramas: { padre, campo, nivel, izq, der }.
		this.hueco = null;
	}

	separado() {
		if (this.partido) {
			this.paso('dos.arboles');
		}
		return this.partido;
	}

	arboles() {
		const piezas = [...super.arboles()];
		if (this.resto) {
			piezas.push(this.resto);
		}
		if (this.hueco) {
			const nivel = this.hueco.nivel + 1;
			piezas.push({ raiz: this.hueco.izq, nivel }, { raiz: this.hueco.der, nivel });
		}
		return piezas.filter(a => a.raiz);
	}

	buscar(campos) {
		if (!this.separado()) {
			super.buscar(campos);
		}
	}

	recorrer() {
		if (!this.separado()) {
			super.recorrer();
		}
	}

	// ---- Insertar -------------------------------------------------------------

	/** Baja mientras los de arriba tengan más prioridad y parte lo que encuentre debajo. */
	colocar(nuevo) {
		const gancho = { padre: null, campo: 'raiz' };
		let n = this.raiz;
		let nivel = 0;
		while (n && n.prioridad > nuevo.prioridad) {
			this.contar('comparaciones', 2);
			const lado = nuevo.v < n.v ? 'izq' : 'der';
			this.paso(`llegar.${lado}`, { nuevo, prioridad: nuevo.prioridad, nodo: n, suya: n.prioridad }, { comparando: [n] }, preguntar(n, nuevo, true));
			gancho.padre = n;
			gancho.campo = lado;
			n = n[lado];
			nivel++;
		}
		this.suelto = null;
		this.colgarDe(gancho, nuevo);
		if (!n) {
			this.paso('insertar.libre', { nuevo, padre: gancho.padre, lado: NOMBRE[gancho.campo] }, { encontrado: [nuevo] });
			return;
		}
		this.contar('comparaciones');
		this.soltar(n, nivel + 1);
		this.paso('insertar.sitio', { nuevo, prioridad: nuevo.prioridad, nodo: n, suya: n.prioridad }, { nuevo: [nuevo], frontera: [n] }, preguntar(n, nuevo, false));
		this.repartir(nuevo, { izq: { padre: nuevo, campo: 'izq' }, der: { padre: nuevo, campo: 'der' } });
		this.paso('insertar.listo', { nuevo }, { encontrado: [nuevo] });
	}

	// ---- Partir ---------------------------------------------------------------

	partir({ valor }) {
		if (this.separado()) {
			return;
		}
		if (!this.raiz) {
			this.paso('vacio');
			return;
		}
		const n = this.raiz;
		this.partido = true;
		this.corte = valor;
		this.fila.splice(this.nodos().filter(x => x.v <= valor).length, 0, 'corte');
		this.raiz = null;
		this.soltar(n, 0);
		this.paso('partir.empieza', { corte: valor }, { frontera: [n] });
		this.repartir(valor, { izq: { padre: null, campo: 'raiz' }, der: { padre: null, campo: 'mayores' } });
		this.paso('partir.fin', { corte: valor, izq: this.nodos().length, der: this.nodos(this.mayores).length });
	}

	/**
	 * Baja por un solo camino. Cada nodo se va a su lado con la rama de fuera, que
	 * seguro que es de ese lado, y deja suelta la de dentro, que aún hay que mirar.
	 */
	repartir(corte, ganchos) {
		const limite = corte.v ?? corte;
		while (this.resto) {
			const { raiz: n, nivel } = this.resto;
			const lado = n.v <= limite ? 'izq' : 'der';
			const dentro = CONTRARIO[lado];
			const queda = n[dentro];
			this.contar('comparaciones');
			n[dentro] = null;
			this.soltar(queda, nivel + 1);
			const { padre } = ganchos[lado];
			this.colgarDe(ganchos[lado], n);
			ganchos[lado] = { padre: n, campo: dentro };
			this.paso(`repartir.${lado}.${padre ? 'cuelga' : 'raiz'}`, { nodo: n, corte, padre, fuera: n[lado] ? 1 : 0, queda: queda ? 1 : 0 },
				{ activo: [n], frontera: [queda] }, queda ? { respuesta: lado === 'izq' ? 0 : 1 } : {});
		}
	}

	soltar(n, nivel) {
		if (n) {
			n.padre = null;
		}
		this.resto = n && { raiz: n, nivel };
	}

	// ---- Unir -----------------------------------------------------------------

	unir() {
		if (!this.partido) {
			this.paso('unir.nada');
			return;
		}
		const [izq, der] = [this.raiz, this.mayores];
		this.fila[this.fila.indexOf('corte')] = 'hueco';
		this.raiz = null;
		this.mayores = null;
		this.corte = null;
		this.partido = false;
		this.hueco = { padre: null, campo: 'raiz', nivel: 0, izq, der };
		this.paso(izq && der ? 'unir.empieza' : 'unir.vacio', {}, { activo: ['hueco'] });
		this.fundir();
		this.paso('unir.fin', { n: this.tamano }, { encontrado: [this.raiz] });
	}

	/** Une las dos ramas que compiten por el hueco: gana siempre la de más prioridad. */
	fundir() {
		while (this.hueco.izq && this.hueco.der) {
			const { izq, der } = this.hueco;
			this.contar('comparaciones');
			const lado = izq.prioridad > der.prioridad ? 'izq' : 'der';
			const dentro = CONTRARIO[lado];
			const gana = this.hueco[lado];
			this.colgarDe(this.hueco, gana);
			const queda = gana[dentro];
			gana[dentro] = null;
			if (queda) {
				queda.padre = null;
			}
			this.hueco = { ...this.hueco, padre: gana, campo: dentro, nivel: this.hueco.nivel + 1, [lado]: queda };
			this.paso(`unir.${lado}`, { izq, der, suyaIzq: izq.prioridad, suyaDer: der.prioridad, queda: queda ? 1 : 0 }, { activo: [gana] }, preguntar(izq, der, lado === 'izq'));
		}
		this.taparHueco();
	}

	/** Ya solo queda una rama: entra entera. */
	taparHueco() {
		const ultima = this.hueco.izq || this.hueco.der;
		this.colgarDe(this.hueco, ultima);
		this.hueco = null;
		this.fila = this.fila.filter(id => id !== 'hueco');
		this.paso('unir.ultima', { nodo: ultima }, { activo: [ultima] });
	}

	// ---- Eliminar -------------------------------------------------------------

	eliminar({ valor }) {
		if (this.separado()) {
			return;
		}
		const n = this.localizar(valor);
		if (!n) {
			return;
		}
		this.paso('eliminar.elegido', { nodo: n }, { borrar: [n] });
		const { izq, der, padre } = n;
		if (!izq && !der) {
			this.quitarHoja(n, 'eliminar.hoja');
			return;
		}
		if (!izq || !der) {
			this.enganchar(padre, this.ladoDe(n), izq || der);
			this.olvidar(n);
			this.paso('eliminar.unHijo', { nodo: n.v, hijo: izq || der }, { activo: [izq || der] });
			return;
		}
		this.abrirHueco(n);
		this.paso('eliminar.hueco', { nodo: n.v, izq, der }, { activo: ['hueco'], frontera: [izq, der] });
		this.fundir();
	}

	/** Quita n y deja sus dos ramas sueltas, a la espera de unirse. */
	abrirHueco(n) {
		const { izq, der, padre } = n;
		const campo = padre ? this.ladoDe(n) : 'raiz';
		this.hueco = { padre, campo, nivel: this.nivelDe(n), izq, der };
		this.enganchar(padre, campo, null);
		izq.padre = null;
		der.padre = null;
		this.fila[this.fila.indexOf(n.id)] = 'hueco';
		this.tamano--;
	}

	// ---- Piezas ---------------------------------------------------------------

	colgarDe({ padre, campo }, n) {
		(padre || this)[campo] = n;
		n.padre = padre;
		this.contar('enlaces');
	}

	nivelDe(n) {
		return n.padre ? 1 + this.nivelDe(n.padre) : 0;
	}

	describir() {
		const frases = [super.describir()];
		if (this.partido) {
			frases.push(`Corte en ${this.corte}.`);
		}
		if (this.hueco) {
			frases.push('Hay un hueco por ocupar.');
		}
		return frases.join(' ');
	}
}
