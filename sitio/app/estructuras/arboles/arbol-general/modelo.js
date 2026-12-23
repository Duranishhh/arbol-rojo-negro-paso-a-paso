import { Modelo } from '../../../nucleo/modelo.js';
import { EJEMPLOS } from './ejemplos.js';

export const MAX_NODOS = 14;
export const MAX_NIVELES = 6;

/** «fotos» y «FOTOS» son el mismo nombre: se guardan como «Fotos». */
export const comoNombre = escrito => escrito[0].toUpperCase() + escrito.slice(1).toLowerCase();

/**
 * Lo que comparten las dos maneras de guardar el árbol. Cada una dice cómo es un
 * nodo y qué enlaces cambian; todo lo demás se apoya en hijosDe().
 *
 * El nombre de cada nodo es también su identidad, así que no se puede repetir.
 */
class ArbolGeneral extends Modelo {
	crear({ ejemplo = 'carpetas' } = {}) {
		this.raiz = this.plantar(EJEMPLOS[ejemplo].arbol);
		this.limpiar();
	}

	/** Borra lo que dejó escrito la operación anterior. */
	limpiar() {
		// Una rama que está en memoria pero fuera del árbol: { nodo, padre, puesto }.
		this.suelto = null;
		this.orden = null;
		this.salida = [];
		// El número que se ve junto a cada nodo: su altura o su grado.
		this.medidas = {};
	}

	plantar(rama) {
		if (rama === null) {
			return null;
		}
		const [nombre, ...ramas] = [rama].flat();
		const n = this.nodo(nombre);
		this.ponerHijos(n, ramas.map(r => this.plantar(r)));
		return n;
	}

	/** Prepara una operación. Devuelve false si no hay árbol. */
	empezar() {
		this.limpiar();
		if (!this.raiz) {
			this.paso('vacio');
		}
		return Boolean(this.raiz);
	}

	// ---- Añadir y quitar --------------------------------------------------------

	agregar({ nombre: escrito, padre: idPadre, lugar }) {
		this.limpiar();
		const nombre = comoNombre(escrito);
		const repetido = this.buscar(nombre);
		if (repetido) {
			this.paso('agregar.repetido', { nodo: repetido }, { activo: [repetido] });
			return;
		}
		if (this.nodos().length >= MAX_NODOS) {
			this.paso('agregar.lleno', { maximo: MAX_NODOS });
			return;
		}
		if (!this.raiz) {
			this.raiz = this.nodo(nombre);
			this.paso('agregar.raiz', { nodo: this.raiz }, { nuevo: [this.raiz] });
			return;
		}
		const padre = this.buscar(idPadre);
		if (!padre) {
			this.paso('noEsta', { nombre: idPadre });
			return;
		}
		if (this.nivelDe(padre) >= MAX_NIVELES) {
			this.paso('agregar.hondo', { padre, maximo: MAX_NIVELES }, { activo: [padre] });
			return;
		}
		const nodo = this.nodo(nombre);
		this.suelto = { nodo, padre: padre.id, puesto: lugar === 'primero' ? 0 : this.hijosDe(padre).length };
		this.paso(`${this.tipo}.agregar.nuevo`, { nodo, padre }, { nuevo: [nodo] });
		this.colgar(padre, nodo, lugar);
	}

	quitar({ nodo: id }) {
		if (!this.empezar()) {
			return;
		}
		const nodo = this.buscar(id);
		if (!nodo) {
			this.paso('noEsta', { nombre: id });
			return;
		}
		const rama = this.nodos(nodo);
		if (nodo === this.raiz) {
			this.paso(rama.length > 1 ? 'quitar.raiz' : 'quitar.raizSola', { nodo }, { borrar: rama });
			this.raiz = null;
			this.contar('enlaces');
			this.paso('quitar.todo');
			return;
		}
		this.paso(rama.length > 1 ? 'quitar.rama' : 'quitar.hoja', { nodo, resto: rama.slice(1) }, { borrar: rama });
		this.descolgar(this.padreDe(nodo), nodo, { borrar: rama });
		this.liberar(nodo);
	}

	/** La memoria se devuelve de abajo arriba, para no perder el camino a los hijos. */
	liberar(nodo) {
		const orden = this.enPostorden(nodo).map(n => n.v);
		this.suelto = null;
		this.paso(orden.length > 1 ? 'quitar.libera' : 'quitar.liberaHoja', { nodo: { texto: nodo.v }, orden, quedan: this.nodos().length });
	}

	// ---- Recorrer -----------------------------------------------------------------

