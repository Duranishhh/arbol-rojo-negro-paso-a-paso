// Cinco maneras de buscar en el mismo arreglo ordenado. Todas estrechan la zona
// donde el valor puede estar, entre izq y der; cambia qué casilla miran primero.

import { ArregloOrdenado } from './modelo.js';

const nada = posicion => ({ esta: false, posicion });

// Respuestas de las preguntas «¿qué toca ahora?», en el orden de sus opciones.
const [SEGUIR, ES_ESTE, YA_NO] = [0, 1, 2];
const [IZQUIERDA, DERECHA, PARAR, NO_ESTA] = [0, 1, 2, 3];
const [AVANZAR, ENTRAR] = [0, 1];

// ---- Casilla a casilla ----------------------------------------------------------

const TANDA = 4;

export class BusquedaLineal extends ArregloOrdenado {
	rastrear(valor) {
		this.ver('lineal.inicio');
		while (this.izq < this.tamano) {
			const seguidos = this.menoresSeguidos(valor);
			if (seguidos > 1) {
				this.verTanda(seguidos);
				continue;
			}
			const posicion = this.izq;
			const actual = this.mirar(posicion);
			const marcas = { comparando: [actual, this.buscado] };
			if (actual.v === valor) {
				return this.encontrar('lineal.igual', ES_ESTE);
			}
			if (actual.v > valor) {
				this.der = posicion - 1;
				this.ver('lineal.mayor', { actual, posicion }, marcas, { respuesta: YA_NO });
				return nada(posicion);
			}
			this.izq++;
			const quedan = this.izq < this.tamano;
			this.ver(quedan ? 'lineal.menor' : 'lineal.acaba', { actual, posicion }, marcas, { respuesta: quedan ? SEGUIR : YA_NO });
		}
		return nada(this.tamano);
	}

	/**
	 * Cuántos de los siguientes solo dirían «menor, sigue»: esos se ven juntos.
	 * Los dos primeros y el último del arreglo siempre se ven solos.
	 */
	menoresSeguidos(valor) {
		if (this.izq < 2) {
			return 0;
		}
		const siguientes = this.casillas.slice(this.izq, Math.min(this.izq + TANDA, this.tamano - 1));
		const primeroQueNo = siguientes.findIndex(d => d.v >= valor);
		return primeroQueNo < 0 ? siguientes.length : primeroQueNo;
	}

	verTanda(cuantos) {
		const vistos = Array.from({ length: cuantos }, () => this.mirar(this.izq++));
		this.ver('lineal.tanda', { cuantos, vistos }, { comparando: vistos });
	}
}

// ---- Por mitades ----------------------------------------------------------------

export class BusquedaBinaria extends ArregloOrdenado {
	soltar() {
		super.soltar();
		// La mejor posición encontrada hasta ahora, cuando se busca el primero o el último.
		this.apuntado = null;
		// Al contar los repetidos, cuántos han salido.
		this.cuantos = null;
	}

	get claveEncontrado() { return 'binaria.igual'; }

	rastrear(valor) {
		this.verExtremos = true;
		this.ver('binaria.inicio');
		return this.porMitades(valor, true);
	}

	/** Mira la de en medio y descarta una mitad, hasta encontrarlo o quedarse sin nada. */
	porMitades(valor, preguntar = false) {
		this.verExtremos = true;
		while (this.izq <= this.der) {
			const actual = this.mirarMedio(preguntar);
			preguntar = false;
			if (actual.v === valor) {
				return this.encontrar(this.claveEncontrado, PARAR);
			}
			this.descartarMitad(actual, valor);
		}
		return nada(this.izq);
	}

	mirarMedio(preguntar) {
		const { izq, der } = this;
		this.nombreMirada = 'medio';
		const actual = this.mirar(Math.floor((izq + der) / 2));
		const marcas = { comparando: [actual, this.buscado] };
		if (izq === der) {
			this.verMitad('binaria.unica', { actual, posicion: izq }, marcas);
		}
		else {
			this.verMitad('binaria.medio', { actual, izq, der, medio: this.mirando }, marcas, preguntar && der - izq > 1 ? { respuesta: 1 } : {});
		}
		return actual;
	}

