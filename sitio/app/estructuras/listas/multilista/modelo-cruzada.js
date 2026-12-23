import { Modelo } from '../../../nucleo/modelo.js';

const ALUMNOS = ['Ana', 'Blas', 'Carla', 'Diego'];
const ASIGNATURAS = ['Arte', 'Física', 'Historia', 'Química'];

/**
 * Las dos direcciones se recorren igual. Una fila es la lista de un alumno: se
 * avanza con «der» y lo que cambia es la asignatura. Una columna, al revés.
 */
const FILA = { sig: 'der', dueno: 'alumno', otro: 'asignatura' };
const COLUMNA = { sig: 'aba', dueno: 'asignatura', otro: 'alumno' };

/**
 * Alumnos y asignaturas. Cada nodo es una matrícula: guarda la nota y está
 * enlazado en la lista de su alumno y en la de su asignatura.
 */
export class Cruzada extends Modelo {
	crear() {
		const cabeceras = (nombres, prefijo) => nombres.map((v, orden) => ({ id: prefijo + orden, v, orden, primero: null }));
		this.alumno = cabeceras(ALUMNOS, 'al');
		this.asignatura = cabeceras(ASIGNATURAS, 'as');
		// La matrícula que está a medio poner o a medio quitar.
		this.moviendo = null;
	}

	/** Los nodos de la lista de un alumno o de una asignatura. */
	lista(cabecera, sig) {
		const vistos = [];
		for (let n = cabecera.primero; n && !vistos.includes(n); n = n[sig]) {
			vistos.push(n);
		}
		return vistos;
	}

	get porFilas() {
		return this.alumno.flatMap(a => this.lista(a, FILA.sig));
	}

	get porColumnas() {
		return this.asignatura.flatMap(a => this.lista(a, COLUMNA.sig));
	}

	get matriculas() {
		return [...new Set([...this.porFilas, ...this.porColumnas, ...(this.moviendo ? [this.moviendo] : [])])];
	}

	// ---- Cómo se nombra cada cosa ---------------------------------------------

	/** Una matrícula se nombra por su pareja: «Ana–Física». */
	pareja(n) {
		return { texto: `${this.alumno[n.alumno].v}–${this.asignatura[n.asignatura].v}`, id: n.id };
	}

	/** En la lista de Ana, el nodo de Ana–Física es sencillamente «Física». */
	comoOtro(n, { otro }) {
		return n && { texto: this[otro][n[otro]].v, id: n.id };
	}

	// ---- Apuntar --------------------------------------------------------------

	apuntar({ alumno, asignatura, nota }) {
		const quien = this.alumno.find(a => a.id === alumno);
		const donde = this.asignatura.find(a => a.id === asignatura);
		this.paso('apuntar.empieza', { quien, donde }, { activo: [quien, donde] });
		const enFila = this.buscarSitio(quien, FILA, donde);
		if (enFila.esta) {
			const antes = enFila.esta.v;
			enFila.esta.v = nota;
			this.paso(antes === nota ? 'apuntar.igual' : 'apuntar.yaEstaba', { quien, donde, antes, nota }, { activo: [enFila.esta] });
			return;
		}
		const nodo = { id: this.id(), v: nota, alumno: quien.orden, asignatura: donde.orden, der: null, aba: null };
		this.moviendo = nodo;
		this.contar('reservas');
		this.paso('apuntar.nuevo', { quien, donde, nota: nodo }, { nuevo: [nodo] });
		this.enganchar(nodo, quien, FILA, enFila);
		this.paso('apuntar.falta', { quien, donde }, { frontera: [nodo], activo: [donde] }, { respuesta: 1 });
		this.enganchar(nodo, donde, COLUMNA, this.buscarSitio(donde, COLUMNA, quien));
		this.moviendo = null;
		this.paso('apuntar.fin', { nodo: this.pareja(nodo), quien, donde }, { nuevo: [nodo] });
	}

	/**
	 * Recorre la lista de una cabecera hasta el sitio que le toca a «buscado».
	 * Devuelve { a, b }, los dos vecinos, y en «esta» el nodo, si ya existe.
	 * Al borrar no hace falta sitio: las frases que hablan de él son otras.
	 */
	buscarSitio(cabecera, lado, buscado, para = 'lista') {
		const datos = { dueno: cabecera, buscado };
		const pendiente = this.moviendo ? [this.moviendo] : [];
		if (!cabecera.primero) {
			this.paso(`${para}.vacia`, datos, { activo: [cabecera], frontera: pendiente });
			return { a: null, b: null };
		}
		let a = null;
		let b = cabecera.primero;
		while (b && b[lado.otro] < buscado.orden) {
			this.contar('comparaciones');
			this.paso('lista.sigue', { ...datos, actual: this.comoOtro(b, lado) }, { comparando: [b], frontera: pendiente });
			a = b;
			b = b[lado.sig];
		}
		if (!b) {
			this.paso(`${para}.seAcaba`, { ...datos, ultimo: this.comoOtro(a, lado) }, { activo: [a], frontera: pendiente });
			return { a, b };
		}
		this.contar('comparaciones');
		const esta = b[lado.otro] === buscado.orden;
		const clave = esta ? 'lista.esta' : `${para}.para`;
		this.paso(clave, { ...datos, actual: this.comoOtro(b, lado), nota: b.v }, { [esta ? 'encontrado' : 'comparando']: [b], frontera: pendiente });
		return { a, b, esta: esta ? b : null };
	}