	recorrer({ orden }) {
		if (!this.empezar()) {
			return;
		}
		this.orden = orden;
		({ preorden: () => this.preorden(), postorden: () => this.postorden(), niveles: () => this.porNiveles() })[orden]();
	}

	visitar(n) {
		this.salida.push({ id: `s-${n.id}`, v: n.v, de: n.id, nivel: this.nivelDe(n), desde: `/${n.id}` });
		this.contar('visitas');
	}

	/** Lo que se ve en cada visita: quién ha salido ya y por qué enlace se ha llegado. */
	marcasDeVisita(n, enlace) {
		return { visitado: this.salida.map(s => s.de), activo: [n, enlace] };
	}

	preorden() {
		this.visitar(this.raiz);
		this.paso('pre.raiz', { nodo: this.raiz }, this.marcasDeVisita(this.raiz));
		this.preordenDeHijos(this.raiz);
		this.paso(`${this.tipo}.pre.fin`, {}, { visitado: this.nodos() });
	}

	preordenDeHijos(padre) {
		const hijos = this.hijosDe(padre);
		hijos.forEach((nodo, i) => {
			const rama = hijos[i - 1];
			const anterior = this.salida.at(-1).de;
			// Se llega bajando, desde una hoja o al terminar una rama entera.
			const caso = i === 0 ? 'baja' : anterior === rama.id ? 'hermano' : 'vuelve';
			const pregunta = caso === 'hermano' ? {} : this.preguntarQuien(nodo, [hijos[i + 1], ...this.siguientesDe(padre), hijos.at(-1)]);
			this.visitar(nodo);
			this.paso(`${this.tipo}.pre.${caso}`, { nodo, padre, rama, anterior }, this.marcasDeVisita(nodo, this.enlaceHacia(padre, i)), pregunta);
			this.preordenDeHijos(nodo);
		});
	}

	postorden() {
		const orden = this.enPostorden();
		if (orden.length > 1) {
			const pregunta = this.preguntarQuien(orden[0], [this.raiz, this.hijosDe(this.raiz)[0], this.hijosDe(this.raiz).at(-1)]);
			this.paso('post.inicio', { nodo: orden[0], anterior: this.raiz }, { activo: [orden[0]] }, pregunta);
		}
		orden.forEach((nodo, i) => {
			const hijos = this.hijosDe(nodo);
			const pregunta = i > 0 && hijos.length > 0 ? this.preguntarQuien(nodo, [this.raiz, orden[i + 1], orden[i + 2]]) : {};
			this.visitar(nodo);
			this.paso(hijos.length ? 'post.nodo' : 'post.hoja', { nodo, hijos, anterior: orden[i - 1] }, this.marcasDeVisita(nodo), pregunta);
		});
		this.paso(`${this.tipo}.post.fin`, { raiz: this.raiz }, { visitado: orden });
	}

	/** Un paso por nivel: cada uno son los hijos del anterior. */
	porNiveles() {
		if (this.girado) {
			// Girado, cada fila del dibujo mezcla nodos de niveles distintos.
			this.girado = false;
			this.paso('niv.endereza');
		}
		let nivel = [this.raiz];
		for (let k = 1; nivel.length > 0; k++) {
			const vistos = this.salida.map(s => s.de);
			nivel.forEach(n => this.visitar(n));
			const caso = k === 1 ? 'raiz' : nivel.length === 1 ? 'uno' : 'nivel';
			this.paso(`niv.${caso}`, { nodo: nivel[0], k, nodos: nivel }, { visitado: vistos, activo: nivel });
			nivel = nivel.flatMap(n => this.hijosDe(n));
		}
		this.paso('niv.fin', { niveles: this.altura() }, { visitado: this.nodos() });
	}

	/** Pregunta quién sale ahora, con dos o tres nodos que aún no han salido. */
	preguntarQuien(correcto, otros) {
		const yaSalio = new Set(this.salida.map(s => s.de));
		const nombres = [correcto, ...otros].filter(n => n && !yaSalio.has(n.id)).map(n => n.v);
		const opciones = [...new Set(nombres)].slice(0, 3).sort((a, b) => a.localeCompare(b, 'es'));
		return opciones.length > 1 ? { respuesta: { correcta: opciones.indexOf(correcto.v), opciones } } : {};
	}

	// ---- Medir --------------------------------------------------------------------

