import { mostrar } from '../../../nucleo/textos.js';
import { Buscador, hasta, juntar } from './modelo.js';

const BASE = 10;

/** El puesto de la letra en el abecedario inglés: a es 1 y z es 26. */
export const numeroDe = letra => letra.charCodeAt(0) - 96;

/** Resto que nunca sale negativo. */
const restoDe = (n, modulo) => ((n % modulo) + modulo) % modulo;

/**
 * Rabin-Karp. Compara huellas, que son números, y solo mira las letras cuando
 * coinciden. La huella del trozo siguiente sale de la anterior en una cuenta.
 */
export class RabinKarp extends Buscador {
	crear({ modulo = 101 }) {
		this.modulo = modulo;
		super.crear();
	}

	preparar(palabra) {
		super.preparar(palabra);
		this.huella = { palabra: null, trozo: null };
		// Lo que pesa la primera letra de un trozo, para poder quitarla.
		this.peso = null;
		// Veces que las huellas han coincidido.
		this.avisos = 0;
		// La última cuenta hecha, tal y como se escribe.
		this.cuentaEscrita = '';
	}

	recorrer() {
		this.calcularHuellas();
		this.compararHuellas();
		while (this.inicio < this.ultima) {
			if (this.rodar()) {
				this.sospechar();
			}
		}
	}

	// ---- Las primeras huellas -------------------------------------------------

	calcularHuellas() {
		this.huella.palabra = 0;
		this.paso('rk.empezar', { palabra: juntar(this.palabra) }, { activo: ['huella.palabra'] });
		this.palabra.forEach(letra => this.sumarLetra(letra));
		this.inicio = 0;
		this.cuentaEscrita = '';
		this.huella.trozo = this.huellaDe(this.trozo());
		this.contar('calculos', this.palabra.length);
		this.paso('rk.trozo', { trozo: juntar(this.trozo()), huella: this.huella.trozo }, { nuevo: ['huella.trozo'], activo: this.trozo() });
	}

	sumarLetra(letra) {
		const antes = this.huella.palabra;
		const total = antes * BASE + numeroDe(letra.v);
		this.huella.palabra = this.calcular(`${antes} × ${BASE} + ${numeroDe(letra.v)}`, total);
		this.paso(total < this.modulo ? 'rk.letra' : 'rk.resto', { letra, numero: numeroDe(letra.v), total, modulo: this.modulo, huella: this.huella.palabra },
			{ activo: [letra], nuevo: ['huella.palabra'] });
	}

	/** Escribe la cuenta y devuelve su resto, que es lo que se guarda. */
	calcular(escrita, total) {
		this.contar('calculos');
		const resto = restoDe(total, this.modulo);
		this.cuentaEscrita = `${escrita} = ${mostrar(total)}${resto === total ? '' : `, resto ${resto}`}`;
		return resto;
	}

	trozo() {
		return this.texto.slice(this.inicio, this.inicio + this.palabra.length);
	}

	/** La huella calculada entera, desde cero. */
	huellaDe(letras) {
		return letras.reduce((h, { v }) => restoDe(h * BASE + numeroDe(v), this.modulo), 0);
	}

	compararHuellas() {
		if (this.huella.trozo === this.huella.palabra) {
			this.sospechar();
			return;
		}
		this.paso('rk.distinta', { trozo: this.huella.trozo, palabra: this.huella.palabra }, { descartado: ['huella.trozo'] });
	}

	// ---- Pasar al trozo siguiente ---------------------------------------------

	/** Avanza una letra. Devuelve si las huellas coinciden. */
	rodar() {
		const sale = this.texto[this.inicio];
		const entra = this.texto[this.inicio + this.palabra.length];
		if (this.peso === null) {
			this.rodarDespacio(sale, entra);
			return this.huella.trozo === this.huella.palabra;
		}
		const [fuera, dentro] = [numeroDe(sale.v), numeroDe(entra.v)];
		const antes = this.huella.trozo;
		this.huella.trozo = this.calcular(`(${antes} − ${fuera} × ${this.peso}) × ${BASE} + ${dentro}`, (antes - fuera * this.peso) * BASE + dentro);
		this.inicio++;
		const igual = this.huella.trozo === this.huella.palabra;
		this.paso(igual ? 'rk.rueda' : 'rk.ruedaDistinta', { sale, entra, huella: this.huella.trozo, palabra: this.huella.palabra },
			{ nuevo: [entra], borrar: [sale], [igual ? 'activo' : 'descartado']: ['huella.trozo'] });
		return igual;
	}

	/** La primera vez la cuenta se ve por partes: quitar, correr y añadir. */
	rodarDespacio(sale, entra) {
		const veces = this.palabra.length - 1;
		this.peso = hasta(veces).reduce(p => restoDe(p * BASE, this.modulo), 1);
		this.cuentaEscrita = '';
		this.paso(veces === 0 ? 'rk.pesoUno' : 'rk.peso', { veces, peso: this.peso }, { activo: ['peso', sale] });
		const [fuera, dentro] = [numeroDe(sale.v), numeroDe(entra.v)];
		const antes = this.huella.trozo;
		const sinPrimera = this.calcular(`${antes} − ${fuera} × ${this.peso}`, antes - fuera * this.peso);
		this.paso('rk.quita', { sale, numero: fuera, peso: this.peso, queda: sinPrimera }, { borrar: [sale] });
		const nueva = this.calcular(`${sinPrimera} × ${BASE} + ${dentro}`, sinPrimera * BASE + dentro);
		this.huella.trozo = nueva;
		this.inicio++;
		this.paso('rk.anade', { entra, numero: dentro, huella: nueva }, { nuevo: [entra, 'huella.trozo'] });
		if (nueva !== this.huella.palabra) {
			this.paso('rk.distinta', { trozo: nueva, palabra: this.huella.palabra }, { descartado: ['huella.trozo'] });
		}
	}

	// ---- Cuando las huellas coinciden -----------------------------------------

	sospechar() {
		this.avisos++;
		this.paso('rk.sospecha', { huella: this.huella.trozo }, { comparando: ['huella.palabra', 'huella.trozo'] }, this.avisos === 1 ? { respuesta: 1 } : {});
		if (this.comparar(hasta(this.palabra.length)) !== null) {
			this.paso('rk.falsa', { palabra: juntar(this.palabra), trozo: juntar(this.trozo()), huella: this.huella.trozo }, { descartado: ['huella.trozo'] });
		}
	}
}