	descartarMitad(actual, valor) {
		const corto = actual.v < valor;
		if (corto) {
			this.izq = this.mirando + 1;
		}
		else {
			this.der = this.mirando - 1;
		}
		if (this.izq > this.der) {
			this.cruzarse(actual, corto ? 'mayor' : 'menor');
			return;
		}
		this.verMitad(corto ? 'binaria.derecha' : 'binaria.izquierda', { actual }, {}, { respuesta: corto ? DERECHA : IZQUIERDA });
	}

	/** No queda ninguna casilla: o no está, o vale lo que ya se había apuntado. */
	cruzarse(actual, relacion) {
		if (this.apuntado === null) {
			this.verMitad('binaria.cruza', { actual, relacion, izq: this.izq, der: this.der }, {}, { respuesta: NO_ESTA });
		}
		else {
			this.verMitad('apuntado.vale', { actual, relacion, posicion: this.apuntado }, {}, { respuesta: PARAR });
		}
	}

	/** Lo apuntado sigue a la vista aunque esté fuera de la zona. */
	verMitad(clave, datos, marcas, extra) {
		this.ver(clave, datos, { frontera: this.apuntado === null ? [] : [this.casillas[this.apuntado]], ...marcas }, extra);
	}

	// ---- Con repetidos ----------------------------------------------------------

	buscarPrimero({ valor }) {
		if (this.vacio()) {
			return;
		}
		this.empezarBusqueda(valor);
		this.verExtremos = true;
		this.ver('primero.inicio');
		const posicion = this.hastaElBorde(valor, 'primero');
		if (posicion === null) {
			this.contarAusencia(this.izq);
		}
		else {
			this.mirando = null;
			const dato = this.casillas[posicion];
			this.ver('primero.fin', { dato, posicion, comparaciones: this.cuenta.comparaciones }, { encontrado: [dato] });
		}
		this.soltar();
	}

	cuantosHay({ valor }) {
		if (this.vacio()) {
			return;
		}
		this.empezarBusqueda(valor);
		this.verExtremos = true;
		this.ver('contar.inicio');
		const primero = this.hastaElBorde(valor, 'primero');
		if (primero === null) {
			this.contarAusencia(this.izq);
		}
		else {
			this.buscarElUltimo(valor, primero);
		}
		this.soltar();
	}

	buscarElUltimo(valor, primero) {
		this.izq = primero;
		this.der = this.tamano - 1;
		this.mirando = null;
		this.apuntado = null;
		this.ver('ultimo.inicio', { posicion: primero });
		const ultimo = this.hastaElBorde(valor, 'ultimo');
		const iguales = this.casillas.slice(primero, ultimo + 1);
		this.mirando = null;
		this.apuntado = null;
		this.verExtremos = false;
		this.cuantos = iguales.length;
		[this.izq, this.der] = [primero, ultimo];
		this.ver('contar.fin', { primero, ultimo, cuantos: this.cuantos, comparaciones: this.cuenta.comparaciones }, { encontrado: iguales });
	}

	/** Al encontrarlo no para: lo apunta y sigue, por si hay otro igual más allá. */
	hastaElBorde(valor, borde) {
		while (this.izq <= this.der) {
			const actual = this.mirarMedio(false);
			if (actual.v === valor) {
				this.apuntar(borde);
			}
			else {
				this.descartarMitad(actual, valor);
			}
		}
		return this.apuntado;
	}

	apuntar(borde) {
		this.apuntado = this.mirando;
		if (borde === 'primero') {
			this.der = this.mirando - 1;
		}
		else {
			this.izq = this.mirando + 1;
		}
		// Si más allá no queda nada, ya se sabe que es el del borde.
		const puedeHaberOtro = this.izq <= this.der;
		const seguir = borde === 'primero' ? IZQUIERDA : DERECHA;
		this.verMitad(`${borde}.${puedeHaberOtro ? 'apunta' : 'seguro'}`, { posicion: this.apuntado }, {}, { respuesta: puedeHaberOtro ? seguir : PARAR });
	}
}