	medirAltura() {
		if (!this.empezar()) {
			return;
		}
		const orden = this.enPostorden();
		const hojas = orden.filter(n => this.hijosDe(n).length === 0);
		hojas.forEach(n => { this.medidas[n.id] = 1; });
		this.contar('visitas', hojas.length);
		if (orden.length === 1) {
			this.paso('altura.sola', { raiz: this.raiz }, { solucion: [this.raiz] });
			return;
		}
		this.paso(this.girado ? 'altura.hojas.girado' : 'altura.hojas', {}, { activo: hojas });
		orden.filter(n => !hojas.includes(n)).forEach(n => this.medirNodo(n));
		const camino = this.caminoMasLargo();
		const binaria = this.alturaBinaria();
		const caso = this.tipo === 'hijos' ? 'hijos.altura.fin' : binaria > camino.length ? 'hermano.altura.fin' : 'hermano.altura.igual';
		this.paso(caso, { altura: camino.length, raiz: this.raiz, fondo: camino.at(-1), binaria }, { solucion: camino });
	}

	medirNodo(nodo) {
		const hijos = this.hijosDe(nodo);
		const alturas = hijos.map(h => this.medidas[h.id]);
		const mayor = Math.max(...alturas);
		const altura = mayor + 1;
		this.medidas[nodo.id] = altura;
		this.contar('visitas');
		if (hijos.length === 1) {
			this.paso('altura.uno', { nodo, hijo: hijos[0], mayor, altura }, { activo: [nodo] });
			return;
		}
		// Los fallos típicos: olvidarse de contar el nodo y sumar todas las ramas.
		const suma = alturas.reduce((a, b) => a + b, 1);
		this.paso('altura.nodo', { nodo, alturas, altura }, { activo: [nodo] }, { respuesta: { correcta: 1, opciones: [mayor, altura, suma].map(String) } });
	}

	/** De la raíz al fondo, bajando siempre por el hijo más alto. */
	caminoMasLargo() {
		const camino = [this.raiz];
		for (;;) {
			const hijos = this.hijosDe(camino.at(-1));
			if (hijos.length === 0) {
				return camino;
			}
			camino.push(hijos.reduce((a, b) => (this.altura(b) > this.altura(a) ? b : a)));
		}
	}

	verGrado({ nodo: id }) {
		if (!this.empezar()) {
			return;
		}
		const nodo = this.buscar(id);
		if (!nodo) {
			this.paso('noEsta', { nombre: id });
			return;
		}
		if (this.hijosDe(nodo).length === 0) {
			this.contar('visitas');
			this.medidas[nodo.id] = 0;
			this.paso('grado.hoja', { nodo }, { activo: [nodo] });
		}
		else {
			this.contarHijos(nodo);
		}
		const todos = this.nodos();
		todos.forEach(n => { this.medidas[n.id] = this.hijosDe(n).length; });
		// El del árbol obliga a pasar por todos.
		this.contar('visitas', todos.length);
		const grado = Math.max(...Object.values(this.medidas));
		this.paso('grado.arbol', { grado }, { solucion: todos.filter(n => this.medidas[n.id] === grado) });
	}

	// ---- Consultas ------------------------------------------------------------------

	/** La rama de n, con cada padre delante de sus hijos. */
	nodos(n = this.raiz) {
		return n ? [n, ...this.hijosDe(n).flatMap(h => this.nodos(h))] : [];
	}

	enPostorden(n = this.raiz) {
		return [...this.hijosDe(n).flatMap(h => this.enPostorden(h)), n];
	}

	buscar(id) {
		return this.nodos().find(n => n.id === id) || null;
	}

	/** Los enlaces solo bajan: para saber quién es el padre hay que buscarlo. */
	padreDe(n) {
		return this.nodos().find(p => this.hijosDe(p).includes(n)) || null;
	}

	/** Los hermanos que van detrás de n. */
	siguientesDe(n) {
		const padre = this.padreDe(n);
		const hermanos = padre ? this.hijosDe(padre) : [n];
		return hermanos.slice(hermanos.indexOf(n) + 1);
	}

	/** La raíz está en el nivel 1. */
	nivelDe(n) {
		const padre = this.padreDe(n);
		return padre ? 1 + this.nivelDe(padre) : 1;
	}

	altura(n = this.raiz) {
		return n ? 1 + Math.max(0, ...this.hijosDe(n).map(h => this.altura(h))) : 0;
	}

	/** Los niveles que tendría si cada hermano colgase del anterior. */
	alturaBinaria(n = this.raiz, siguientes = []) {
		const [hijo, ...resto] = n ? this.hijosDe(n) : [];
		const [hermano, ...detras] = siguientes;
		return n ? 1 + Math.max(hijo ? this.alturaBinaria(hijo, resto) : 0, hermano ? this.alturaBinaria(hermano, detras) : 0) : 0;
	}

