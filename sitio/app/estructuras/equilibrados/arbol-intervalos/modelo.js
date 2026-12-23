import { AvlAnotado } from '../estadisticas-orden/avl-anotado.js';

export const MAXIMO = 15;
/** La recta va de 0 a este número. */
export const FINAL = 30;

/** Primero, el que antes empieza; si empiezan a la vez, el que antes acaba. */
export const comparar = (a, b) => a.inicio - b.inicio || a.fin - b.fin;

/** Con los extremos incluidos: si uno acaba justo cuando empieza el otro, se tocan. */
export const seSolapan = (a, b) => a.inicio <= b.fin && b.inicio <= a.fin;

/**
 * Árbol de intervalos ordenados por su inicio. Cada nodo anota hasta dónde llega
 * su rama: el final más tardío de todos los intervalos que hay en ella.
 *
 * Mientras dura una consulta se guarda lo que ya se sabe: hallados, los que se
 * solapan; fuera, los que ya no pueden; y tope, hasta dónde llega la rama que se
 * acaba de mirar.
 */
export class ArbolIntervalos extends AvlAnotado {
	crear() {
		super.crear();
		this.cerrarConsulta();
	}

	/** Lee «15–23», o «12», que es un instante. Si está al revés, lo cuenta y devuelve null. */
	leer(escrito) {
		const [inicio, fin = inicio] = String(escrito).match(/\d+/g).map(Number);
		if (inicio > fin) {
			this.paso('alReves', { inicio, fin });
			return null;
		}
		return { inicio, fin, v: inicio === fin ? `${inicio}` : `${inicio}–${fin}` };
	}

	// ---- La nota: hasta dónde llega la rama -----------------------------------

	calcular(n) {
		return Math.max(...this.candidatos(n));
	}

	/** Su final y los máximos de los hijos que tenga. */
	candidatos(n) {
		return [n.intervalo.fin, ...[n.izq, n.der].filter(Boolean).map(h => h.nota)];
	}

	numeros(n) {
		return { numeros: this.candidatos(n) };
	}

	/** Sin hijos no hay nada que comparar, y la frase es otra. */
	claveDeNota(clave, n) {
		return n.izq || n.der ? clave : `${clave}.hoja`;
	}

	predecirNota(n, antes) {
		const respuesta = this.opciones(n.nota, antes, ...this.candidatos(n));
		return respuesta.opciones.length > 1 ? { respuesta } : {};
	}

	copiarEn(n, otro) {
		n.intervalo = otro.intervalo;
		n.v = otro.v;
	}

	// ---- Insertar -------------------------------------------------------------

	insertar({ valor }) {
		const intervalo = this.leer(valor);
		if (!intervalo) {
			return;
		}
		if (this.tamano >= MAXIMO) {
			this.paso('lleno', { maximo: MAXIMO });
			return;
		}
		intervalo.id = this.id('i');
		const [padre, lado, igual] = this.bajar(intervalo);
		if (igual) {
			this.paso('insertar.repetido', { valor: igual }, { encontrado: [igual] });
			return;
		}
		const nuevo = this.nodo(intervalo.v, { intervalo, nota: intervalo.fin, alto: 1 });
		this.enganchar(padre, lado, nuevo);
		this.tamano++;
		if (!padre) {
			this.paso('insertar.raiz', { valor: nuevo, fin: intervalo.fin }, { nuevo: [nuevo] });
			return;
		}
		this.paso('insertar.hoja', { valor: nuevo, padre, fin: intervalo.fin }, { nuevo: [nuevo] });
		this.subirMaximos(padre, nuevo);
		this.equilibrar(padre);
	}

	/** Baja comparando. Devuelve [padre, lado, el nodo que ya lo guarda o null]. */
	bajar(intervalo) {
		let padre = null;
		let lado = null;
		let n = this.raiz;
		while (n && comparar(intervalo, n.intervalo) !== 0) {
			padre = n;
			lado = this.compararCon(intervalo, n);
			n = n[lado];
		}
		return [padre, lado, n];
	}

	compararCon(intervalo, n) {
		this.contar('comparaciones');
		const izquierda = comparar(intervalo, n.intervalo) < 0;
		const empate = intervalo.inicio === n.intervalo.inicio;
		const clave = `bajar.${empate ? 'empate.' : ''}${izquierda ? 'izq' : 'der'}`;
		this.paso(clave, { valor: intervalo.v, actual: n }, { comparando: [n] }, { respuesta: izquierda ? 0 : 1 });
		return izquierda ? 'izq' : 'der';
	}

