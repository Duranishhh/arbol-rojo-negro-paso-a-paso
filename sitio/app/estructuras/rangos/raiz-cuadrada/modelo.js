import { Modelo } from '../../../nucleo/modelo.js';
import { mostrar } from '../../../nucleo/textos.js';

const INICIALES = [7, 4, 9, 12, 15, 6, 11, 8, 10, 14, 3, 16, 5, 13, 2, 18];

/**
 * Un arreglo partido en bloques de raíz de n casillas, con un resumen por bloque.
 * Cada variante dice qué resume (la suma o el mínimo) y cómo se corrige un resumen.
 */
class Bloques extends Modelo {
	crear() {
		this.partir(INICIALES);
		this.resumenes = this.resumenes.map((_, b) => this.dato(this.resumir(this.delBloque(b))));
	}

	partir(valores) {
		this.valores = valores.map(v => this.dato(v));
		this.tamano = Math.ceil(Math.sqrt(valores.length));
		this.resumenes = Array(Math.ceil(valores.length / this.tamano)).fill(null);
		this.recoger();
	}

	/** Quita del dibujo lo que solo hace falta durante una consulta. */
	recoger() {
		// El tramo pedido: { desde, hasta }.
		this.tramo = null;
		// Lo que se va juntando: { piezas: [{ dato, bloque }], total }.
		this.reunido = null;
	}

	bloqueDe(posicion) {
		return Math.floor(posicion / this.tamano);
	}

	delBloque(b) {
		return this.valores.slice(b * this.tamano, (b + 1) * this.tamano);
	}

	// ---- Construir ----------------------------------------------------------------

	construir({ valores }) {
		this.partir(valores);
		const cuantos = valores.length;
		const datos = { cuantos, tamano: this.tamano, bloques: this.resumenes.length, abajo: this.tamano - 1 };
		const exacta = this.tamano ** 2 === cuantos;
		this.paso(exacta ? 'construir.parte' : 'construir.redondea', datos, { activo: this.resumenes.map((_, b) => `r[${b}]`) });
		this.resumenes.forEach((_, b) => this.resumirBloque(b));
		this.paso('construir.fin', datos, { encontrado: [...this.resumenes] });
	}

	resumirBloque(b) {
		const dentro = this.delBloque(b);
		const resumen = this.dato(this.resumir(dentro));
		this.resumenes[b] = resumen;
		this.contar(this.trabajo, dentro.length - 1);
		const clave = dentro.length === this.tamano ? 'resume' : 'resumeCorto';
		this.paso(`${this.modo}.${clave}`, { bloque: b, valores: dentro, cuantos: dentro.length, resumen }, { nuevo: [resumen], comparando: dentro });
	}

	// ---- Consultar un tramo ---------------------------------------------------------

	consultar({ desde, hasta }) {
		[desde, hasta] = [Math.min(desde, hasta), Math.max(desde, hasta)];
		this.tramo = { desde, hasta };
		this.reunido = { piezas: [], total: null };
		this.paso(`${this.modo}.${desde === hasta ? 'pideUno' : 'pide'}`, { desde, hasta });

		const [primero, ultimo] = [this.bloqueDe(desde), this.bloqueDe(hasta)];
		let enteros = 0;
		for (let b = primero; b <= ultimo; b++) {
			const dentro = this.delBloque(b).filter(d => this.enTramo(d));
			if (dentro.length < this.delBloque(b).length) {
				this.tomarSueltos(b, dentro, enteros > 0);
			}
			else {
				this.tomarResumen(b, enteros === 0);
				enteros++;
			}
		}
		this.terminarConsulta(hasta - desde + 1);
	}

	enTramo(dato) {
		const i = this.valores.indexOf(dato);
		return i >= this.tramo.desde && i <= this.tramo.hasta;
	}

	/** El bloque entra entero: con su resumen basta. */
	tomarResumen(b, preguntar) {
		const resumen = this.resumenes[b];
		const cuantos = this.delBloque(b).length;
		this.reunir([resumen], b);
		const datos = { ...this.limites(b), resumen, cuantos, total: this.reunido.total };
		if (cuantos === 1) {
			this.paso(`${this.modo}.bloqueDeUno`, datos, { activo: [resumen] });
			return;
		}
		this.paso(`${this.modo}.entero`, datos, { activo: [resumen] }, preguntar ? { respuesta: 0 } : {});
	}

	/** El bloque entra a medias: su resumen no sirve y se toman los valores de uno en uno. */
	tomarSueltos(b, dentro, preguntar) {
		const resumen = this.resumenes[b];
		this.reunir(dentro, null);
		const datos = { ...this.limites(b), resumen, sueltos: dentro, cuantos: dentro.length, total: this.reunido.total };
		const soloUno = this.bloqueDe(this.tramo.desde) === this.bloqueDe(this.tramo.hasta);
		// Si por casualidad el resumen acierta, la pregunta tendría dos respuestas buenas.
		const engana = this.resumir(dentro) !== resumen.v;
		this.paso(`${this.modo}.${soloUno ? 'dentro' : 'sueltos'}`, datos, { activo: dentro, descartado: [resumen] }, preguntar && engana ? { respuesta: 1 } : {});
	}

	limites(b) {
		const principio = b * this.tamano;
		return { bloque: b, principio, final: principio + this.delBloque(b).length - 1, desde: this.tramo.desde, hasta: this.tramo.hasta };
	}

