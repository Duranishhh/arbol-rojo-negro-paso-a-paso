import { Modelo } from '../../../nucleo/modelo.js';
import { enumerar } from '../../../nucleo/textos.js';

/** Cifras con las que se escribe una clave en binario: caben las de 0 a 127. */
export const CIFRAS = 7;
/** Bits que puede llegar a mirar el directorio: con 4 son 16 entradas, lo que admite el dibujo. */
export const TOPE = 4;

/** Los últimos bits de un número, como número: el resto de dividirlo entre 2, 4, 8... */
export const finalDe = (numero, bits) => numero % 2 ** bits;
/** Un número en binario, con ceros delante hasta tener esas cifras. */
export const enBinario = (numero, cifras = CIFRAS) => numero.toString(2).padStart(cifras, '0');

/**
 * Hash extensible. Un directorio señala a las cubetas y se consulta con los
 * últimos bits de la clave. Cuando una cubeta se llena se divide solo esa, y el
 * directorio se duplica únicamente si le falta un bit para distinguir las mitades.
 *
 * global: bits que mira el directorio, que tiene por tanto 2 elevado a global entradas.
 * Cada cubeta guarda sus claves, en qué acaban todas (final) y con cuántos bits
 * se distingue de las demás (local).
 */
export class HashExtensible extends Modelo {
	crear({ capacidad = 4 } = {}) {
		this.capacidad = capacidad;
		this.global = 1;
		this.directorio = [this.cubeta(0, 1), this.cubeta(1, 1)];
		// La clave de la operación en curso.
		this.actual = null;
		// Mientras se reparte una cubeta: sus dos mitades, a la vista con el bit que las separa.
		this.reparto = null;
		// Una cubeta a la que no señala ninguna entrada: aún no, o ya no.
		this.suelta = null;
	}

	cubeta(final, local) {
		return { id: this.id('c'), final, local, claves: [] };
	}

	// ---- De la clave a su cubeta ------------------------------------------------

	cubetaDe(clave) {
		return this.directorio[finalDe(clave, this.global)];
	}

	/** Pasa la clave a binario, se queda con el final y lee la cubeta a la que lleva. */
	localizar(clave) {
		this.actual = this.dato(clave);
		this.paso('mirar', {
			clave: this.actual, binario: enBinario(clave), bits: this.global, entrada: this.entrada(finalDe(clave, this.global)), suma: potencias(clave)
		}, { activo: [`dir[${finalDe(clave, this.global)}]`] }, { respuesta: this.candidatas(clave) });
		this.contar('lecturas');
		const cubeta = this.cubetaDe(clave);
		return { cubeta, dato: cubeta.claves.find(d => d.v === clave) };
	}

	/** Las opciones de la pregunta. Una es el principio de la clave, que se confunde con el final. */
	candidatas(clave) {
		const g = this.global;
		const buena = finalDe(clave, g);
		const posibles = [buena, Math.floor(clave / 2 ** (CIFRAS - g)), 2 ** g - 1 - buena, (buena + 1) % 2 ** g];
		const elegidas = [...new Set(posibles)].slice(0, 3).sort((a, b) => a - b);
		return { correcta: elegidas.indexOf(buena), opciones: elegidas.map(e => `A la ${enBinario(e, g)}`) };
	}

	entrada(i) {
		return { texto: enBinario(i, this.global), id: `dir[${i}]` };
	}

	/** «…00»: con los puntos no se confunde con una clave. */
	nombre(cubeta) {
		return { texto: '…' + enBinario(cubeta.final, cubeta.local), id: cubeta.id };
	}

	/** Solo los bits en que acaban sus claves. */
	bitsDe(cubeta) {
		return { texto: enBinario(cubeta.final, cubeta.local), id: cubeta.id };
	}

	// ---- Buscar -----------------------------------------------------------------

	buscar({ clave }) {
		const { cubeta, dato } = this.localizar(clave);
		if (dato) {
			this.paso('buscar.si', { clave: dato, cubeta: this.nombre(cubeta), claves: this.claves().length }, { encontrado: [dato] });
		}
		else {
			this.noEsta(cubeta);
		}
		this.terminar();
	}

