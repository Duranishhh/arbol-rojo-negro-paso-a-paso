import { ArbolBusqueda } from '../../_comun/arbol.js';

export const MAXIMO = 15;

const CAMPO = { izquierda: 'izq', derecha: 'der' };
const NOMBRE = { izq: 'izquierda', der: 'derecha' };
const ENLACE = { izq: 'izquierdo', der: 'derecho' };
const OTRO = { izq: 'der', der: 'izq' };

/**
 * Un árbol de búsqueda que solo cambia de forma cuando se le pide.
 *
 * - orden: todos los nodos, de menor a mayor. Cada uno tiene su columna en el
 *   dibujo, también a mitad de un giro, cuando no se llega a él desde la raíz.
 * - nivel, en cada nodo: la fila en la que se dibuja. Se pone al día al acabar el
 *   giro, no con cada enlace.
 * - ramas: las que se mueven enteras, { letra, raiz }, de izquierda a derecha.
 */
export class Giros extends ArbolBusqueda {
	crear() {
		super.crear();
		this.orden = [];
		this.ramas = [];
	}

	// ---- Insertar -------------------------------------------------------------

	/** Baja de una vez: aquí interesa la forma que queda, no la búsqueda. */
	insertar({ valor }) {
		if (this.tamano >= MAXIMO) {
			this.paso('insertar.lleno', { maximo: MAXIMO });
			return;
		}
		const camino = [];
		let lado = null;
		for (let n = this.raiz; n; n = n[lado]) {
			this.contar('comparaciones');
			if (n.v === valor) {
				this.paso('insertar.repetido', { valor: n }, { encontrado: [n] });
				return;
			}
			camino.push(n);
			lado = valor < n.v ? 'izq' : 'der';
		}
		const padre = camino.at(-1) || null;
		const nuevo = this.nodo(valor);
		this.enganchar(padre, lado, nuevo);
		this.contar('enlaces');
		this.tamano++;
		this.orden = this.nodos();
		this.nivelar();
		this.paso(padre ? 'insertar.hoja' : 'insertar.raiz', { valor: nuevo, padre, lado: NOMBRE[lado] }, { visitado: camino, nuevo: [nuevo] });
	}

	// ---- Un giro, enlace a enlace -----------------------------------------------

	girar({ nodo, sentido }) {
		const n = this.elegido(nodo);
		if (!n) {
			return;
		}
		const baja = CAMPO[sentido];
		const sube = OTRO[baja];
		const hijo = n[sube];
		// Todas las frases del giro hablan de lo mismo.
		const datos = { nodo: n, hijo, sentido, lado: NOMBRE[sube], enlaceSube: ENLACE[sube], enlaceBaja: ENLACE[baja] };
		if (!hijo) {
			this.paso('girar.no', datos, { error: [n] });
			return;
		}
		const antes = this.altura();
		const { padre } = n;
		const deQue = this.ladoDe(n);
		const medio = hijo[baja];
		this.senalarRamas(sube === 'izq' ? [hijo.izq, medio, n.der] : [n.izq, medio, hijo.der]);
		// En las dos preguntas del giro la respuesta es el lado por el que sube el hijo.
		const respuesta = sube === 'izq' ? 0 : 1;
		this.paso('girar.ver', datos, { activo: [n, hijo] }, { respuesta });

		n[sube] = medio;
		if (medio) {
			medio.padre = n;
		}
		this.contar('enlaces');
		this.paso(medio ? 'girar.medio' : 'girar.medioVacio', { ...datos, medio }, { activo: [n, medio && `${n.id}.${sube}`] }, medio ? { respuesta } : {});

		hijo[baja] = n;
		n.padre = hijo;
		this.contar('enlaces');
		this.paso('girar.baja', datos, { activo: [hijo, `${hijo.id}.${baja}`] });

		this.enganchar(padre, deQue, hijo);
		this.contar('enlaces');
		this.paso(padre ? 'girar.arriba' : 'girar.raiz', { ...datos, padre, enlace: ENLACE[deQue] }, { activo: padre ? [padre, `${padre.id}.${deQue}`] : ['puntero:raíz'] });

		this.contar('rotaciones');
		this.nivelar();
		this.paso(`girar.${this.comoQueda(antes)}`, { ...datos, antes, ahora: this.altura() }, { encontrado: [hijo] });
		this.ramas = [];
	}

