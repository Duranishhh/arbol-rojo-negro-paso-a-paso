import { ArbolBusqueda } from '../../_comun/arbol.js';

/** Niveles que hay bajo un enlace, según lo que el nodo tiene anotado. */
const niveles = n => (n ? n.alto : 0);

const NOMBRE = { izq: 'izquierda', der: 'derecha' };

/** Cómo se señala un nodo ya revisado, según lo que toque después. */
const MARCA = { rompe: 'error', sigue: 'activo', para: 'encontrado', raiz: 'encontrado' };

/** El factor como se lee en el dibujo: con signo, o «?» si falta recalcularlo. */
export function conSigno(factor) {
	if (factor === null) {
		return '?';
	}
	return factor === 0 ? '0' : `${factor > 0 ? '+' : '−'}${Math.abs(factor)}`;
}

/**
 * Árbol AVL con enlace al padre.
 *
 * Cada nodo anota dos cosas de su rama: alto, cuántos niveles tiene, y factor,
 * los niveles de su derecha menos los de su izquierda. Las dos se quedan viejas
 * al cambiar algo por debajo, hasta que la revisión pasa por el nodo.
 */
export class ArbolAVL extends ArbolBusqueda {
	// ---- Insertar -------------------------------------------------------------

	insertar({ valor }) {
		const nuevo = this.colgar(valor, { alto: 1, factor: 0 });
		if (!nuevo) {
			return;
		}
		const { padre } = nuevo;
		if (!padre) {
			this.paso('insertar.raiz', { valor: nuevo }, { nuevo: [nuevo] });
			return;
		}
		this.paso('insertar.hoja', { valor: nuevo, padre }, { nuevo: [nuevo], frontera: this.haciaLaRaiz(padre) });
		this.revisar(padre, this.ladoDe(nuevo), 'crece');
	}

	// ---- Eliminar -------------------------------------------------------------

	eliminar({ valor }) {
		let n = this.localizar(valor);
		if (!n) {
			return;
		}
		const relevado = Boolean(n.izq && n.der);
		if (relevado) {
			n = this.relevar(n);
		}
		else {
			this.paso('eliminar.elegido', { nodo: n }, { borrar: [n] });
		}
		this.quitar(n, relevado);
	}

