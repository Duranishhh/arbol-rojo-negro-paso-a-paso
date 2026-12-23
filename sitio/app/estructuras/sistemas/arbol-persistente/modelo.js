import { Modelo } from '../../../nucleo/modelo.js';

/** Topes del dibujo, para que quepan todas las versiones a la vez. */
export const MAXIMO_VERSIONES = 5;
export const MAXIMO_VALORES = 10;
export const MAXIMO_NIVELES = 6;
/** Copias que se cuentan una a una; las demás, si son varias, van en un solo paso. */
const COPIAS_SUELTAS = 3;
/** La versión v0 va en blanco (0). Las demás se reparten los otros y, si v0 ya no está, también el blanco. */
const COLORES = [1, 2, 3, 4, 0];

const OTRO = { izq: 'der', der: 'izq' };
const LADO = { izq: 'izquierda', der: 'derecha' };

/**
 * Varias versiones de un árbol binario de búsqueda que comparten nodos. Un nodo
 * no cambia nunca después de crearse, ni su valor ni sus enlaces: por eso los
 * árboles nuevos se construyen de abajo arriba, cada nodo ya con sus hijos.
 *
 * - memoria: todos los nodos que existen, del más antiguo al más nuevo.
 * - versiones: { id, v, raiz, leia, color }. En «leia» queda apuntado lo que se
 *   leía el día en que se creó, para poder comprobar que nunca cambia.
 * - elegida: el nombre de la versión de la que parten las operaciones.
 * - obra: { nodo, nivel }, lo más alto que hay de la versión que se construye.
 * - color: el que llevan los nodos de la próxima versión.
 */
export class ArbolPersistente extends Modelo {
	crear() {
		this.borrarTodo();
		this.nacer(null);
	}

	borrarTodo() {
		this.memoria = [];
		this.versiones = [];
		this.creadas = 0;
		this.obra = null;
		this.elegida = null;
		this.color = 0;
	}

	// ---- Consultas --------------------------------------------------------------

	get actual() {
		return this.version(this.elegida);
	}

	version(id) {
		return this.versiones.find(version => version.id === id);
	}

	/** Los nodos que cuelgan de uno, de menor a mayor. */
	enOrden(n) {
		return n ? [...this.enOrden(n.izq), n, ...this.enOrden(n.der)] : [];
	}

	nodosDe(version) {
		return this.enOrden(version.raiz);
	}

	leer(version) {
		return this.nodosDe(version).map(n => n.v);
	}

	/** Los nodos a los que ya no se llega desde ninguna versión. */
	basura() {
		const vivos = new Set([...this.versiones.flatMap(version => this.nodosDe(version)), ...this.enOrden(this.obra?.nodo)]);
		return this.memoria.filter(n => !vivos.has(n));
	}

	/** Lo que no es de la versión elegida: mientras se lee, se ve apagado. */
	ajenos() {
		const suyos = new Set(this.nodosDe(this.actual));
		return this.memoria.filter(n => !suyos.has(n)).flatMap(n => [n, `${n.id}.izq`, `${n.id}.der`]);
	}

	// ---- Crear nodos y versiones --------------------------------------------------

	/** Los enlaces se ponen al crear el nodo, y ya no se vuelven a tocar. */
	crearNodo(v, { izq = null, der = null }, nivel, original = null) {
		const nodo = { id: this.id(), v, izq, der, color: this.color };
		if (original) {
			nodo.desde = original.id;
		}
		this.memoria.push(nodo);
		this.obra = { nodo, nivel };
		this.contar('nuevos');
		return nodo;
	}

	nacer(raiz) {
		const nombre = `v${this.creadas++}`;
		const version = { id: nombre, v: nombre, raiz, leia: this.enOrden(raiz).map(n => n.v), color: this.color };
		this.versiones.push(version);
		this.elegida = nombre;
		this.obra = null;
		this.color = this.colorLibre();
		return version;
	}

	/** Un color que no esté a la vista o, al menos, que no lo lleve ningún nodo. */
	colorLibre() {
		const libre = usados => COLORES.find(color => !usados.some(cosa => cosa.color === color));
		return libre([...this.memoria, ...this.versiones]) ?? libre(this.memoria) ?? (this.color + 1) % COLORES.length;
	}

