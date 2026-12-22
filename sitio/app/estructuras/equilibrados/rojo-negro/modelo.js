import { Modelo } from '../../../nucleo/modelo.js';

const MAXIMO = 31;

/**
 * Árbol rojo-negro clásico, con enlace al padre.
 *
 * negro vale 0 en un nodo rojo, 1 en uno negro y 2 en uno doble negro. Cuando el
 * doble negro cae en un hueco se representa con una hoja { hoja: true }.
 */
export class RojoNegro extends Modelo {
	crear() {
		this.raiz = null;
		this.tamano = 0;
	}

	nodo(v) {
		return { id: this.id(), v, negro: 0, izq: null, der: null, padre: null };
	}

	// ---- Insertar -------------------------------------------------------------

	insertar({ valor }) {
		if (this.tamano >= MAXIMO) {
			this.paso('lleno', { maximo: MAXIMO });
			return;
		}
		if (!this.raiz) {
			this.raiz = this.nodo(valor);
			this.raiz.negro = 1;
			this.tamano = 1;
			this.paso('insertar.raizVacia', { valor: this.raiz }, { nuevo: [this.raiz] });
			return;
		}
		let padre = null;
		let n = this.raiz;
		while (n) {
			padre = n;
			this.contar('comparaciones');
			const izquierda = valor < n.v;
			this.paso(izquierda ? 'bajar.izq' : 'bajar.der', { valor, actual: n }, { comparando: [n] }, { respuesta: izquierda ? 0 : 1 });
			n = izquierda ? n.izq : n.der;
		}
		const nuevo = this.nodo(valor);
		nuevo.padre = padre;
		padre[valor < padre.v ? 'izq' : 'der'] = nuevo;
		this.tamano++;
		this.paso('insertar.rojo', { valor: nuevo, padre }, { nuevo: [nuevo] });
		this.arreglarRojo(nuevo);
		this.paso('insertar.fin', { valor: nuevo }, { encontrado: [nuevo] });
	}

	/** Deshace dos rojos seguidos, si los hay. */
	arreglarRojo(n) {
		for (;;) {
			const { padre } = n;
			if (!padre) {
				if (n.negro === 0) {
					this.pintar(n, 1);
					this.paso('insertar.raizRoja', { nodo: n }, { activo: [n] });
				}
				return;
			}
			if (padre.negro > 0) {
				this.paso('insertar.padreNegro', { nodo: n, padre }, { activo: [padre] });
				return;
			}
			// El padre es rojo, luego no es la raíz y el abuelo existe y es negro.
			const abuelo = padre.padre;
			const porIzq = abuelo.izq === padre;
			const tio = porIzq ? abuelo.der : abuelo.izq;
			if (tio && tio.negro === 0) {
				this.paso('ins1.ver', { nodo: n, padre, tio }, { comparando: [n, padre], activo: [tio] }, { respuesta: 0 });
				this.pintar(padre, 1);
				this.pintar(tio, 1);
				this.pintar(abuelo, 0);
				this.paso('ins1.pinta', { padre, tio, abuelo }, { activo: [padre, tio, abuelo] });
				n = abuelo;
				continue;
			}
			const triangulo = porIzq ? padre.der === n : padre.izq === n;
			if (triangulo) {
				this.paso('ins2.ver', { nodo: n, padre, abuelo }, { comparando: [n, padre], activo: [abuelo] }, { respuesta: 1 });
				this.rotar(padre, porIzq);
				this.paso('ins2.gira', { nodo: n, padre, lado: porIzq ? 'izquierda' : 'derecha' }, { activo: [n, padre] });
				n = padre;
			}
			const medio = n.padre;
			this.paso('ins3.ver', { nodo: n, padre: medio, abuelo }, { comparando: [n, medio], activo: [abuelo] }, triangulo ? {} : { respuesta: 2 });
			this.pintar(medio, 1);
			this.pintar(abuelo, 0);
			this.paso('ins3.pinta', { padre: medio, abuelo }, { activo: [medio, abuelo] });
			this.rotar(abuelo, !porIzq);
			this.paso('ins3.gira', { padre: medio, abuelo, lado: porIzq ? 'derecha' : 'izquierda' }, { activo: [medio] });
			return;
		}
	}

