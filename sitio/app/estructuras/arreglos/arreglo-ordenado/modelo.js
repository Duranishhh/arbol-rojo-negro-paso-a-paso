import { Modelo } from '../../../nucleo/modelo.js';
import { mostrar } from '../../../nucleo/textos.js';

const INICIALES = [4, 9, 13, 18, 22, 27, 35, 41, 46, 52, 60, 67, 73, 81, 88, 95];

/**
 * Arreglo que se mantiene ordenado de menor a mayor. Insertar y eliminar son
 * iguales para todos; cada variante pone su manera de buscar en rastrear().
 */
export class ArregloOrdenado extends Modelo {
	crear({ capacidad = 12 }) {
		this.casillas = Array(capacidad).fill(null);
		this.tamano = 0;
		this.guardar(INICIALES.slice(0, Math.floor(capacidad * 3 / 4)).map(v => this.dato(v)));
		this.soltar();
	}

	/** Lo que solo existe mientras dura una operación. */
	soltar() {
		// El valor que está fuera de la fila y qué hace ahí: se busca, entra o sale.
		this.buscado = null;
		this.papel = null;
		// Encima de qué posición espera, cuando ya se sabe.
		this.sitio = null;
		// La posición que se mira y el nombre de su puntero.
		this.mirando = null;
		this.nombreMirada = 'actual';
		// El buscado solo puede estar entre estas dos posiciones, ambas incluidas.
		this.izq = null;
		this.der = null;
		this.verExtremos = false;
	}

	get capacidad() {
		return this.casillas.length;
	}

	valores() {
		return this.casillas.slice(0, this.tamano).map(d => d.v);
	}

	guardar(datos) {
		this.casillas = Array.from({ length: this.capacidad }, (_, i) => datos[i] ?? null);
		this.tamano = datos.length;
	}

	// ---- Buscar ---------------------------------------------------------------

	buscar({ valor }) {
		if (this.vacio()) {
			return;
		}
		const { esta, posicion } = this.localizar(valor);
		if (!esta) {
			this.contarAusencia(posicion);
		}
		this.soltar();
	}

	/** Busca y devuelve { esta, posicion }. Si no está, la posición es donde iría. */
	localizar(valor) {
		this.empezarBusqueda(valor);
		return this.rastrear(valor);
	}

	empezarBusqueda(valor) {
		this.buscado = this.dato(valor);
		this.papel = 'se busca';
		this.izq = 0;
		this.der = this.tamano - 1;
	}

	/** Mira una casilla: una comparación que dice si es menor, igual o mayor. */
	mirar(posicion) {
		this.mirando = posicion;
		this.contar('comparaciones');
		return this.casillas[posicion];
	}

	/** Un paso de la búsqueda: además de lo suyo, atenúa todo lo descartado. */
	ver(clave, datos = {}, marcas = {}, extra = {}) {
		const fuera = this.casillas.flatMap((d, i) => (d && (i < this.izq || i > this.der) ? [d, `a[${i}]`] : []));
		this.paso(clave, { valor: this.buscado, ...datos }, { descartado: fuera, ...marcas }, extra);
	}

	encontrar(clave, respuesta) {
		const posicion = this.mirando;
		const actual = this.casillas[posicion];
		// Mirando una a una se pararía en el primero de los iguales, no en este.
		const unaAUna = this.valores().indexOf(actual.v) + 1;
		this.ver(clave, { actual, posicion, comparaciones: this.cuenta.comparaciones, unaAUna }, { encontrado: [actual] }, respuesta === undefined ? {} : { respuesta });
		return { esta: true, posicion };
	}

	contarAusencia(posicion) {
		this.mirando = null;
		const clave = posicion === 0 ? 'no.primero' : posicion === this.tamano ? 'no.ultimo' : 'no.entre';
		this.ver(clave, { posicion, a: this.casillas[posicion - 1], b: this.casillas[posicion], comparaciones: this.cuenta.comparaciones }, { error: [this.buscado] });
	}

	// ---- Insertar -------------------------------------------------------------

	insertar({ valor }) {
		if (this.tamano === this.capacidad) {
			this.esperar(this.dato(valor), this.capacidad - 1, 'no entra');
			this.paso('lleno', { valor: this.buscado, capacidad: this.capacidad }, { error: [this.buscado] });
		}
		else if (this.tamano === 0) {
			this.colocar(this.dato(valor), 0);
			this.paso('insertar.primero', { valor: this.casillas[0] }, { nuevo: [this.casillas[0]] });
		}
		else {
			this.insertarEnOrden(valor);
		}
		this.soltar();
	}

