import { Modelo } from '../../../nucleo/modelo.js';

/** Valores que admite el dibujo en cada conjunto. */
export const MAXIMO = 8;

export const LETRA = { a: 'A', b: 'B' };

/**
 * Dos conjuntos, A y B, y el resultado de la última operación entre los dos.
 *
 * Aquí está lo que un conjunto promete, que es igual en todas partes. Cada
 * variante decide cómo se guardan los valores (vacio, valores, guardar), cómo se
 * encuentra uno (localizar) y cómo se combinan dos conjuntos.
 */
export class Conjuntos extends Modelo {
	crear() {
		this.a = this.vacio();
		this.b = this.vacio();
		this.limpiar();
	}

	/** Olvida el resultado anterior y lo que se estuviera buscando. */
	limpiar() {
		this.r = null;
		this.nombreResultado = null;
		// El valor que se busca o que va de un conjunto a otro: { dato, donde, i }.
		this.viajera = null;
	}

	/** Un valor recuerda de qué conjunto salió, para poder pintarlo de su color. */
	nuevo(valor, cual) {
		return { ...this.dato(valor), de: cual };
	}

	duplicar(dato) {
		return { ...this.copia(dato), de: dato.de };
	}

	estaLleno(cual) {
		return this.valores(cual).length >= MAXIMO;
	}

	// ---- Un conjunto solo -------------------------------------------------------

	consultar({ valor, cual }) {
		this.limpiar();
		const { igual } = this.localizar(valor, cual);
		if (igual) {
			this.paso('consultar.si', { valor: igual, cual: LETRA[cual], veces: this.comparaciones }, { encontrado: [igual] });
		}
		else {
			this.contarQueNoEsta(cual);
		}
		this.viajera = null;
	}

	anadir({ valor, cual }) {
		this.limpiar();
		const sitio = this.localizar(valor, cual);
		if (sitio.igual) {
			this.paso('anadir.repetido', { valor: sitio.igual, cual: LETRA[cual] }, { encontrado: [sitio.igual] }, this.trasLaCuenta(1));
		}
		else if (this.estaLleno(cual)) {
			this.paso('lleno', { maximo: MAXIMO, cual: LETRA[cual] });
		}
		else {
			this.entrar(cual, sitio);
		}
		this.viajera = null;
	}

	quitar({ valor, cual }) {
		this.limpiar();
		const { igual, p } = this.localizar(valor, cual);
		this.viajera = null;
		if (!igual) {
			this.paso('quitar.no', { valor: { texto: valor }, cual: LETRA[cual] });
			return;
		}
		this.paso('quitar.esta', { valor: igual, cual: LETRA[cual] }, { borrar: [igual] });
		this.sacar(cual, igual, p);
	}

	/** Añade varios de una vez, sin contar cómo encuentra su sitio cada uno. */
	cargar({ cual, valores }) {
		this.limpiar();
		const yaEsta = v => this.valores(cual).some(d => d.v === v);
		const sobra = (v, k) => yaEsta(v) || valores.indexOf(v) < k;
		const vistos = valores.filter(sobra);
		const nuevos = valores.filter((v, k) => !sobra(v, k));
		const caben = nuevos.slice(0, MAXIMO - this.valores(cual).length).map(v => this.nuevo(v, cual));
		caben.forEach(dato => this.guardar(cual, dato));
		// Uno que venía dos veces y no ha cabido ninguna no es un repetido.
		const repetidos = [...new Set(vistos)].filter(yaEsta);
		if (caben.length > 0) {
			this.paso('cargar.entran', { cual: LETRA[cual], valores: caben, n: caben.length }, { nuevo: caben });
		}
		if (repetidos.length > 0) {
			this.paso('cargar.repetidos', { cual: LETRA[cual], valores: repetidos, n: repetidos.length });
		}
		if (caben.length < nuevos.length) {
			this.paso('lleno', { maximo: MAXIMO, cual: LETRA[cual] });
		}
	}

	vaciar() {
		this.crear(this.forma());
		this.paso('vaciar');
	}

	/** Parámetros con los que se creó, para poder empezar de cero. */
	forma() {
		return {};
	}

	/** Solo se pregunta qué pasará si el paso anterior todavía no lo ha dicho. */
	trasLaCuenta() {
		return {};
	}

	// ---- Los dos a la vez: lo que no depende de cómo se guardan --------------------

	/** Si los dos están vacíos no hay unión que hacer. */
	nadaQueUnir() {
		if (this.valores('a').length + this.valores('b').length > 0) {
			return false;
		}
		this.paso('unir.vacios');
		return true;
	}

	/** Si uno de los dos está vacío, no pueden tener nada en común. */
	nadaQueCruzar() {
		const vacio = ['a', 'b'].find(cual => this.valores(cual).length === 0);
		if (!vacio) {
			return false;
		}
		this.paso('cruzar.vacio', { cual: LETRA[vacio] });
		return true;
	}

	nadaQueRestar(de, otro) {
		if (this.valores(de).length > 0) {
			return false;
		}
		this.paso('restar.vacio', { de: LETRA[de], otro: LETRA[otro] });
		return true;
	}

	/** Casos que se resuelven contando, sin mirar ni un valor. */
	contenidoSinMirar(de, otro) {
		const [n, k] = [this.valores(de).length, this.valores(otro).length];
		const datos = { de: LETRA[de], otro: LETRA[otro], n, k };
		if (n === 0) {
			this.paso('contenido.vacio', datos);
			return true;
		}
		if (n > k) {
			this.paso('contenido.noCabe', datos);
			return true;
		}
		return false;
	}

	/** Cuenta cómo ha quedado el resultado: «cruzar.fin», o «cruzar.nada» si no hay ninguno. */
	terminar(operacion, datos = {}) {
		this.viajera = null;
		const valores = this.valores('r');
		const clave = valores.length > 0 ? `${operacion}.fin` : `${operacion}.nada`;
		this.paso(clave, { ...datos, valores, veces: this.comparaciones });
	}

	get comparaciones() {
		return this.cuenta.comparaciones || 0;
	}

	describir() {
		const lista = cual => this.valores(cual).map(d => d.v).join(', ') || 'vacío';
		const partes = [`A: ${lista('a')}.`, `B: ${lista('b')}.`];
		if (this.r) {
			partes.push(`${this.nombreResultado}: ${lista('r')}.`);
		}
		return partes.join(' ');
	}
}

/** 'ab' significa «de A, mirando en B»; 'ba', al revés. */
export const leerOrden = orden => [orden[0], orden[1]];
