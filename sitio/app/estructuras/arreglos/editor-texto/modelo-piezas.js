import { Modelo } from '../../../nucleo/modelo.js';
import { separar, decir, decirLetra, describirTexto } from './escritura.js';

export const MAX_ANADIDO = 24;
export const MAX_PIEZAS = 8;
/** Cómo se nombra cada búfer en una frase. */
const NOMBRES = { original: 'original', añadido: 'de añadidos' };
export const TONOS = ['a', 'b', 'c', 'd'];

/**
 * El texto no está en ningún sitio de seguido. Hay dos búferes de letras que
 * nunca se corrigen y una tabla que dice qué trozos leer, y en qué orden.
 *
 * Una pieza es { id, bufer, inicio, largo, tono }: «largo» letras del búfer a
 * partir de «inicio». El tono es solo para reconocerla en el dibujo.
 */
export class TablaDePiezas extends Modelo {
	crear() {
		this.cargar('el gato duerme');
	}

	cargar(escrito) {
		this.abierto = separar(escrito).join('');
		this.buferes = { original: [...this.abierto].map(v => this.dato(v)), añadido: [] };
		this.piezas = [];
		if (this.abierto) {
			this.piezas = [this.pieza('original', 0, this.abierto.length, 0)];
		}
		this.cursor = 0;
		// Las tablas de antes de cada cambio, para poder deshacer.
		this.versiones = [];
	}

	pieza(bufer, inicio, largo, sitio) {
		return { id: this.id('p'), bufer, inicio, largo, tono: this.tonoEntre(this.piezas[sitio - 1], this.piezas[sitio]) };
	}

	/** El menos usado que no tengan ya las piezas de al lado. */
	tonoEntre(anterior, siguiente) {
		const vecinos = [anterior?.tono, siguiente?.tono];
		const usos = tono => this.piezas.filter(p => p.tono === tono).length;
		return TONOS.filter(t => !vecinos.includes(t)).sort((a, b) => usos(a) - usos(b))[0];
	}

	abrir({ documento }) {
		this.cargar(documento);
		if (this.piezas.length === 0) {
			this.paso('piezas.abrir.vacio');
		}
		else {
			this.paso('piezas.abrir', { texto: decir(this.buferes.original) }, { nuevo: this.piezas });
		}
	}

	// ---- Escribir -------------------------------------------------------------------

	escribir({ valor }) {
		const letras = separar(valor).map(v => this.dato(v));
		const bufer = this.buferes.añadido;
		const lugar = this.situar();
		if (bufer.length + letras.length > MAX_ANADIDO) {
			this.paso('piezas.escribir.lleno', { texto: decir(letras), maximo: MAX_ANADIDO });
			return;
		}
		if (this.piezas.length + this.filasNuevas(lugar) > MAX_PIEZAS) {
			this.paso('piezas.tope', { maximo: MAX_PIEZAS });
			return;
		}
		this.guardarVersion();
		const inicio = bufer.length;
		bufer.push(...letras);
		this.contar('escrituras', letras.length);
		this.paso('piezas.escribir.guarda', { texto: decir(letras), inicio }, { nuevo: letras });
		this.enlazar(lugar, inicio, letras.length);
	}

	/** Filas de más que tendrá la tabla cuando se escriba en ese lugar. */
	filasNuevas({ sitio, dentro }) {
		if (dentro > 0) {
			return 2;
		}
		return this.seAlarga(this.piezas[sitio - 1], this.buferes.añadido.length) ? 0 : 1;
	}

	/** Una pieza se alarga si sus letras acaban justo donde empiezan las nuevas. */
	seAlarga(pieza, inicio) {
		return pieza?.bufer === 'añadido' && pieza.inicio + pieza.largo === inicio;
	}