	/** Avisa hacia arriba del final nuevo, hasta el primero que ya llegaba más lejos. */
	subirMaximos(n, nuevo) {
		const { fin } = nuevo.intervalo;
		for (; n; n = n.padre) {
			const antes = n.nota;
			const datos = { nodo: n, nuevo, antes, fin };
			if (fin <= antes) {
				this.paso('maximo.basta', datos, { activo: [n] }, fin < antes ? { respuesta: 1 } : {});
				return;
			}
			n.nota = fin;
			this.contar('notas');
			this.paso('maximo.sube', datos, { activo: [n] }, { respuesta: 0 });
		}
	}

	// ---- Eliminar -------------------------------------------------------------

	eliminar({ valor }) {
		const intervalo = this.leer(valor);
		if (!intervalo) {
			return;
		}
		if (!this.raiz) {
			this.paso('vacio');
			return;
		}
		const [, , n] = this.bajar(intervalo);
		if (n) {
			this.sacar(n);
		}
		else {
			this.paso('eliminar.no', { valor: intervalo.v });
		}
	}

	/** Al quitar no basta con avisar: cada nodo vuelve a comparar los números que le quedan. */
	rehacerNotas(n, copiado) {
		// Quien ha recibido la copia tiene otro intervalo: hay que llegar al menos hasta él.
		let hastaCopia = Boolean(copiado);
		for (; n; n = n.padre) {
			const antes = n.nota;
			n.nota = this.calcular(n);
			hastaCopia &&= n !== copiado;
			const cambia = n.nota !== antes;
			if (cambia) {
				this.contar('notas');
			}
			const clave = cambia ? 'maximo.baja' : hastaCopia ? 'maximo.igual' : 'maximo.para';
			this.paso(this.claveDeNota(clave, n), { nodo: n, antes, nota: n.nota, ...this.numeros(n) }, { activo: [n] });
			if (!cambia && !hastaCopia) {
				return;
			}
		}
	}

	// ---- Buscar uno -----------------------------------------------------------

	buscarUno({ valor }) {
		const consulta = this.abrirConsulta(valor, 'uno.inicio');
		if (!consulta) {
			return;
		}
		let n = this.raiz;
		while (n && !this.mirarUno(n, consulta)) {
			n = this.elegirRama(n, consulta);
		}
		if (!n) {
			this.paso('uno.nadie', this.datosConsulta(consulta), this.marcas({}));
		}
		this.cerrarConsulta();
	}

	/** ¿Se solapa n con la consulta? */
	mirarUno(n, consulta) {
		this.contar('visitas');
		this.tope = null;
		const solapa = seSolapan(n.intervalo, consulta);
		if (solapa) {
			this.hallados.push(n);
		}
		this.paso(`uno.${this.relacion(n, consulta)}`, this.datosConsulta(consulta, n), this.marcas({ [solapa ? 'encontrado' : 'comparando']: [n] }));
		return solapa;
	}

	/** La decisión que solo se puede tomar gracias al máximo de la rama izquierda. */
	elegirRama(n, consulta) {
		const { izq, der } = n;
		const datos = { ...this.datosConsulta(consulta, n), maximo: izq?.nota };
		// Con una sola rama no hay nada que elegir.
		const predecir = respuesta => (izq && der ? { respuesta } : {});
		this.fuera.push(n);
		if (izq && izq.nota >= consulta.inicio) {
			this.fuera.push(...this.nodos(der));
			this.tope = { rama: izq, hasta: izq.nota };
			this.paso('uno.izq', datos, this.marcas({ activo: [izq] }), predecir(0));
			return izq;
		}
		if (izq) {
			this.fuera.push(...this.nodos(izq));
			this.tope = { rama: izq, hasta: izq.nota };
			this.paso(der ? 'uno.der' : 'uno.sinDer', datos, this.marcas({ activo: [der] }), predecir(1));
		}
		else if (der) {
			this.paso('uno.sinIzq', datos, this.marcas({ activo: [der] }));
		}
		return der;
	}

	// ---- Buscar todos ---------------------------------------------------------

