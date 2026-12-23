import { Modelo } from '../../../nucleo/modelo.js';

export const CAPACIDAD = 15;
// Operaciones que se recuerdan para comparar lo que ha costado cada una.
const RECIENTES = 5;

export function nodosDe(raiz) {
	return raiz ? [raiz, ...nodosDe(raiz.izq), ...nodosDe(raiz.der)] : [];
}

/** La raíz y todo lo que se alcanza desde ella bajando solo por la derecha. */
export function caminoDerecho(raiz) {
	return raiz ? [raiz, ...caminoDerecho(raiz.der)] : [];
}

function porNiveles(raiz) {
	const fila = raiz ? [raiz] : [];
	for (const n of fila) {
		fila.push(...[n.izq, n.der].filter(Boolean));
	}
	return fila.map(n => n.v).join(', ');
}

/** Montículo sesgado de mínimos: al fusionar, cada nodo visitado cambia sus hijos de lado. */
export class MonticuloSesgado extends Modelo {
	crear() {
		this.raiz = null;
		// Lo que ha costado cada operación reciente: { id, v, nombre }.
		this.trabajo = [];
		this.despejar();
	}

	/** Olvida todo lo que solo existe mientras dura una fusión. */
	despejar() {
		this.resultado = null;
		// Nodo cuya izquierda está libre, a la espera de lo que siga en la fusión.
		this.hueco = null;
		this.faltan = [null, null];
		this.nombres = [];
		this.segundos = [];
	}

	// ---- Operaciones ------------------------------------------------------------

	insertar({ valor }) {
		if (this.tamano >= CAPACIDAD) {
			this.paso('insertar.lleno', { maximo: CAPACIDAD });
			return;
		}
		this.apuntar(`entra ${valor}`);
		const nuevo = this.nodo(valor);
		if (!this.raiz) {
			this.raiz = nuevo;
			this.paso('insertar.primero', { valor: nuevo }, { nuevo: [nuevo] });
			return;
		}
		this.enfrentar(this.raiz, nuevo, ['montículo', 'nuevo']);
		this.paso('insertar.nuevo', { valor: nuevo }, { nuevo: [nuevo] });
		this.fusion();
	}

	extraer() {
		if (!this.raiz) {
			this.paso('vacio');
			return;
		}
		const { raiz } = this;
		const { izq, der } = raiz;
		this.apuntar(`sale ${raiz.v}`);
		this.paso('extraer.raiz', { raiz }, { borrar: [raiz] });
		const fuera = { texto: raiz.v };
		if (izq && der) {
			this.enfrentar(izq, der, ['izquierdo', 'derecho']);
			this.paso('extraer.dos', { raiz: fuera, izq, der }, { activo: [izq, der] });
			this.fusion();
			return;
		}
		// Un hijo único siempre está a la izquierda: ahí cuelga la fusión lo último.
		this.raiz = izq;
		if (izq) {
			this.paso('extraer.unHijo', { raiz: fuera, hijo: izq }, { encontrado: [izq] });
		}
		else {
			this.paso('extraer.unico', { raiz: fuera });
		}
	}

	consultar() {
		if (!this.raiz) {
			this.paso('vacio');
			return;
		}
		this.contar('accesos');
		this.paso('consultar', { raiz: this.raiz }, { encontrado: [this.raiz] });
	}

	fusionar({ valores }) {
		const total = this.tamano + valores.length;
		if (total > CAPACIDAD) {
			this.paso('fusionar.lleno', { total, maximo: CAPACIDAD });
			return;
		}
		this.apuntar('fusión');
		const otro = valores.reduce((raiz, v) => fundir(raiz, this.nodo(v)), null);
		if (!this.raiz) {
			this.raiz = otro;
			this.paso('fusionar.vacio', { otro }, { nuevo: [otro] });
			return;
		}
		this.enfrentar(this.raiz, otro, ['montículo', 'otro']);
		this.paso('fusionar.llega', { cuantos: valores.length, otro }, { nuevo: [otro] });
		this.fusion();
	}

	vaciar() {
		this.crear();
		this.paso('vaciar');
	}

	// ---- La fusión --------------------------------------------------------------

	/** Deja los dos montículos a la vista, listos para fusionarse. */
	enfrentar(uno, otro, nombres) {
		this.raiz = null;
		this.faltan = [uno, otro];
		this.nombres = nombres;
		this.segundos = nodosDe(otro).map(n => n.id);
	}

