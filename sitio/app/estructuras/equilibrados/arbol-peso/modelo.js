import { ArbolBusqueda } from '../../_comun/arbol.js';
import { mostrar } from '../../../nucleo/textos.js';

/** Una rama no puede pesar más de TRIPLE veces lo que pesa su hermana. */
const TRIPLE = 3;
/** Si la rama de dentro pesa DOBLE veces la de fuera, un giro no basta. */
const DOBLE = 2;

const NOMBRE = { izq: 'izquierda', der: 'derecha' };
const CONTRARIO = { izq: 'der', der: 'izq' };

export const tamanoDe = n => (n ? n.tam : 0);

/** El peso es el tamaño más uno. Así una rama vacía pesa 1, y no 0. */
export const pesoDe = n => tamanoDe(n) + 1;

/** El lado que pesa demasiado, o null si n está equilibrado. */
export function ladoPesado(n) {
	const [izq, der] = [pesoDe(n.izq), pesoDe(n.der)];
	return izq > TRIPLE * der ? 'izq' : der > TRIPLE * izq ? 'der' : null;
}

/**
 * Árbol equilibrado por peso, con los parámetros enteros 3 y 2. Hirai y Yamamoto
 * («Balancing weight-balanced trees», 2011) demostraron que son los únicos
 * enteros con los que insertar y eliminar dejan siempre el árbol equilibrado.
 *
 * Cada nodo guarda su tamaño: cuántos nodos hay en su rama, contándolo a él.
 */
export class ArbolPeso extends ArbolBusqueda {
	crear() {
		super.crear();
		// Los dos pesos que se están comparando: { nodo, lado, veces, dentro }.
		this.balanza = null;
	}

	// ---- Insertar -------------------------------------------------------------