	reunir(datos, bloque) {
		const { piezas, total } = this.reunido;
		const nuevas = datos.map(d => ({ dato: this.copia(d), bloque }));
		this.contar('accesos', nuevas.length);
		this.contar(this.trabajo, nuevas.length - (total ? 0 : 1));
		piezas.push(...nuevas);
		const queda = this.resumir(piezas.map(p => p.dato));
		if (total) {
			total.v = queda;
		}
		else {
			this.reunido.total = this.dato(queda);
		}
	}

	terminarConsulta(cuantos) {
		const { piezas, total } = this.reunido;
		const miradas = piezas.length;
		this.paso(`${this.modo}.${miradas < cuantos ? 'fin' : 'finSinAhorro'}`, { total, cuantos, miradas }, { solucion: [total] });
		this.recoger();
	}

	// ---- Cambiar un valor --------------------------------------------------------------

	cambiar({ valor, posicion }) {
		const viejo = this.valores[posicion];
		if (viejo.v === valor) {
			this.paso('cambiar.igual', { valor: viejo, posicion }, { activo: [viejo] });
			return;
		}
		this.valores[posicion] = this.dato(valor);
		this.corregir(this.bloqueDe(posicion), viejo.v, this.valores[posicion], posicion);
	}

	describir() {
		const bloques = this.resumenes.map((r, b) => `bloque ${b}: ${this.delBloque(b).map(d => mostrar(d.v)).join(', ')} (${this.nombre} ${r ? mostrar(r.v) : 'sin calcular'})`);
		return `Valores en bloques de ${this.tamano}; ${bloques.join('; ')}.`;
	}
}

export class BloquesSuma extends Bloques {
	crear() {
		this.modo = 'suma';
		this.nombre = 'suma';
		this.trabajo = 'calculos';
		super.crear();
	}

	resumir(datos) {
		return datos.reduce((suma, d) => suma + d.v, 0);
	}

	/** Basta con aplicar al resumen lo mismo que ha cambiado el valor. */
	corregir(b, viejo, nuevo, posicion) {
		const antes = this.resumenes[b];
		const quedanDetras = b < this.resumenes.length - 1;
		this.paso('suma.cambia', { posicion, viejo, nuevo, bloque: b, bloques: this.resumenes.length }, { nuevo: [nuevo], error: [antes] }, quedanDetras ? { respuesta: 0 } : {});
		const cambio = nuevo.v - viejo;
		const resumen = this.dato(antes.v + cambio);
		this.resumenes[b] = resumen;
		this.contar('calculos', 2);
		this.paso(cambio > 0 ? 'suma.sube' : 'suma.baja', { cambio: Math.abs(cambio), antes: antes.v, resumen, bloque: b }, { encontrado: [resumen] });
	}
}

export class BloquesMinimo extends Bloques {
	crear() {
		this.modo = 'minimo';
		this.nombre = 'mínimo';
		this.trabajo = 'comparaciones';
		super.crear();
	}

	resumir(datos) {
		return Math.min(...datos.map(d => d.v));
	}

	/** Quitar el mínimo es el caso malo: el resumen no recuerda quién iba detrás. */
	corregir(b, viejo, nuevo, posicion) {
		const resumen = this.resumenes[b];
		const datos = { posicion, viejo, nuevo, bloque: b, resumen };
		this.paso('minimo.cambia', datos, { nuevo: [nuevo], comparando: [resumen] });
		if (this.delBloque(b).length === 1) {
			this.resumenes[b] = this.dato(nuevo.v);
			this.paso('minimo.unico', { ...datos, resumen: this.resumenes[b] }, { nuevo: [this.resumenes[b]] });
			return;
		}
		this.contar('comparaciones');
		if (nuevo.v < resumen.v) {
			this.resumenes[b] = this.dato(nuevo.v);
			this.paso('minimo.gana', { ...datos, antes: resumen.v }, { nuevo: [this.resumenes[b]] }, { respuesta: 1 });
			return;
		}
		this.contar('comparaciones');
		if (viejo > resumen.v) {
			this.paso('minimo.sigue', datos, { encontrado: [resumen] }, nuevo.v > resumen.v ? { respuesta: 0 } : {});
			return;
		}
		this.repasar(b, datos);
	}

	repasar(b, datos) {
		const { resumen, nuevo } = datos;
		const dentro = this.delBloque(b);
		const minimo = this.resumir(dentro);
		// Si el menor acaba siendo el mismo o el recién llegado, otra opción también acertaría.
		const clara = minimo !== resumen.v && minimo !== nuevo.v;
		// Si el mínimo estaba repetido, el resumen sigue siendo cierto y no hay error que señalar.
		const error = minimo === resumen.v ? [] : [resumen];
		this.paso('minimo.repasa', datos, { comparando: dentro, error }, clara ? { respuesta: 2 } : {});
		this.contar('comparaciones', dentro.length - 1);
		if (minimo === resumen.v) {
			this.paso('minimo.repetido', datos, { encontrado: [resumen] });
			return;
		}
		this.resumenes[b] = this.dato(minimo);
		this.paso('minimo.recalculado', { ...datos, valores: dentro, resumen: this.resumenes[b] }, { nuevo: [this.resumenes[b]] });
	}
}
