import { LADOS, Rejilla, elegirCasilla, nombres } from '../../_comun/rejilla.js';
import { DIBUJOS } from './mapas.js';

const ESQUINAS = [[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([filas, columnas]) => ({ filas, columnas }));

// Las primeras casillas se cuentan de una en una. Después, por oleadas.
const DESPACIO = 3;
const POR_OLEADA = 5;

/** El bote de pintura: pinta una zona entera saliendo de una casilla. */
export class Relleno extends Rejilla {
	crear({ mapa = 'casa', vecinas = 4 } = {}) {
		this.alrededor = vecinas;
		this.cargar(DIBUJOS[mapa].plano);
	}

	limpiar() {
		// Ya pintadas, pero sin mirar alrededor.
		this.pendientes = [];
		this.miradas = [];
		this.antiguo = null;
		this.nuevo = null;
		// Si ya se ha explicado qué pasa en una esquina: solo se cuenta la primera vez.
		this.esquinaVista = false;
		// Al contar: el número de zona de cada casilla.
		this.numero = {};
	}

	// ---- Quién toca a quién ---------------------------------------------------

	porEsquina(casilla) {
		return ESQUINAS.map(e => this.junto(casilla, e)).filter(v => v && !v.muro);
	}

	vecinas(casilla, alrededor = this.alrededor) {
		return alrededor === 8 ? [...super.vecinas(casilla), ...this.porEsquina(casilla)] : super.vecinas(casilla);
	}

	/** Dos casillas que solo se tocan por la punta, con los dos lados tapados. */
	soloPorEsquina(a, b) {
		return a.f !== b.f && a.c !== b.c && [this.en(a.f, b.c), this.en(b.f, a.c)].every(c => c.muro);
	}

	// ---- Rellenar -------------------------------------------------------------

	rellenar({ casilla, color }) {
		this.limpiar();
		const origen = this.casillas[casilla];
		if (origen.muro) {
			this.paso('relleno.muro', { casilla: origen }, { activo: [origen] });
			return;
		}
		if (origen.suelo === color) {
			this.paso('relleno.igual', { casilla: origen, color }, { activo: [origen] });
			return;
		}
		this.antiguo = origen.suelo;
		this.nuevo = color;
		this.pintar(origen);
		this.contarPaso('relleno.inicio', { casilla: origen, color, antiguo: this.antiguo ?? 'blanco' }, { nuevo: [origen] });
		while (this.pendientes.length > 0) {
			if (this.miradas.length < DESPACIO) {
				this.mirarUna();
			}
			else {
				this.crecer();
			}
		}
		this.contarPaso('relleno.fin', { total: this.miradas.length });
	}

	/** Sin muros y sin pintura. */
	vaciar() {
		this.limpiar();
		this.alisar(false);
		this.paso('relleno.vacio');
	}

	/** Pintar es también la marca: lo pintado ya no es del color antiguo. */
	pintar(casilla) {
		casilla.suelo = this.nuevo;
		this.pendientes.push(casilla);
		this.contar('pintadas');
	}

	mirarUna() {
		const { actual, nuevas, esquina } = this.sacar();
		nuevas.forEach(c => this.pintar(c));
		if (nuevas.length > 0 || !esquina) {
			this.contarPaso(nuevas.length > 0 ? 'relleno.sale' : 'relleno.nada', { actual, nuevas, cuantas: nuevas.length, antiguo: this.antiguo ?? 'blanco' }, { activo: [actual], nuevo: nuevas });
		}
		if (esquina) {
			this.probarEsquina(actual, esquina);
		}
	}

	/** Miran a su alrededor todas las que estaban pendientes, y más si la mancha apenas crece. */
	crecer() {
		const nuevas = [];
		const contarlas = () => {
			if (nuevas.length > 0) {
				this.contarPaso('relleno.crece', { total: this.miradas.length + this.pendientes.length }, { nuevo: nuevas.splice(0) });
			}
		};
		for (let estaban = this.pendientes.length; this.pendientes.length > 0 && (estaban > 0 || nuevas.length < POR_OLEADA); estaban--) {
			const { actual, nuevas: seguidas, esquina } = this.sacar();
			seguidas.forEach(c => this.pintar(c));
			nuevas.push(...seguidas);
			if (esquina) {
				contarlas();
				this.probarEsquina(actual, esquina);
			}
		}
		contarlas();
	}

	/** Saca una pendiente y dice a qué vecinas les falta la pintura. La de la punta va aparte. */
	sacar() {
		const actual = this.pendientes.shift();
		this.miradas.push(actual);
		const vecinas = this.vecinas(actual);
		this.contar('aristas', vecinas.length);
		const esquina = this.esquinaVista ? undefined : this.porEsquina(actual).find(c => c.suelo === this.antiguo && this.soloPorEsquina(actual, c));
		return { actual, esquina, nuevas: vecinas.filter(v => v.suelo === this.antiguo && v !== esquina) };
	}

	/** Entre dos muros que se tocan en diagonal, la pintura solo pasa con ocho vecinas. */
	probarEsquina(actual, vecina) {
		this.esquinaVista = true;
		if (this.alrededor === 8) {
			this.pintar(vecina);
			this.contarPaso('relleno.cuela', { actual, vecina }, { activo: [actual], nuevo: [vecina] }, { respuesta: 0 });
		}
		else {
			this.contarPaso('relleno.noPasa', { actual, vecina }, { activo: [actual], comparando: [vecina] }, { respuesta: 1 });
		}
	}

	// ---- Contar zonas ---------------------------------------------------------

	/** Repasa el plano por filas y rellena desde cada casilla que siga sin número. */
	contarZonas() {
		this.limpiar();
		this.contarPaso('zonas.inicio', {});
		let zonas = 0;
		for (let faltan = this.sinNumero(); faltan.length > 0; faltan = this.sinNumero()) {
			const [primera] = faltan;
			const { datos, extra } = elegirCasilla([primeraPorColumnas(faltan), faltan.at(-1)], primera);
			zonas++;
			this.numero[primera.id] = zonas;
			this.contarPaso('zonas.nueva', { casilla: primera, zona: zonas, ...datos }, { activo: [primera] }, zonas > 1 ? extra : {});
			const zona = this.zonaDe(primera);
			zona.forEach(c => { this.numero[c.id] = zonas; });
			this.contar('visitas', zona.length);
			this.contarPaso('zonas.rellena', { zona: zonas, cuantas: zona.length }, { nuevo: zona });
		}
		this.contarPaso('zonas.fin', { zonas });
		this.compararEsquinas();
	}

	sinNumero() {
		return this.libres().filter(c => !(c.id in this.numero));
	}

	/** Todas las de su mismo color a las que se llega desde ella. */
	zonaDe(casilla, alrededor) {
		const zona = [casilla];
		for (const c of zona) {
			zona.push(...this.vecinas(c, alrededor).filter(v => v.suelo === casilla.suelo && !zona.includes(v)));
		}
		return zona;
	}

	/** El mismo plano puede dar otro número si cambia lo que significa tocarse. */
	compararEsquinas() {
		const porLados = this.repartir(4);
		const otras = this.alrededor === 4 ? this.repartir(8) : porLados;
		// Dos casillas que solo una esquina puede unir.
		for (const una of this.libres()) {
			const otra = this.porEsquina(una).find(c => c.suelo === una.suelo && porLados.get(c) !== porLados.get(una));
			if (otra) {
				this.contarPaso(this.alrededor === 4 ? 'zonas.conEsquinas' : 'zonas.sinEsquinas', { una, otra, otras: new Set(otras.values()).size }, { comparando: [una, otra] });
				return;
			}
		}
	}

	/** De cada casilla, la primera de su zona. No cuenta nada: sirve para comparar. */
	repartir(alrededor) {
		const zonas = new Map();
		for (const casilla of this.libres()) {
			if (!zonas.has(casilla)) {
				this.zonaDe(casilla, alrededor).forEach(c => zonas.set(c, casilla));
			}
		}
		return zonas;
	}

	// ---- Lo que se señala -----------------------------------------------------

	contarPaso(clave, datos, marcas = {}, extra = {}) {
		this.paso(clave, datos, { frontera: this.pendientes, ...marcas }, extra);
	}

	describir() {
		const pintadas = this.libres().filter(c => c.suelo);
		const colores = [...new Set(pintadas.map(c => c.suelo))].map(color => `Pintadas de ${color}: ${nombres(pintadas.filter(c => c.suelo === color))}`);
		const zonas = Math.max(0, ...Object.values(this.numero));
		return `Dibujo de ${this.filas} filas y ${this.columnas} columnas, con ${LADOS.length === this.alrededor ? 'cuatro' : 'ocho'} vecinas por casilla. ${colores.join('. ') || 'Sin pintar'}.${zonas > 0 ? ` Zonas contadas: ${zonas}.` : ''}`;
	}
}

const primeraPorColumnas = casillas => casillas.reduce((a, b) => (b.c < a.c ? b : a));
