import { ArbolBusqueda } from '../../_comun/arbol.js';
import { mostrar } from '../../../nucleo/textos.js';

/**
 * Lo más abajo que puede estar un nodo si cada rama se queda, como mucho, con ese
 * porcentaje de los nodos de la rama de arriba. Es la parte entera del logaritmo
 * de los nodos en base 100 / alfa, contada nivel a nivel.
 */
export function limiteDe(nodos, alfa) {
	let limite = 0;
	for (let quedan = nodos * alfa / 100; quedan >= 1; quedan *= alfa / 100) {
		limite++;
	}
	return limite;
}

/**
 * Árbol del chivo expiatorio (Galperin y Rivest). Los nodos no guardan nada sobre
 * el equilibrio. El árbol, solo dos números: cuántos nodos hay y el récord, que
 * es el máximo que ha habido desde la última vez que se rehízo entero.
 *
 * alfa es el porcentaje de nodos que una rama puede tener dentro de la de su padre.
 */
export class ChivoExpiatorio extends ArbolBusqueda {
	crear(parametros) {
		super.crear();
		this.parametros = parametros;
		this.alfa = parametros.alfa;
		this.record = 0;
		this.recoger();
	}

	/** Quita del dibujo lo que solo hace falta durante una operación. */
	recoger() {
		// Enlaces que se han bajado desde la raíz al insertar.
		this.profundidad = null;
		// Tamaño de las ramas que se han contado, por id de nodo.
		this.tamanos = {};
		// Mientras se rehace una rama, sus nodos: { casillas, suelo }.
		this.fila = null;
	}

	get limite() {
		return limiteDe(this.record, this.alfa);
	}

	// ---- Insertar -------------------------------------------------------------

	insertar({ valor }) {
		this.profundidad = 0;
		const nuevo = this.colgar(valor);
		if (nuevo) {
			this.record = Math.max(this.record, this.tamano);
			this.comprobarProfundidad(nuevo);
		}
		this.recoger();
	}

	comparar(valor, n) {
		const lado = super.comparar(valor, n);
		if (this.profundidad !== null) {
			this.profundidad++;
		}
		return lado;
	}

	comprobarProfundidad(nuevo) {
		const { profundidad, limite, record, alfa } = this;
		const datos = { valor: nuevo, padre: nuevo.padre, profundidad, limite, record, alfa };
		if (!nuevo.padre) {
			this.paso('insertar.raiz', datos, { nuevo: [nuevo] });
			return;
		}
		// Lejos del límite no hay nada que pensar, así que no se pregunta.
		const cabe = profundidad <= limite;
		const extra = profundidad >= limite ? { respuesta: cabe ? 0 : 1 } : {};
		this.paso(cabe ? 'insertar.cabe' : 'insertar.pasa', datos, { nuevo: [nuevo] }, extra);
		if (!cabe) {
			const niveles = this.altura();
			this.rehacer(this.buscarChivo(nuevo));
			this.profundidad = this.profundidadDe(nuevo);
			this.contarRehecho(nuevo, niveles);
		}
	}

	// ---- Buscar al culpable -----------------------------------------------------

	/**
	 * Sube desde el nodo nuevo hasta el primero que reparte mal sus nodos. Siempre
	 * hay uno: si nadie se pasara de alfa, el nuevo no podría estar tan abajo.
	 */
	buscarChivo(nuevo) {
		let hijo = nuevo;
		this.tamanos[hijo.id] = 1;
		this.contar('contados');
		for (;;) {
			const n = hijo.padre;
			const parte = this.tamanos[hijo.id];
			const total = parte + 1 + this.contarRama(n.izq === hijo ? n.der : n.izq);
			this.tamanos[n.id] = total;
			this.contar('contados');
			const culpable = 100 * parte > this.alfa * total;
			this.paso(culpable ? 'subir.culpable' : 'subir.bien', {
				nodo: n, hijo, parte, total, alfa: this.alfa, porcentaje: Math.round(1000 * parte / total) / 10
			}, { [culpable ? 'error' : 'activo']: [n], comparando: [hijo] }, { respuesta: culpable ? 0 : 1 });
			if (culpable) {
				return n;
			}
			hijo = n;
		}
	}

	/** Cuenta los nodos de una rama visitándolos todos, porque nadie los tiene anotados. */
	contarRama(n) {
		if (!n) {
			return 0;
		}
		const total = this.nodos(n).length;
		this.contar('contados', total);
		this.tamanos[n.id] = total;
		return total;
	}

	// ---- Rehacer una rama ---------------------------------------------------------

