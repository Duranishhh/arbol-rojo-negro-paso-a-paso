import { ArbolBusqueda } from '../../_comun/arbol.js';

/** Cada nodo ocupa su propia columna: con más, el dibujo no cabría. */
export const MAXIMO = 20;
export const RANGO_MAXIMO = 5;

const NOMBRE = { izq: 'izquierda', der: 'derecha' };

/** Por dónde crece cada lado de la cremallera: siempre hacia el corte. */
const HACIA_EL_CORTE = { menores: 'der', mayores: 'izq' };

/**
 * Árbol cremallera (zip tree, de Tarjan, Levy y Timmel).
 *
 * Cada nodo tiene un rango sorteado. Manda el rango mayor y, si empatan, el valor
 * menor; por eso un hijo izquierdo nunca empata con su padre y uno derecho sí puede.
 * Entre valores iguales, el que llegó antes cuenta como menor: lo dice turno.
 */
export class ArbolCremallera extends ArbolBusqueda {
	crear() {
		super.crear();
		this.turno = 0;
		this.recoger();
	}

	/** Olvida lo que solo hace falta ver mientras dura una operación. */
	recoger() {
		this.nuevo = null;
		this.caras = [];
		this.sueltas = [];
		this.menores = [];
		this.mayores = [];
		this.corte = null;
	}

	// ---- Insertar -------------------------------------------------------------

	insertar({ valor }) {
		if (this.nacer(valor, 0)) {
			this.paso('rango.nace', { valor: this.nuevo }, { nuevo: [this.nuevo] });
			this.sortearRango(this.nuevo);
			this.colocar(this.nuevo);
		}
	}

	insertarCon({ valor, rango }) {
		if (this.nacer(valor, Number(rango))) {
			this.paso('rango.elegido', { valor: this.nuevo, rango: this.nuevo.rango }, { nuevo: [this.nuevo] });
			this.colocar(this.nuevo);
		}
	}

	/** Prepara el nodo, todavía sin colgar. Devuelve false si no cabe. */
	nacer(valor, rango) {
		if (this.tamano >= MAXIMO) {
			this.paso('lleno', { maximo: MAXIMO });
			return false;
		}
		this.nuevo = this.nodo(valor, { rango, turno: this.turno++ });
		return true;
	}

	sortearRango(nuevo) {
		while (nuevo.rango < RANGO_MAXIMO && this.azar(2) === 1) {
			this.caras.push({ id: this.id('m') });
			nuevo.rango++;
			this.paso('rango.cara', { valor: nuevo, rango: nuevo.rango }, { nuevo: [nuevo], activo: [this.caras.at(-1)] });
		}
		const clave = nuevo.rango === RANGO_MAXIMO ? 'rango.tope' : 'rango.cruz';
		this.paso(clave, { valor: nuevo, rango: nuevo.rango }, { nuevo: [nuevo] });
		this.caras = [];
	}

	colocar(nuevo) {
		const { padre, lado, debajo } = this.buscarSitio(nuevo);
		this.nuevo = null;
		this.enganchar(padre, lado, nuevo);
		this.contar('enlaces');
		this.tamano++;
		if (debajo) {
			this.abrir(nuevo, debajo);
		}
		else {
			this.paso(padre ? 'insertar.hoja' : 'insertar.raiz', { valor: nuevo, padre, lado: NOMBRE[lado] }, { nuevo: [nuevo] });
		}
		this.recoger();
	}

	/** Baja hasta el primer nodo que tiene que quedar por debajo del nuevo, o hasta un hueco. */
	buscarSitio(nuevo) {
		let [padre, lado, n] = [null, null, this.raiz];
		while (n && this.mandaSobre(n, nuevo)) {
			padre = n;
			lado = nuevo.v < n.v ? 'izq' : 'der';
			n = n[lado];
		}
		return { padre, lado, debajo: n };
	}

	/** Compara y cuenta si n se queda por encima del nuevo. */
	mandaSobre(n, nuevo) {
		const empate = n.rango === nuevo.rango;
		const izquierda = nuevo.v < n.v;
		const manda = n.rango > nuevo.rango || (empate && !izquierda);
		const clave = manda ? `baja.${nuevo.v === n.v && empate ? 'igual' : empate ? 'empate' : izquierda ? 'izq' : 'der'}` : `para.${empate ? 'empate' : 'rango'}`;
		this.contar('comparaciones');
		this.paso(clave, { valor: nuevo, rango: nuevo.rango, actual: n, suyo: n.rango },
			{ nuevo: [nuevo], comparando: [n] }, this.predecir(n, nuevo, manda ? 0 : 1));
		return manda;
	}

