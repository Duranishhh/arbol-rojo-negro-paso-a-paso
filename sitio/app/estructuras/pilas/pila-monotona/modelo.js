import { Modelo } from '../../../nucleo/modelo.js';
import { mostrar } from '../../../nucleo/textos.js';

/** Valores que caben en la fila de cada variante. */
export const MAXIMO = 9;
/** Respuesta de quien nunca encontró a nadie mayor. */
export const NINGUNO = 'ninguno';

const enTexto = datos => datos.map(d => mostrar(d.v)).join(', ');

/**
 * Lo que comparten las dos: una fila de valores que van llegando y unos pocos que
 * todavía importan. En cada uno se guarda también su posición en la fila.
 */
class Fila extends Modelo {
	vaciarFila() {
		this.fila = [];
	}

	/** Copia del valor de la fila en esa posición, para guardarla en la pila o la bicola. */
	candidato(pos) {
		return { ...this.copia(this.fila[pos]), pos };
	}

	/** Pone un valor al final de la fila y devuelve su posición. */
	colocar(valor) {
		this.fila.push(this.dato(valor));
		return this.fila.length - 1;
	}

	vaciar() {
		if (this.fila.length === 0) {
			this.paso('vaciar.nada');
			return;
		}
		this.vaciarFila();
		this.paso('vaciar');
	}

	recorrer({ valores }) {
		const elegidos = valores.slice(0, MAXIMO);
		this.vaciarFila();
		this.paso('recorrer', { valores: elegidos, cuantos: elegidos.length });
		elegidos.forEach(valor => this.llegar({ valor }));
	}
}

// ---- El siguiente mayor, con una pila -----------------------------------------

/**
 * «respuestas» va en paralelo a la fila: nulo mientras no se sabe, una copia del
 * siguiente mayor cuando aparece, o NINGUNO si la fila se acaba antes.
 */
export class SiguienteMayor extends Fila {
	crear() {
		this.vaciarFila();
	}

	vaciarFila() {
		super.vaciarFila();
		this.pila = [];
		this.respuestas = [];
		this.terminada = false;
	}

	llegar({ valor }) {
		if (this.terminada) {
			this.vaciarFila();
			this.paso('mayor.otraFila', { valor });
		}
		if (this.fila.length === MAXIMO) {
			this.paso('mayor.tope', { valor, maximo: MAXIMO });
			return;
		}
		const pos = this.colocar(valor);
		this.respuestas.push(null);
		const nuevo = this.fila[pos];
		this.paso(this.pila.length === 0 ? 'mayor.llega.primero' : 'mayor.llega', { valor: nuevo, pos }, { nuevo: [nuevo] });
		this.resolverMenores(pos);
		this.apilar(pos);
	}

	/** Mientras el de la cima sea menor que el recién llegado, ya tiene respuesta. */
	resolverMenores(pos) {
		const nuevo = this.fila[pos];
		while (this.pila.length > 0) {
			const cima = this.pila.at(-1);
			this.contar('comparaciones');
			if (cima.v >= nuevo.v) {
				const clave = cima.v === nuevo.v ? 'mayor.igual' : 'mayor.sigue';
				this.paso(this.pila.length === 1 ? `${clave}.solo` : clave, { valor: nuevo, cima }, { comparando: [nuevo, cima] }, { respuesta: 1 });
				return;
			}
			this.respuestas[cima.pos] = this.candidato(pos);
			this.paso('mayor.anota', { valor: nuevo, cima, pos: cima.pos }, { borrar: [cima], encontrado: [this.respuestas[cima.pos]], comparando: [nuevo] }, { respuesta: 0 });
			this.desapilar();
		}
	}

	desapilar() {
		const sale = { texto: this.pila.pop().v };
		this.contar('transito');
		const cima = this.pila.at(-1);
		if (cima) {
			this.paso('mayor.sale', { sale, cima }, { activo: [cima] });
		}
		else {
			this.paso('mayor.sale.ultimo', { sale });
		}
	}

	apilar(pos) {
		const espera = this.candidato(pos);
		const sola = this.pila.length === 0;
		this.pila.push(espera);
		this.contar('transito');
		this.paso(sola ? 'mayor.entra.sola' : 'mayor.entra', { valor: espera }, { nuevo: [espera] });
	}

	terminar() {
		if (this.fila.length === 0 || this.terminada) {
			this.paso(this.terminada ? 'mayor.terminar.ya' : 'mayor.terminar.nada');
			return;
		}
		const cuantos = this.pila.length;
		this.pila.forEach(d => { this.respuestas[d.pos] = NINGUNO; });
		this.terminada = true;
		this.paso('mayor.terminar', { cuantos }, { activo: this.pila.map(d => `r[${d.pos}]`) });
		this.pila = [];
		this.contar('transito', cuantos);
		this.paso('mayor.terminar.fin', { total: this.fila.length });
	}

	recorrer(campos) {
		super.recorrer(campos);
		this.terminar();
	}