// ---- Calculando por dónde cae -----------------------------------------------------

export class BusquedaInterpolacion extends ArregloOrdenado {
	soltar() {
		super.soltar();
		// Qué parte del camino, de 0 a 1, hay del menor de la zona al buscado.
		this.fraccion = null;
	}

	rastrear(valor) {
		this.verExtremos = true;
		const [a, b] = this.extremos();
		this.contar('comparaciones', a === b ? 1 : 2);
		this.ver(a === b ? 'interpolacion.solo' : 'interpolacion.inicio', { a, b }, { comparando: [a, b] });
		// La zona nunca se vacía: solo se calcula si el valor cae entre los dos
		// extremos sin ser ninguno, y entonces uno de los dos sigue siempre dentro.
		while (true) {
			const [menor, mayor] = this.extremos();
			if (valor < menor.v || valor > mayor.v) {
				return this.noCabe(valor, menor, mayor);
			}
			if (valor === menor.v || valor === mayor.v) {
				this.mirando = valor === menor.v ? this.izq : this.der;
				return this.encontrar('interpolacion.extremo');
			}
			const actual = this.sondear(valor, menor, mayor);
			if (actual.v === valor) {
				return this.encontrar('interpolacion.igual', PARAR);
			}
			this.descartarLado(actual, valor);
			// Uno de los extremos es nuevo, y también hay que compararlo.
			this.contar('comparaciones');
		}
	}

	extremos() {
		return [this.casillas[this.izq], this.casillas[this.der]];
	}

	/** Reparte las posiciones en la misma proporción que los valores. */
	sondear(valor, menor, mayor) {
		const { izq, der } = this;
		const [dista, total, huecos] = [valor - menor.v, mayor.v - menor.v, der - izq];
		const exacto = dista * huecos / total;
		const avance = Math.floor(exacto);
		const actual = this.mirar(izq + avance);
		this.fraccion = dista / total;
		this.ver('interpolacion.calcula', {
			menor, mayor, dista, total, tanto: porcentaje(this.fraccion), izq, der, posicion: this.mirando, huecos, exacto: sinRedondear(exacto), avance
		}, { comparando: [actual, this.buscado] }, preguntaPorDonde(this.fraccion));
		return actual;
	}

	descartarLado(actual, valor) {
		const corto = actual.v < valor;
		if (corto) {
			this.izq = this.mirando + 1;
		}
		else {
			this.der = this.mirando - 1;
		}
		this.fraccion = null;
		this.ver(corto ? 'interpolacion.corto' : 'interpolacion.pasado', { actual }, {}, { respuesta: corto ? DERECHA : IZQUIERDA });
	}

	noCabe(valor, menor, mayor) {
		const posicion = valor < menor.v ? this.izq : this.der + 1;
		this.mirando = null;
		[this.izq, this.der] = [posicion, posicion - 1];
		this.ver(menor.v === mayor.v ? 'interpolacion.noEs' : 'interpolacion.fuera', { menor, mayor }, { comparando: [menor, mayor] });
		return nada(posicion);
	}
}

/** Sin decimales, salvo pegado a un extremo: ahí un 0,3 dice más que un 0. */
function porcentaje(fraccion) {
	const tanto = fraccion * 100;
	return tanto < 1 || tanto > 99 ? Math.round(tanto * 10) / 10 : Math.round(tanto);
}

/** Tres decimales cortados: redondeando, un 7,999 parecería un 8. */
const sinRedondear = numero => String(Math.floor(numero * 1000) / 1000).replace('.', ',');

/** Solo se pregunta cuando está claro: un 30 % no es ni «cerca» ni «hacia la mitad». */
function preguntaPorDonde(fraccion) {
	const zonas = [fraccion <= 0.25, fraccion >= 0.4 && fraccion <= 0.6, fraccion >= 0.75];
	return zonas.includes(true) ? { respuesta: zonas.indexOf(true) } : {};
}

// ---- A saltos cada vez el doble de largos -------------------------------------------

export class BusquedaExponencial extends BusquedaBinaria {
	get claveEncontrado() { return 'exponencial.mitades'; }