	enganchar(nodo, cabecera, lado, { a, b }) {
		const datos = { nodo: this.pareja(nodo), dueno: cabecera, a: this.comoOtro(a, lado), b: this.comoOtro(b, lado) };
		if (b) {
			nodo[lado.sig] = b;
			this.contar('enlaces');
			this.paso('enganchar.suSiguiente', { ...datos, lista: `de ${cabecera.v}` }, { nuevo: [nodo], activo: [`${nodo.id}.${lado.sig}`] });
		}
		this.senalar(cabecera, a, lado, nodo);
		const clave = !a ? 'cruzada.primero' : b ? 'cruzada.enMedio' : 'cruzada.alFinal';
		this.paso(clave, datos, { nuevo: [nodo], activo: [this.enlaceDe(cabecera, a, lado)] });
	}

	/** Quien va delante, o la cabecera si no hay nadie, pasa a señalar a otro. */
	senalar(cabecera, a, lado, destino) {
		if (a) {
			a[lado.sig] = destino;
		}
		else {
			cabecera.primero = destino;
		}
		this.contar('enlaces');
	}

	/** Id de la flecha que sale de un nodo, o de la cabecera. */
	enlaceDe(cabecera, a, lado) {
		return a ? `${a.id}.${lado.sig}` : `${cabecera.id}.primero`;
	}

	// ---- Borrar ---------------------------------------------------------------

	borrar({ alumno, asignatura }) {
		const quien = this.alumno.find(a => a.id === alumno);
		const donde = this.asignatura.find(a => a.id === asignatura);
		this.paso('borrar.empieza', { quien, donde }, { activo: [quien, donde] });
		const { a, esta: nodo } = this.buscarSitio(quien, FILA, donde, 'borrar');
		if (!nodo) {
			this.paso('borrar.noEsta', { quien, donde });
			return;
		}
		this.moviendo = nodo;
		this.desenganchar(nodo, quien, FILA, a);
		this.paso('borrar.falta', { quien, donde }, { borrar: [nodo], activo: [donde] }, { respuesta: 1 });
		this.desenganchar(nodo, donde, COLUMNA, this.quienLoSenala(nodo, donde, COLUMNA));
		this.moviendo = null;
		this.paso('borrar.fin', { nodo: { texto: this.pareja(nodo).texto }, quien, donde });
	}

	/** Quién va delante de un nodo en una lista que se recorre desde su cabecera. */
	quienLoSenala(nodo, cabecera, lado) {
		let a = null;
		for (let n = cabecera.primero; n !== nodo; n = n[lado.sig]) {
			a = n;
			this.contar('visitas');
			const es = n[lado.sig] === nodo;
			this.paso(es ? 'cruzada.anteriorEs' : 'cruzada.anteriorNo', { dueno: cabecera, actual: this.comoOtro(n, lado), buscado: this.comoOtro(nodo, lado) }, { comparando: [n], borrar: [nodo], activo: [`${n.id}.${lado.sig}`] });
		}
		return a;
	}

	desenganchar(nodo, cabecera, lado, a) {
		const b = nodo[lado.sig];
		this.senalar(cabecera, a, lado, b);
		const datos = { nodo: this.pareja(nodo), dueno: cabecera, a: this.comoOtro(a, lado), b: this.comoOtro(b, lado) };
		const clave = a && b ? 'cruzada.salta' : a ? 'cruzada.quitaUltimo' : b ? 'cruzada.quitaPrimero' : 'cruzada.quitaUnico';
		this.paso(clave, datos, { borrar: [nodo], activo: [b ? this.enlaceDe(cabecera, a, lado) : a || cabecera] });
	}

	// ---- Listar ---------------------------------------------------------------

	verAlumno({ alumno }) {
		this.recorrer(this.alumno.find(a => a.id === alumno), FILA);
	}

	verAsignatura({ asignatura }) {
		this.recorrer(this.asignatura.find(a => a.id === asignatura), COLUMNA);
	}

	recorrer(cabecera, lado) {
		const nodos = this.lista(cabecera, lado.sig);
		if (nodos.length === 0) {
			this.paso('recorrer.nadie', { dueno: cabecera }, { activo: [cabecera] });
			return;
		}
		nodos.forEach((n, i) => {
			this.contar('visitas');
			const marcas = { visitado: nodos.slice(0, i), activo: [n, this.enlaceDe(cabecera, nodos[i - 1], lado)] };
			this.paso(i === 0 ? 'recorrer.primero' : 'recorrer.siguiente', { dueno: cabecera, actual: this.comoOtro(n, lado), nota: n.v }, marcas);
		});
		this.paso(`recorrer.fin.${lado.dueno}`, { dueno: cabecera, nombres: nodos.map(n => this.comoOtro(n, lado)) }, { visitado: nodos });
	}

	vaciar() {
		this.crear();
		this.paso('cruzada.vaciar');
	}

	describir() {
		const listas = this.alumno.map(a => `${a.v}: ${this.lista(a, FILA.sig).map(n => `${this.asignatura[n.asignatura].v} (${n.v})`).join(', ') || 'nada'}`);
		return `Matrículas por alumno. ${listas.join('; ')}.`;
	}
}