	/**
	 * Abre la cremallera: recorre el camino que baja desde el nodo desplazado y
	 * deja los menores a la izquierda de x y los mayores a su derecha.
	 */
	abrir(x, desplazado) {
		const ganchos = { menores: [x, 'izq'], mayores: [x, 'der'] };
		const ladoDe = n => (x.v < n.v ? 'mayores' : 'menores');
		let actual = ladoDe(desplazado);
		this.cambiarDePadre(desplazado, ganchos[actual]);
		this.marcarCorte(x);
		let n = this.avanzar(desplazado, actual, ganchos);
		this.paso(x.v === desplazado.v ? 'abre.igual' : `abre.${actual}`, { valor: x, nodo: desplazado }, { nuevo: [x], activo: [desplazado] });

		while (n) {
			const suyo = ladoDe(n);
			const cruza = suyo !== actual;
			const de = n.padre;
			const [a, lado] = ganchos[suyo];
			this.contar('comparaciones');
			if (cruza) {
				de[HACIA_EL_CORTE[actual]] = null;
				this.cambiarDePadre(n, ganchos[suyo]);
			}
			const siguiente = this.avanzar(n, suyo, ganchos);
			this.paso(cruza ? `abre.cruza.${x.v === n.v ? 'igual' : suyo}` : `abre.sigue.${suyo}`, { valor: x, nodo: n, de, a, lado: NOMBRE[lado] }, { nuevo: [x], activo: [n] }, { respuesta: cruza ? 1 : 0 });
			actual = suyo;
			n = siguiente;
		}
		this.recoger();
		this.paso('abre.fin', { valor: x }, { encontrado: [x] });
	}

	/** Apunta n en su lado, donde se colgará el próximo, y devuelve el siguiente del camino. */
	avanzar(n, grupo, ganchos) {
		this[grupo].push(n.id);
		ganchos[grupo] = [n, HACIA_EL_CORTE[grupo]];
		return n[HACIA_EL_CORTE[grupo]];
	}

	// ---- Eliminar -------------------------------------------------------------

	eliminar({ valor }) {
		const n = this.localizar(valor);
		if (!n) {
			return;
		}
		if (n.izq && n.der) {
			this.cerrar(n);
			this.recoger();
			this.paso('cierra.fin', { nodo: n.v });
			return;
		}
		this.paso('eliminar.facil', { nodo: n }, { borrar: [n] });
		const hijo = n.izq || n.der;
		this.enganchar(n.padre, this.ladoDe(n), hijo);
		this.contar('enlaces');
		this.tamano--;
		const clave = hijo ? 'eliminar.unHijo' : n.padre ? 'eliminar.hoja' : 'eliminar.vacio';
		this.paso(clave, { nodo: n.v, hijo }, { activo: [hijo] });
	}

	/** Cierra la cremallera: funde las dos ramas de x, eligiendo siempre la cima que manda. */
	cerrar(x) {
		let [p, q] = [x.izq, x.der];
		let gancho = [x.padre, this.ladoDe(x)];
		this.paso('eliminar.dosRamas', { nodo: x, izq: p, der: q }, { borrar: [x] });
		this.quitarConDosRamas(x);

		let vez = 'primero';
		while (p && q) {
			const ganaP = p.rango >= q.rango;
			const [gana, pierde] = ganaP ? [p, q] : [q, p];
			const datos = { gana, pierde, rango: gana.rango, otro: pierde.rango, izq: p, der: q, padre: gancho[0] };
			if (vez !== 'primero') {
				vez = this.sueltas.includes(gana) ? 'cruza' : 'sigue';
			}
			if (vez !== 'sigue') {
				this.cambiarDePadre(gana, gancho);
			}
			pierde.padre = null;
			this.sueltas = [pierde];
			this.corte.suelta = this.profundidad(gana) + 1;
			this.contar('comparaciones');
			this.paso(`cierra.${vez}.${p.rango === q.rango ? 'empate' : 'rango'}`, datos, { activo: [gana], frontera: [pierde] }, this.predecir(p, q, ganaP ? 0 : 1));

			vez = 'siguiente';
			gancho = [gana, ganaP ? 'der' : 'izq'];
			[p, q] = ganaP ? [p.der, q] : [p, q.izq];
		}
		const resto = p || q;
		this.cambiarDePadre(resto, gancho);
		this.sueltas = [];
		this.paso('cierra.ultimo', { nodo: resto, padre: gancho[0], lado: NOMBRE[gancho[1]] }, { activo: [resto] });
	}

	quitarConDosRamas(x) {
		const { izq, der } = x;
		this.marcarCorte(x);
		this.enganchar(x.padre, this.ladoDe(x), null);
		izq.padre = null;
		der.padre = null;
		this.sueltas = [izq, der];
		this.tamano--;
		for (let n = izq; n; n = n.der) {
			this.menores.push(n.id);
		}
		for (let n = der; n; n = n.izq) {
			this.mayores.push(n.id);
		}
		this.paso('eliminar.quita', { nodo: x.v, izq, der }, { frontera: [izq, der] });
	}

	// ---- Piezas ---------------------------------------------------------------

	cambiarDePadre(n, [padre, lado]) {
		this.enganchar(padre, lado, n);
		this.contar('enlaces');
	}

	/** Entre dos valores iguales no hay nada que elegir: no se pregunta. */
	predecir(a, b, respuesta) {
		return a.v === b.v ? {} : { respuesta };
	}

	/** Recuerda por dónde pasa el corte, aunque el nodo ya no esté. */
	marcarCorte(x) {
		const nivel = this.profundidad(x);
		this.corte = { v: x.v, turno: x.turno, rango: x.rango, nivel, suelta: nivel };
	}

	profundidad(n) {
		return n.padre ? 1 + this.profundidad(n.padre) : 0;
	}

	detalle(n) {
		return `de rango ${n.rango}`;
	}

	describir() {
		const partes = [super.describir()];
		if (this.nuevo) {
			partes.push(`Sin colgar todavía: ${this.nuevo.v}, ${this.detalle(this.nuevo)}.`);
		}
		this.sueltas.forEach(n => partes.push(`Rama suelta desde ${n.v}.`));
		return partes.join(' ');
	}
}
