import { Buscador, hasta, juntar, preguntarNumero, preguntarSalto } from './modelo.js';

/**
 * Knuth-Morris-Pratt. Antes de buscar se anota, para cada comienzo de la palabra,
 * cuánto mide su borde: el trozo más largo con el que empieza y también acaba.
 */
export class Kmp extends Buscador {
	preparar(palabra) {
		super.preparar(palabra);
		this.bordes = null;
		// Cuánto se ha desplazado la copia con la que la palabra se compara consigo misma.
		this.copia = null;
	}

	tabla({ valor }) {
		this.preparar(valor);
		this.construirTabla();
	}

	// ---- La tabla de bordes ---------------------------------------------------

	construirTabla() {
		const m = this.palabra.length;
		this.bordes = Array(m).fill(null);
		this.paso('tabla.empezar', { palabra: juntar(this.palabra) }, { activo: this.palabra });
		this.bordes[0] = 0;
		this.paso('tabla.primera', { letra: this.palabra[0] }, { nuevo: ['borde[0]'] });
		let borde = 0;
		for (let i = 1; i < m; i++) {
			borde = this.anotarBorde(i, borde);
		}
		this.copia = null;
		this.paso('tabla.hecha');
	}

	/** Alarga el borde anterior con la letra i o, si no puede, busca otro más corto. */
	anotarBorde(i, borde) {
		this.copia = i - borde;
		while (!this.casa(i, borde) && borde > 0) {
			this.paso('tabla.choca', { ...this.enfrentadas(i, borde), borde }, { encontrado: this.solape(i, borde), error: this.cruce(i, borde) });
			const largo = borde;
			borde = this.bordes[borde - 1];
			this.copia = i - borde;
			this.paso('tabla.acorta', { largo, borde, lugar: largo - 1 }, { encontrado: this.solape(i, borde), activo: [`borde[${largo - 1}]`] },
				preguntarNumero(borde, [largo - 1, 0], 'letra', 'letras'));
		}
		const casa = this.palabra[i].v === this.palabra[borde].v;
		const datos = this.enfrentadas(i, borde);
		this.bordes[i] = casa ? borde + 1 : 0;
		if (casa) {
			const comienzo = juntar(this.palabra.slice(0, i + 1));
			this.paso('tabla.crece', { ...datos, comienzo, trozo: juntar(this.palabra.slice(0, borde + 1)), borde: borde + 1 },
				{ encontrado: [...this.solape(i, borde), ...this.cruce(i, borde)], nuevo: [`borde[${i}]`] });
		}
		else {
			this.paso('tabla.cero', datos, { error: this.cruce(i, borde), nuevo: [`borde[${i}]`] });
		}
		return this.bordes[i];
	}

	casa(i, borde) {
		this.contar('preparacion');
		return this.palabra[i].v === this.palabra[borde].v;
	}

	enfrentadas(i, borde) {
		return { lugar: i, letra: this.palabra[i], otra: { texto: this.palabra[borde].v } };
	}

	cruce(i, borde) {
		return [this.palabra[i], `copia[${borde}]`];
	}

	/** Las letras del borde, vistas al final del comienzo y en la copia. */
	solape(i, borde) {
		return hasta(borde).flatMap(k => this.cruce(i - borde + k, k));
	}

	// ---- La búsqueda ----------------------------------------------------------

	recorrer() {
		this.construirTabla();
		const m = this.palabra.length;
		let conservadas = 0;
		let prefijo = '';
		this.inicio = 0;
		this.paso('kmp.empezar', { palabra: juntar(this.palabra) }, { activo: this.palabra });
		for (;;) {
			const coincidian = this.comparar(hasta(m, conservadas), { prefijo, sabidas: hasta(conservadas) }) ?? m;
			conservadas = coincidian === 0 ? 0 : this.bordes[coincidian - 1];
			const salto = Math.max(1, coincidian - conservadas);
			if (this.inicio + salto > this.ultima) {
				return;
			}
			this.inicio += salto;
			prefijo = coincidian === 0 ? 'avanza.' : '';
			if (coincidian > 0) {
				this.contarSalto(coincidian, conservadas, salto);
			}
		}
	}

	contarSalto(coincidian, conservadas, salto) {
		const trozo = juntar(this.palabra.slice(0, conservadas));
		this.paso(conservadas > 0 ? 'kmp.conserva' : 'kmp.nada', { coincidian, conservadas, salto, trozo, ultima: this.palabra[coincidian - 1] },
			{ encontrado: this.parejas(hasta(conservadas)), activo: [`borde[${coincidian - 1}]`] }, preguntarSalto(salto, 1, coincidian, ...(conservadas > 0 ? [conservadas] : [])));
	}
}
