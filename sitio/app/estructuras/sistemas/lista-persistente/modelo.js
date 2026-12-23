import { Modelo } from '../../../nucleo/modelo.js';

/** Topes del dibujo, para que quepan todas las versiones a la vez. */
export const MAXIMO_LARGO = 8;
export const MAXIMO_VERSIONES = 6;
/** La versión v0 no tiene color (0). Las demás se reparten los otros. */
const COLORES = [1, 2, 3, 4];
/** Copias que se cuentan una a una; las demás, si son varias, van en un solo paso. */
const COPIAS_SUELTAS = 2;

/**
 * Varias versiones de una lista que comparten nodos. Un nodo no cambia nunca
 * después de crearse, ni su valor ni su enlace: por eso las listas nuevas se
 * construyen de atrás hacia delante, cada nodo ya enlazado con el siguiente.
 *
 * - memoria: todos los nodos que existen, del más antiguo al más nuevo.
 * - versiones: { id, v, primero, leia, color }. En «leia» queda apuntado lo que se
 *   leía el día en que se creó, para poder comprobar que nunca cambia.
 * - elegida: el nombre de la versión de la que parten las operaciones. Solo se
 *   queda sin ninguna mientras se olvida esa misma versión.
 * - obra: el primer nodo de la versión que se está construyendo.
 * - color: el que llevan los nodos de la próxima versión.
 */
export class ListaPersistente extends Modelo {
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

	/** Los nodos por los que pasa una versión, en orden. */
	nodosDe(version) {
		return this.seguir(version.primero);
	}

	seguir(primero) {
		const nodos = [];
		for (let n = primero; n; n = n.sig) {
			nodos.push(n);
		}
		return nodos;
	}

	leer(version) {
		return this.nodosDe(version).map(n => n.v);
	}

	/** Los nodos a los que ya no se llega desde ninguna versión. */
	basura() {
		const vivos = new Set([...this.versiones.flatMap(version => this.nodosDe(version)), ...this.seguir(this.obra)]);
		return this.memoria.filter(n => !vivos.has(n));
	}

	// ---- Crear nodos y versiones --------------------------------------------------

	/** El enlace se pone al crear el nodo, y ya no se vuelve a tocar. */
	crearNodo(v, sig, original = null) {
		const nodo = { id: this.id(), v, sig, color: this.color };
		if (original) {
			nodo.desde = original.id;
		}
		this.memoria.push(nodo);
		this.obra = nodo;
		this.contar('nuevos');
		return nodo;
	}

	/** Añade una versión que empieza en ese nodo y parte de ella en adelante. */
	nacer(primero) {
		const nombre = `v${this.creadas++}`;
		const version = { id: nombre, v: nombre, primero, leia: this.seguir(primero).map(n => n.v), color: this.color };
		this.versiones.push(version);
		this.elegida = nombre;
		this.obra = null;
		this.color = this.colorLibre();
		return version;
	}

	/** Un color que no esté a la vista o, al menos, que no lo lleve ningún nodo. */
	colorLibre() {
		const libre = usados => COLORES.find(color => !usados.some(cosa => cosa.color === color));
		return libre([...this.memoria, ...this.versiones]) ?? libre(this.memoria) ?? (this.color % COLORES.length) + 1;
	}

	/** El final de casi todas las operaciones: la versión nueva ya se puede leer. */
	publicar(primero) {
		const antes = this.actual;
		const nuevos = this.cuenta.nuevos || 0;
		const version = this.nacer(primero);
		const compartidos = version.leia.length - nuevos;
		this.contar('compartidos', compartidos);
		this.paso(compartidos > 0 ? 'nace.comparte' : 'nace.sola', { version, antes, primero, nuevos, compartidos }, { nuevo: [version] });
	}

	/** Avisa si no cabe otra versión, o si la lista nueva sería demasiado larga. */
	noCabe(largo) {
		if (this.versiones.length >= MAXIMO_VERSIONES) {
			this.paso('lleno.versiones', { maximo: MAXIMO_VERSIONES });
			return true;
		}
		if (largo > MAXIMO_LARGO) {
			this.paso('lleno.largo', { maximo: MAXIMO_LARGO });
			return true;
		}
		return false;
	}

	// ---- Por delante: no se copia nada ---------------------------------------------