	/** El final de toda operación que cambia algo: la versión nueva ya se puede leer. */
	publicar(raiz) {
		const antes = this.actual;
		const nuevos = this.cuenta.nuevos || 0;
		const version = this.nacer(raiz);
		const compartidos = version.leia.length - nuevos;
		this.contar('compartidos', compartidos);
		const caso = !raiz ? 'vacia' : nuevos === 0 ? 'sinCrear' : compartidos > 0 ? 'comparte' : 'sola';
		this.paso(`nace.${caso}`, { version, antes, raiz, nuevos, compartidos }, { nuevo: [version] });
	}

	noCabe() {
		if (this.versiones.length >= MAXIMO_VERSIONES) {
			this.paso('lleno.versiones', { maximo: MAXIMO_VERSIONES });
			return true;
		}
		return false;
	}

	// ---- Bajar comparando -----------------------------------------------------------

	/**
	 * Baja por la versión elegida. Devuelve el camino, con el lado por el que se
	 * siguió en cada nodo, y el nodo que tiene ese valor, si está.
	 */
	bajar(valor) {
		const camino = [];
		const ajenos = this.ajenos();
		let n = this.actual.raiz;
		while (n) {
			this.contar('comparaciones');
			if (valor === n.v) {
				return { camino, igual: n };
			}
			const lado = valor < n.v ? 'izq' : 'der';
			this.paso(`bajar.${lado}`, { valor, actual: n }, { descartado: ajenos, visitado: camino.map(paso => paso.nodo), comparando: [n] }, { respuesta: lado === 'izq' ? 0 : 1 });
			camino.push({ nodo: n, lado });
			n = n[lado];
		}
		return { camino, igual: null };
	}

	buscar({ valor }) {
		const { actual: version } = this;
		if (!version.raiz) {
			this.paso('vacia', { version });
			return;
		}
		const { camino, igual } = this.bajar(valor);
		const marcas = { descartado: this.ajenos(), visitado: camino.map(paso => paso.nodo) };
		if (igual) {
			this.paso('buscar.si', { valor, nodo: igual, version, veces: this.cuenta.comparaciones }, { ...marcas, encontrado: [igual] }, { respuesta: 2 });
			return;
		}
		const { nodo: padre, lado } = camino.at(-1);
		const otras = this.versiones.filter(otra => otra.leia.includes(valor));
		const caso = otras.length ? 'soloEnOtras' : this.versiones.length > 1 ? 'enNinguna' : 'no';
		this.paso(`buscar.${caso}`, { valor, version, padre, lado: LADO[lado], otras: otras.map(otra => otra.v) }, marcas);
	}

	// ---- Insertar ---------------------------------------------------------------------

	insertar({ valor }) {
		const { actual: version } = this;
		if (this.noCabe()) {
			return;
		}
		if (!version.raiz) {
			const unico = this.crearNodo(valor, {}, 0);
			this.paso('insertar.raiz', { valor: unico, version }, { nuevo: [unico] });
			this.publicar(unico);
			return;
		}
		const { camino, igual } = this.bajar(valor);
		if (igual) {
			this.paso('insertar.repetido', { valor, nodo: igual, version }, { descartado: this.ajenos(), encontrado: [igual] }, { respuesta: 2 });
			return;
		}
		if (camino.length >= MAXIMO_NIVELES || version.leia.length >= MAXIMO_VALORES) {
			this.paso('lleno.arbol', { niveles: MAXIMO_NIVELES, valores: MAXIMO_VALORES });
			return;
		}
		const { nodo: padre, lado } = camino.at(-1);
		const nuevo = this.crearNodo(valor, {}, camino.length);
		const total = version.leia.length;
		this.paso('insertar.hoja', { valor: nuevo, padre, lado: LADO[lado], version, total }, { nuevo: [nuevo], visitado: camino.map(paso => paso.nodo) },
			this.preguntarCuantos(camino.length + 1, 1, total + 1));
		this.publicar(this.copiarCamino(camino, nuevo, 'colgar'));
	}

	// ---- Copiar el camino ----------------------------------------------------------------

