import { ArbolBusqueda } from '../../_comun/arbol.js';

const NOMBRE = { izq: 'izquierda', der: 'derecha' };
const HIJO = { izq: 'izquierdo', der: 'derecho' };

const otro = lado => (lado === 'izq' ? 'der' : 'izq');

/** Un hueco, donde no hay hijo, cuenta como rango 0. */
const rangoDe = n => (n ? n.rango : 0);

/** Cuánto le saca un nodo a lo que tiene por ese lado, sea un hijo o un hueco. */
export const diferencia = (n, lado) => n.rango - rangoDe(n[lado]);

export const esHoja = n => !n.izq && !n.der;

/**
 * Árbol WAVL con enlace al padre, según Haeupler, Sen y Tarjan (2015).
 *
 * El artículo da rango −1 a los huecos y 0 a las hojas. Aquí se cuenta desde 0 y
 * 1, para que el rango coincida con los niveles mientras solo se inserte. Las
 * diferencias, que son las que deciden, no cambian.
 */
export class ArbolWAVL extends ArbolBusqueda {
	crear(parametros) {
		super.crear(parametros);
		// Nodos cuyos huecos hay que ver mientras dura la operación.
		this.conHuecos = [];
	}

	// ---- Insertar -------------------------------------------------------------

	insertar({ valor }) {
		const nuevo = this.colgar(valor, { rango: 1 });
		if (!nuevo) {
			return;
		}
		const { padre } = nuevo;
		if (!padre) {
			this.paso('insertar.raiz', { valor: nuevo }, { nuevo: [nuevo] });
			return;
		}
		this.mirar(padre);
		const choca = nuevo.rango === padre.rango;
		this.paso(choca ? 'insertar.choca' : 'insertar.cabe', { valor: nuevo, padre }, { nuevo: [nuevo], error: [choca && this.enlace(nuevo)] });
		if (choca) {
			this.subirRangos(nuevo);
		}
		this.conHuecos = [];
	}

	/** n empata con su padre: se sube el rango del padre mientras se pueda, y si no, se gira. */
	subirRangos(n) {
		while (n.padre && n.padre.rango === n.rango) {
			const { padre } = n;
			const lado = this.ladoDe(n);
			this.mirar(padre);
			if (diferencia(padre, otro(lado)) === 2) {
				this.mirar(padre, n);
				this.girarAlInsertar(padre, n, lado);
				return;
			}
			this.cambiarRango(padre, 1);
			this.contarCambio('sube.uno', padre, { hijo: n }, 0);
			n = padre;
		}
	}

	girarAlInsertar(padre, hijo, lado) {
		const recto = diferencia(hijo, lado) === 1;
		const nieto = hijo[recto ? lado : otro(lado)];
		this.contarCaso('sube', { padre, hijo, nieto, lado, recto }, recto ? 1 : 2);
		this.hacerGiros(padre, hijo, nieto, lado, recto);
		this.cambiarRango(padre, -1);
		if (recto) {
			this.paso('sube.rangos.recto', { baja: padre, rango: padre.rango, arriba: hijo }, { encontrado: [padre] });
			return;
		}
		this.cambiarRango(hijo, -1);
		this.cambiarRango(nieto, 1);
		this.contarTres('sube', padre, hijo, nieto);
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
		this.conHuecos = [];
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

	/** Quita un nodo con un hijo como mucho. relevado: su valor ya está copiado más arriba. */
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
		this.mirar(padre);
		this.paso(`eliminar.${hijo ? 'unHijo' : 'hoja'}${relevado ? '.abajo' : ''}`, { nodo: n.v, hijo }, { activo: [hijo || `${padre.id}.${lado}.nulo`] });
		this.revisarHueco(padre, lado);
	}

	/** Mira cómo ha quedado el nodo del que colgaba el que se ha ido. */
	revisarHueco(padre, lado) {
		if (esHoja(padre) && padre.rango === 2) {
			this.cambiarRango(padre, -1);
			this.contarCambio('baja.hoja', padre);
			this.bajarRangos(padre.padre, this.ladoDe(padre));
			return;
		}
		const datos = { padre, hijo: this.nombrar(padre[lado]) };
		if (diferencia(padre, lado) === 2) {
			this.paso('quitado.cabe', datos, { encontrado: [padre] });
			return;
		}
		this.paso('quitado.tres', datos, { activo: [padre], error: [`${padre.id}.${lado}`] });
		this.bajarRangos(padre, lado);
	}

