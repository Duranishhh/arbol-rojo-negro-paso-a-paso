import { Modelo } from '../../../nucleo/modelo.js';

const enPasos = n => (n === 1 ? 'a 1 paso' : `a ${n} pasos`);
/** [4, 6, 7] → «la 4, la 6 y la 7» */
const enumerar = casillas => casillas.map(i => `la ${i}`).join(', ').replace(/, (?=[^,]*$)/, ' y ');

/**
 * Tabla hash en la que ninguna clave vive lejos de su casilla natural: o está en
 * ella o en una de las siguientes. Esas pocas casillas son su vecindario.
 *
 * Cada casilla lleva un mapa con tantas marcas como casillas tiene un vecindario.
 * La marca b del mapa i dice: «b pasos más allá de la i vive una clave mía».
 */
export class HashRayuela extends Modelo {
	crear({ casillas = 10, vecindario = 4 } = {}) {
		// Las casillas del principio. Al crecer, el dibujo pone el doble en dos filas.
		this.base = casillas;
		this.vecindario = vecindario;
		this.estrenar(casillas);
		// La clave en curso: { dato, papel, natural, calculando }.
		this.viaje = null;
		// La casilla vacía que se está acercando y el arco que se señala: { de, a, medida, imposible }.
		// Con medida, el arco cuenta los pasos desde una casilla natural.
		this.hueco = null;
		this.salto = null;
		// La casilla cuyo mapa se mira de cerca.
		this.mapaAbierto = null;
		// Las claves que esperan mientras se cambia de tabla.
		this.fuera = [];
	}

	estrenar(m) {
		this.casillas = Array(m).fill(null);
		this.mapas = Array.from({ length: m }, () => Array(this.vecindario).fill(false));
	}

	// ---- Consultas ------------------------------------------------------------

	get m() {
		return this.casillas.length;
	}

	get claves() {
		return this.casillas.filter(Boolean);
	}

	naturalDe(clave) {
		return clave % this.m;
	}

	/** Cuánto hay que avanzar para ir de una casilla a otra. Después de la última viene la primera. */
	distancia(de, a) {
		return (a - de + this.m) % this.m;
	}

	cabeEn(natural, i) {
		return this.distancia(natural, i) < this.vecindario;
	}

	vecinas(natural) {
		return this.mapas[natural].map((_, b) => (natural + b) % this.m);
	}

	/** Las casillas que señala un mapa. */
	marcadas(natural) {
		return this.vecinas(natural).filter((_, b) => this.mapas[natural][b]);
	}

	marcar(natural, i, puesta) {
		this.mapas[natural][this.distancia(natural, i)] = puesta;
		this.contar('marcas');
	}

	// ---- Empezar --------------------------------------------------------------

	/** Calcula la casilla natural de la clave y la deja en curso. */
	partir(dato, papel) {
		const natural = this.naturalDe(dato.v);
		this.viaje = { dato, papel, natural, calculando: true };
		this.contar('calculos');
		this.paso('calculo', { clave: dato, m: this.m, i: natural, ultima: this.m - 1, siguientes: this.vecindario - 1, total: this.vecindario }, { activo: [`t[${natural}]`] }, { respuesta: this.opcionesDeNatural(dato.v) });
		this.viaje.calculando = false;
	}

	opcionesDeNatural(clave) {
		const buena = this.naturalDe(clave);
		const despistes = [Math.floor(clave / this.m), clave % 10, buena + 1, buena + 2].map(i => i % this.m);
		const elegidas = [...new Set([buena, ...despistes])].slice(0, 3).sort((a, b) => a - b);
		return { correcta: elegidas.indexOf(buena), opciones: elegidas.map(i => `La ${i}`) };
	}

	terminar() {
		this.viaje = null;
		this.hueco = null;
		this.salto = null;
		this.mapaAbierto = null;
	}

	// ---- Insertar -------------------------------------------------------------

	insertar({ clave }) {
		const dato = this.dato(clave);
		this.partir(dato, 'busca sitio');
		if (!this.estaRepetida(dato)) {
			// Si no cabe, se prueba otra vez en una tabla más grande.
			while (!this.acomodar(dato) && this.crecer(dato)) {
				this.partir(dato, 'busca sitio');
				this.avisarSiAgotado(dato);
			}
		}
		this.terminar();
	}

	estaAgotado(natural) {
		return this.marcadas(natural).length === this.vecindario;
	}

	/** Al crecer puede que las claves sigan juntas: entonces el vecindario nuevo también está agotado. */
	avisarSiAgotado(dato) {
		const { natural } = this.viaje;
		if (this.estaAgotado(natural)) {
			this.mapaAbierto = natural;
			this.paso('mapa.lleno', { clave: dato, natural, total: this.vecindario }, { comparando: this.marcadas(natural).map(i => this.casillas[i]) }, { respuesta: 1 });
		}
	}

