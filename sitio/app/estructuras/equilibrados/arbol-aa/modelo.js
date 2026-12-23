import { ArbolBusqueda } from '../../_comun/arbol.js';

/** Un hueco cuenta como nivel 0. */
export const nivelDe = n => (n ? n.nivel : 0);

const mismoNivel = (n, hijo) => nivelDe(hijo) === n.nivel;

/** A la izquierda, un hijo del mismo nivel está mal puesto. */
const hayQueTorcer = n => Boolean(n && n.izq) && mismoNivel(n, n.izq);

/** Hacia la derecha se admite uno del mismo nivel, pero no dos seguidos. */
const hayQuePartir = n => Boolean(n && n.der && n.der.der) && mismoNivel(n, n.der.der);

/**
 * Árbol AA (Andersson). Cada nodo guarda su nivel: 1 abajo del todo, y hacia
 * arriba uno más. Un enlace es horizontal cuando une dos nodos del mismo nivel.
 */
export class ArbolAA extends ArbolBusqueda {
	// ---- Insertar -------------------------------------------------------------

	insertar({ valor }) {
		const nuevo = this.colgar(valor, { nivel: 1 });
		if (!nuevo) {
			return;
		}
		const { padre } = nuevo;
		if (!padre) {
			this.paso('insertar.raiz', { valor: nuevo }, { nuevo: [nuevo] });
			return;
		}
		this.paso('insertar.hoja', { valor: nuevo, padre }, { nuevo: [nuevo] });
		this.volverInsertando(nuevo);
	}

	/**
	 * Sube desde n mientras su padre esté en el mismo nivel: un enlace horizontal
	 * nuevo es lo único que puede romper una regla.
	 */
	volverInsertando(n) {
		const { padre } = n;
		if (!padre) {
			this.paso('subir.raiz', { nodo: n, nivel: n.nivel }, { encontrado: [n] });
			return;
		}
		if (padre.nivel > n.nivel) {
			this.paso('subir.para', { nodo: n, padre, nivel: n.nivel, nivelPadre: padre.nivel }, { encontrado: [n] });
			return;
		}
		if (!hayQueTorcer(padre) && !hayQuePartir(padre)) {
			this.contarHorizontalBueno(padre, n);
			return;
		}
		this.volverInsertando(this.partir(this.torcer(padre)));
	}

	/** Un solo enlace horizontal, y hacia la derecha: se admite. */
	contarHorizontalBueno(n, hijo) {
		const abuelo = n.padre;
		if (abuelo && mismoNivel(n, abuelo)) {
			this.paso('horizontal.sigue', { nodo: n, hijo, padre: abuelo }, { activo: [n, `${n.id}.der`] }, { respuesta: 2 });
			this.volverInsertando(n);
			return;
		}
		this.paso('horizontal.para', { nodo: n, hijo }, { encontrado: [n, `${n.id}.der`] }, { respuesta: 2 });
	}

	// ---- Los dos arreglos -------------------------------------------------------

	/** Si hace falta, da la vuelta a un enlace horizontal izquierdo. Devuelve el de arriba. */
	torcer(n) {
		if (!hayQueTorcer(n)) {
			return n;
		}
		const { izq } = n;
		const medio = izq.der;
		this.paso('torcer.ver', { nodo: n, izq, nivel: n.nivel }, { activo: [n], error: [`${n.id}.izq`] }, { respuesta: 0 });
		this.rotar(n, false);
		this.paso(medio ? 'torcer.hace.medio' : 'torcer.hace', { izq, nodo: n, medio }, { activo: [izq, n, `${izq.id}.der`] });
		return izq;
	}

	/** Si hace falta, sube un nivel al del centro de tres seguidos. Devuelve el de arriba. */
	partir(n) {
		if (!hayQuePartir(n)) {
			return n;
		}
		const centro = n.der;
		const { der } = centro;
		const medio = centro.izq;
		this.paso('partir.ver', { nodo: n, centro, der, nivel: n.nivel }, { activo: [n], error: [`${n.id}.der`, `${centro.id}.der`] }, { respuesta: 1 });
		this.rotar(n, true);
		centro.nivel++;
		this.contar('niveles');
		this.paso(medio ? 'partir.hace.medio' : 'partir.hace', { centro, nodo: n, der, medio, nivel: centro.nivel }, { activo: [centro] });
		return centro;
	}

