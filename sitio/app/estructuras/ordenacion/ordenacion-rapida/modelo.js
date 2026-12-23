import { Ordenacion, nombreDe } from '../ordenacion-simple/modelo.js';
import { enumerar as enFrase } from '../../../nucleo/textos.js';

const largo = ({ desde, hasta }) => hasta - desde + 1;

/** Varios valores dentro de una frase: «2, 5 y 6». */
const enumerar = datos => enFrase(datos.map(nombreDe));

/**
 * Lo que comparten las dos variantes: sacar un tramo de la pila, elegir su pivote
 * y apuntar lo que queda a cada lado. Cada una define sitioDelPivote y repartir(),
 * que separa pequeños y grandes y devuelve los dos tramos que resultan.
 */
class Rapida extends Ordenacion {
	get estable() { return false; }

	crear({ pivote } = {}) {
		this.eleccion = pivote ?? this.sitioDelPivote;
		super.crear();
	}

	reiniciar() {
		const n = this.casillas.length;
		this.pendientes = n > 1 ? [this.nuevoTramo(0, n - 1)] : [];
		// El tramo que se está repartiendo y su pivote.
		this.tramo = null;
		this.pivote = null;
		// Hasta dónde llegan, dentro del tramo, los pequeños y los grandes ya separados.
		this.pequenos = null;
		this.grandes = null;
		// Los dos punteros de Hoare. En la otra variante no se usan.
		this.izq = null;
		this.der = null;
		this.definitivos = this.casillas.map(() => false);
		this.trabajo.tramos = 0;
	}

	nuevoTramo(desde, hasta) {
		return { id: this.id('t'), desde, hasta };
	}

	/** Un tramo de la pila, de principio a fin. */
	ronda() {
		if (this.trabajo.tramos === 0) {
			this.paso(this.claveIdea, {}, { activo: [this.pendientes[0]] });
		}
		this.trabajo.tramos++;
		this.tramo = this.pendientes.pop();
		if (largo(this.tramo) === 2) {
			this.ordenarPareja(this.tramo);
		}
		else {
			this.elegirPivote(this.tramo);
			this.apuntar(this.repartir(this.tramo));
		}
		this.soltarTramo();
		this.terminado = this.pendientes.length === 0;
	}

	soltarTramo() {
		this.tramo = this.pivote = this.pequenos = this.grandes = this.izq = this.der = null;
	}

	ordenarPareja({ desde, hasta }) {
		const [a, b] = [this.casillas[desde], this.casillas[hasta]];
		this.anotar('comparaciones');
		const alReves = a.v > b.v;
		if (alReves) {
			this.intercambiar(desde, hasta);
		}
		this.fijar(desde);
		this.fijar(hasta);
		this.paso(alReves ? 'pareja.cambia' : 'pareja.queda', { desde, hasta, a, b }, { encontrado: [a, b] });
	}

	fijar(posicion) {
		this.definitivos[posicion] = true;
		return this.casillas[posicion];
	}

	// ---- El pivote ----------------------------------------------------------------

	elegirPivote({ desde, hasta }) {
		const elegida = this.eleccion === 'mediana' ? this.medianaDeTres(desde, hasta) : this.elegirExtremo(desde, hasta);
		const destino = this.sitioDelPivote === 'ultimo' ? hasta : desde;
		if (elegida !== destino) {
			const otro = this.casillas[destino];
			this.intercambiar(elegida, destino);
			this.paso(`pivote.${this.sitioDelPivote}`, { pivote: this.pivote, otro }, { activo: [this.pivote] });
		}
	}

	elegirExtremo(desde, hasta) {
		const posicion = this.eleccion === 'ultimo' ? hasta : desde;
		this.pivote = this.casillas[posicion];
		this.paso(`tramo.${this.eleccion}`, { desde, hasta, pivote: this.pivote }, { activo: [this.pivote] });
		return posicion;
	}

	/** De tres valores repartidos por el tramo, el que quedaría en medio al ordenarlos. */
	medianaDeTres(desde, hasta) {
		const posiciones = [desde, (desde + hasta) >> 1, hasta];
		const tres = posiciones.map(i => this.casillas[i]);
		const [a, b, c] = tres;
		this.paso('tramo.mediana', { desde, hasta, a, b, c }, { comparando: tres });
		this.contar('comparaciones', 3);
		this.trabajo.comparaciones += 3;
		this.pivote = [...tres].sort((x, y) => x.v - y.v)[1];
		const cual = tres.indexOf(this.pivote);
		const seDistinguen = new Set(tres.map(d => d.v)).size === 3;
		this.paso('pivote.mediana', { a, b, c, pivote: this.pivote }, { activo: [this.pivote] }, seDistinguen ? { respuesta: cual } : {});
		return posiciones[cual];
	}

	// ---- La pila --------------------------------------------------------------------