	/**
	 * Copia los nodos de un camino, del último al primero, para que al final cuelgue
	 * «hijo». Cada copia señala a lo nuevo por el lado del camino y a lo de siempre
	 * por el otro. Devuelve la copia de más arriba.
	 *
	 * primero: por qué se copia el de abajo ('colgar', 'quitar' o 'saltar').
	 * nivel: a qué altura del árbol empieza el camino.
	 */
	copiarCamino(camino, hijo, primero, nivel = 0) {
		const pendientes = [...camino];
		let debajo = hijo;
		let hechas = 0;
		while (pendientes.length > 0 && !(hechas >= COPIAS_SUELTAS && pendientes.length > 1)) {
			const { nodo: original, lado } = pendientes.pop();
			const copia = this.copiar(original, lado, debajo, nivel + pendientes.length);
			this.contarCopia(hechas === 0 ? primero : 'subir', { original, copia, lado, hijo: debajo });
			debajo = copia;
			hechas++;
		}
		if (pendientes.length > 0) {
			const originales = pendientes.map(paso => paso.nodo);
			const copias = [];
			while (pendientes.length > 0) {
				const { nodo: original, lado } = pendientes.pop();
				debajo = this.copiar(original, lado, debajo, nivel + pendientes.length);
				copias.push(debajo);
			}
			this.paso('subir.resto', { originales: [...originales].reverse() }, { nuevo: copias });
		}
		return debajo;
	}

	copiar(original, lado, hijo, nivel) {
		return this.crearNodo(original.v, { [lado]: hijo, [OTRO[lado]]: original[OTRO[lado]] }, nivel, original);
	}

	contarCopia(motivo, { original, copia, lado, hijo }) {
		const otro = copia[OTRO[lado]];
		const datos = { original, copia, hijo, otro, version: this.actual, viejo: original[lado], lado: LADO[lado], otroLado: LADO[OTRO[lado]] };
		const marcas = { nuevo: [copia, `${copia.id}.${lado}`], activo: otro ? [otro, `${copia.id}.${OTRO[lado]}`] : [] };
		const respuesta = { colgar: 1, subir: otro ? 0 : undefined }[motivo];
		this.paso(`${motivo}.${otro ? 'comparte' : 'sola'}`, datos, marcas, respuesta === undefined ? {} : { respuesta });
	}

	/** «¿Cuántos nodos?», con los números que alguien podría creer. No pregunta si coinciden. */
	preguntarCuantos(correcta, ...otras) {
		const opciones = [...new Set([correcta, ...otras])].sort((a, b) => a - b);
		return opciones.length > 1 ? { respuesta: { correcta: opciones.indexOf(correcta), opciones: opciones.map(String) } } : {};
	}

	// ---- Eliminar ------------------------------------------------------------------------

	eliminar({ valor }) {
		const { actual: version } = this;
		if (!version.raiz) {
			this.paso('vacia', { version });
			return;
		}
		if (this.noCabe()) {
			return;
		}
		const { camino, igual: nodo } = this.bajar(valor);
		if (!nodo) {
			const { nodo: padre, lado } = camino.at(-1);
			this.paso('eliminar.no', { valor, version, padre, lado: LADO[lado] }, { descartado: this.ajenos(), visitado: camino.map(paso => paso.nodo) });
			return;
		}
		const recorrido = camino.map(paso => paso.nodo);
		if (nodo.izq && nodo.der) {
			this.publicar(this.relevar(nodo, camino));
			return;
		}
		const hijo = nodo.izq || nodo.der;
		this.paso(hijo ? 'unHijo.ver' : 'hoja.ver', { nodo, hijo, version }, { visitado: recorrido, activo: [nodo] });
		this.publicar(this.copiarCamino(camino, hijo, hijo ? 'saltar' : 'quitar'));
	}