	/** Copia en n el mayor de los menores y devuelve el nodo que ahora sobra. */
	relevar(n) {
		this.paso('eliminar.dosHijos', { nodo: n }, { borrar: [n] });
		let relevo = n.izq;
		this.contar('visitas');
		this.paso('eliminar.menores', { nodo: relevo }, { borrar: [n], activo: [relevo] });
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

	/**
	 * Quita un nodo que tiene, como mucho, un hijo. relevado: su valor ya está
	 * copiado más arriba, y la frase tiene que decir cuál de los dos se va.
	 */
	quitar(n, relevado) {
		const { padre } = n;
		const hijo = n.izq || n.der;
		const lado = this.ladoDe(n);
		this.enganchar(padre, lado, hijo);
		this.tamano--;
		if (!padre) {
			this.paso(hijo ? 'eliminar.raizUnHijo' : 'eliminar.vacio', { nodo: n.v, hijo }, { encontrado: [hijo] });
			return;
		}
		this.paso(`eliminar.${hijo ? 'unHijo' : 'hoja'}${relevado ? '.abajo' : ''}`, { nodo: n.v, hijo }, { activo: [hijo], frontera: this.haciaLaRaiz(padre) });
		this.revisar(padre, lado, 'mengua');
	}

	// ---- Revisar --------------------------------------------------------------

	/**
	 * Vuelve desde n hacia la raíz recalculando factores. Se detiene en cuanto una
	 * rama mide lo mismo que antes: de ahí hacia arriba nada puede haber cambiado.
	 *
	 * lado: la rama de n que ha cambiado. que: 'crece' o 'mengua'.
	 */
	revisar(n, lado, que) {
		while (n) {
			const antes = { alto: n.alto, factor: n.factor };
			this.medir(n);
			const roto = Math.abs(n.factor) > 1;
			const final = roto ? 'rompe' : this.final(n, antes.alto);
			this.paso(`${que}.${final}`, {
				nodo: n, lado: NOMBRE[lado], izq: niveles(n.izq), der: niveles(n.der), factor: conSigno(n.factor), antes: conSigno(antes.factor)
			}, this.marcas(n, { [MARCA[final]]: [n] }), { respuesta: Math.abs(n.factor) });

			if (roto) {
				n = this.arreglar(n);
				this.contarArreglo(n, antes.alto, que);
			}
			if (n.alto === antes.alto) {
				return;
			}
			lado = this.ladoDe(n);
			n = n.padre;
		}
	}

	/** Cómo sigue la revisión después de n: para, llega a la raíz o sigue. */
	final(n, altoAntes) {
		if (n.alto === altoAntes) {
			return 'para';
		}
		return n.padre ? 'sigue' : 'raiz';
	}

	/** Tras un arreglo, dice cuánto mide la rama y si hay que seguir subiendo. */
	contarArreglo(n, altoAntes, que) {
		const final = this.final(n, altoAntes);
		// Al insertar siempre se termina aquí, y en la raíz también: no hay nada que predecir.
		const extra = que === 'mengua' && n.padre ? { respuesta: final === 'sigue' ? 0 : 1 } : {};
		const donde = n.padre ? 'esta rama' : 'el árbol';
		this.paso(`${que}.arreglado.${final}`, { nodo: n, padre: n.padre, donde, niveles: n.alto }, this.marcas(n, { [MARCA[final]]: [n] }), extra);
	}

	/** Anota de nuevo el alto y el factor de n a partir de sus hijos. */
	medir(n) {
		const [izq, der] = [niveles(n.izq), niveles(n.der)];
		n.alto = 1 + Math.max(izq, der);
		n.factor = der - izq;
		this.contar('factores');
	}

	// ---- Arreglar -------------------------------------------------------------

	/** Arregla un nodo con factor −2 o +2. Devuelve el que queda en su sitio. */
	arreglar(n) {
		const porIzq = n.factor < 0;
		const hijo = porIzq ? n.izq : n.der;
		// El hijo se inclina hacia el lado contrario: la rama larga hace un codo.
		const codo = porIzq ? hijo.factor > 0 : hijo.factor < 0;
		return codo ? this.dosGiros(n, hijo, porIzq) : this.unGiro(n, hijo, porIzq);
	}

	unGiro(n, hijo, porIzq) {
		const caso = porIzq ? 'caso.II' : 'caso.DD';
		const empate = hijo.factor === 0;
		this.paso(empate ? `${caso}.empate` : caso, { nodo: n, hijo },
			this.marcas(n, { error: [n], activo: [hijo] }), { respuesta: empate || porIzq ? 0 : 1 });
		this.girar(n, !porIzq, 'giro.unico');
		this.medir(n);
		this.medir(hijo);
		this.paso('factores.dos', { baja: n, factorBaja: conSigno(n.factor), sube: hijo, factorSube: conSigno(hijo.factor) }, this.marcas(hijo, { activo: [n, hijo] }));
		return hijo;
	}

	dosGiros(n, hijo, porIzq) {
		const nieto = porIzq ? hijo.der : hijo.izq;
		this.paso(porIzq ? 'caso.ID' : 'caso.DI', { nodo: n, hijo, nieto },
			this.marcas(n, { error: [n], activo: [hijo, nieto] }), { respuesta: porIzq ? 2 : 3 });
		this.girar(hijo, porIzq, 'giro.primero', n);
		this.girar(n, !porIzq, 'giro.segundo');
		const { izq, der } = nieto;
		[izq, der, nieto].forEach(x => this.medir(x));
		this.paso('factores.tres', {
			izq, factorIzq: conSigno(izq.factor), der, factorDer: conSigno(der.factor), arriba: nieto, factorArriba: conSigno(nieto.factor)
		}, this.marcas(nieto, { activo: [izq, der, nieto] }));
		return nieto;
	}

	/** Gira sobre n y lo cuenta. roto: el nodo que sigue sin arreglar, si lo hay. */
	girar(n, haciaIzquierda, clave, roto = null) {
		const sube = this.rotar(n, haciaIzquierda);
		// La rama que estaba entre los dos: es la única que cambia de padre.
		const campo = haciaIzquierda ? 'der' : 'izq';
		const medio = n[campo];
		n.factor = null;
		sube.factor = null;
		this.paso(medio ? `${clave}.medio` : clave, { sube, baja: n, medio, lado: NOMBRE[haciaIzquierda ? 'izq' : 'der'] },
			this.marcas(roto || sube, { error: [roto], activo: [sube, medio && `${n.id}.${campo}`] }));
	}

	// ---- Piezas ---------------------------------------------------------------

	/** Si aún no se ha terminado, señala también los nodos de encima de n, que faltan por revisar. */
	marcas(n, propias) {
		return propias.encontrado ? propias : { ...propias, frontera: this.haciaLaRaiz(n.padre) };
	}

	/** n, su padre, el padre de este... hasta la raíz. */
	haciaLaRaiz(n) {
		return n ? [n, ...this.haciaLaRaiz(n.padre)] : [];
	}

	/** El de una hoja es siempre 0 y no hace falta decirlo. */
	detalle(n) {
		if (n.factor === null) {
			return 'con factor pendiente';
		}
		return n.izq || n.der || n.factor !== 0 ? `con factor ${conSigno(n.factor)}` : '';
	}
}