	/** Pone la rama en una fila ordenada y la vuelve a colgar tomando siempre el centro. */
	rehacer(chivo) {
		const { padre } = chivo;
		const casillas = this.nodos(chivo);
		const entero = { desde: 0, hasta: casillas.length, padre, lado: this.ladoDe(chivo) };
		this.fila = { casillas, suelo: this.altura() };
		this.tamanos = {};
		// El nodo nuevo está en la fila: hasta volver al árbol no tiene profundidad.
		this.profundidad = null;
		this.enganchar(padre, entero.lado, null);
		casillas.forEach(n => Object.assign(n, { izq: null, der: null, padre: null }));
		this.paso(padre ? 'rehacer.fila' : 'rehacer.filaEntera', { nodo: chivo, cuantos: casillas.length }, { error: padre ? [chivo] : [] });

		const [menor, mayor] = [casillas[0], casillas.at(-1)];
		const { centro, quedan } = this.colgarCentro(entero);
		// Con dos nodos, o con repetidos, dos respuestas serían la misma: no se pregunta.
		const distintos = menor.v < centro.v && centro.v < mayor.v;
		this.paso(padre ? 'rehacer.centro' : 'rehacer.centroRaiz', { centro, menor, mayor, padre, trozos: quedan.length }, { activo: [centro] }, distintos ? { respuesta: 1 } : {});
		let trozos = quedan;
		while (trozos.length > 0) {
			// Un paso por nivel: en todos los trozos se hace lo mismo.
			const colgados = trozos.map(t => this.colgarCentro(t));
			const centros = colgados.map(c => c.centro);
			this.paso('rehacer.trozos', { centros }, { activo: centros });
			trozos = colgados.flatMap(c => c.quedan);
		}
		if (!padre) {
			this.record = this.tamano;
		}
	}

	/** Cuelga el nodo del centro de un trozo de la fila. Devuelve los dos trozos que quedan. */
	colgarCentro({ desde, hasta, padre, lado }) {
		const { casillas } = this.fila;
		const medio = Math.floor((desde + hasta) / 2);
		const centro = casillas[medio];
		casillas[medio] = null;
		this.enganchar(padre, lado, centro);
		this.contar('recolocados');
		const quedan = [{ desde, hasta: medio, padre: centro, lado: 'izq' }, { desde: medio + 1, hasta, padre: centro, lado: 'der' }];
		return { centro, quedan: quedan.filter(t => t.desde < t.hasta) };
	}

	/** Cierra el arreglo de una inserción. */
	contarRehecho(nuevo, antes) {
		const { profundidad, limite, record } = this;
		const rama = this.fila.casillas.length < this.tamano;
		this.fila = null;
		this.paso(rama ? 'rehacer.fin' : 'rehacer.finEntero', { valor: nuevo, profundidad, limite, record, antes, ahora: this.altura() }, { encontrado: [nuevo] });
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
		this.comprobarRecord();
		this.recoger();
	}

	/** Copia en n el mayor de su rama izquierda y devuelve el nodo que ahora sobra. */
	relevar(n) {
		this.paso('eliminar.dosHijos', { nodo: n }, { borrar: [n] });
		let relevo = n.izq;
		this.contar('visitas');
		while (relevo.der) {
			relevo = relevo.der;
			this.contar('visitas');
		}
		this.paso('eliminar.relevo', { nodo: n, relevo }, { borrar: [n], activo: [relevo] });
		const viejo = n.v;
		n.v = relevo.v;
		this.paso('eliminar.copia', { valor: relevo, viejo }, { nuevo: [n], borrar: [relevo] });
		return relevo;
	}

	/** Quita un nodo que tiene, como mucho, un hijo. */
	quitar(n, relevado) {
		const hijo = n.izq || n.der;
		this.enganchar(n.padre, this.ladoDe(n), hijo);
		this.tamano--;
		if (this.tamano > 0) {
			// Si su valor ya está copiado más arriba, hay que decir cuál de los dos se va.
			const quien = relevado ? `el ${mostrar(n.v)} de abajo` : n.v;
			this.paso(hijo ? 'eliminar.unHijo' : 'eliminar.hoja', { quien, hijo }, { activo: [hijo] });
		}
	}

	/** Si quedan muy pocos nodos para el récord que hay, se rehace el árbol entero. */
	comprobarRecord() {
		const { tamano: nodos, record, alfa } = this;
		if (nodos <= 1) {
			this.record = nodos;
			this.paso(nodos ? 'record.unoSolo' : 'eliminar.vacio', { nodo: this.raiz }, { encontrado: [this.raiz] });
			return;
		}
		const llega = 100 * nodos >= alfa * record;
		this.paso(llega ? 'record.llega' : 'record.noLlega', { nodos, record, alfa, tope: alfa * record / 100 }, {}, { respuesta: llega ? 1 : 0 });
		if (!llega) {
			const antes = this.altura();
			this.rehacer(this.raiz);
			this.fila = null;
			this.paso('record.nuevo', { nodos, antes, ahora: this.altura() });
		}
	}

	// ---- Consultas --------------------------------------------------------------

	/** Enlaces que hay que bajar desde la raíz hasta n. */
	profundidadDe(n) {
		return n.padre ? 1 + this.profundidadDe(n.padre) : 0;
	}

	describir() {
		const cuentas = `Nodos: ${this.tamano}. Récord: ${this.record}. Límite de profundidad: ${this.limite}.`;
		const enFila = (this.fila?.casillas ?? []).filter(Boolean).map(n => n.v);
		const fila = enFila.length > 0 ? ` En la fila: ${enFila.join(', ')}.` : '';
		return `${super.describir()}${fila} ${cuentas}`;
	}
}