	buscarTodos({ valor }) {
		const consulta = this.abrirConsulta(valor, 'todos.inicio');
		if (!consulta) {
			return;
		}
		this.recoger(this.raiz, consulta);
		this.tope = null;
		const { hallados } = this;
		this.paso(hallados.length ? 'todos.fin' : 'todos.nadie', { ...this.datosConsulta(consulta), cuantos: hallados.length, hallados }, this.marcas({}));
		this.cerrarConsulta();
	}

	/** Recorre en orden la rama de n, saltándose los trozos en los que no puede haber nadie. */
	recoger(n, consulta) {
		this.contar('visitas');
		const { izq, der } = n;
		if (izq && this.puedeHaber(izq, consulta, n, 'Izq')) {
			this.recoger(izq, consulta);
		}
		this.tope = null;
		const relacion = this.relacion(n, consulta);
		if (relacion === 'despues') {
			this.fuera.push(n, ...this.nodos(der));
			this.paso(der ? 'todos.despues' : 'uno.despues', this.datosConsulta(consulta, n), this.marcas({ comparando: [n] }));
			return;
		}
		(relacion === 'antes' ? this.fuera : this.hallados).push(n);
		this.paso(relacion === 'antes' && der ? 'todos.antes' : `uno.${relacion}`, this.datosConsulta(consulta, n),
			this.marcas(relacion === 'antes' ? { comparando: [n] } : { encontrado: [n] }));
		if (der && this.puedeHaber(der, consulta, n, 'Der')) {
			this.recoger(der, consulta);
		}
	}

	/** ¿Llega esa rama hasta la consulta? Si no, se descarta entera. */
	puedeHaber(rama, consulta, n, lado) {
		const datos = { ...this.datosConsulta(consulta, n), maximo: rama.nota };
		const llega = rama.nota >= consulta.inicio;
		this.tope = { rama, hasta: rama.nota };
		// Si n ya es de los hallados, su marca no se le quita.
		const comparando = this.hallados.includes(n) ? [] : [n];
		if (!llega) {
			this.fuera.push(...this.nodos(rama));
			this.paso(`todos.poda${lado}`, datos, this.marcas({ comparando }), { respuesta: 1 });
		}
		else {
			this.paso(`todos.entra${lado}`, datos, this.marcas({ comparando, activo: [rama] }), { respuesta: 0 });
		}
		return llega;
	}

	// ---- Durante una consulta -------------------------------------------------

	abrirConsulta(escrito, clave) {
		const consulta = this.leer(escrito);
		if (!consulta) {
			return null;
		}
		if (!this.raiz) {
			this.paso('vacio');
			return null;
		}
		this.consulta = { ...consulta, id: 'consulta' };
		this.paso(clave, this.datosConsulta(this.consulta), { activo: [this.raiz] });
		return this.consulta;
	}

	cerrarConsulta() {
		this.consulta = null;
		this.hallados = [];
		this.fuera = [];
		this.tope = null;
	}

	/** Cómo está n respecto a la consulta: antes, despues, o cómo se solapan. */
	relacion(n, { inicio, fin }) {
		const suyo = n.intervalo;
		if (suyo.fin < inicio) {
			return 'antes';
		}
		if (suyo.inicio > fin) {
			return 'despues';
		}
		if (suyo.inicio === suyo.fin) {
			return 'dentro';
		}
		if (inicio === fin) {
			return 'contiene';
		}
		return suyo.fin === inicio || suyo.inicio === fin ? 'toca' : 'solapa';
	}

	datosConsulta(consulta, n) {
		const datos = { consulta, inicio: consulta.inicio, fin: consulta.fin, vistos: this.cuenta.visitas || 0, total: this.tamano };
		if (n) {
			datos.nodo = n;
			datos.desde = Math.max(consulta.inicio, n.intervalo.inicio);
			datos.hasta = Math.min(consulta.fin, n.intervalo.fin);
		}
		return datos;
	}

	/** Lo que ya se sabe y, encima, lo que toca señalar en este paso. */
	marcas(propias) {
		return { descartado: this.fuera, solucion: this.hallados, ...propias };
	}

	/** El de una hoja es su propio final y no hace falta decirlo. */
	detalle(n) {
		if (n.nota === null) {
			return 'con máximo pendiente';
		}
		return n.izq || n.der ? `con máximo ${n.nota}` : '';
	}
}