	/** Los del árbol y los de la rama suelta, si la hay. */
	enMemoria() {
		return [...new Set([...this.nodos(), ...(this.suelto ? this.nodos(this.suelto.nodo) : [])])];
	}

	describir() {
		if (!this.raiz) {
			return 'Árbol vacío.';
		}
		const decir = n => {
			const hijos = this.hijosDe(n).map(decir);
			return n.v + (hijos.length ? ` (${hijos.join('; ')})` : '');
		};
		return `Raíz ${decir(this.raiz)}.${this.salida.length ? ` Han salido: ${this.salida.map(s => s.v).join(', ')}.` : ''}`;
	}
}

// ---- Lista de hijos ---------------------------------------------------------------

/** Cada nodo guarda una lista con un enlace por hijo, en orden. */
export class ConListaDeHijos extends ArbolGeneral {
	get tipo() { return 'hijos'; }

	nodo(nombre) {
		return { id: nombre, v: nombre, hijos: [] };
	}

	hijosDe(n) {
		return [...n.hijos];
	}

	enlacesDe(n) {
		return this.hijosDe(n);
	}

	ponerHijos(n, hijos) {
		n.hijos = hijos;
	}

	enlaceHacia(padre, i) {
		return `${padre.id}.${padre.hijos[i].id}`;
	}

	colgar(padre, nodo, lugar) {
		const habia = padre.hijos.length;
		this.suelto = null;
		if (lugar === 'primero' && habia > 0) {
			padre.hijos.unshift(nodo);
			this.contar('movimientos', habia);
		}
		else {
			padre.hijos.push(nodo);
		}
		this.contar('enlaces');
		const caso = habia === 0 ? 'unico' : lugar === 'primero' ? 'primero' : 'final';
		this.paso(`hijos.agregar.${caso}`, { padre, nodo }, { nuevo: [nodo], activo: [`${padre.id}.${nodo.id}`] });
	}

	descolgar(padre, nodo, marcas) {
		const puesto = padre.hijos.indexOf(nodo);
		const detras = padre.hijos.length - 1 - puesto;
		padre.hijos.splice(puesto, 1);
		this.suelto = { nodo, padre: padre.id, puesto };
		this.contar('enlaces');
		this.contar('movimientos', detras);
		this.paso(detras > 0 ? 'hijos.quitar.enMedio' : 'hijos.quitar.ultimo', { padre, nodo }, marcas);
	}

	contarHijos(nodo) {
		const grado = nodo.hijos.length;
		this.medidas[nodo.id] = grado;
		this.contar('visitas');
		this.paso('hijos.grado', { nodo, grado }, { activo: [nodo] });
	}
}

// ---- Primer hijo y siguiente hermano --------------------------------------------------

/** Cada nodo guarda dos enlaces: a su primer hijo y al hermano que va detrás. */
export class ConHermanos extends ArbolGeneral {
	get tipo() { return 'hermano'; }

	crear(parametros) {
		super.crear(parametros);
		// Cómo se mira: los hermanos en fila o, girado, como árbol binario.
		this.girado = false;
	}

	nodo(nombre) {
		return { id: nombre, v: nombre, hijo: null, sig: null };
	}

	hijosDe(n) {
		const hijos = [];
		for (let h = n.hijo; h; h = h.sig) {
			hijos.push(h);
		}
		return hijos;
	}

	enlacesDe(n) {
		return [n.hijo, n.sig].filter(Boolean);
	}

	ponerHijos(n, hijos) {
		n.hijo = hijos[0] ?? null;
		hijos.forEach((h, i) => { h.sig = hijos[i + 1] ?? null; });
	}

	enlaceHacia(padre, i) {
		return i === 0 ? `${padre.id}.hijo` : `${this.hijosDe(padre)[i - 1].id}.sig`;
	}

	// ---- Cambiar enlaces ----

	colgar(padre, nodo, lugar) {
		if (!padre.hijo) {
			this.suelto = null;
			this.senalar(padre, 'hijo', nodo);
			this.paso('hermano.agregar.unico', { padre, nodo }, { nuevo: [nodo], activo: [`${padre.id}.hijo`] });
		}
		else if (lugar === 'primero') {
			this.colgarDelante(padre, nodo);
		}
		else {
			this.colgarDetras(padre, nodo);
		}
	}