	noEsta(cubeta) {
		this.paso('buscar.no', { clave: this.actual, cubeta: this.nombre(cubeta) }, { descartado: [cubeta] }, { respuesta: 1 });
	}

	// ---- Insertar ---------------------------------------------------------------

	insertar({ clave }) {
		const { cubeta, dato } = this.localizar(clave);
		if (dato) {
			this.paso('insertar.repetida', { clave: dato }, { encontrado: [dato] });
		}
		else if (this.estaLlena(cubeta) && this.acabanIgual(cubeta, clave)) {
			this.paso('insertar.tope', { clave: this.actual, cubeta: this.nombre(cubeta), tope: TOPE, final: enBinario(finalDe(clave, TOPE), TOPE) }, { error: [cubeta] });
		}
		else {
			this.hacerSitio(clave);
			this.guardar(clave);
		}
		this.terminar();
	}

	estaLlena(cubeta) {
		return cubeta.claves.length >= this.capacidad;
	}

	/** Si acaban igual hasta donde llega el dibujo, ninguna división las separaría. */
	acabanIgual(cubeta, clave) {
		return cubeta.claves.every(d => finalDe(d.v, TOPE) === finalDe(clave, TOPE));
	}

	/** Divide la cubeta de la clave hasta que tenga una plaza libre. Casi siempre basta con una vez. */
	hacerSitio(clave) {
		for (let veces = 0; this.estaLlena(this.cubetaDe(clave)); veces++) {
			const cubeta = this.cubetaDe(clave);
			const falta = cubeta.local === this.global;
			if (veces === 0) {
				this.contarQueNoCabe(cubeta, falta);
			}
			else {
				this.paso('llena.otraVez', { clave: this.actual, cubeta: this.nombre(cubeta) }, { activo: [cubeta] });
			}
			if (falta) {
				this.duplicar();
			}
			this.dividir(cubeta);
		}
	}

	contarQueNoCabe(cubeta, falta) {
		const entradas = this.entradasDe(cubeta);
		this.paso(falta ? 'llena.duplicar' : 'llena.dividir', {
			clave: this.actual, cubeta: this.nombre(cubeta), entrada: this.entrada(entradas[0]), cuantas: entradas.length, local: cubeta.local, global: this.global
		}, { activo: [cubeta] }, { respuesta: falta ? 1 : 0 });
	}

	/** La mitad nueva del directorio es una copia: solo se escriben enlaces, no se mueve ninguna clave. */
	duplicar() {
		const antes = this.directorio.length;
		this.directorio = [...this.directorio, ...this.directorio];
		this.global++;
		this.contar('duplicaciones');
		const vieja = finalDe(this.actual.v, this.global - 1);
		this.paso('duplicar', { antes, ahora: 2 * antes, nueva: this.entrada(vieja + antes), vieja: this.entrada(vieja) }, { nuevo: this.segundaMitad() });
	}

	segundaMitad() {
		const mitad = this.directorio.length / 2;
		return this.directorio.slice(mitad).map((_, i) => `dir[${mitad + i}]`);
	}

	/** Reparte una cubeta en dos según un bit más, el que va delante de los que ya compartían. */
	dividir(vieja) {
		const nueva = this.cubeta(vieja.final + 2 ** vieja.local, vieja.local + 1);
		vieja.local++;
		this.reparto = { vieja, nueva };
		this.suelta = nueva;
		this.contar('divisiones');
		this.paso('dividir.crear', { vieja: this.bitsDe(vieja), nueva: this.bitsDe(nueva) }, { nuevo: [nueva] });
		this.repartir(vieja, nueva);
		this.redirigir(vieja, nueva);
		this.reparto = null;
	}

