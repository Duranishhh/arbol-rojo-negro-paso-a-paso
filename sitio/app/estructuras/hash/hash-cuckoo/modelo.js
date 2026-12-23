import { Modelo } from '../../../nucleo/modelo.js';

/** Tamaños de cada tabla. Al ampliar se pasa al siguiente. */
export const TAMANOS = [7, 11, 13];
/** Las cuentas de partida: en la A, lo que sobra; en la B, las veces que cabe. */
const DE_PARTIDA = { a: 0, b: 0 };
const MAYOR_FACTOR = 5;

const laOtra = tabla => (tabla === 'A' ? 'B' : 'A');
const comoTexto = cuentas => `${cuentas.a} ${cuentas.b}`;

/**
 * Dos tablas del mismo tamaño y una cuenta para cada una: toda clave tiene una casa
 * en la A y otra en la B, y no puede estar en ningún otro sitio.
 *
 * Al dividir la clave entre el tamaño salen las veces que cabe y lo que sobra:
 *   casa en A = sobra + a × veces      casa en B = veces + b × sobra
 * (el resultado, si se pasa, se vuelve a dividir). Cambiar a y b es cambiar las cuentas.
 */
export class HashCuckoo extends Modelo {
	crear({ casillas = 7 } = {}) {
		this.m = casillas;
		this.cuentas = DE_PARTIDA;
		this.limpiarTablas();
		// La clave que está fuera de las tablas, o la última que ha entrado.
		this.viaje = null;
		// Las que esperan mientras se rehace. Al colocar una, su hueco se queda vacío.
		this.pendientes = [];
		this.desalojos = null;
		// Las claves que no caben entre todas, solo mientras se señalan.
		this.conflicto = null;
	}

	limpiarTablas() {
		this.tablas = { A: Array(this.m).fill(null), B: Array(this.m).fill(null) };
	}

	get claves() {
		return [...this.tablas.A, ...this.tablas.B].filter(Boolean);
	}

	/** Desalojos que se permiten antes de rendirse. */
	get tope() {
		return this.m;
	}

	// ---- Las dos casas --------------------------------------------------------

	/** Los números de la cuenta de una clave en una tabla. */
	cuentaDe(tabla, clave, cuentas = this.cuentas) {
		const veces = Math.floor(clave / this.m);
		const sobra = clave % this.m;
		const [base, factor, resto] = tabla === 'A' ? [sobra, cuentas.a, veces] : [veces, cuentas.b, sobra];
		const suma = base + factor * resto;
		return { base, factor, resto, suma, casa: suma % this.m };
	}

	casa(tabla, clave, cuentas) {
		return this.cuentaDe(tabla, clave, cuentas).casa;
	}

	/** La tabla en la que está una clave, o null. Solo hay dos casillas que mirar. */
	tablaDe(clave) {
		return ['A', 'B'].find(t => this.tablas[t][this.casa(t, clave)]?.v === clave) ?? null;
	}

	presentar(dato, papel) {
		const { m } = this;
		const [a, b] = [this.casa('A', dato.v), this.casa('B', dato.v)];
		const datos = { clave: dato, m, a, b, ultima: m - 1, veces: Math.floor(dato.v / m), sobra: dato.v % m };
		this.viaje = { dato, papel };
		if (comoTexto(this.cuentas) !== comoTexto(DE_PARTIDA) || datos.veces >= m) {
			this.paso('casas.cuenta', datos, { activo: [`A[${a}]`, `B[${b}]`] });
			return;
		}
		const parejas = [[a, b], [b, a], [a, (b + 1) % m]];
		this.paso('casas.division', datos, { activo: [`A[${a}]`, `B[${b}]`] }, { respuesta: opciones(parejas.map(([x, y]) => `La ${x} de la A y la ${y} de la B`)) });
	}

	// ---- Insertar -------------------------------------------------------------