	anadir({ valor }) {
		const { actual: version } = this;
		const { primero } = version;
		const largo = version.leia.length;
		if (this.noCabe(largo + 1)) {
			return;
		}
		const nuevo = this.crearNodo(valor, primero);
		this.paso(primero ? 'anadir.nodo' : 'anadir.unico', { valor: nuevo, primero, version, largo }, { nuevo: [nuevo, `${nuevo.id}.sig`] },
			primero ? this.preguntarCuantos(1, largo, largo + 1) : {});
		this.publicar(nuevo);
	}

	quitar() {
		const { actual: version } = this;
		const { primero } = version;
		if (!primero) {
			this.paso('vacia', { version });
			return;
		}
		if (this.noCabe(0)) {
			return;
		}
		const segundo = primero.sig;
		this.paso(segundo ? 'quitar.mira' : 'quitar.miraUnico', { version, primero, segundo }, { activo: [segundo || primero] });
		const nueva = this.nacer(segundo);
		this.contar('compartidos', nueva.leia.length);
		this.paso(segundo ? 'quitar.nace' : 'quitar.naceVacia', { version, nueva, primero, segundo }, { nuevo: [nueva], activo: [primero] }, { respuesta: 1 });
	}

	// ---- Más adentro: se copia lo que va delante -------------------------------------

	cambiar({ posicion, valor }) {
		const { actual: version } = this;
		const nodos = this.nodosDe(version);
		if (nodos.length === 0) {
			this.paso('vacia', { version });
			return;
		}
		if (this.noCabe(nodos.length)) {
			return;
		}
		const i = Math.min(posicion, nodos.length - 1);
		const viejo = nodos[i];
		const delante = nodos.slice(0, i);
		this.contar('visitas', i + 1);
		this.paso(i === 0 ? 'cambiar.primero' : 'cambiar.llega', { version, viejo, i, delante }, { visitado: delante, activo: [viejo] });

		const nuevo = this.crearNodo(valor, viejo.sig, viejo);
		this.paso(viejo.sig ? 'cambiar.nodo' : 'cambiar.nodoFinal', { valor: nuevo, viejo, sig: viejo.sig, version, largo: nodos.length },
			{ nuevo: [nuevo, `${nuevo.id}.sig`] }, this.preguntarCuantos(i + 1, 1, nodos.length));
		this.copiarDelante(delante, nuevo);
		this.publicar(this.obra);
	}

	anadirFinal({ valor }) {
		const { actual: version } = this;
		const nodos = this.nodosDe(version);
		if (nodos.length === 0) {
			this.anadir({ valor });
			return;
		}
		if (this.noCabe(nodos.length + 1)) {
			return;
		}
		this.contar('visitas', nodos.length);
		this.paso('final.llega', { version, ultimo: nodos.at(-1), valor }, { activo: [nodos.at(-1)] });
		const nuevo = this.crearNodo(valor, null);
		this.paso('final.nodo', { valor: nuevo, version, largo: nodos.length }, { nuevo: [nuevo] }, this.preguntarCuantos(nodos.length + 1, 1, 2));
		this.copiarDelante(nodos, nuevo);
		this.publicar(this.obra);
	}

	/** Pone la versión elegida delante de otra. */
	unir({ version: id }) {
		const [a, b] = [this.actual, this.version(id)];
		if (!b) {
			this.paso('noExiste', { version: id });
			return;
		}
		if (this.noCabe(a.leia.length + b.leia.length)) {
			return;
		}
		if (!a.primero || !b.primero) {
			this.unirConVacia(a, b);
			return;
		}
		const nodos = this.nodosDe(a);
		this.contar('visitas', nodos.length);
		this.paso(a === b ? 'unir.consigo' : 'unir.junta', { a, b, ultimo: nodos.at(-1), primero: b.primero }, { activo: [nodos.at(-1), b.primero] }, a === b ? {} : { respuesta: 0 });
		this.copiarDelante(nodos, b.primero);
		this.publicar(this.obra);
	}

	unirConVacia(a, b) {
		const [vacia, otra] = a.primero ? [b, a] : [a, b];
		const nueva = this.nacer(otra.primero);
		this.contar('compartidos', nueva.leia.length);
		this.paso(otra.primero ? 'unir.vacia' : 'unir.vacias', { nueva, vacia, otra }, { nuevo: [nueva] });
	}