	repartir(vieja, nueva) {
		const pasan = vieja.claves.filter(d => finalDe(d.v, nueva.local) === nueva.final);
		const quedan = vieja.claves.filter(d => !pasan.includes(d));
		vieja.claves = quedan;
		nueva.claves = pasan;
		this.contar('movimientos', pasan.length);
		const clave = pasan.length === 0 ? 'repartir.ninguna' : quedan.length === 0 ? 'repartir.todas' : 'repartir';
		this.paso(clave, { pasan, quedan, vieja: this.bitsDe(vieja), nueva: this.bitsDe(nueva) }, { activo: pasan });
	}

	redirigir(vieja, nueva) {
		const cambian = this.directorio.map((_, i) => i).filter(i => finalDe(i, nueva.local) === nueva.final);
		const siguen = this.entradasDe(vieja).filter(i => !cambian.includes(i));
		cambian.forEach(i => { this.directorio[i] = nueva; });
		this.suelta = null;
		this.contar('enlaces', cambian.length);
		this.paso(cambian.length === 1 ? 'redirigir.una' : 'redirigir.varias', {
			entradas: cambian.map(i => this.entrada(i)), final: this.bitsDe(nueva)
		}, { activo: cambian.map(i => `dir[${i}].sig`) }, { respuesta: this.opcionesDeEntradas(cambian, siguen) });
	}

	/** La buena no está siempre en el mismo sitio. */
	opcionesDeEntradas(cambian, siguen) {
		const correcta = this.claves().length % 2;
		const mitades = correcta === 0 ? [cambian, siguen] : [siguen, cambian];
		return { correcta, opciones: [...mitades.map(indices => enumerar(indices.map(i => this.entrada(i).texto))), 'Todas las que señalaban a la vieja'] };
	}

	/** Pone la clave en su cubeta, que ya tiene sitio. */
	guardar(clave) {
		const cubeta = this.cubetaDe(clave);
		const nuevo = this.copia(this.actual);
		cubeta.claves.push(nuevo);
		this.paso(this.cuenta.divisiones ? 'insertar.ahoraSi' : 'insertar.cabe', { clave: nuevo, entrada: this.entrada(finalDe(clave, this.global)), cubeta: this.nombre(cubeta) }, { nuevo: [nuevo] });
	}

	// ---- Insertar varias ----------------------------------------------------------

	/** Añade muchas de una vez, con un solo paso por clave. */
	cargar({ claves }) {
		for (const clave of claves) {
			const antes = { global: this.global, divisiones: this.cuenta.divisiones || 0, repetida: this.valores().includes(clave) };
			this.enSilencio(() => this.insertar({ clave }));
			const dato = this.claves().find(d => d.v === clave);
			const datos = {
				clave: dato || { texto: clave }, cubeta: this.nombre(this.cubetaDe(clave)), veces: (this.cuenta.divisiones || 0) - antes.divisiones,
				entradas: this.directorio.length, final: enBinario(finalDe(clave, TOPE), TOPE)
			};
			this.paso(this.resultado(antes, dato), datos, { [antes.repetida ? 'encontrado' : dato ? 'nuevo' : 'error']: [dato || this.cubetaDe(clave)] });
		}
		this.paso('cargar.fin', { claves: this.claves().length, cubetas: this.cubetas().length, entradas: this.directorio.length });
	}

	resultado({ global, divisiones, repetida }, dato) {
		if (repetida) { return 'cargar.repetida'; }
		if (!dato) { return 'cargar.tope'; }
		if (this.global > global) { return 'cargar.duplica'; }
		return this.cuenta.divisiones > divisiones ? 'cargar.divide' : 'cargar.entra';
	}

	enSilencio(hacer) {
		const { grabador } = this;
		this.grabador = null;
		try {
			hacer();
		}
		finally {
			this.grabador = grabador;
		}
	}

	// ---- Eliminar -----------------------------------------------------------------

