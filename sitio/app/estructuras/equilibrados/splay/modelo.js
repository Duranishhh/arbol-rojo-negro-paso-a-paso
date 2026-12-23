import { ArbolBusqueda } from '../../_comun/arbol.js';

const NOMBRE = { izq: 'izquierda', der: 'derecha' };

/**
 * Árbol biselado ascendente, con enlace al padre.
 *
 * Los nodos no anotan nada. Cada operación baja como en cualquier árbol de
 * búsqueda y después sube hasta la raíz el último nodo al que ha llegado.
 */
export class ArbolBiselado extends ArbolBusqueda {
	crear() {
		super.crear();
		/** Al eliminar, el árbol de los que iban después del quitado, mientras no se une. */
		this.suelto = null;
		/** El último nodo al que se ha llegado: al terminar tiene que ser la raíz. */
		this.tocado = null;
		/** Quién hace de padre y quién de abuelo mientras se decide cómo girar. */
		this.papeles = null;
	}

	// ---- Operaciones ----------------------------------------------------------

	insertar({ valor }) {
		const nuevo = this.colgar(valor);
		if (!nuevo) {
			return;
		}
		this.tocado = nuevo;
		if (!nuevo.padre) {
			this.paso('insertar.raiz', { valor: nuevo }, { nuevo: [nuevo] });
			return;
		}
		this.paso('insertar.hoja', { valor: nuevo, padre: nuevo.padre }, { nuevo: [nuevo] });
		this.subirContando(nuevo);
	}

	buscar({ valor }) {
		const n = this.localizar(valor);
		if (!n) {
			return;
		}
		this.paso(n.padre ? 'buscar.si' : 'buscar.si.arriba', { nodo: n }, { encontrado: [n] });
		this.subirContando(n);
	}

	eliminar({ valor }) {
		const n = this.localizar(valor);
		if (!n) {
			return;
		}
		if (n.padre) {
			this.paso('eliminar.sube', { nodo: n }, { borrar: [n] });
			this.subir(n);
		}
		this.paso('eliminar.arriba', { nodo: n }, { borrar: [n] });
		this.quitarRaiz();
	}

	// ---- Bajar ----------------------------------------------------------------

	/** Como en cualquier árbol de búsqueda, pero si no está sube el último visitado. */
	localizar(valor) {
		if (!this.raiz) {
			this.paso('vacio');
			return null;
		}
		let ultimo = null;
		let n = this.raiz;
		while (n && n.v !== valor) {
			ultimo = n;
			n = n[this.comparar(valor, n)];
		}
		if (n) {
			this.contar('comparaciones');
		}
		this.tocado = n || ultimo;
		if (!n) {
			this.contarAusente(valor, ultimo);
		}
		return n;
	}

	contarAusente(valor, ultimo) {
		if (!ultimo.padre) {
			this.paso('buscar.no.arriba', { valor, ultimo }, { activo: [ultimo] });
			return;
		}
		this.paso('buscar.no', { valor, ultimo }, { activo: [ultimo] }, { respuesta: 1 });
		this.subirContando(ultimo);
	}

	// ---- Subir ----------------------------------------------------------------

	/** Sube n hasta la raíz y cuenta cómo ha cambiado la altura del árbol. */
	subirContando(n) {
		if (!n.padre) {
			return;
		}
		const antes = this.altura();
		this.subir(n);
		const ahora = this.altura();
		this.paso(antes === ahora ? 'fin.igual' : 'fin.cambia', { nodo: n, antes, ahora }, { encontrado: [n] });
	}

	subir(n) {
		while (n.padre) {
			this.acercar(n);
		}
	}

	/** Sube n uno o dos niveles, según cómo estén colocados su padre y su abuelo. */
	acercar(n) {
		const { padre } = n;
		const abuelo = padre.padre;
		const lado = this.ladoDe(n);
		if (!abuelo) {
			this.contarCaso('caso.uno', { nodo: n, padre, lado: NOMBRE[lado] }, 0);
			this.girar(n, 'giro.uno', [n, padre]);
			return;
		}
		const trio = [n, padre, abuelo];
		const ladoPadre = this.ladoDe(padre);
		const enLinea = lado === ladoPadre;
		const datos = { nodo: n, padre, abuelo, lado: NOMBRE[lado], ladoPadre: NOMBRE[ladoPadre] };
		this.contarCaso(enLinea ? 'caso.linea' : 'caso.codo', datos, enLinea ? 1 : 2);
		// El orden importa: en línea, empezar por n dejaría la rama igual de larga.
		this.girar(enLinea ? padre : n, enLinea ? 'giro.linea.primero' : 'giro.codo.primero', trio);
		this.girar(n, enLinea ? 'giro.linea.segundo' : 'giro.codo.segundo', trio);
	}