	/** Dos enlaces, y en este orden: al revés se perderían los demás hijos. */
	colgarDelante(padre, nodo) {
		const hijo = padre.hijo;
		this.senalar(nodo, 'sig', hijo);
		this.paso('hermano.agregar.antes', { padre, nodo, hijo }, { nuevo: [nodo], activo: [`${nodo.id}.sig`] }, { respuesta: 0 });
		this.suelto = null;
		this.senalar(padre, 'hijo', nodo);
		this.paso('hermano.agregar.primero', { padre, nodo, hijo }, { nuevo: [nodo], activo: [`${padre.id}.hijo`] });
	}

	/** El padre solo conoce al primero: hay que pasar por todos los hermanos. */
	colgarDetras(padre, nodo) {
		const hijos = this.hijosDe(padre);
		const ultimo = hijos.at(-1);
		hijos.forEach((hijo, i) => {
			this.contar('visitas');
			this.paso(i === 0 ? 'hermano.agregar.busca' : 'hermano.agregar.sigue', { padre, nodo, hijo, ultimo }, { nuevo: [nodo], activo: [hijo, this.enlaceHacia(padre, i)] }, i === 0 ? { respuesta: 1 } : {});
		});
		this.suelto = null;
		this.senalar(ultimo, 'sig', nodo);
		this.paso('hermano.agregar.final', { padre, nodo, ultimo }, { nuevo: [nodo], activo: [`${ultimo.id}.sig`] });
	}

	descolgar(padre, nodo, marcas) {
		const hijos = this.hijosDe(padre);
		const puesto = hijos.indexOf(nodo);
		const anterior = hijos[puesto - 1];
		const hermano = nodo.sig;
		const datos = { padre, nodo, anterior, hermano };
		hijos.slice(0, puesto).forEach((hijo, i) => {
			this.contar('visitas');
			this.paso(i === 0 ? 'hermano.quitar.busca' : 'hermano.quitar.sigue', { ...datos, hijo, previo: hijos[i - 1] }, { ...marcas, activo: [hijo, this.enlaceHacia(padre, i)] }, i === 0 ? { respuesta: 1 } : {});
		});
		this.suelto = { nodo, padre: padre.id, puesto };
		if (anterior) {
			this.senalar(anterior, 'sig', hermano);
			this.paso(hermano ? 'hermano.quitar.enMedio' : 'hermano.quitar.ultimo', datos, { ...marcas, activo: [hermano ? `${anterior.id}.sig` : anterior] });
		}
		else {
			this.senalar(padre, 'hijo', hermano);
			this.paso(hermano ? 'hermano.quitar.primero' : 'hermano.quitar.unico', datos, { ...marcas, activo: [hermano ? `${padre.id}.hijo` : padre] }, hermano ? { respuesta: 0 } : {});
		}
		if (hermano) {
			this.senalar(nodo, 'sig', null);
			this.paso('hermano.quitar.corta', datos, marcas);
		}
	}

	senalar(n, enlace, destino) {
		n[enlace] = destino;
		this.contar('enlaces');
	}

	contarHijos(nodo) {
		const hijos = this.hijosDe(nodo);
		hijos.forEach((hijo, i) => {
			this.medidas[hijo.id] = i + 1;
			this.contar('visitas');
			this.paso(i === 0 ? 'hermano.grado.primero' : 'hermano.grado.sigue', { nodo, hijo, cuenta: i + 1 }, { activo: [hijo, this.enlaceHacia(nodo, i)] });
		});
		this.medidas = { [nodo.id]: hijos.length };
		this.paso('hermano.grado.fin', { nodo, ultimo: hijos.at(-1), grado: hijos.length }, { activo: [nodo] });
	}

	// ---- El mismo árbol, girado ----

	girar() {
		if (!this.empezar()) {
			return;
		}
		if (this.girado) {
			this.girado = false;
			this.paso('girar.vuelta');
			return;
		}
		const ejemplo = this.nodos().find(n => n.hijo && n.sig);
		this.paso(ejemplo ? 'girar.enlaces' : 'girar.enlaces.nulo', { nodo: ejemplo, hijo: ejemplo?.hijo, hermano: ejemplo?.sig }, { activo: [ejemplo || this.raiz] });
		this.girado = true;
		this.paso('girar.gira', {}, {}, { respuesta: 0 });
		const nodo = this.nodos().find(n => n.sig);
		if (nodo) {
			this.paso('girar.hermanos', { nodo, hermano: nodo.sig, padre: this.padreDe(nodo) }, { activo: [`${nodo.id}.sig`, nodo.sig] });
		}
		this.paso('girar.raiz', { raiz: this.raiz }, { activo: [this.raiz] });
	}
}