	/** Fusiona de arriba abajo los dos montículos que faltan. */
	fusion() {
		while (this.faltan[0] && this.faltan[1]) {
			const menor = this.elegirMenor();
			this.cambiarDeLado(menor);
		}
		this.colgarResto();
		const raiz = this.resultado;
		this.despejar();
		this.raiz = raiz;
		this.paso('fusion.fin', { cuantos: this.tamano, raiz, largo: caminoDerecho(raiz).length }, { encontrado: [raiz] });
	}

	/** Compara las dos raíces. La menor se coloca y la otra sigue esperando. */
	elegirMenor() {
		const [uno, otro] = this.faltan;
		const padre = this.hueco;
		const cual = uno.v <= otro.v ? 0 : 1;
		const menor = this.faltan[cual];
		this.contar('comparaciones');
		this.trabajo.at(-1).v++;
		this.faltan[cual] = null;
		this.colocar(menor);
		const clave = `fusion.${uno.v === otro.v ? 'empate' : 'menor'}${padre ? '' : 'Raiz'}`;
		this.paso(clave, { uno, otro, menor, padre }, { activo: [menor], comparando: [this.faltan[1 - cual]] },
			uno.v === otro.v ? {} : { respuesta: cual });
		return menor;
	}

	/** Pone un árbol en el hueco o, si todavía no hay ninguno, como raíz del resultado. */
	colocar(arbol) {
		if (this.hueco) {
			this.hueco.izq = arbol;
			this.hueco = null;
			this.contar('enlaces');
		}
		else {
			this.resultado = arbol;
		}
	}

	/** El derecho se suelta para seguir fusionándose y el izquierdo ocupa su lado. */
	cambiarDeLado(menor) {
		const { izq, der } = menor;
		if (der) {
			const lugar = this.faltan[0] ? 1 : 0;
			const rival = this.faltan[1 - lugar];
			menor.der = null;
			this.faltan[lugar] = der;
			this.contar('enlaces');
			this.paso('fusion.separa', { menor, der, rival }, { activo: [der] });
		}
		if (izq) {
			menor.izq = null;
			menor.der = izq;
			this.contar('enlaces');
		}
		this.hueco = menor;
		if (izq) {
			this.paso('fusion.cruza', { menor, izq }, { activo: [izq] });
		}
	}

	/** Uno de los dos se ha acabado: el otro se cuelga entero, sin tocarlo por dentro. */
	colgarResto() {
		const resto = this.faltan[0] ?? this.faltan[1];
		const padre = this.hueco;
		this.faltan = [null, null];
		this.colocar(resto);
		if (padre.der) {
			// Sin hijos, «tal como está» y «cambia sus hijos de lado» serían lo mismo: no se pregunta.
			const extra = resto.izq ? { respuesta: 0 } : {};
			this.paso('fusion.resto', { padre, resto, der: padre.der }, { activo: [resto] }, extra);
		}
		else {
			this.paso('fusion.hoja', { padre, resto }, { activo: [resto] });
		}
	}

	// ---- Ayudas -----------------------------------------------------------------

	nodo(v) {
		return { id: this.id(), v, izq: null, der: null };
	}

	/** Abre la cuenta de comparaciones de una operación. */
	apuntar(nombre) {
		this.trabajo.push({ id: this.id('t'), v: 0, nombre });
		this.trabajo = this.trabajo.slice(-RECIENTES);
	}

	/** Las raíces de todos los árboles que hay ahora mismo. */
	raices() {
		return [this.raiz, this.resultado, ...this.faltan].filter(Boolean);
	}

	nodos() {
		return this.raices().flatMap(nodosDe);
	}

	valores() {
		return this.nodos().map(n => n.v);
	}

	get tamano() {
		return nodosDe(this.raiz).length;
	}

	describir() {
		const raices = this.raices();
		if (raices.length === 0) {
			return 'Montículo vacío.';
		}
		if (!this.raiz) {
			const faltan = this.faltan.filter(Boolean).map(porNiveles).join('; y ');
			const hecho = this.resultado ? `Resultado, por niveles: ${porNiveles(this.resultado)}. ` : '';
			return `${hecho}${faltan ? `Falta por fusionar: ${faltan}.` : ''}`.trim();
		}
		const largo = caminoDerecho(this.raiz).length;
		return `Montículo de ${this.tamano}, por niveles: ${porNiveles(this.raiz)}. Camino derecho: ${largo} ${largo === 1 ? 'nodo' : 'nodos'}.`;
	}
}

/** La misma fusión sin contarla, para preparar el montículo que llega de fuera. */
function fundir(a, b) {
	if (!a || !b) {
		return a ?? b;
	}
	const [menor, mayor] = a.v <= b.v ? [a, b] : [b, a];
	const { izq, der } = menor;
	menor.izq = fundir(der, mayor);
	menor.der = izq;
	return menor;
}