	estaRepetida(dato) {
		const { natural } = this.viaje;
		const donde = this.marcadas(natural);
		const suyas = donde.map(i => this.casillas[i]);
		const datos = { clave: dato, natural, n: donde.length, donde: enumerar(donde), total: this.vecindario };
		const k = suyas.findIndex(otra => otra.v === dato.v);
		this.mapaAbierto = natural;
		this.contar('sondeos', k < 0 ? suyas.length : k + 1);
		if (k >= 0) {
			this.paso('insertar.repetida', { ...datos, clave: suyas[k], i: donde[k] }, { encontrado: [suyas[k]] });
			return true;
		}
		if (this.estaAgotado(natural)) {
			this.avisarSiAgotado(dato);
		}
		else {
			this.paso(suyas.length ? 'mapa.revisa' : 'mapa.vacio', datos, { comparando: suyas });
		}
		return false;
	}

	/** Le busca sitio dentro de su vecindario. Devuelve false si no hay manera. */
	acomodar(dato) {
		const { natural } = this.viaje;
		if (this.estaAgotado(natural)) {
			return false;
		}
		const i = this.primeraVacia(natural);
		if (i === null) {
			this.paso('hueco.ninguno', { clave: dato, m: this.m });
			return false;
		}
		if (this.cabeEn(natural, i)) {
			this.entrar(dato, i, i === natural ? 'insertar.directa' : 'insertar.cerca');
			return true;
		}
		this.hueco = i;
		this.salto = { de: natural, a: i, medida: true };
		this.paso('hueco.lejos', { clave: dato, natural, i, pasos: this.distancia(natural, i), total: this.vecindario }, { activo: [`t[${i}]`] }, { respuesta: 1 });
		while (!this.cabeEn(natural, this.hueco)) {
			if (!this.acercar()) {
				this.paso('salto.nadie', { clave: dato }, { error: [`t[${this.hueco}]`] });
				return false;
			}
		}
		this.entrar(dato, this.hueco, 'insertar.entra');
		return true;
	}

	/** Mira casilla a casilla desde la natural hasta dar con una vacía. */
	primeraVacia(natural) {
		for (let d = 0; d < this.m; d++) {
			const i = (natural + d) % this.m;
			this.contar('sondeos');
			if (this.casillas[i] === null) {
				return i;
			}
		}
		return null;
	}

	/**
	 * Un salto del hueco hacia atrás. Entre las claves que tiene justo antes, de la
	 * más lejana a la más cercana, busca una que pueda ocuparlo sin salirse de su
	 * vecindario. Devuelve false si no la hay.
	 */
	acercar() {
		const { hueco, m } = this;
		for (let d = this.vecindario - 1; d > 0; d--) {
			const i = (hueco - d + m) % m;
			const otra = this.casillas[i];
			const suya = this.naturalDe(otra.v);
			const datos = { otra, i, suya, hueco, pasos: this.distancia(suya, hueco) };
			this.mapaAbierto = suya;
			if (this.cabeEn(suya, hueco)) {
				this.saltar(datos);
				return true;
			}
			this.salto = { de: suya, a: hueco, medida: true, imposible: true };
			this.paso('salto.no', datos, { comparando: [otra] }, { respuesta: 1 });
		}
		this.mapaAbierto = null;
		this.salto = null;
		return false;
	}

	saltar({ otra, i, suya, hueco, pasos }) {
		this.casillas[hueco] = otra;
		this.casillas[i] = null;
		this.contar('movimientos');
		this.hueco = i;
		this.salto = { de: i, a: hueco };
		this.paso('salto.si', { otra, i, suya, hueco, pasos: enPasos(pasos) }, { activo: [otra] }, { respuesta: 0 });
		this.marcar(suya, i, false);
		this.marcar(suya, hueco, true);
		const { natural } = this.viaje;
		const lejos = this.distancia(natural, this.hueco);
		this.paso(this.cabeEn(natural, i) ? 'salto.mapa' : 'salto.mapa.lejos', { otra, i, suya, hueco, natural, lejos }, { activo: [`mapa[${i}]`, `mapa[${hueco}]`] });
	}

	/** Deja la clave en su sitio y después lo apunta en el mapa de su casilla natural. */
	entrar(dato, i, clave) {
		const { natural } = this.viaje;
		this.casillas[i] = dato;
		this.salto = i === natural || this.hueco !== null ? null : { de: natural, a: i, medida: true };
		this.hueco = null;
		this.mapaAbierto = natural;
		this.paso(clave, { clave: dato, i, natural, pasos: enPasos(this.distancia(natural, i)) }, { nuevo: [dato] });
		this.salto = null;
		this.marcar(natural, i, true);
		this.paso('insertar.marca', { clave: dato, i, natural }, { nuevo: [`mapa[${i}]`] });
	}

	// ---- Crecer ---------------------------------------------------------------