	// ---- Eliminar -------------------------------------------------------------

	eliminar({ valor }) {
		let n = this.localizar(valor);
		if (!n) {
			return;
		}
		this.paso('eliminar.elegido', { nodo: n, color: n.negro ? 'negro' : 'rojo' }, { borrar: [n] });
		if (n.izq && n.der) {
			let p = n.izq;
			this.paso('eliminar.dosHijos', { nodo: n, izq: p }, { borrar: [n], activo: [p] });
			while (p.der) {
				p = p.der;
				this.contar('visitas');
				this.paso('eliminar.predecesor', { nodo: p }, { borrar: [n], activo: [p] });
			}
			n.v = p.v;
			this.paso('eliminar.copia', { nodo: p }, { nuevo: [n], borrar: [p] });
			n = p;
		}
		this.quitar(n);
		this.paso(this.raiz ? 'eliminar.fin' : 'eliminar.vacio', { valor });
	}

	/** Quita un nodo que tiene, como mucho, un hijo. */
	quitar(n) {
		const hijo = n.izq || n.der;
		const { padre } = n;
		const lado = padre && padre.izq === n ? 'izq' : 'der';
		this.tamano--;
		if (hijo) {
			this.enganchar(padre, lado, hijo);
			this.pintar(hijo, 1);
			this.paso('eliminar.unHijo', { nodo: { texto: n.v }, hijo }, { activo: [hijo] });
			return;
		}
		if (!padre) {
			this.raiz = null;
			return;
		}
		if (n.negro === 0) {
			padre[lado] = null;
			this.paso('eliminar.hojaRoja', { nodo: { texto: n.v } }, { activo: [padre] });
			return;
		}
		const hoja = { id: this.id('h'), hoja: true, negro: 2, padre };
		padre[lado] = hoja;
		this.paso('eliminar.hojaNegra', { nodo: { texto: n.v } }, { activo: [hoja] });
		this.arreglarDoble(hoja);
	}

	/** Resuelve el doble negro de d, subiéndolo si hace falta. */
	arreglarDoble(d) {
		const { padre } = d;
		if (!padre) {
			d.negro = 1;
			this.contar('colores');
			this.paso('del0.raiz', { nodo: d }, { activo: [d] });
			return;
		}
		const porIzq = padre.izq === d;
		const s = porIzq ? padre.der : padre.izq;
		const lejano = porIzq ? s.der : s.izq;
		const cercano = porIzq ? s.izq : s.der;
		const esRojo = n => Boolean(n && n.negro === 0);

		if (s.negro === 0) {
			this.paso('del1.ver', { hermano: s }, { comparando: [s], activo: [d] }, { respuesta: 0 });
			this.pintar(s, 1);
			this.pintar(padre, 0);
			this.rotar(padre, porIzq);
			this.paso('del1.gira', { hermano: s, padre }, { activo: [s, padre] });
			this.arreglarDoble(d);
			return;
		}
		if (!esRojo(lejano) && !esRojo(cercano)) {
			this.paso('del2.ver', { hermano: s }, { comparando: [s], activo: [d] }, { respuesta: 1 });
			this.pintar(s, 0);
			this.saldar(d);
			if (padre.negro === 0) {
				this.pintar(padre, 1);
				this.paso('del2.padreRojo', { hermano: s, padre }, { activo: [padre, s] });
				return;
			}
			padre.negro = 2;
			this.contar('colores');
			this.paso('del2.sube', { hermano: s, padre }, { activo: [padre] });
			this.arreglarDoble(padre);
			return;
		}
		let hermano = s;
		let rojo = lejano;
		if (!esRojo(lejano)) {
			this.paso('del3.ver', { hermano: s, cercano }, { comparando: [cercano, s], activo: [d] }, { respuesta: 2 });
			this.pintar(cercano, 1);
			this.pintar(s, 0);
			this.rotar(s, !porIzq);
			this.paso('del3.gira', { hermano: s, cercano }, { activo: [cercano, s] });
			hermano = cercano;
			rojo = s;
		}
		this.paso('del4.ver', { hermano, lejano: rojo }, { comparando: [hermano, rojo], activo: [d] }, rojo === lejano ? { respuesta: 3 } : {});
		this.pintar(hermano, padre.negro);
		this.pintar(padre, 1);
		this.pintar(rojo, 1);
		this.rotar(padre, porIzq);
		this.saldar(d);
		this.paso('del4.gira', { hermano, padre }, { activo: [hermano, padre] });
	}