	insertar({ clave }) {
		const dato = this.dato(clave);
		this.presentar(dato, 'quiere entrar');
		this.contar('sondeos', 2);
		const donde = this.tablaDe(clave);
		if (donde) {
			const igual = this.tablas[donde][this.casa(donde, clave)];
			this.viaje.dentro = true;
			this.paso('insertar.repetida', { clave: igual, i: this.casa(donde, clave), tabla: donde }, { encontrado: [igual] });
		}
		else if (this.claves.length === this.m) {
			this.pasarDeLaMitad(dato);
		}
		else {
			this.meter(dato);
		}
		this.terminar();
	}

	/** Con más de media tabla ocupada las cadenas dejan de acabar bien: antes, se amplía. */
	pasarDeLaMitad(dato) {
		const datos = { clave: dato, n: this.m, total: 2 * this.m };
		if (!this.mayor) {
			this.paso('insertar.llena', datos, { descartado: [dato] });
			return;
		}
		this.paso('ampliar.mitad', datos, {}, { respuesta: 1 });
		this.rehacerOVolver([...this.claves, dato], this.guardarEstado(), { ampliar: true });
	}

	meter(dato) {
		const todas = [...this.claves, dato];
		const antes = this.guardarEstado();
		if (this.encadenar(dato)) {
			return;
		}
		this.contarTope(todas);
		this.rehacerOVolver(todas, antes);
	}

	guardarEstado() {
		return { cuentas: this.cuentas, m: this.m, tablas: { A: [...this.tablas.A], B: [...this.tablas.B] } };
	}

	/** Rehace la tabla. Si no hay manera, la deja como estaba, y la clave nueva (la última) no entra. */
	rehacerOVolver(todas, antes, opcionesRehacer) {
		if (this.rehacer(todas, opcionesRehacer)) {
			return;
		}
		const dato = todas.at(-1);
		const { m } = this;
		Object.assign(this, antes);
		this.pendientes = [];
		this.desalojos = null;
		this.viaje = { dato, papel: 'se queda fuera', quieta: true };
		this.paso('rehacer.imposible', { clave: dato, m }, { descartado: [dato] });
	}

	/**
	 * La clave entra siempre en su casa. Si había otra, sale y se va a su casa de la
	 * otra tabla, donde puede pasar lo mismo. Devuelve false si se llega al tope.
	 */
	encadenar(dato) {
		let clave = dato;
		let tabla = 'A';
		this.desalojos = 0;
		for (;;) {
			const i = this.casa(tabla, clave.v);
			const otra = this.tablas[tabla][i];
			const cual = this.desalojos === 0 ? 'insertar' : 'mudanza';
			this.tablas[tabla][i] = clave;
			if (!otra) {
				this.viaje = { dato: clave, dentro: true };
				this.paso(`${cual}.libre`, { clave, tabla, i, n: this.desalojos }, { nuevo: [clave] });
				return true;
			}
			this.desalojos++;
			this.contar('desalojos');
			this.viaje = { dato: otra, papel: 'desalojada', tabla, i, quieta: this.desalojos === 1 };
			this.paso(`${cual}.echa`, { clave, otra, tabla, i, hacia: laOtra(tabla), j: this.casa(laOtra(tabla), otra.v), n: this.desalojos }, { nuevo: [clave], activo: [otra] }, cual === 'insertar' ? { respuesta: 0 } : {});
			if (this.desalojos === this.tope) {
				this.viaje.quieta = false;
				return false;
			}
			if (this.desalojos === 1) {
				this.contarOtraCasa(otra, tabla);
			}
			clave = otra;
			tabla = laOtra(tabla);
			this.contar('sondeos');
		}
	}

	contarOtraCasa(clave, de) {
		const { m } = this;
		const hacia = laOtra(de);
		const i = this.casa(hacia, clave.v);
		const [veces, sobra] = [Math.floor(clave.v / m), clave.v % m];
		const sencilla = comoTexto(this.cuentas) === comoTexto(DE_PARTIDA) && veces < m;
		const casillas = [`La ${i} de la ${hacia}`, `La ${sobra} de la ${hacia}`, `La ${(sobra + 1) % m} de la ${de}`];
		this.viaje.quieta = false;
		this.paso('otraCasa', { clave, de, hacia, i, m, veces, sobra }, { activo: [clave] }, sencilla ? { respuesta: opciones(casillas) } : {});
	}