	describir() {
		if (this.fila.length === 0) {
			return 'Fila vacía.';
		}
		const esperan = this.pila.length === 0 ? 'No espera nadie' : `Esperan, de la cima a la base: ${enTexto([...this.pila].reverse())}`;
		return `Fila: ${enTexto(this.fila)}. ${esperan}.`;
	}
}

// ---- El máximo de cada ventana, con una bicola --------------------------------

/**
 * «bicola» guarda los candidatos a máximo, del frente al final. «maximos» va en
 * paralelo a la fila: el máximo de la ventana que acaba en cada posición.
 */
export class Ventana extends Fila {
	crear({ ancho = 3 } = {}) {
		this.ancho = ancho;
		this.vaciarFila();
	}

	vaciarFila() {
		super.vaciarFila();
		this.bicola = [];
		this.maximos = [];
	}

	/** Primera posición que abarca la ventana. */
	get desde() {
		return Math.max(0, this.fila.length - this.ancho);
	}

	llegar({ valor }) {
		if (this.fila.length === MAXIMO) {
			this.paso('ventana.tope', { valor, maximo: MAXIMO });
			return;
		}
		const pos = this.colocar(valor);
		this.maximos.push(null);
		this.contarLlegada(pos);
		if (pos >= this.ancho) {
			this.retirarCaducado();
		}
		this.descartarMenores(pos);
		this.entrar(pos);
		if (pos >= this.ancho - 1) {
			this.anotarMaximo(pos);
		}
	}

	contarLlegada(pos) {
		const valor = this.fila[pos];
		const faltan = this.ancho - pos - 1;
		const datos = { valor, ancho: this.ancho, faltan, desde: this.desde, hasta: pos };
		if (faltan > 0) {
			this.paso('ventana.falta', datos, { nuevo: [valor] });
		}
		else if (faltan === 0) {
			this.paso('ventana.completa', datos, { nuevo: [valor] });
		}
		else {
			this.paso('ventana.avanza', { ...datos, viejo: this.fila[this.desde - 1], sale: this.desde - 1 }, { nuevo: [valor] });
		}
	}

	/** Solo el frente puede haberse quedado fuera: los demás llegaron después que él. */
	retirarCaducado() {
		const [frente] = this.bicola;
		if (frente.pos >= this.desde) {
			this.paso('ventana.sigueDentro', { frente, pos: frente.pos, viejo: this.fila[this.desde - 1] }, { activo: [frente] }, { respuesta: 1 });
			return;
		}
		this.bicola.shift();
		this.contar('transito');
		const datos = { frente: { texto: frente.v }, pos: frente.pos, desde: this.desde };
		this.paso('ventana.caduca', datos, { descartado: [this.fila[frente.pos]] }, { respuesta: 0 });
	}

	/** Un valor menor que el recién llegado, y más antiguo, ya no puede ser el máximo. */
	descartarMenores(pos) {
		const valor = this.fila[pos];
		while (this.bicola.length > 0) {
			const ultimo = this.bicola.at(-1);
			this.contar('comparaciones');
			if (ultimo.v >= valor.v) {
				this.conservarUltimo(valor, ultimo);
				return;
			}
			this.bicola.pop();
			this.contar('transito');
			this.paso('ventana.descarta', { valor, ultimo: { texto: ultimo.v } }, { comparando: [valor], descartado: [this.fila[ultimo.pos]] }, { respuesta: 0 });
		}
	}

	/** En un empate no se pregunta: quitar el antiguo también sería válido. */
	conservarUltimo(valor, ultimo) {
		const marcas = { comparando: [valor, ultimo] };
		if (ultimo.v === valor.v) {
			this.paso('ventana.igual', { valor, ultimo }, marcas);
			return;
		}
		this.paso(this.bicola.length === 1 ? 'ventana.aguanta.solo' : 'ventana.aguanta', { valor, ultimo }, marcas, { respuesta: 1 });
	}

	entrar(pos) {
		const candidato = this.candidato(pos);
		const delante = this.bicola.length;
		this.bicola.push(candidato);
		this.contar('transito');
		this.paso(delante === 0 ? 'ventana.entra.solo' : 'ventana.entra', { valor: candidato, delante }, { nuevo: [candidato] });
	}

	anotarMaximo(pos) {
		const [frente] = this.bicola;
		this.maximos[pos] = { ...this.copia(frente), pos: frente.pos };
		this.paso('ventana.maximo', { frente, desde: this.desde, hasta: pos }, { encontrado: [frente, this.maximos[pos]] });
	}

	consultar() {
		const [frente] = this.bicola;
		if (!frente) {
			this.paso('ventana.consultar.nada');
			return;
		}
		this.paso('ventana.consultar', { frente }, { encontrado: [frente] });
	}

	describir() {
		if (this.fila.length === 0) {
			return `Fila vacía. La ventana abarca ${this.ancho} valores.`;
		}
		return `Fila: ${enTexto(this.fila)}. Candidatos, del frente al final: ${enTexto(this.bicola) || 'ninguno'}.`;
	}
}