	rastrear(valor) {
		this.ver('exponencial.inicio');
		return this.acotar(valor) ?? this.porMitades(valor);
	}

	/** Mira las posiciones 0, 1, 2, 4, 8... hasta pasarse. Devuelve algo solo si lo encuentra. */
	acotar(valor) {
		for (let i = 0; ; i = Math.max(1, i * 2)) {
			const actual = this.mirar(i);
			if (actual.v === valor) {
				return this.encontrar('exponencial.igual', i > 1 ? PARAR : undefined);
			}
			if (actual.v > valor) {
				this.der = i - 1;
				this.verSalto(this.clavePasado(), actual, this.izq > this.der ? NO_ESTA : ENTRAR);
				return null;
			}
			this.izq = i + 1;
			const siguiente = Math.max(1, i * 2);
			if (siguiente < this.tamano) {
				this.verSalto(i === 0 ? 'exponencial.primera' : 'exponencial.salta', actual, AVANZAR, siguiente);
			}
			else {
				const quedan = this.izq <= this.der;
				this.verSalto(quedan ? 'exponencial.seSale' : 'exponencial.seAcaba', actual, quedan ? undefined : NO_ESTA);
				return null;
			}
		}
	}

	/** Qué contar al pasarse, según cuántas casillas se han quedado sin mirar. */
	clavePasado() {
		const quedan = this.der - this.izq + 1;
		return quedan === 0 ? 'exponencial.nada' : quedan === 1 ? 'exponencial.pasaUna' : 'exponencial.pasa';
	}

	/** En las posiciones 0 y 1 aún no se ha visto cómo son los saltos: no se pregunta. */
	verSalto(clave, actual, respuesta, siguiente = null) {
		this.ver(clave, { actual, posicion: this.mirando, siguiente, izq: this.izq, der: this.der }, { comparando: [actual, this.buscado] },
			this.mirando > 1 && respuesta !== undefined ? { respuesta } : {});
	}
}

// ---- Bloque a bloque -------------------------------------------------------------------

export class BusquedaSaltos extends ArregloOrdenado {
	soltar() {
		super.soltar();
		this.largoBloque = null;
	}

	rastrear(valor) {
		const n = this.tamano;
		this.largoBloque = Math.floor(Math.sqrt(n));
		this.ver('saltos.inicio', { n, largo: this.largoBloque });
		while (this.izq < n) {
			const actual = this.mirar(Math.min(this.izq + this.largoBloque, n) - 1);
			if (actual.v === valor) {
				return this.encontrar('saltos.igual', PARAR);
			}
			if (actual.v > valor) {
				return this.mirarBloque(valor, actual);
			}
			this.izq = this.mirando + 1;
			const quedan = this.izq < n;
			this.ver(quedan ? 'saltos.salta' : 'saltos.agotado', { actual }, { comparando: [actual, this.buscado] }, { respuesta: quedan ? AVANZAR : NO_ESTA });
		}
		return nada(n);
	}

	/** Dentro del bloque se va uno a uno. Su último ya está comparado. */
	mirarBloque(valor, ultimo) {
		this.der = this.mirando - 1;
		const hayOtros = this.izq <= this.der;
		this.ver(hayOtros ? 'saltos.entra' : 'saltos.solo', { actual: ultimo }, { comparando: [ultimo, this.buscado] }, { respuesta: hayOtros ? ENTRAR : NO_ESTA });
		while (this.izq <= this.der) {
			const actual = this.mirar(this.izq);
			const marcas = { comparando: [actual, this.buscado] };
			if (actual.v === valor) {
				return this.encontrar('saltos.dentroIgual', ES_ESTE);
			}
			if (actual.v > valor) {
				this.der = this.mirando - 1;
				this.ver('saltos.para', { actual }, marcas, { respuesta: YA_NO });
			}
			else {
				this.izq++;
				const quedan = this.izq <= this.der;
				this.ver(quedan ? 'saltos.sigue' : 'saltos.acaba', { actual, ultimo }, marcas, { respuesta: quedan ? SEGUIR : YA_NO });
			}
		}
		return nada(this.izq);
	}
}