	// ---- Eliminar -------------------------------------------------------------

	eliminar({ valor }) {
		let n = this.localizar(valor);
		if (!n) {
			return;
		}
		const relevado = Boolean(n.izq);
		if (relevado) {
			n = this.relevar(n);
		}
		else {
			this.paso(n.der ? 'eliminar.conDerecho' : 'eliminar.hoja', { nodo: n, der: n.der }, { borrar: [n] });
		}
		this.quitar(n, relevado);
	}

	/** Copia en n el mayor de los menores y devuelve la hoja que ahora sobra. */
	relevar(n) {
		this.paso('eliminar.dosHijos', { nodo: n }, { borrar: [n] });
		let relevo = n.izq;
		this.contar('visitas');
		this.paso(relevo.der ? 'eliminar.menores' : 'eliminar.menores.uno', { nodo: relevo }, { borrar: [n], activo: [relevo] });
		while (relevo.der) {
			relevo = relevo.der;
			this.contar('visitas');
			this.paso('eliminar.predecesor', { nodo: relevo }, { borrar: [n], activo: [relevo] });
		}
		const viejo = n.v;
		n.v = relevo.v;
		this.paso('eliminar.copia', { valor: relevo, viejo }, { nuevo: [n], borrar: [relevo] });
		return relevo;
	}

	/** Quita un nodo de nivel 1. Si tiene un hijo a su derecha, ese ocupa su sitio. */
	quitar(n, relevado) {
		const { padre, der } = n;
		const nodo = { texto: n.v };
		this.enganchar(padre, this.ladoDe(n), der);
		this.tamano--;
		if (der) {
			// El que ocupa el sitio está en el mismo nivel: por encima no cambia nada.
			this.paso('quitar.ocupa', { nodo, der }, { encontrado: [der] });
			return;
		}
		if (!padre) {
			this.paso('eliminar.vacio', { nodo });
			return;
		}
		this.paso(relevado ? 'quitar.hoja.abajo' : 'quitar.hoja', { nodo, padre }, { activo: [padre] });
		this.volverEliminando(padre);
	}

	/** En cada nodo del camino: bajar de nivel, torcer tres veces y partir dos. */
	volverEliminando(n) {
		const antes = n.nivel;
		if (!this.bajarNivel(n)) {
			return;
		}
		let arriba = this.torcer(n);
		if (arriba.der) {
			this.torcer(arriba.der);
			this.torcer(arriba.der.der);
		}
		arriba = this.partir(arriba);
		this.partir(arriba.der);

		if (arriba.nivel === antes) {
			this.paso('bajar.igual', { nodo: arriba, nivel: antes }, { encontrado: [arriba] });
		}
		else if (arriba.padre) {
			this.volverEliminando(arriba.padre);
		}
		else {
			this.paso('bajar.raiz', { nodo: arriba, nivel: arriba.nivel }, { encontrado: [arriba] });
		}
	}

	/** Un nodo está un nivel por encima de su hijo más bajo. Devuelve si ha bajado. */
	bajarNivel(n) {
		const [izq, der] = [nivelDe(n.izq), nivelDe(n.der)];
		const bajo = izq <= der ? n.izq : n.der;
		const debido = 1 + Math.min(izq, der);
		const datos = { nodo: n, hijo: bajo || { texto: 'un hueco' }, nivelHijo: nivelDe(bajo), nivel: debido, der: n.der };
		if (debido === n.nivel) {
			this.paso('nivel.bien', datos, { encontrado: [n] }, { respuesta: 2 });
			return false;
		}
		const juntos = der > debido;
		n.nivel = debido;
		this.contar('niveles');
		if (juntos) {
			n.der.nivel = debido;
			this.contar('niveles');
		}
		this.paso(juntos ? 'nivel.bajan' : 'nivel.baja', datos, { activo: [n, juntos && n.der] }, { respuesta: juntos ? 1 : 0 });
		return true;
	}

	detalle(n) {
		return `en el nivel ${n.nivel}`;
	}
}