	/** Hace que la tabla lea las letras nuevas justo donde está el cursor. */
	enlazar({ sitio, dentro }, inicio, largo) {
		const anterior = this.piezas[dentro > 0 ? sitio : sitio - 1];
		const datos = anterior ? { pieza: this.nombrar(anterior) } : {};
		if (dentro > 0) {
			const nueva = this.partir(sitio, dentro);
			this.paso('piezas.escribir.parte', { ...datos, primera: this.nombrar(anterior), segunda: this.nombrar(nueva) }, { activo: [anterior, nueva] }, { respuesta: 0 });
			this.insertar(sitio + 1, inicio, largo, 'piezas.escribir.enMedio');
		}
		else if (this.seAlarga(anterior, inicio)) {
			anterior.largo += largo;
			this.cursor += largo;
			this.contar('piezas');
			this.paso('piezas.escribir.alarga', { ...datos, largo: anterior.largo }, { activo: [anterior] }, { respuesta: 1 });
		}
		else {
			this.insertar(sitio, inicio, largo, anterior ? 'piezas.escribir.entre' : 'piezas.escribir.primera', datos, anterior ? { respuesta: 2 } : {});
		}
	}

	insertar(sitio, inicio, largo, clave, datos = {}, extra = {}) {
		const nueva = this.pieza('añadido', inicio, largo, sitio);
		this.piezas.splice(sitio, 0, nueva);
		this.cursor += largo;
		this.contar('piezas');
		this.paso(clave, { ...datos, nueva: this.nombrar(nueva), lugar: sitio + 1, largo, inicio }, { nuevo: [nueva] }, extra);
	}

	/** Corta una pieza tras sus primeras letras. Devuelve la segunda mitad. */
	partir(sitio, cuantas) {
		const entera = this.piezas[sitio];
		const segunda = this.pieza(entera.bufer, entera.inicio + cuantas, entera.largo - cuantas, sitio + 1);
		entera.largo = cuantas;
		this.piezas.splice(sitio + 1, 0, segunda);
		this.contar('piezas', 2);
		return segunda;
	}

	// ---- Borrar -------------------------------------------------------------------------

	borrar({ cuantas }) {
		let quedan = Math.min(cuantas, this.cursor);
		if (quedan === 0) {
			this.paso('piezas.borrar.nada');
			return;
		}
		const { sitio, dentro } = this.situar();
		if (quedan < dentro && this.piezas.length === MAX_PIEZAS) {
			this.paso('piezas.tope', { maximo: MAX_PIEZAS });
			return;
		}
		this.guardarVersion();
		const borradas = this.letras.slice(this.cursor - quedan, this.cursor);
		this.paso('piezas.borrar.marca', { texto: decir(borradas) }, { borrar: borradas.map(letra => `${letra.id}.hoja`) });
		// De derecha a izquierda, como la tecla de borrar.
		for (let i = dentro > 0 ? sitio : sitio - 1; quedan > 0; i--) {
			const hasta = this.cursor - this.antesDe(i);
			const desde = Math.max(0, hasta - quedan);
			quedan -= hasta - desde;
			this.cursor -= hasta - desde;
			this.recortar(i, desde, hasta);
		}
	}

	/** Quita de la pieza las letras que van de «desde» a «hasta», sin contar esta. */
	recortar(sitio, desde, hasta) {
		const pieza = this.piezas[sitio];
		const datos = { pieza: { texto: this.nombrar(pieza).texto }, trozo: decir(this.letrasDe(pieza).slice(desde, hasta)) };
		this.contar('piezas');
		if (desde === 0 && hasta === pieza.largo) {
			this.piezas.splice(sitio, 1);
			this.distinguir(sitio);
			this.paso('piezas.borrar.entera', datos, {}, { respuesta: 0 });
		}
		else if (hasta === pieza.largo) {
			pieza.largo = desde;
			this.paso('piezas.borrar.final', { ...datos, queda: this.nombrar(pieza) }, { activo: [pieza] }, { respuesta: 1 });
		}
		else if (desde === 0) {
			pieza.inicio += hasta;
			pieza.largo -= hasta;
			this.paso('piezas.borrar.principio', { ...datos, queda: this.nombrar(pieza), inicio: pieza.inicio }, { activo: [pieza] }, { respuesta: 2 });
		}
		else {
			const segunda = this.partir(sitio, hasta);
			pieza.largo = desde;
			this.paso('piezas.borrar.medio', { ...datos, primera: this.nombrar(pieza), segunda: this.nombrar(segunda) }, { activo: [pieza, segunda] }, { respuesta: 3 });
		}
	}

