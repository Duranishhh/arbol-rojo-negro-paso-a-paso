import { Modelo } from '../../../nucleo/modelo.js';

/**
 * Lo que comparten las tres variantes: la pila de llamadas. Cada marco guarda lo
 * que su llamada necesita para seguir cuando le toque; la cima es la última.
 */
export class ConPila extends Modelo {
	crear() {
		this.marcos = [];
	}

	get cima() {
		return this.marcos.at(-1) || null;
	}

	apilar(campos) {
		const marco = { id: this.id('m'), ...campos };
		this.marcos.push(marco);
		this.contar('llamadas');
		this.cuenta.altura = Math.max(this.cuenta.altura || 0, this.marcos.length);
		return marco;
	}

	desapilar() {
		return this.marcos.pop();
	}
}