	// ---- Giro doble y subir a la raíz ---------------------------------------------

	girarDoble({ nodo, sentido }) {
		const n = this.elegido(nodo);
		if (!n) {
			return;
		}
		const baja = CAMPO[sentido];
		const sube = OTRO[baja];
		const hijo = n[sube];
		const nieto = hijo && hijo[baja];
		const datos = { nodo: n, hijo, nieto, sentido, lado: NOMBRE[sube], enlaceSube: ENLACE[sube], enlaceBaja: ENLACE[baja] };
		if (!nieto) {
			this.paso('doble.no', datos, { error: [hijo || n] });
			return;
		}
		const antes = this.altura();
		const [izq, der] = sube === 'izq' ? [hijo, n] : [n, hijo];
		this.senalarRamas([izq.izq, nieto.izq, nieto.der, der.der]);
		this.paso('doble.ver', datos, { activo: [n, hijo, nieto] });

		this.rotar(hijo, sube === 'izq');
		this.contar('enlaces', 3);
		this.nivelar();
		this.pasoConRama('doble.primero', datos, hijo[baja], { activo: [nieto, hijo] }, { respuesta: 1 });

		this.rotar(n, baja === 'izq');
		this.contar('enlaces', 3);
		this.nivelar();
		this.pasoConRama('doble.segundo', datos, n[sube], { activo: [nieto, n] });
		this.paso(`doble.${this.comoQueda(antes)}`, { ...datos, izq, der, antes, ahora: this.altura() }, { encontrado: [nieto] });
		this.ramas = [];
	}

	/** Un giro contado en un solo paso. medio: la rama que ha cambiado de padre, si la había. */
	pasoConRama(clave, datos, medio, marcas, extra) {
		const rama = this.ramas.find(r => r.raiz === medio);
		this.paso(rama ? `${clave}.rama` : clave, { ...datos, rama: rama && rama.letra }, marcas, extra);
	}

	subir({ nodo }) {
		const n = this.elegido(nodo);
		if (!n) {
			return;
		}
		if (n === this.raiz) {
			this.paso('subir.yaEsta', { nodo: n }, { encontrado: [n] });
			return;
		}
		const antes = this.altura();
		while (n.padre) {
			const { padre } = n;
			const porIzq = padre.izq === n;
			this.rotar(padre, !porIzq);
			this.contar('enlaces', 3);
			this.nivelar();
			this.paso(porIzq ? 'subir.derecha' : 'subir.izquierda', { nodo: n, padre }, { activo: [n], visitado: [padre] }, { respuesta: porIzq ? 1 : 0 });
		}
		this.paso(`subir.${this.comoQueda(antes)}`, { nodo: n, antes, ahora: this.altura() }, { encontrado: [n] });
	}

	// ---- Piezas ---------------------------------------------------------------

	/** El nodo que se ha tocado, o null contando por qué no se puede. */
	elegido(id) {
		const n = this.orden.find(x => x.id === id) || null;
		if (!n) {
			this.paso(this.raiz ? 'noEsta' : 'vacio');
		}
		return n;
	}

	/** Pone letra a las ramas que se van a mover. Una vacía se salta su letra. */
	senalarRamas(raices) {
		this.ramas = raices.map((raiz, i) => ({ letra: 'ABCD'[i], raiz })).filter(r => r.raiz);
	}

	/** Cada nodo, en la fila que le toca según lo lejos que esté de la raíz. */
	nivelar(n = this.raiz, nivel = 0) {
		if (n) {
			n.nivel = nivel;
			this.nivelar(n.izq, nivel + 1);
			this.nivelar(n.der, nivel + 1);
		}
	}

	comoQueda(antes) {
		const ahora = this.altura();
		return ahora < antes ? 'masBajo' : ahora > antes ? 'masAlto' : 'igual';
	}
}