	eliminar({ clave }) {
		const { cubeta, dato } = this.localizar(clave);
		if (dato) {
			this.paso('eliminar.esta', { clave: dato, cubeta: this.nombre(cubeta) }, { borrar: [dato] });
			cubeta.claves = cubeta.claves.filter(d => d !== dato);
			this.paso('eliminar.sale', { clave: { texto: clave }, cubeta: this.nombre(cubeta), quedan: cubeta.claves.length }, { activo: [cubeta] });
			this.actual = null;
			this.juntar(cubeta);
			this.reducir();
		}
		else {
			this.noEsta(cubeta);
		}
		this.terminar();
	}

	/** La que se separó de esta en su última división: acaban igual salvo por un bit. */
	parejaDe(cubeta) {
		const bit = 2 ** (cubeta.local - 1);
		return this.directorio[cubeta.final >= bit ? cubeta.final - bit : cubeta.final + bit];
	}

	/** Deshace divisiones mientras la cubeta o su pareja estén vacías. */
	juntar(cubeta) {
		while (cubeta.local > 1) {
			const pareja = this.parejaDe(cubeta);
			if (cubeta.claves.length > 0 && pareja.claves.length > 0) {
				return;
			}
			if (pareja.local > cubeta.local) {
				if (cubeta.claves.length === 0) {
					this.paso('juntar.no', { cubeta: this.nombre(cubeta), pareja: { texto: '…' + enBinario(finalDe(pareja.final, cubeta.local), cubeta.local) } }, { activo: [cubeta] }, { respuesta: 1 });
				}
				return;
			}
			const [vacia, queda] = cubeta.claves.length === 0 ? [cubeta, pareja] : [pareja, cubeta];
			this.absorber(vacia, queda);
			cubeta = queda;
		}
	}

	absorber(vacia, queda) {
		const cambian = this.entradasDe(vacia);
		cambian.forEach(i => {
			this.directorio[i] = queda;
			this.contar('enlaces');
		});
		this.suelta = vacia;
		this.contar('fusiones');
		this.paso('juntar.senala', { vacia: this.nombre(vacia), queda: this.nombre(queda), cuantas: cambian.length }, { activo: [queda], borrar: [vacia] });
		this.suelta = null;
		queda.local--;
		queda.final = finalDe(queda.final, queda.local);
		this.paso('juntar.libera', { queda: this.bitsDe(queda), local: queda.local }, { activo: [queda] });
	}

	/** Si ninguna cubeta necesita el último bit, las dos mitades del directorio son iguales. */
	reducir() {
		while (this.global > 1 && this.cubetas().every(c => c.local < this.global)) {
			const antes = this.directorio.length;
			this.paso('reducir.sobra', { global: this.global }, { borrar: this.segundaMitad() });
			this.directorio = this.directorio.slice(0, antes / 2);
			this.global--;
			this.paso('reducir', { antes, ahora: antes / 2 }, {});
		}
	}

	// ---- Lo demás -------------------------------------------------------------------

	vaciar() {
		this.crear({ capacidad: this.capacidad });
		this.paso('vaciar');
	}

	terminar() {
		this.actual = null;
	}

	/** Las cubetas señaladas por alguna entrada, sin repetir. */
	cubetas() {
		return [...new Set(this.directorio)];
	}

	entradasDe(cubeta) {
		return this.directorio.map((_, i) => i).filter(i => this.directorio[i] === cubeta);
	}

	claves() {
		return this.cubetas().flatMap(c => c.claves);
	}

	valores() {
		return this.claves().map(d => d.v);
	}

	describir() {
		const cubetas = this.cubetas().map(c => `Acaban en ${this.bitsDe(c).texto}: ${c.claves.map(d => d.v).join(', ') || 'ninguna'}.`);
		return `Directorio de ${this.directorio.length} entradas. ${cubetas.join(' ')}`;
	}
}

/** 20 → «16 + 4»: de dónde sale su escritura en binario. */
function potencias(numero) {
	const partes = [];
	for (let p = 2 ** (CIFRAS - 1); p >= 1; p /= 2) {
		if (Math.floor(numero / p) % 2 === 1) {
			partes.push(p);
		}
	}
	return partes.join(' + ') || '0';
}
