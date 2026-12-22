import { HashEncadenado } from './modelo.js';

/** Claves con las que una cadena pasa a ser árbol, y con las que un árbol vuelve a ser cadena. */
export const LIMITE = 5;
export const VUELTA = 3;
/** Claves que admite el dibujo en un solo árbol. */
const MAXIMO = 10;

const NOMBRE = { izq: 'izquierda', der: 'derecha' };
const OTRO = { izq: 'der', der: 'izq' };

export const altura = n => (n ? 1 + Math.max(altura(n.izq), altura(n.der)) : 0);
export const enOrden = n => (n ? [...enOrden(n.izq), n, ...enOrden(n.der)] : []);

/**
 * Las cubetas empiezan siendo cadenas y, si alguna crece demasiado, se convierte
 * en un árbol de búsqueda que se mantiene equilibrado.
 */
export class HashConArboles extends HashEncadenado {
	nodo(dato) {
		return { ...super.nodo(dato), izq: null, der: null };
	}

	// ---- Insertar -------------------------------------------------------------

	/** Como en cualquier cadena, pero además puede volver 'convertida' o 'girada'. */
	anadirEn(i) {
		if (this.cubetas[i].raiz) {
			return this.colgar(i);
		}
		const como = super.anadirEn(i);
		if (this.cadena(i).length < LIMITE) {
			return como;
		}
		this.convertirEnArbol(i);
		return 'convertida';
	}

	textoNuevo(a) {
		return a ? 'arbol.alFinal' : 'insertar.vacia';
	}

	colgar(i) {
		const { dato: clave } = this.calculo;
		const { camino, actual, lado } = this.bajar(i);
		if (actual) {
			this.paso('insertar.repetida', { clave: actual }, { encontrado: [actual] });
			return 'repetida';
		}
		if (this.nodosDe(i).length >= MAXIMO) {
			this.paso('cubeta.llena', { maximo: MAXIMO, clave });
			return 'llena';
		}
		const nuevo = this.nodo(clave);
		const padre = camino.at(-1);
		padre[lado] = nuevo;
		this.contar('enlaces');
		this.tamano++;
		this.paso('arbol.cuelga', { clave: nuevo, padre, lado: NOMBRE[lado] }, { nuevo: [nuevo] });
		return this.equilibrar(i, camino) ? 'girada' : 'nueva';
	}

	// ---- Bajar por el árbol ---------------------------------------------------

	/** Baja comparando. Devuelve el camino, el nodo con la clave (o nulo) y el último lado. */
	bajar(i) {
		const { dato: clave } = this.calculo;
		const camino = [];
		const descartado = [];
		let actual = this.cubetas[i].raiz;
		let lado = null;
		this.paso('arbol.mirar', { i }, { activo: [actual] });
		while (actual) {
			this.contar('comparaciones');
			if (actual.v === clave.v) {
				return { camino, actual, lado };
			}
			lado = clave.v < actual.v ? 'izq' : 'der';
			descartado.push(...enOrden(actual[OTRO[lado]]));
			this.paso(`arbol.${NOMBRE[lado]}`, { clave, actual }, { comparando: [actual], descartado }, { respuesta: lado === 'izq' ? 0 : 1 });
			camino.push(actual);
			actual = actual[lado];
		}
		return { camino, actual, lado };
	}

	localizar(i) {
		if (!this.cubetas[i].raiz) {
			return super.localizar(i);
		}
		const { dato: clave } = this.calculo;
		const { camino, actual, lado } = this.bajar(i);
		if (!actual) {
			this.paso('arbol.no', { clave, padre: camino.at(-1), lado: NOMBRE[lado], veces: this.cuenta.comparaciones, total: this.nodosDe(i).length }, { activo: [camino.at(-1)] });
			return {};
		}
		return { camino, actual };
	}

	// ---- Eliminar -------------------------------------------------------------

	eliminar({ clave }) {
		const i = this.indiceDe(clave);
		if (!this.cubetas[i].raiz) {
			super.eliminar({ clave });
			return;
		}
		this.calcular(clave);
		const { camino, actual } = this.localizar(i);
		if (actual) {
			this.paso('arbol.encontrada', { nodo: actual }, { borrar: [actual] });
			this.quitar(i, camino, actual);
		}
		this.terminar();
	}

	quitar(i, camino, nodo) {
		const revisar = nodo.izq && nodo.der ? this.quitarConDosHijos(i, camino, nodo) : this.quitarSencillo(i, camino, nodo);
		if (this.nodosDe(i).length <= VUELTA) {
			this.volverACadena(i);
		}
		else {
			this.equilibrar(i, revisar);
		}
	}

	quitarSencillo(i, camino, nodo) {
		const hijo = nodo.izq || nodo.der;
		const padre = camino.at(-1);
		this.sustituir(i, padre, nodo, hijo);
		this.tamano--;
		const quien = { texto: nodo.v };
		if (hijo) {
			this.paso('arbol.quitaUnHijo', { nodo: quien, hijo }, { activo: [hijo] });
		}
		else {
			this.paso('arbol.quitaHoja', { nodo: quien, padre }, { activo: [padre] });
		}
		return camino;
	}