	/**
	 * Copia unos nodos seguidos para que, detrás del último, venga «resto». Se
	 * empieza por el último: así cada copia nace ya con su enlace puesto.
	 */
	copiarDelante(nodos, resto) {
		const pendientes = [...nodos];
		let sig = resto;
		let hechas = 0;
		while (pendientes.length > 0 && !(hechas >= COPIAS_SUELTAS && pendientes.length > 1)) {
			const original = pendientes.pop();
			const copia = this.crearNodo(original.v, sig, original);
			hechas++;
			this.paso(original.sig ? 'copiar.uno' : 'copiar.ultimo', { original, copia, sig, viejo: original.sig }, { nuevo: [copia, `${copia.id}.sig`], activo: [original] },
				hechas === 1 && original.sig ? { respuesta: 1 } : {});
			sig = copia;
		}
		if (pendientes.length > 0) {
			const copias = [...pendientes].reverse().map(original => (sig = this.crearNodo(original.v, sig, original)));
			this.paso('copiar.resto', { originales: pendientes }, { nuevo: copias, activo: pendientes });
		}
	}

	/** «¿Cuántos nodos?», con los números que alguien podría creer. No pregunta si coinciden. */
	preguntarCuantos(correcta, ...otras) {
		const opciones = [...new Set([correcta, ...otras])].sort((a, b) => a - b);
		return opciones.length > 1 ? { respuesta: { correcta: opciones.indexOf(correcta), opciones: opciones.map(String) } } : {};
	}

	// ---- Ir de una versión a otra ----------------------------------------------------

	elegir({ version: id }) {
		const version = this.version(id);
		if (!version) {
			this.paso('noExiste', { version: id });
			return;
		}
		this.elegida = id;
		const suyos = this.nodosDe(version);
		const ajenos = this.memoria.filter(n => !suyos.includes(n));
		this.contar('visitas', suyos.length);
		this.paso(suyos.length ? 'elegir' : 'elegir.vacia', { version, valores: version.leia }, { activo: [version], descartado: ajenos.flatMap(n => [n, `${n.id}.sig`]) });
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
		const eraLaElegida = this.elegida === id;
		this.versiones = this.versiones.filter(otra => otra !== version);
		if (eraLaElegida) {
			this.elegida = null;
		}
		this.recoger(version);
		if (eraLaElegida) {
			this.elegida = this.versiones.at(-1).id;
			this.paso('olvidar.elige', { version: version.v, otra: this.actual, versiones: this.versiones.length }, { activo: [this.actual] });
		}
	}

	/** Lo que solo usaba esa versión se queda sin nadie que lo señale y se libera. */
	recoger(olvidada) {
		const sobran = this.basura();
		const basura = this.nodosDe(olvidada).filter(n => sobran.includes(n));
		const datos = {
			version: { texto: olvidada.v, id: olvidada.id }, basura: basura.map(n => n.v), n: basura.length,
			quedan: this.memoria.length - basura.length, versiones: this.versiones.length
		};
		const sinSobras = olvidada.primero ? 'olvidar.nada' : 'olvidar.vacia';
		this.paso(basura.length ? 'olvidar.suelta' : sinSobras, datos, { borrar: basura.flatMap(n => [n, `${n.id}.sig`]) },
			this.preguntarCuantos(basura.length, 0, olvidada.leia.length));
		if (basura.length > 0) {
			this.memoria = this.memoria.filter(n => !basura.includes(n));
			this.color = this.colorLibre();
			this.paso(this.memoria.length ? 'olvidar.libera' : 'olvidar.liberaTodo', datos);
		}
	}

	/** Deja una sola versión, v0, con esos valores. */
	empezar({ valores }) {
		this.borrarTodo();
		let primero = null;
		for (const v of valores.slice(0, MAXIMO_LARGO).reverse()) {
			primero = this.crearNodo(v, primero);
		}
		const version = this.nacer(primero);
		this.paso(version.leia.length === 1 ? 'empezar.uno' : 'empezar', { version, valores: version.leia }, { activo: [version] });
	}

	describir() {
		const lecturas = this.versiones.map(version => `${version.id}: ${version.leia.length ? this.leer(version).join(', ') : 'vacía'}`);
		const partida = this.elegida ? ` Partimos de ${this.elegida}.` : '';
		return `Versiones: ${this.versiones.length}. ${lecturas.join('. ')}.${partida} Nodos en memoria: ${this.memoria.length}.`;
	}
}
