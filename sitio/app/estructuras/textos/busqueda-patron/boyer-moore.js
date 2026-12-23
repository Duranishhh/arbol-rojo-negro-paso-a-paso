import { Buscador, hasta, juntar, preguntarSalto } from './modelo.js';

/**
 * Boyer-Moore. Compara de derecha a izquierda, y así una sola letra que falla
 * puede descartar muchas posiciones. Con dos reglas usa también el final que ya
 * había coincidido y se queda con el salto mayor.
 */
export class BoyerMoore extends Buscador {
	crear({ reglas = 'una' }) {
		this.reglas = reglas;
		super.crear();
	}

	preparar(palabra) {
		super.preparar(palabra);
		// La última posición de cada letra de la palabra: [{ letra, posicion }].
		this.ultimas = null;
		// Cuánto se puede avanzar si falla cada posición, según el final que coincide.
		this.finales = null;
		this.copia = null;
	}

	recorrer() {
		if (this.reglas === 'dos') {
			this.anotarFinales();
		}
		this.anotarUltimas();
		const orden = hasta(this.palabra.length).reverse();
		this.inicio = 0;
		this.paso('bm.empezar', { palabra: juntar(this.palabra) }, { activo: this.palabra });
		for (;;) {
			const falla = this.comparar(orden, { prefijo: 'bm.' });
			const avance = falla === null ? this.trasAparecer() : this.trasFallar(falla);
			if (this.inicio + avance.salto > this.ultima) {
				break;
			}
			this.inicio += avance.salto;
			this.paso(avance.clave, avance.datos, avance.marcas, avance.extra);
		}
		const sinMirar = this.texto.filter((_, i) => this.miradas[i] === 0);
		if (sinMirar.length > 0) {
			this.paso('bm.ahorro', { cuantas: sinMirar.length, n: this.texto.length }, { frontera: sinMirar });
		}
	}

	// ---- Preparación ----------------------------------------------------------

	anotarUltimas() {
		const letras = [...new Set(this.palabra.map(d => d.v))];
		this.ultimas = letras.map(letra => ({ letra, posicion: this.palabra.findLastIndex(d => d.v === letra) }));
		this.contar('preparacion', this.palabra.length);
		this.paso('bm.ultimas', { palabra: juntar(this.palabra) }, { nuevo: this.ultimas.map(u => this.palabra[u.posicion]) });
	}

	/** Rellena la tabla de finales, de la última letra a la primera. */
	anotarFinales() {
		const m = this.palabra.length;
		this.finales = Array(m).fill(null);
		this.paso('final.empezar', { palabra: juntar(this.palabra) }, { activo: this.palabra });
		for (let j = m - 1; j >= 0; j--) {
			const salto = this.saltoPorFinal(j);
			this.finales[j] = salto;
			this.copia = salto;
			const datos = { letra: this.palabra[j], lugar: j, salto, final: juntar(this.palabra.slice(j + 1)), comienzo: juntar(this.palabra.slice(0, m - salto)) };
			const marcas = { error: [this.palabra[j]], encontrado: this.solape(j, salto), nuevo: [`final[${j}]`] };
			this.paso(this.casoDelFinal(j, salto), datos, marcas);
		}
		this.copia = null;
	}

	/**
	 * El menor avance que vuelve a poner lo mismo bajo el final que coincidió y
	 * que no repite la letra que ha fallado.
	 */
	saltoPorFinal(j) {
		const letra = i => this.palabra[i]?.v;
		const finalIntacto = salto => hasta(this.palabra.length, j + 1).every(k => k < salto || letra(k - salto) === letra(k));
		let salto = 1;
		while (!finalIntacto(salto) || (salto <= j && letra(j - salto) === letra(j))) {
			this.contar('preparacion');
			salto++;
		}
		this.contar('preparacion');
		return salto;
	}

	casoDelFinal(j, salto) {
		const m = this.palabra.length;
		if (j === m - 1) {
			return 'final.ultima';
		}
		if (salto <= j) {
			return 'final.vuelve';
		}
		return salto < m ? 'final.comienzo' : 'final.nada';
	}

	/** Letras del final que, tras avanzar, siguen teniendo una igual debajo. */
	solape(j, salto) {
		return hasta(this.palabra.length, j + 1).filter(k => k >= salto).flatMap(k => [this.palabra[k], `copia[${k - salto}]`]);
	}

	// ---- Cuánto avanzar -------------------------------------------------------

	trasAparecer() {
		if (this.reglas === 'dos') {
			const salto = this.finales[0];
			return { salto, clave: 'bm.trasAparecer', datos: { salto }, marcas: { activo: ['final[0]'] } };
		}
		return { salto: 1, clave: 'bm.unaMas', datos: { posicion: this.inicio + 1 }, marcas: { activo: this.palabra } };
	}

	trasFallar(j) {
		const porLetra = this.saltoPorLetra(j);
		// Sin final que haya coincidido, la segunda regla nunca gana a la primera.
		if (this.reglas === 'una' || j === this.palabra.length - 1) {
			return porLetra;
		}
		const [letra, final] = [porLetra.salto, this.finales[j]];
		const salto = Math.max(letra, final);
		return {
			salto, clave: letra === final ? 'bm.empate' : letra > final ? 'bm.ganaLetra' : 'bm.ganaFinal', datos: { letra, final, salto },
			marcas: { activo: [letra >= final ? porLetra.celda : `final[${j}]`] },
			extra: letra === final ? {} : preguntarSalto(salto, letra, final, letra + final)
		};
	}

	/** La letra del texto que falla busca a su igual en la palabra. */
	saltoPorLetra(j) {
		const letra = this.texto[this.inicio + j];
		const ultima = this.ultimas.find(u => u.letra === letra.v)?.posicion ?? -1;
		const salto = Math.max(1, j - ultima);
		const celda = ultima < 0 ? 'ultima[otra]' : `ultima[${letra.v}]`;
		const datos = { letra, otra: this.palabra[j], lugar: j, ultima, salto };
		if (ultima < 0) {
			return { salto, celda, clave: 'bm.noEsta', datos, marcas: { descartado: [letra], activo: [celda] }, extra: preguntarSalto(salto, 1, this.palabra.length) };
		}
		if (ultima > j) {
			return { salto, celda, clave: 'bm.atras', datos, marcas: { activo: [celda] } };
		}
		return { salto, celda, clave: 'bm.alinea', datos, marcas: { encontrado: [letra, this.palabra[ultima]], activo: [celda] }, extra: preguntarSalto(salto, 1, j + 1) };
	}
}