	contarCaso(clave, datos, respuesta) {
		const { nodo, padre, abuelo = null } = datos;
		this.papeles = { padre, abuelo };
		// Si nodo y padre valen lo mismo, dos de las opciones se leerían igual.
		const pregunta = nodo.v === padre.v ? {} : { respuesta };
		this.paso(clave, datos, { activo: [nodo], frontera: [padre, abuelo] }, pregunta);
		this.papeles = null;
	}

	/** Sube un nodo al sitio de su padre. trio: los que participan, con el que va a la raíz primero. */
	girar(sube, clave, [n, ...otros]) {
		const baja = sube.padre;
		const haciaIzquierda = this.ladoDe(sube) === 'der';
		this.rotar(baja, haciaIzquierda);
		// La rama que estaba entre los dos: es la única que cambia de padre.
		const campo = haciaIzquierda ? 'der' : 'izq';
		const medio = baja[campo];
		this.paso(medio ? `${clave}.medio` : clave, { nodo: n, sube, baja, medio, lado: NOMBRE[haciaIzquierda ? 'izq' : 'der'] },
			{ activo: [n, medio && `${baja.id}.${campo}`], frontera: otros });
	}

	// ---- Quitar y unir --------------------------------------------------------

	quitarRaiz() {
		const { v, izq, der } = this.raiz;
		this.tamano--;
		this.tocado = null;
		if (izq && der) {
			this.enganchar(null, null, izq);
			der.padre = null;
			this.suelto = der;
			this.paso('eliminar.partir', { nodo: { texto: v }, izq, der });
			this.unir();
			return;
		}
		const hijo = izq || der;
		this.enganchar(null, null, hijo);
		this.paso(hijo ? 'eliminar.unLado' : 'eliminar.vacio', { nodo: { texto: v }, hijo, lado: NOMBRE[izq ? 'izq' : 'der'] }, { encontrado: [hijo] });
	}

	/** Une los dos árboles: el mayor del primero sube, y en su derecha se cuelga el segundo. */
	unir() {
		const mayor = this.nodos(this.raiz).at(-1);
		if (mayor === this.raiz) {
			this.tocado = mayor;
			this.paso('unir.directo', { mayor }, { activo: [mayor] });
		}
		else {
			this.bajarAlMayor(mayor);
			this.subir(mayor);
			this.paso('unir.hueco', { mayor }, { activo: [mayor] });
		}
		const { suelto } = this;
		this.enganchar(mayor, 'der', suelto);
		this.suelto = null;
		this.contar('enlaces');
		this.paso('unir.cuelga', { mayor, suelto }, { encontrado: [mayor], activo: [`${mayor.id}.der`] });
	}

	bajarAlMayor(mayor) {
		let n = this.raiz;
		this.contar('visitas');
		// Con valores repetidos las dos opciones se leerían igual.
		const pregunta = n.v === mayor.v ? {} : { respuesta: 1 };
		this.paso('unir.buscar', { raiz: n, mayor }, { activo: [n] }, pregunta);
		while (n.der) {
			n = n.der;
			this.contar('visitas');
			this.paso(n.der ? 'unir.baja' : 'unir.mayor', { nodo: n }, { activo: [n] });
		}
		this.tocado = n;
	}

	// ---- Consultas ------------------------------------------------------------

	/** Sin decir desde dónde, todos: también los del árbol que está por unir. */
	nodos(n) {
		return n === undefined ? [...super.nodos(this.raiz), ...super.nodos(this.suelto)] : super.nodos(n);
	}

	describir() {
		if (!this.suelto) {
			return super.describir();
		}
		const decir = raiz => `${this.nodos(raiz).map(n => n.v).join(', ')} (raíz ${raiz.v})`;
		return `Dos árboles por unir. El de la izquierda: ${decir(this.raiz)}. El de la derecha: ${decir(this.suelto)}.`;
	}
}