	/** Mientras padre tenga una diferencia 3 por ese lado, baja rangos; si no se puede, gira. */
	bajarRangos(padre, lado) {
		while (padre && diferencia(padre, lado) === 3) {
			const hermano = padre[otro(lado)];
			const datos = { hijo: this.nombrar(padre[lado]), hermano };
			this.mirar(padre, hermano);
			if (diferencia(padre, otro(lado)) === 2) {
				this.cambiarRango(padre, -1);
				this.contarCambio('baja.uno', padre, datos, 0);
			}
			else if (diferencia(hermano, 'izq') === 2 && diferencia(hermano, 'der') === 2) {
				this.cambiarRango(padre, -1);
				this.cambiarRango(hermano, -1);
				this.contarCambio('baja.dos', padre, { ...datos, rangoHermano: hermano.rango }, 1);
			}
			else {
				this.girarAlEliminar(padre, hermano, otro(lado));
				return;
			}
			lado = this.ladoDe(padre);
			padre = padre.padre;
		}
	}

	/** lado: el del hermano, que es el que sube. */
	girarAlEliminar(padre, hermano, lado) {
		const falta = this.nombrar(padre[otro(lado)]);
		const recto = diferencia(hermano, lado) === 1;
		const nieto = hermano[recto ? lado : otro(lado)];
		this.contarCaso('baja', { padre, hijo: hermano, nieto, lado, recto, falta }, recto ? 2 : 3);
		this.hacerGiros(padre, hermano, nieto, lado, recto);
		if (!recto) {
			this.cambiarRango(padre, -2);
			this.cambiarRango(hermano, -1);
			this.cambiarRango(nieto, 2);
			this.contarTres('baja', padre, hermano, nieto);
			return;
		}
		this.cambiarRango(hermano, 1);
		// Sin hijos no puede quedarse en rango 2: baja uno más.
		this.cambiarRango(padre, esHoja(padre) ? -2 : -1);
		this.paso(esHoja(padre) ? 'baja.rangos.hoja' : 'baja.rangos.recto', {
			arriba: hermano, rangoArriba: hermano.rango, baja: padre, rango: padre.rango
		}, { encontrado: [hermano, padre] });
	}

	// ---- Girar ----------------------------------------------------------------

	/** Un giro si el nieto está del mismo lado que el hijo; si no, dos. */
	hacerGiros(padre, hijo, nieto, lado, recto) {
		if (!recto) {
			this.girar(hijo, lado === 'izq', 'giro.primero');
		}
		this.girar(padre, lado === 'der', recto ? 'giro.unico' : 'giro.segundo');
	}

	girar(n, haciaIzquierda, clave) {
		const sube = this.rotar(n, haciaIzquierda);
		// La rama que estaba entre los dos: es la única que cambia de padre.
		const campo = haciaIzquierda ? 'der' : 'izq';
		const medio = n[campo];
		this.paso(medio ? `${clave}.medio` : clave, { sube, baja: n, medio, lado: NOMBRE[haciaIzquierda ? 'izq' : 'der'] },
			{ activo: [sube, medio && this.enlace(medio)] });
	}

	// ---- Contar lo que pasa ---------------------------------------------------

	/** Un nodo ha cambiado de rango: dice cómo queda con su padre. */
	contarCambio(clave, nodo, datos = {}, respuesta = null) {
		const arriba = nodo.padre;
		const queda = arriba && diferencia(arriba, this.ladoDe(nodo));
		const final = !arriba ? 'raiz' : [1, 2].includes(queda) ? 'para' : 'sigue';
		const marcas = final === 'sigue' ? { activo: [nodo], error: [this.enlace(nodo)] } : { encontrado: [nodo] };
		this.paso(`${clave}.${final}`, { nodo, rango: nodo.rango, arriba, ...datos }, marcas, respuesta === null ? {} : { respuesta });
	}

	contarCaso(que, { padre, hijo, nieto, lado, recto, falta }, respuesta) {
		const roto = que === 'sube' ? lado : otro(lado);
		this.paso(`${que}.caso.${recto ? 'recto' : 'codo'}`, {
			padre, hijo, nieto, falta, lado: HIJO[lado], ladoNieto: HIJO[recto ? lado : otro(lado)]
		}, { activo: [hijo, nieto], error: [`${padre.id}.${roto}`] }, { respuesta });
	}

	contarTres(que, padre, hijo, nieto) {
		this.paso(`${que}.rangos.codo`, {
			arriba: nieto, rangoArriba: nieto.rango, padre, rangoPadre: padre.rango, hijo, rangoHijo: hijo.rango
		}, { encontrado: [padre, hijo, nieto] });
	}

	// ---- Piezas ---------------------------------------------------------------

	cambiarRango(n, cuanto) {
		n.rango += cuanto;
		this.contar('rangos', Math.abs(cuanto));
	}

	/** Enseña los huecos de estos nodos: sus diferencias también cuentan. */
	mirar(...nodos) {
		this.conHuecos = nodos.map(n => n.id);
	}

	/** El enlace que baja hasta n. */
	enlace(n) {
		return `${n.padre.id}.${this.ladoDe(n)}`;
	}

	nombrar(n) {
		return n || 'el hueco';
	}

	detalle(n) {
		return `con rango ${n.rango}`;
	}
}