	/** Al irse la que las separaba, dos piezas del mismo color parecerían una sola. */
	distinguir(sitio) {
		const [anterior, pieza, siguiente] = [this.piezas[sitio - 1], this.piezas[sitio], this.piezas[sitio + 1]];
		if (anterior && anterior.tono === pieza?.tono) {
			pieza.tono = this.tonoEntre(anterior, siguiente);
		}
	}

	// ---- Deshacer --------------------------------------------------------------------------

	guardarVersion() {
		this.versiones.push({ piezas: structuredClone(this.piezas), cursor: this.cursor });
	}

	deshacer() {
		if (this.versiones.length === 0) {
			this.paso('piezas.deshacer.nada');
			return;
		}
		const { piezas, cursor } = this.versiones.pop();
		this.piezas = piezas;
		this.cursor = cursor;
		this.paso('piezas.deshacer', { cuantas: piezas.length }, {}, { respuesta: 2 });
	}

	// ---- Mover y leer ------------------------------------------------------------------------

	mover({ posicion }) {
		const hasta = Math.min(posicion, this.largo);
		const desde = this.cursor;
		this.cursor = hasta;
		this.paso(desde === hasta ? 'piezas.mover.igual' : 'piezas.mover', { desde, hasta });
	}

	leer({ posicion }) {
		if (posicion >= this.largo) {
			this.paso('piezas.leer.fuera', { posicion });
			return;
		}
		let quedan = posicion;
		for (const pieza of this.piezas) {
			this.contar('visitas');
			const datos = { posicion, quedan, pieza: this.nombrar(pieza), largo: pieza.largo };
			if (quedan < pieza.largo) {
				this.encontrar(pieza, quedan, datos);
				return;
			}
			quedan -= pieza.largo;
			this.paso('piezas.leer.salta', { ...datos, resto: quedan }, { comparando: [pieza] }, { respuesta: 1 });
		}
	}

	encontrar(pieza, quedan, datos) {
		const casilla = pieza.inicio + quedan;
		const letra = this.buferes[pieza.bufer][casilla];
		this.paso('piezas.leer.aqui', { ...datos, bufer: NOMBRES[pieza.bufer], inicio: pieza.inicio, casilla, letra: decirLetra(letra) }, { activo: [pieza], encontrado: [letra] }, { respuesta: 0 });
	}

	// ---- Consultas ------------------------------------------------------------------------------

	letrasDe({ bufer, inicio, largo }) {
		return this.buferes[bufer].slice(inicio, inicio + largo);
	}

	/** El texto: los trozos de todas las piezas, uno detrás de otro. */
	get letras() {
		return this.piezas.flatMap(pieza => this.letrasDe(pieza));
	}

	get largo() {
		return this.piezas.reduce((suma, pieza) => suma + pieza.largo, 0);
	}

	nombrar(pieza) {
		return decir(this.letrasDe(pieza), pieza.id);
	}

	/** Letras del texto que van antes de una pieza. */
	antesDe(sitio) {
		return this.piezas.slice(0, sitio).reduce((suma, pieza) => suma + pieza.largo, 0);
	}

	/** En qué pieza cae el cursor y cuántas letras de ella quedan antes. En una frontera, cero. */
	situar() {
		let dentro = this.cursor;
		const sitio = this.piezas.findIndex(pieza => {
			if (dentro < pieza.largo) {
				return true;
			}
			dentro -= pieza.largo;
			return false;
		});
		return { sitio: sitio < 0 ? this.piezas.length : sitio, dentro };
	}

	describir() {
		const piezas = this.piezas.map(p => `${p.largo} ${p.largo === 1 ? 'letra' : 'letras'} del búfer ${NOMBRES[p.bufer]} desde la casilla ${p.inicio}`).join('; ');
		return `${describirTexto(this.letras, this.cursor)} Piezas: ${piezas || 'ninguna'}.`;
	}
}