	/** La siguiente en orden deja su sitio, que es fácil de cerrar, y ocupa el de la borrada. */
	quitarConDosHijos(i, camino, nodo) {
		const bajada = [nodo.der];
		while (bajada.at(-1).izq) {
			bajada.push(bajada.at(-1).izq);
		}
		const sucesora = bajada.pop();
		this.paso('arbol.sucesora', { nodo, sucesora }, { borrar: [nodo], activo: [sucesora] }, { respuesta: this.sustitutas(i, nodo, sucesora) });
		const huerfana = bajada.length > 0 ? sucesora.der : null;
		if (bajada.length > 0) {
			bajada.at(-1).izq = huerfana;
			sucesora.der = nodo.der;
			this.contar('enlaces', 2);
		}
		sucesora.izq = nodo.izq;
		this.contar('enlaces');
		this.sustituir(i, camino.at(-1), nodo, sucesora);
		this.tamano--;
		this.paso(huerfana ? 'arbol.quitaDosHijos.medio' : 'arbol.quitaDosHijos', { nodo: { texto: nodo.v }, sucesora, huerfana }, { activo: [sucesora] });
		return [...camino, sucesora, ...bajada];
	}

	/** Opciones para la pregunta. La anterior en orden no se ofrece, porque también serviría. */
	sustitutas(i, nodo, sucesora) {
		const orden = this.nodosDe(i);
		const lejos = n => Math.abs(orden.indexOf(n) - orden.indexOf(nodo)) > 1;
		const elegidas = [...new Set([sucesora, ...[nodo.der, nodo.izq, ...orden].filter(lejos)])].slice(0, 3).sort((a, b) => a.v - b.v);
		return { correcta: elegidas.indexOf(sucesora), opciones: elegidas.map(n => String(n.v)) };
	}

	/** Quien señalaba al viejo (su padre o la cubeta) pasa a señalar al nuevo. */
	sustituir(i, padre, viejo, nuevo) {
		if (!padre) {
			this.cubetas[i].raiz = nuevo;
		}
		else {
			padre[padre.izq === viejo ? 'izq' : 'der'] = nuevo;
		}
		this.contar('enlaces');
	}

	// ---- Mantenerlo bajo ------------------------------------------------------

	/** Sube por el camino y endereza los nodos con un lado dos niveles más hondo. Devuelve si ha girado. */
	equilibrar(i, camino) {
		let gira = false;
		for (let k = camino.length - 1; k >= 0; k--) {
			const n = camino[k];
			const diferencia = altura(n.izq) - altura(n.der);
			if (Math.abs(diferencia) < 2) {
				continue;
			}
			gira = true;
			const largo = diferencia > 0 ? 'izq' : 'der';
			this.paso('arbol.torcido', { nodo: n, lado: NOMBRE[largo] }, { error: [n] });
			const hijo = n[largo];
			const [recta, torcida] = [altura(hijo[largo]), altura(hijo[OTRO[largo]])];
			const conCodo = torcida > recta;
			if (conCodo) {
				this.girar('arbol.giroPrevio', i, n, hijo, OTRO[largo], { respuesta: 1 });
			}
			this.girar(conCodo ? 'arbol.giroFinal' : 'arbol.giro', i, camino[k - 1], n, largo, recta > torcida ? { respuesta: 0 } : {});
		}
		return gira;
	}

	/** Sube el hijo de ese lado y n pasa a colgar de él. Si el hijo ya tenía algo ahí (medio), se lo queda n. */
	girar(texto, i, padre, n, lado, extra) {
		const sube = n[lado];
		const medio = sube[OTRO[lado]];
		n[lado] = medio;
		sube[OTRO[lado]] = n;
		this.sustituir(i, padre, n, sube);
		this.contar('rotaciones');
		this.contar('enlaces', 2);
		this.paso(medio ? `${texto}.medio` : texto, { sube, baja: n, medio }, { activo: [sube] }, extra);
	}

	// ---- De cadena a árbol y al revés -------------------------------------------

	convertirEnArbol(i) {
		const nodos = this.cadena(i);
		this.paso('arbol.limite', { i, limite: LIMITE }, { activo: [`t[${i}]`] });
		nodos.sort((a, b) => a.v - b.v).forEach(n => this.soltar(n));
		this.cubetas[i] = { cabeza: null, raiz: levantar(nodos) };
		this.contar('enlaces', nodos.length);
		this.paso('arbol.convertir', { raiz: this.cubetas[i].raiz }, { activo: [this.cubetas[i].raiz] });
	}

	volverACadena(i) {
		const nodos = this.nodosDe(i);
		nodos.forEach(n => this.soltar(n));
		nodos.forEach((n, k) => { n.sig = nodos[k + 1] || null; });
		this.cubetas[i] = { cabeza: nodos[0], raiz: null };
		this.contar('enlaces', nodos.length);
		this.paso('arbol.volver', { cuantas: nodos.length }, { activo: [`t[${i}]`] });
	}

	/** Deja un nodo sin enlaces. Va a dibujarse con otra forma: es otra pieza, que nace donde estaba. */
	soltar(n) {
		n.sig = n.izq = n.der = null;
		n.desde = n.id;
		n.id = this.id();
	}

	// ---- Consultas ------------------------------------------------------------

	nodosDe(i) {
		const { raiz } = this.cubetas[i];
		return raiz ? enOrden(raiz) : super.nodosDe(i);
	}

	peor() {
		return Math.max(super.peor(), ...this.cubetas.map(c => altura(c.raiz)));
	}

	describirCubeta(i) {
		const { raiz } = this.cubetas[i];
		return raiz ? `árbol con raíz ${raiz.v} y claves ${enOrden(raiz).map(n => n.v).join(', ')}` : super.describirCubeta(i);
	}
}

/** Árbol lo más bajo posible con nodos ya ordenados: la del medio arriba, y así en cada mitad. */
function levantar(nodos) {
	if (nodos.length === 0) {
		return null;
	}
	const medio = nodos.length >> 1;
	const raiz = nodos[medio];
	raiz.izq = levantar(nodos.slice(0, medio));
	raiz.der = levantar(nodos.slice(medio + 1));
	return raiz;
}