	/** El nodo deja de deber un negro; si era un hueco, vuelve a ser un hueco. */
	saldar(d) {
		if (d.hoja) {
			d.padre[d.padre.izq === d ? 'izq' : 'der'] = null;
		}
		else {
			d.negro = 1;
		}
	}

	// ---- Buscar y recorrer ----------------------------------------------------

	buscar({ valor }) {
		const n = this.localizar(valor);
		if (n) {
			this.paso('buscar.si', { nodo: n, veces: this.cuenta.comparaciones }, { encontrado: [n] });
		}
	}

	localizar(valor) {
		if (!this.raiz) {
			this.paso('vacio');
			return null;
		}
		let n = this.raiz;
		while (n) {
			this.contar('comparaciones');
			if (n.v === valor) {
				return n;
			}
			const izquierda = valor < n.v;
			this.paso(izquierda ? 'bajar.izq' : 'bajar.der', { valor, actual: n }, { comparando: [n] }, { respuesta: izquierda ? 0 : 1 });
			n = izquierda ? n.izq : n.der;
		}
		this.paso('buscar.no', { valor });
		return null;
	}

	recorrer() {
		if (!this.raiz) {
			this.paso('vacio');
			return;
		}
		this.salida = [];
		const vistos = [];
		const visitar = n => {
			if (!n) {
				return;
			}
			visitar(n.izq);
			this.salida.push({ id: `s${n.id}`, v: n.v, desde: n.id });
			this.contar('visitas');
			this.paso('recorrer.visita', { nodo: n }, { visitado: vistos, activo: [n] });
			vistos.push(n);
			visitar(n.der);
		};
		visitar(this.raiz);
		this.paso('recorrer.fin', {}, { visitado: vistos });
		this.salida = null;
	}

	vaciar() {
		this.crear();
		this.paso('vaciar');
	}

	// ---- Piezas comunes -------------------------------------------------------

	pintar(n, negro) {
		if (n.negro !== negro) {
			n.negro = negro;
			this.contar('colores');
		}
	}

	/** Rota sobre n: hacia la izquierda sube su hijo derecho, y al revés. */
	rotar(n, haciaIzquierda) {
		const [sube, baja] = haciaIzquierda ? ['der', 'izq'] : ['izq', 'der'];
		const hijo = n[sube];
		const { padre } = n;
		const lado = padre && padre.izq === n ? 'izq' : 'der';
		n[sube] = hijo[baja];
		if (n[sube]) {
			n[sube].padre = n;
		}
		hijo[baja] = n;
		n.padre = hijo;
		this.enganchar(padre, lado, hijo);
		this.contar('rotaciones');
	}

	enganchar(padre, lado, hijo) {
		hijo.padre = padre;
		if (padre) {
			padre[lado] = hijo;
		}
		else {
			this.raiz = hijo;
		}
	}

	valores() {
		const salida = [];
		(function bajar(n) {
			if (n && !n.hoja) {
				bajar(n.izq);
				salida.push(n.v);
				bajar(n.der);
			}
		})(this.raiz);
		return salida;
	}

	describir() {
		if (!this.raiz) {
			return 'Árbol vacío.';
		}
		const decir = n => {
			const color = ['rojo', 'negro', 'doble negro'][n.negro];
			const hijos = [n.izq, n.der].filter(h => h && !h.hoja).map(decir);
			return `${n.v} ${color}${hijos.length ? ` (${hijos.join('; ')})` : ''}`;
		};
		return `Raíz ${decir(this.raiz)}.`;
	}
}