	/** Lo que tenga dos valores o más queda pendiente. Un valor suelto ya está en su sitio. */
	apuntar([izquierda, derecha]) {
		const lados = [izquierda, derecha];
		const sueltos = lados.filter(t => largo(t) === 1).map(t => this.fijar(t.desde));
		// Primero el de la derecha: así el de la izquierda queda en la cima.
		const nuevos = [derecha, izquierda].filter(t => largo(t) > 1).map(t => this.nuevoTramo(t.desde, t.hasta));
		this.pendientes.push(...nuevos);
		this.contarLoQueQueda(sueltos, nuevos);
	}

	contarLoQueQueda(sueltos, nuevos) {
		const marcas = { nuevo: nuevos, encontrado: sueltos };
		if (nuevos.length === 2) {
			this.paso('quedan.dos', {}, marcas);
			return;
		}
		if (nuevos.length === 0) {
			this.paso('quedan.sueltos', { a: sueltos[0], b: sueltos[1] }, marcas);
			return;
		}
		const cuantos = largo(nuevos[0]);
		const [suelto] = sueltos;
		const clave = !suelto ? 'quedan.nadie' : cuantos > 2 ? 'quedan.casiTodos' : 'quedan.tramoYSuelto';
		this.paso(clave, { suelto, cuantos }, marcas);
	}

	describir() {
		const pendientes = [...this.pendientes].reverse().map(t => `de ${t.desde} a ${t.hasta}`).join(', ');
		return `${this.terminado ? 'Arreglo ordenado' : 'Arreglo'}: ${this.casillas.map(nombreDe).join(', ')}.${pendientes ? ` Tramos pendientes: ${pendientes}.` : ''}`;
	}
}

/**
 * Reparto de Lomuto: el pivote espera al final y se mira el resto de izquierda a
 * derecha. Los menores se van juntando al principio del tramo.
 */
export class Lomuto extends Rapida {
	get sitioDelPivote() { return 'ultimo'; }
	get claveIdea() { return 'idea.lomuto'; }
	get claveFin() { return 'fin.lomuto'; }

	repartir({ desde, hasta }) {
		// «frontera» es la casilla del primero que no es menor; ahí irá el próximo menor.
		let frontera = desde;
		let i = desde;
		while (i < hasta) {
			const esMenor = this.casillas[i].v < this.pivote.v;
			if (esMenor && frontera < i) {
				this.traerMenor(frontera++, i++, desde);
				continue;
			}
			// Los seguidos que no se mueven se cuentan juntos.
			const seguidos = this.seguidosIguales(i, hasta, esMenor);
			i += seguidos.length;
			frontera += esMenor ? seguidos.length : 0;
			this.separar(desde, frontera, i);
			this.contarQuietos(seguidos, esMenor);
		}
		return this.colocarPivote(desde, frontera, hasta);
	}

	separar(desde, frontera, i) {
		this.pequenos = { desde, hasta: frontera - 1 };
		this.grandes = { desde: frontera, hasta: i - 1 };
	}

	traerMenor(frontera, i, desde) {
		const [dato, otro] = [this.casillas[i], this.casillas[frontera]];
		this.anotar('comparaciones');
		this.intercambiar(frontera, i);
		this.separar(desde, frontera + 1, i + 1);
		this.paso('lomuto.cambia', { dato, otro, pivote: this.pivote }, { activo: [dato] }, { respuesta: 0 });
	}

	/** Los que siguen desde i y también son menores (o también no lo son). */
	seguidosIguales(i, hasta, esMenor) {
		const seguidos = [];
		while (i < hasta && (this.casillas[i].v < this.pivote.v) === esMenor) {
			this.anotar('comparaciones');
			seguidos.push(this.casillas[i++]);
		}
		return seguidos;
	}

	contarQuietos(seguidos, esMenor) {
		const [uno, varios] = esMenor ? ['lomuto.menor', 'lomuto.menores'] : ['lomuto.grande', 'lomuto.grandes'];
		this.paso(seguidos.length > 1 ? varios : uno, { dato: seguidos[0], valores: enumerar(seguidos), pivote: this.pivote }, { comparando: seguidos }, esMenor ? {} : { respuesta: 1 });
	}

	colocarPivote(desde, frontera, hasta) {
		const { pivote } = this;
		this.pequenos = { desde, hasta: frontera - 1 };
		this.grandes = { desde: frontera + 1, hasta };
		const tramos = [this.pequenos, this.grandes];
		if (frontera === hasta) {
			// Todos eran menores: no hay que moverlo. Se cuenta junto con lo que queda.
			this.fijar(hasta);
			return tramos;
		}
		const [menor, otro] = [this.casillas[frontera - 1], this.casillas[frontera]];
		this.intercambiar(frontera, hasta);
		this.fijar(frontera);
		const hayMenores = frontera > desde;
		this.paso(hayMenores ? 'lomuto.pivote' : 'lomuto.pivotePrimero', { pivote, menor, otro, posicion: frontera }, { encontrado: [pivote] }, hayMenores ? { respuesta: 1 } : {});
		return tramos;
	}