	insertar({ valor }) {
		const nuevo = this.colgar(valor, { tam: 1 });
		if (!nuevo) {
			return;
		}
		const { padre } = nuevo;
		if (!padre) {
			this.paso('insertar.raiz', { valor: nuevo }, { nuevo: [nuevo] });
			return;
		}
		this.paso('insertar.hoja', { valor: nuevo, padre }, { nuevo: [nuevo], frontera: this.haciaLaRaiz(padre) });
		this.revisar(padre);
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

	/**
	 * Copia en n un vecino de la rama con más nodos y devuelve el nodo que sobra. Al
	 * salir de la rama que más pesa, n nunca se desequilibra por esto.
	 */
	relevar(n) {
		const lado = n.izq.tam > n.der.tam ? 'izq' : 'der';
		const empate = n.izq.tam === n.der.tam;
		const otro = CONTRARIO[lado];
		let relevo = n[lado];
		this.contar('visitas');
		this.paso(`eliminar.dosHijos.${empate ? 'empate' : lado}`, { nodo: n, izq: n.izq.tam, der: n.der.tam }, { borrar: [n], activo: [relevo] }, empate ? {} : { respuesta: lado === 'izq' ? 0 : 1 });
		while (relevo[otro]) {
			relevo = relevo[otro];
			this.contar('visitas');
		}
		const viejo = n.v;
		n.v = relevo.v;
		this.paso(`eliminar.copia.${lado}`, { valor: relevo, viejo }, { nuevo: [n], borrar: [relevo] });
		return relevo;
	}

	/** Quita un nodo que tiene, como mucho, un hijo. */
	quitar(n, relevado) {
		const { padre } = n;
		const hijo = n.izq || n.der;
		this.enganchar(padre, this.ladoDe(n), hijo);
		this.tamano--;
		// Si su valor ya está copiado más arriba, hay que decir cuál de los dos se va.
		const quien = relevado ? `el ${mostrar(n.v)} de abajo` : n.v;
		if (!padre) {
			this.paso(hijo ? 'eliminar.raizUnHijo' : 'eliminar.vacio', { quien, hijo }, { encontrado: [hijo] });
			return;
		}
		this.paso(hijo ? 'eliminar.unHijo' : 'eliminar.hoja', { quien, hijo }, { activo: [hijo], frontera: this.haciaLaRaiz(padre) });
		this.revisar(padre);
	}

	// ---- Revisar --------------------------------------------------------------

	/**
	 * Sube desde n hasta la raíz: todos tienen un nodo más o un nodo menos, así que
	 * hay que contarlos y mirar su balanza uno por uno. No se puede parar antes.
	 */
	revisar(n) {
		while (n) {
			this.recontar(n);
			const lado = ladoPesado(n);
			this.pesar(n, lado);
			// Con menos de tres nodos no hay forma de que un lado pese demasiado.
			const extra = n.tam < 3 ? {} : { respuesta: lado === null ? 0 : lado === 'izq' ? 1 : 2 };
			const datos = { nodo: n, tam: n.tam, izq: pesoDe(n.izq), der: pesoDe(n.der) };
			if (lado) {
				this.paso(`revisar.rompe.${lado}`, datos, this.marcas(n, { error: [n] }), extra);
				n = this.arreglar(n, lado);
			}
			else {
				this.paso(n.padre ? 'revisar.sigue' : 'revisar.raiz', datos, this.marcas(n, { [n.padre ? 'activo' : 'encontrado']: [n] }), extra);
			}
			n = n.padre;
		}
		this.balanza = null;
	}

	recontar(n) {
		n.tam = tamanoDe(n.izq) + tamanoDe(n.der) + 1;
		this.contar('recuentos');
	}

	/** Pone en la balanza las dos ramas de n. lado: el que se compara con el tope. */
	pesar(n, lado, { veces = TRIPLE, dentro = null } = {}) {
		const masPesado = pesoDe(n.izq) > pesoDe(n.der) ? 'izq' : 'der';
		this.balanza = { nodo: n.id, v: n.v, izq: pesoDe(n.izq), der: pesoDe(n.der), lado: lado ?? masPesado, veces, dentro };
	}

	// ---- Arreglar -------------------------------------------------------------

	/** Aligera el lado pesado de n con uno o dos giros. Devuelve el que queda arriba. */
	arreglar(n, lado) {
		const hijo = n[lado];
		const dentro = CONTRARIO[lado];
		const nieto = hijo[dentro];
		const [pesoDentro, pesoFuera] = [pesoDe(nieto), pesoDe(hijo[lado])];
		const unGiro = pesoDentro < DOBLE * pesoFuera;

		this.pesar(hijo, dentro, { veces: DOBLE, dentro });
		this.paso(unGiro ? 'caso.uno' : 'caso.dos', { nodo: n, hijo, nieto, lado: NOMBRE[lado], dentro: pesoDentro, fuera: pesoFuera },
			this.marcas(n, { error: [n], activo: [hijo], comparando: unGiro ? [] : [nieto] }), { respuesta: unGiro ? 0 : 1 });
		this.balanza = null;

		if (!unGiro) {
			this.girar(hijo, lado === 'izq', 'giro.primero', n);
		}
		const arriba = this.girar(n, lado === 'der', unGiro ? 'giro.unico' : 'giro.segundo');
		this.contarGirados(arriba, unGiro ? [n] : [arriba.izq, arriba.der]);
		return arriba;
	}

	/** Gira sobre n y lo cuenta. roto: el nodo que sigue sin arreglar, si lo hay. */
	girar(n, haciaIzquierda, clave, roto = null) {
		const sube = this.rotar(n, haciaIzquierda);
		// La rama que estaba entre los dos: es la única que cambia de padre.
		const campo = haciaIzquierda ? 'der' : 'izq';
		const medio = n[campo];
		n.tam = null;
		sube.tam = null;
		this.paso(medio ? `${clave}.medio` : clave, { sube, baja: n, medio, lado: NOMBRE[CONTRARIO[campo]] },
			this.marcas(roto || sube, { error: [roto], activo: [sube, medio && `${n.id}.${campo}`] }));
		return sube;
	}

	/** Recuenta los que han girado, de abajo arriba, y vuelve a poner la balanza. */
	contarGirados(arriba, abajo) {
		[...abajo, arriba].forEach(n => this.recontar(n));
		this.pesar(arriba);
		this.paso(arriba.padre ? 'arreglado.sigue' : 'arreglado.raiz', {
			nodo: arriba, tam: arriba.tam, izq: pesoDe(arriba.izq), der: pesoDe(arriba.der), padre: arriba.padre
		}, this.marcas(arriba, { [arriba.padre ? 'activo' : 'encontrado']: [arriba] }));
	}

	// ---- El que ocupa un puesto -------------------------------------------------

	/** Busca por posición en el orden, sin comparar valores: bastan los tamaños. */
	porPuesto({ puesto }) {
		if (puesto > this.tamano) {
			this.paso(this.raiz ? 'puesto.fuera' : 'vacio', { puesto, nodos: this.tamano });
			return;
		}
		const pedido = puesto;
		let n = this.raiz;
		for (;;) {
			const suyo = tamanoDe(n.izq) + 1;
			const datos = { nodo: n, puesto, suyo, izq: suyo - 1, quedan: puesto - suyo, pedido };
			this.contar('visitas');
			if (puesto === suyo) {
				this.paso('puesto.es', datos, { encontrado: [n] }, { respuesta: 1 });
				return;
			}
			const lado = puesto < suyo ? 'izq' : 'der';
			this.paso(`puesto.${lado}`, datos, { activo: [n], comparando: [n.izq] }, { respuesta: lado === 'izq' ? 0 : 2 });
			puesto = lado === 'izq' ? puesto : puesto - suyo;
			n = n[lado];
		}
	}

	// ---- Piezas ---------------------------------------------------------------

	/** Señala también los nodos de encima de n, que faltan por revisar. */
	marcas(n, propias) {
		return { ...propias, frontera: this.haciaLaRaiz(n.padre) };
	}

	/** n, su padre, el padre de este... hasta la raíz. */
	haciaLaRaiz(n) {
		return n ? [n, ...this.haciaLaRaiz(n.padre)] : [];
	}

	/** El tamaño de una hoja es siempre 1 y no hace falta decirlo. */
	detalle(n) {
		if (n.tam === null) {
			return 'con el tamaño por contar';
		}
		return n.tam > 1 ? `con tamaño ${n.tam}` : '';
	}
}