	// ---- El tope --------------------------------------------------------------

	/**
	 * Las claves enredadas con una: las que comparten casa con ella, las que comparten
	 * casa con esas, y así. Si son más que las casillas que tienen entre todas, no caben.
	 */
	enredo(clave, todas, cuentas = this.cuentas) {
		const casas = d => [`A[${this.casa('A', d.v, cuentas)}]`, `B[${this.casa('B', d.v, cuentas)}]`];
		const casillas = new Set(casas(clave));
		const claves = new Set([clave]);
		for (let antes = 0; antes !== claves.size;) {
			antes = claves.size;
			for (const d of todas.filter(d => casas(d).some(c => casillas.has(c)))) {
				claves.add(d);
				casas(d).forEach(c => casillas.add(c));
			}
		}
		return { claves: [...claves], casillas: [...casillas] };
	}

	caben(todas, cuentas) {
		return todas.every(d => {
			const { claves, casillas } = this.enredo(d, todas, cuentas);
			return claves.length <= casillas.length;
		});
	}

	contarTope(todas) {
		const { dato } = this.viaje;
		const { claves, casillas } = this.enredo(dato, todas);
		if (claves.length <= casillas.length) {
			this.paso('tope.largo', { clave: dato, n: this.desalojos }, { error: [dato] });
			return;
		}
		this.conflicto = claves.map(d => d.id);
		this.paso('tope.ciclo', { clave: dato, n: this.desalojos, cuantas: claves.length, casillas: casillas.length }, { error: claves }, { respuesta: 1 });
		this.conflicto = null;
	}

	// ---- Rehacer --------------------------------------------------------------

	get mayor() {
		return TAMANOS.find(t => t > this.m);
	}

	/** Saca todas las claves y las vuelve a meter con otras cuentas, hasta que quepan. */
	rehacer(todas, { ampliar = false } = {}) {
		const probadas = [comoTexto(this.cuentas)];
		for (;;) {
			const cuentas = ampliar ? DE_PARTIDA : this.elegirCuentas(todas, probadas);
			if (!cuentas && !this.mayor) {
				return false;
			}
			if (!cuentas) {
				this.paso('ampliar.sinCuentas', { m: this.m });
				ampliar = true;
				continue;
			}
			this.sacar(todas);
			if (ampliar) {
				this.m = this.mayor;
				this.limpiarTablas();
				probadas.length = 0;
			}
			this.cuentas = cuentas;
			probadas.push(comoTexto(cuentas));
			this.paso(ampliar ? 'ampliar.tablas' : 'rehacer.cuentas', { m: this.m, ultima: this.m - 1, ...this.reglas() });
			ampliar = false;
			if (this.reponer(todas)) {
				return true;
			}
		}
	}

	/** Unas cuentas sin probar, al azar. Null si ninguna puede dar sitio a todas. */
	elegirCuentas(todas, probadas) {
		const posibles = [];
		for (let a = 0; a <= MAYOR_FACTOR; a++) {
			for (let b = 0; b <= MAYOR_FACTOR; b++) {
				// Si a × b deja 1, las dos cuentas van a la par: coincidir en una es coincidir en la otra.
				if ((a * b) % this.m !== 1 && !probadas.includes(comoTexto({ a, b }))) {
					posibles.push({ a, b });
				}
			}
		}
		return posibles.some(c => this.caben(todas, c)) ? posibles[this.azar(posibles.length)] : null;
	}

	/** Las cuentas de cada tabla, dichas con palabras. */
	reglas() {
		const { a, b } = this.cuentas;
		return {
			reglaA: `lo que sobra${a ? ` + ${a} × las veces` : ''}`,
			reglaB: `las veces que cabe${b ? ` + ${b} × lo que sobra` : ''}`
		};
	}