	contarLoQueQueda(sueltos, nuevos) {
		if (largo(this.grandes) === 0) {
			this.paso('quedan.todosMenores', { pivote: this.pivote, cuantos: largo(nuevos[0]) }, { nuevo: nuevos, encontrado: [this.pivote] });
			return;
		}
		super.contarLoQueQueda(sueltos, nuevos);
	}
}

/**
 * Reparto de Hoare: dos punteros salen de los extremos y cambian a los que están
 * en el lado equivocado, hasta que se cruzan. El pivote no queda en su sitio.
 */
export class Hoare extends Rapida {
	// Si se quedara el último y fuera el mayor, un lado saldría tan largo como el
	// tramo entero y no se acabaría nunca.
	get sitioDelPivote() { return 'primero'; }
	get claveIdea() { return 'idea.hoare'; }
	get claveFin() { return 'fin.hoare'; }

	repartir({ desde, hasta }) {
		this.pequenos = { desde, hasta: desde - 1 };
		this.grandes = { desde: hasta + 1, hasta };
		this.salir(desde);
		this.moverDerecho(hasta);
		while (this.izq < this.der) {
			this.cambiarParados();
			this.moverIzquierdo(this.izq + 1);
			this.moverDerecho(this.der - 1);
		}
		return this.cortar(desde, hasta);
	}

	salir(desde) {
		this.izq = desde;
		this.anotar('comparaciones');
		this.paso('hoare.sale', { pivote: this.pivote }, { activo: ['puntero:izq'] });
	}

	/** Avanza desde i mientras encuentre menores que el pivote. */
	moverIzquierdo(i) {
		const pasados = [];
		const salida = i;
		while (this.compararConPivote(i) < 0) {
			pasados.push(this.casillas[i++]);
		}
		this.izq = i;
		this.pequenos.hasta = i - 1;
		this.contarParada('izq', pasados, i, this.casillas.slice(salida, this.tramo.hasta + 1));
	}

	/** Retrocede desde j mientras encuentre mayores que el pivote. */
	moverDerecho(j) {
		const pasados = [];
		const salida = j;
		while (this.compararConPivote(j) > 0) {
			pasados.push(this.casillas[j--]);
		}
		this.der = j;
		this.grandes.desde = j + 1;
		this.contarParada('der', pasados, j, this.casillas.slice(this.tramo.desde, salida + 1).reverse());
	}

	compararConPivote(i) {
		this.anotar('comparaciones');
		return this.casillas[i].v - this.pivote.v;
	}

	/** porDelante: los que el puntero tenía por mirar, en el orden en que los encuentra. */
	contarParada(lado, pasados, posicion, porDelante) {
		const parado = this.casillas[posicion];
		const clave = `hoare.${lado}${pasados.length === 0 ? 'Para' : pasados.length === 1 ? 'PasaUno' : 'Pasa'}`;
		const datos = { parado, pasados: enumerar(pasados), pivote: this.pivote };
		this.paso(clave, datos, { activo: [`puntero:${lado}`], comparando: [parado] }, preguntarParada(parado, porDelante));
	}

	cambiarParados() {
		const { izq, der } = this;
		const [a, b] = [this.casillas[izq], this.casillas[der]];
		this.intercambiar(izq, der);
		this.pequenos.hasta = izq;
		this.grandes.desde = der;
		const clave = a.v === b.v ? 'hoare.iguales' : a === this.pivote ? 'hoare.cambiaPivote' : 'hoare.cambia';
		this.paso(clave, { a, b, pivote: this.pivote }, { activo: [a, b] }, { respuesta: 0 });
	}

	cortar(desde, hasta) {
		const corte = this.der;
		const [a, b] = [this.casillas[this.izq], this.casillas[this.der]];
		this.pequenos = { desde, hasta: corte };
		this.grandes = { desde: corte + 1, hasta };
		this.paso(this.izq === corte ? 'hoare.juntan' : 'hoare.cruzan', { a, b, pivote: this.pivote, corte, siguiente: corte + 1 }, {}, { respuesta: 1 });
		this.izq = this.der = null;
		return [this.pequenos, this.grandes];
	}
}

/** Pregunta en quién se parará un puntero, con los primeros que tiene por delante. */
function preguntarParada(parado, porDelante) {
	const candidatos = porDelante.slice(0, 3);
	if (!candidatos.includes(parado)) {
		candidatos[2] = parado;
	}
	return candidatos.length > 1 ? { respuesta: { correcta: candidatos.indexOf(parado), opciones: candidatos.map(d => `En ${nombreDe(d)}`) } } : {};
}
