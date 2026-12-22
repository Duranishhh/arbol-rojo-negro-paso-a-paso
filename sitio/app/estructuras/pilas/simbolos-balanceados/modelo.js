import { Modelo } from '../../../nucleo/modelo.js';
import { abre, cierra, encajan, separar } from './simbolos.js';

export const MAXIMO = 16;

const enTexto = simbolos => simbolos.map(s => s.v).join('');
const enFila = simbolos => simbolos.map(s => s.v).join(' ');

/**
 * Lee un texto símbolo a símbolo. Los de apertura esperan en la pila; cuando se
 * emparejan vuelven a su sitio en el texto, unidos con su cierre.
 */
export class Comprobador extends Modelo {
	crear() {
		this.preparar([]);
	}

	preparar(letras) {
		this.simbolos = letras.map((letra, lugar) => ({ ...this.dato(letra), lugar }));
		// Los que ya no hay que volver a mirar: esperan en la pila, tienen pareja o se han saltado.
		this.atendidos = 0;
		this.leyendo = null;
		this.pila = [];
		this.parejas = [];
		// Mientras se lee es nulo; al acabar dice si el texto está bien.
		this.correcto = null;
	}

	comprobar({ valor }) {
		const letras = separar(valor);
		if (letras.length > MAXIMO) {
			this.paso('largo', { cuantos: letras.length, maximo: MAXIMO });
			return;
		}
		this.preparar(letras);
		if (!this.simbolos.some(s => abre(s) || cierra(s))) {
			this.darPorBuenoSinPila();
			return;
		}
		this.paso('inicio');
		while (this.atendidos < this.simbolos.length) {
			if (!this.leerSiguiente()) {
				return;
			}
		}
		this.terminar();
	}

	/** Atiende al siguiente símbolo. Devuelve false si el texto ya no tiene arreglo. */
	leerSiguiente() {
		const simbolo = this.simbolos[this.atendidos];
		if (abre(simbolo)) {
			this.abrir(simbolo);
			return true;
		}
		if (cierra(simbolo)) {
			return this.cerrar(simbolo);
		}
		this.pasarDeLargo();
		return true;
	}

	/** Mueve el puntero a un símbolo. */
	leer(simbolo) {
		this.leyendo = simbolo.lugar;
		this.contar('leidos');
	}

	atender(simbolo) {
		this.atendidos = simbolo.lugar + 1;
	}

	/** Lo que no abre ni cierra se salta de una vez, hasta el próximo que sí lo haga. */
	pasarDeLargo() {
		const saltados = [];
		for (const s of this.simbolos.slice(this.atendidos)) {
			if (abre(s) || cierra(s)) {
				break;
			}
			this.leer(s);
			this.atender(s);
			saltados.push(s);
		}
		this.paso('otros', { trozo: enTexto(saltados) });
	}

	abrir(simbolo) {
		const debajo = this.pila.at(-1);
		this.leer(simbolo);
		this.atender(simbolo);
		this.pila.push(simbolo);
		if (debajo) {
			this.paso('abre.dentro', { simbolo, debajo }, { nuevo: [simbolo] });
		}
		else {
			this.paso('abre.primera', { simbolo }, { nuevo: [simbolo] });
		}
	}

	cerrar(simbolo) {
		const cima = this.pila.at(-1);
		this.leer(simbolo);
		if (!cima) {
			return this.rechazar('error.sobra', { simbolo, lugar: simbolo.lugar }, { error: [simbolo] }, 1);
		}
		this.contar('comparaciones');
		this.paso('cierra.mira', { simbolo, cima }, { comparando: [simbolo, cima] });
		if (!encajan(cima, simbolo)) {
			return this.rechazar('error.cruzado', { simbolo, cima, lugar: simbolo.lugar }, { error: [simbolo], comparando: [cima] }, 1);
		}
		this.atender(simbolo);
		this.pila.pop();
		const pareja = { id: this.id('p'), abre: cima, cierra: simbolo };
		this.parejas.push(pareja);
		this.paso('cierra.encaja', { simbolo, cima }, { activo: [cima, simbolo, pareja] }, { respuesta: 0 });
		return true;
	}

	rechazar(clave, datos, marcas, respuesta) {
		this.correcto = false;
		this.paso(clave, datos, marcas, { respuesta });
		return false;
	}

	/** Se acabó el texto. Falta mirar la pila: si alguien sigue esperando, está mal. */
	terminar() {
		this.leyendo = null;
		const cima = this.pila.at(-1);
		if (!cima) {
			this.darPorBueno('fin.bien', { respuesta: 0 });
		}
		else {
			// Se señalan en la pila y también en el lugar del texto que dejaron.
			const error = [...this.pila, ...this.pila.map(s => `texto[${s.lugar}]`)];
			const uno = this.pila.length === 1;
			this.rechazar(uno ? 'fin.falta' : 'fin.faltan', { cima, lugar: cima.lugar, cuantos: this.pila.length, pendientes: enFila(this.pila) }, { error }, 1);
		}
	}

	/** Si nada abre ni cierra, la pila no hace falta. Aun así, hay que leer el texto entero para saberlo. */
	darPorBuenoSinPila() {
		const cuantos = this.simbolos.length;
		if (cuantos === 0) {
			this.darPorBueno('vacio');
			return;
		}
		this.atendidos = cuantos;
		this.contar('leidos', cuantos);
		this.darPorBueno('sinSimbolos');
	}

	darPorBueno(clave, extra) {
		this.correcto = true;
		this.paso(clave, {}, { solucion: this.parejas }, extra);
	}

	get texto() {
		return enTexto(this.simbolos);
	}

	describir() {
		if (this.correcto !== null) {
			return `${this.texto === '' ? 'El texto vacío' : `«${this.texto}»`} está ${this.correcto ? 'bien' : 'mal'}.`;
		}
		const leidos = this.leyendo === null ? 0 : this.leyendo + 1;
		const espera = this.pila.length ? enFila([...this.pila].reverse()) : 'nadie';
		return this.simbolos.length === 0 ? 'Todavía no hay ningún texto.' : `Símbolos leídos de «${this.texto}»: ${leidos}. En la pila, de la cima a la base: ${espera}.`;
	}
}