	sacar(todas) {
		this.limpiarTablas();
		this.viaje = null;
		this.desalojos = null;
		this.pendientes = [...todas];
		this.paso('rehacer.saca', { n: todas.length, nueva: todas.at(-1) });
	}

	/** Mete todas otra vez, con un paso por clave. Devuelve false si alguna llega al tope. */
	reponer(todas) {
		for (const [k, dato] of todas.entries()) {
			this.pendientes[k] = null;
			this.contar('sondeos');
			if (!this.enSilencio(() => this.encadenar(dato))) {
				this.paso('rehacer.falla', { clave: dato, n: this.desalojos }, { error: [this.viaje.dato] });
				return false;
			}
			const n = this.desalojos;
			this.viaje = { dato, dentro: true };
			this.paso(n === 0 ? 'rehacer.entra' : 'rehacer.desaloja', { clave: dato, i: this.casa('A', dato.v), n }, { nuevo: [dato] });
		}
		this.viaje = null;
		this.desalojos = null;
		this.paso('rehacer.fin', { n: todas.length });
		this.pendientes = [];
		return true;
	}

	enSilencio(tarea) {
		const { grabador } = this;
		this.grabador = null;
		try {
			return tarea();
		}
		finally {
			this.grabador = grabador;
		}
	}

	// ---- Buscar y eliminar ----------------------------------------------------

	buscar({ clave }) {
		const donde = this.localizar(clave, 'se busca');
		if (donde) {
			const { dato } = donde;
			this.paso(`buscar.en${donde.tabla}`, { clave: dato, i: donde.i }, { encontrado: [dato] });
		}
		this.terminar();
	}

	eliminar({ clave }) {
		const donde = this.localizar(clave, 'se elimina');
		if (donde) {
			const { dato, tabla, i } = donde;
			this.paso('eliminar.esta', { clave: dato, tabla, i }, { borrar: [dato] });
			this.tablas[tabla][i] = null;
			this.paso('eliminar.fin', { clave: { texto: clave }, tabla, i }, { activo: [`${tabla}[${i}]`] }, { respuesta: 0 });
		}
		this.terminar();
	}

	/** Mira las dos casas de la clave. Devuelve dónde está, o null después de contar que no está. */
	localizar(clave, papel) {
		const buscada = this.dato(clave);
		this.presentar(buscada, papel);
		for (const tabla of ['A', 'B']) {
			const i = this.casa(tabla, clave);
			const dato = this.tablas[tabla][i];
			this.contar('sondeos');
			if (dato?.v === clave) {
				this.viaje = { dato: buscada, dentro: true };
				return { tabla, i, dato };
			}
			const datos = { clave: buscada, i, j: this.casa('B', clave), otra: dato };
			// Si está en la B, el dibujo ya lo enseña: solo se pregunta cuando no está.
			const preguntar = tabla === 'A' && !dato && !this.tablaDe(clave);
			this.paso(`buscar.${dato ? 'otra' : 'vacia'}${tabla}`, datos, { comparando: [dato ?? `${tabla}[${i}]`] }, preguntar ? { respuesta: 1 } : {});
		}
		this.paso('buscar.no', { clave: buscada }, { descartado: [buscada] }, { respuesta: 0 });
		return null;
	}

	vaciar() {
		this.limpiarTablas();
		this.paso('vaciar');
	}

	terminar() {
		this.viaje = null;
		this.desalojos = null;
	}

	describir() {
		const contar = t => this.tablas[t].flatMap((d, i) => (d ? [`${d.v} en la ${i}`] : [])).join(', ') || 'vacía';
		return `Dos tablas de ${this.m} casillas. Tabla A: ${contar('A')}. Tabla B: ${contar('B')}.`;
	}
}

/** La primera es la buena. Se ordenan para que no salga siempre en el mismo sitio. */
function opciones(textos) {
	const buena = textos[0];
	const ordenadas = [...new Set(textos)].sort();
	return { correcta: ordenadas.indexOf(buena), opciones: ordenadas };
}