	/** Dos hijos: en su sitio va un nodo nuevo con el mayor de los menores. */
	relevar(nodo, camino) {
		const interior = [];
		let relevo = nodo.izq;
		this.contar('visitas');
		while (relevo.der) {
			interior.push({ nodo: relevo, lado: 'der' });
			relevo = relevo.der;
			this.contar('visitas');
		}
		this.paso('dosHijos.ver', { nodo, relevo, version: this.actual }, { visitado: camino.map(paso => paso.nodo), activo: [nodo], frontera: [relevo] });

		// Primero lo de abajo: la rama izquierda sin el relevo.
		const nivel = camino.length;
		const izq = this.copiarCamino(interior, relevo.izq, relevo.izq ? 'saltar' : 'quitar', nivel + 1);
		const nuevo = this.crearNodo(relevo.v, { izq, der: nodo.der }, nivel, relevo);
		const caso = interior.length > 0 ? 'copia' : izq ? 'comparte' : 'sola';
		this.paso(`relevo.${caso}`, { relevo: nuevo, nodo, izq, der: nodo.der }, { nuevo: [nuevo], activo: [nodo.der, `${nuevo.id}.der`, ...(caso === 'comparte' ? [izq, `${nuevo.id}.izq`] : [])] });
		return this.copiarCamino(camino, nuevo, 'subir');
	}

	// ---- Ir de una versión a otra ------------------------------------------------------------

	elegir({ version: id }) {
		const version = this.version(id);
		if (!version) {
			this.paso('noExiste', { version: id });
			return;
		}
		this.elegida = id;
		this.paso(version.raiz ? 'elegir' : 'elegir.vacia', { version, raiz: version.raiz, valores: version.leia }, { activo: [version], descartado: this.ajenos() });
	}

	olvidar({ version: id }) {
		const version = this.version(id);
		if (!version) {
			this.paso('noExiste', { version: id });
			return;
		}
		if (this.versiones.length === 1) {
			this.paso('olvidar.unica', { version });
			return;
		}
		const demas = this.versiones.filter(otra => otra !== version);
		if (this.elegida === id) {
			this.elegida = demas.at(-1).id;
			this.paso('olvidar.elige', { version, otra: this.actual }, { activo: [this.actual] });
		}
		this.versiones = demas;
		this.recoger(version);
	}

	/** Lo que solo usaba esa versión se queda sin nadie que lo señale y se libera. */
	recoger(olvidada) {
		const basura = this.basura();
		const datos = { version: { texto: olvidada.v, id: olvidada.id }, basura: basura.map(n => n.v).sort((a, b) => a - b), sobran: basura.length, quedan: this.versiones.length };
		const caso = !olvidada.raiz ? 'vacia' : basura.length ? 'suelta' : 'nada';
		this.paso(`olvidar.${caso}`, datos, { borrar: basura.flatMap(n => [n, `${n.id}.izq`, `${n.id}.der`]) },
			this.preguntarCuantos(basura.length, 0, olvidada.leia.length));
		if (basura.length > 0) {
			this.memoria = this.memoria.filter(n => !basura.includes(n));
			this.paso(this.memoria.length ? 'olvidar.libera' : 'olvidar.liberaTodo', datos);
		}
		this.color = this.colorLibre();
	}

	/** Deja una sola versión, v0, con esos valores insertados en ese orden. */
	empezar({ valores }) {
		this.borrarTodo();
		const distintos = [...new Set(valores)];
		const version = this.nacer(this.construir(distintos.slice(0, MAXIMO_VALORES), 0));
		const caben = version.leia.length === distintos.length;
		this.paso(caben ? 'empezar' : 'empezar.recorta', { version, niveles: MAXIMO_NIVELES, valores: MAXIMO_VALORES }, { activo: [version] });
	}

	/** El primero es la raíz; los demás se reparten a sus lados, sin perder el orden. */
	construir(valores, nivel) {
		if (valores.length === 0 || nivel >= MAXIMO_NIVELES) {
			return null;
		}
		const [v, ...resto] = valores;
		const izq = this.construir(resto.filter(otro => otro < v), nivel + 1);
		const der = this.construir(resto.filter(otro => otro > v), nivel + 1);
		return this.crearNodo(v, { izq, der }, nivel);
	}

	describir() {
		const lecturas = this.versiones.map(version => `${version.id}: ${version.raiz ? `${this.leer(version).join(', ')}, con raíz ${version.raiz.v}` : 'vacía'}`);
		return `Versiones: ${this.versiones.length}. ${lecturas.join('. ')}. Partimos de ${this.elegida}. Nodos en memoria: ${this.memoria.length}.`;
	}
}