	/** Pasa todas las claves a una tabla con el doble de casillas. Solo una vez: más no cabrían en el dibujo. */
	crecer(dato) {
		const antes = this.m;
		if (antes > this.base) {
			this.paso('crecer.no', { clave: dato }, { descartado: [dato] });
			return false;
		}
		const { claves } = this;
		const resto = this.viaje.natural;
		this.terminar();
		this.estrenar(2 * antes);
		this.fuera = [...claves, dato];
		this.paso('crecer.tabla', { antes, m: this.m });
		this.fuera = [dato];
		claves.forEach(d => this.recolocar(d));
		this.paso('crecer.reparte', { antes, m: this.m, resto, otroResto: resto + antes, clave: dato });
		this.fuera = [];
		return true;
	}

	/** Vuelve a meter una clave sin contar los pasos. En el doble de casillas siempre hay sitio. */
	recolocar(dato) {
		const { grabador } = this;
		this.grabador = null;
		this.partir(dato);
		this.acomodar(dato);
		this.terminar();
		this.grabador = grabador;
	}

	// ---- Buscar ---------------------------------------------------------------

	buscar({ clave }) {
		const i = this.localizar(clave, 'se busca');
		if (i !== null) {
			this.paso('buscar.si', { clave: this.casillas[i], i, n: this.cuenta.sondeos }, { encontrado: [this.casillas[i]] });
		}
		this.terminar();
	}

	/** Mira solo las casillas marcadas. Devuelve la de la clave, o null después de contar que no está. */
	localizar(clave, papel) {
		const dato = this.dato(clave);
		this.partir(dato, papel);
		const { natural } = this.viaje;
		const donde = this.marcadas(natural);
		const datos = { clave: dato, natural, donde: enumerar(donde), total: this.vecindario };
		this.mapaAbierto = natural;
		if (donde.length === 0) {
			this.paso('buscar.mapaVacio', datos, {}, { respuesta: 0 });
			return null;
		}
		this.paso('buscar.mapa', datos, { activo: donde.map(i => `mapa[${i}]`) }, { respuesta: this.queMirar(natural, donde) });
		for (const i of donde) {
			const otra = this.casillas[i];
			this.contar('sondeos');
			if (otra.v === clave) {
				return i;
			}
			this.paso('buscar.otra', { ...datos, otra, i }, { comparando: [otra] });
		}
		this.paso('buscar.no', { ...datos, n: donde.length });
		return null;
	}

	/** Opciones para «¿qué casillas hay que mirar?». Sin las que darían el mismo recorrido. */
	queMirar(natural, donde) {
		const seguidas = this.casillas.findIndex((_, d) => this.casillas[(natural + d) % this.m] === null);
		const mismoTramo = donde.length === seguidas && donde.every((i, k) => this.distancia(natural, i) === k);
		const opciones = [
			donde.length === 1 ? `Solo ${enumerar(donde)}` : enumerar(donde).replace('la', 'La'),
			...(donde.length < this.vecindario ? [`Las ${this.vecindario} de su vecindario`] : []),
			...(mismoTramo ? [] : [`Todas, desde la ${natural} hasta la primera vacía`])
		];
		return opciones.length > 1 ? { correcta: 0, opciones } : undefined;
	}

	// ---- Eliminar -------------------------------------------------------------

	eliminar({ clave }) {
		const i = this.localizar(clave, 'se elimina');
		if (i !== null) {
			this.quitar(i);
		}
		this.terminar();
	}

	quitar(i) {
		const dato = this.casillas[i];
		const { natural } = this.viaje;
		this.paso('eliminar.esta', { clave: dato, i }, { borrar: [dato] });
		this.viaje = null;
		this.casillas[i] = null;
		this.paso('eliminar.saca', { clave: { texto: dato.v }, i }, { activo: [`t[${i}]`] }, { respuesta: 1 });
		this.marcar(natural, i, false);
		this.paso('eliminar.mapa', { clave: { texto: dato.v }, i, natural }, { activo: [`mapa[${i}]`] });
	}

	vaciar() {
		this.estrenar(this.base);
		this.paso('vaciar', { m: this.m });
	}

	// ---- El estado en palabras --------------------------------------------------

	describir() {
		const { claves, m } = this;
		if (claves.length === 0) {
			return `Tabla de ${m} casillas, todas vacías.`;
		}
		const ocupadas = this.casillas.flatMap((dato, i) => (dato ? [`${i}: ${dato.v}`] : []));
		const mapas = this.mapas.flatMap((_, i) => (this.marcadas(i).length ? [`el de la ${i} señala ${enumerar(this.marcadas(i))}`] : []));
		return `Tabla de ${m} casillas. Claves: ${claves.length}. ${ocupadas.join(', ')}. ${mapas.length ? `Mapas: ${mapas.join('; ')}.` : 'Los mapas todavía no tienen marcas.'}`;
	}
}