	insertarEnOrden(valor) {
		const { esta, posicion: donde } = this.localizar(valor);
		const nuevo = this.buscado;
		// Detrás de su igual se mueve uno menos que delante.
		const posicion = esta ? donde + 1 : donde;
		const detras = this.casillas.slice(posicion, this.tamano);
		this.soltar();
		this.esperar(nuevo, posicion, 'entra');
		const clave = esta ? 'insertar.igual' : detras.length ? 'insertar.sitio' : 'insertar.final';
		this.paso(clave, { valor: nuevo, posicion, siguiente: detras[0], igual: this.casillas[donde] }, { nuevo: [nuevo] });
		if (detras.length > 0) {
			this.correr(posicion, detras, 1);
			this.paso(detras.length === 1 ? 'insertar.huecoUno' : 'insertar.hueco', { valor: nuevo, posicion, cuantos: detras.length, dato: detras[0], ultimo: detras.at(-1) },
				{ activo: detras }, detras.length === 1 ? {} : { respuesta: 0 });
		}
		this.colocar(nuevo, posicion);
		this.paso('insertar.fin', { valor: nuevo, posicion, ...this.trabajo() }, { nuevo: [nuevo] });
	}

	esperar(dato, sitio, papel) {
		this.buscado = dato;
		this.sitio = sitio;
		this.papel = papel;
	}

	colocar(dato, posicion) {
		this.casillas[posicion] = dato;
		this.tamano++;
		this.buscado = null;
		this.papel = null;
	}

	/** Mueve unos cuantos seguidos un puesto: 1 a la derecha, -1 a la izquierda. */
	correr(posicion, datos, sentido) {
		datos.forEach((_, i) => { this.casillas[posicion + i] = null; });
		datos.forEach((d, i) => { this.casillas[posicion + i + sentido] = d; });
		this.contar('movimientos', datos.length);
	}

	// ---- Eliminar -------------------------------------------------------------

	eliminar({ valor }) {
		if (this.vacio()) {
			return;
		}
		const { esta, posicion } = this.localizar(valor);
		if (esta) {
			this.sacar(posicion);
		}
		else {
			this.mirando = null;
			this.ver('eliminar.no', {}, { error: [this.buscado] });
		}
		this.soltar();
	}

	sacar(posicion) {
		const dato = this.casillas[posicion];
		const detras = this.casillas.slice(posicion + 1, this.tamano);
		this.soltar();
		this.casillas[posicion] = null;
		this.tamano--;
		this.esperar(dato, posicion, 'sale');
		this.paso(detras.length ? 'eliminar.saca' : 'eliminar.ultimo', { valor: dato, posicion, tamano: this.tamano }, { borrar: [dato] });
		if (detras.length > 0) {
			this.correr(posicion + 1, detras, -1);
			this.buscado = null;
			this.paso(detras.length === 1 ? 'eliminar.cierraUno' : 'eliminar.cierra', { cuantos: detras.length, dato: detras[0], posicion, ...this.trabajo() }, { activo: detras });
		}
	}

	trabajo() {
		return { comparaciones: this.cuenta.comparaciones ?? 0, movimientos: this.cuenta.movimientos ?? 0 };
	}

	// ---- Cargar y vaciar --------------------------------------------------------

	cargar({ valores }) {
		if (valores.length > this.capacidad) {
			this.paso('cargar.noCaben', { cuantos: valores.length, capacidad: this.capacidad });
			return;
		}
		const datos = valores.map(v => this.dato(v));
		const enOrden = [...datos].sort((a, b) => a.v - b.v);
		this.guardar(datos);
		if (datos.every((d, i) => d === enOrden[i])) {
			this.paso('cargar.listo', { cuantos: datos.length }, { nuevo: datos });
			return;
		}
		this.paso('cargar.desorden', { cuantos: datos.length }, { error: datos.filter((d, i) => i > 0 && datos[i - 1].v > d.v) });
		this.guardar(enOrden);
		this.paso('cargar.ordena', {}, { activo: enOrden.filter((d, i) => d !== datos[i]) });
	}

	vaciar() {
		if (this.vacio()) {
			return;
		}
		this.guardar([]);
		this.paso('vaciar');
	}

	vacio() {
		if (this.tamano === 0) {
			this.paso('vacio');
		}
		return this.tamano === 0;
	}

	describir() {
		const datos = this.casillas.filter(Boolean);
		return datos.length === 0 ? `Arreglo ordenado vacío, con ${this.capacidad} casillas.`
			: `Arreglo ordenado con ${datos.length} de ${this.capacidad} casillas ocupadas: ${datos.map(d => mostrar(d.v)).join(', ')}.`;
	}
}
