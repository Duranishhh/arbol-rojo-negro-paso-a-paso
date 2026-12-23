import { Modelo } from '../../../nucleo/modelo.js';

const LETRAS = 'ABCDEFGH';

/** ¿Gana a? Pasa el menor; si empatan, el de la lista que va antes. */
export const gana = (a, b) => a.v < b.v || (a.v === b.v && a.lista < b.lista);

/** '3 8 / 5 7' → [[3, 8], [5, 7]] */
export const leerListas = escrito => escrito.split('/').map(t => t.replaceAll('−', '-').split(/[\s,]+/).filter(Boolean).map(Number));

const estaOrdenada = valores => valores.every((v, i) => i === 0 || valores[i - 1] <= v);

/**
 * Torneo para mezclar listas ordenadas. El árbol es completo y va en un arreglo:
 * la final es el nodo 1 y a la casilla i llegan los ganadores de 2i y 2i + 1. Las
 * hojas siguen a los nodos, así que la de la lista f es el lugar ancho + f.
 */
class Torneo extends Modelo {
	crear() {
		this.listas = [];
		this.hojas = [];
		this.nodos = [];
		this.salida = [];
		this.total = 0;
		// Cuántos esperan en la lista más larga al empezar: fija el ancho del dibujo.
		this.esperan = 0;
	}

	get ancho() {
		return this.hojas.length;
	}

	jugador(v, lista) {
		return { ...this.dato(v), lista };
	}

	/** El mismo jugador en otra casilla: una copia que nace encima de él. */
	copiar(jugador) {
		return { ...this.copia(jugador), lista: jugador.lista };
	}

	letra(jugador) {
		return LETRAS[jugador.lista];
	}

	// ---- El torneo inicial ----------------------------------------------------

	jugar({ listas }) {
		this.crear();
		const leidas = leerListas(listas);
		this.listas = leidas.map((valores, f) => [...valores].sort((a, b) => a - b).map(v => this.jugador(v, f)));
		this.total = leidas.flat().length;
		this.esperan = Math.max(...leidas.map(valores => valores.length)) - 1;
		const revueltas = leidas.flatMap((valores, f) => (estaOrdenada(valores) ? [] : [LETRAS[f]]));
		let ancho = 2;
		while (ancho < leidas.length) {
			ancho *= 2;
		}
		this.hojas = Array(ancho).fill(null);
		this.nodos = Array(ancho).fill(null);
		if (revueltas.length > 0) {
			this.paso('jugar.ordena', { listas: revueltas });
		}
		this.ocuparHojas();
		this.jugarRondas();
	}

	ocuparHojas() {
		this.listas.forEach((lista, f) => {
			this.hojas[f] = lista.shift();
		});
		this.paso('jugar.hojas', { cuantas: this.listas.length }, { nuevo: this.hojas });
		const vacias = this.ancho - this.listas.length;
		if (vacias > 0) {
			for (let f = this.listas.length; f < this.ancho; f++) {
				this.hojas[f] = this.jugador(Infinity, f);
			}
			this.paso('jugar.relleno', { vacias }, { nuevo: this.hojas.slice(this.listas.length) });
		}
	}

	/** Ronda a ronda. Si hay muchos partidos iguales, se cuentan de una vez. */
	jugarRondas() {
		for (let primero = this.ancho / 2; primero >= 1; primero /= 2) {
			const ronda = Array.from({ length: primero }, (_, k) => primero + k);
			if (primero > 2) {
				ronda.forEach(i => this.partido(i));
				this.paso(this.claveRonda, { partidos: ronda.length }, { activo: ronda.map(i => this.pasaDe(i)) });
			}
			else {
				ronda.forEach(i => this.contarPartido(i, this.partido(i)));
			}
		}
	}

	/** Se comparan los dos que llegan al nodo i y se apunta el resultado. */
	partido(i) {
		const [a, b] = [this.llega(2 * i), this.llega(2 * i + 1)];
		this.contar('comparaciones');
		const [ganador, perdedor] = gana(a, b) ? [a, b] : [b, a];
		this.apuntar(i, ganador, perdedor);
		return { a, b, ganador, perdedor };
	}

	// ---- Sacar al campeón -----------------------------------------------------

	hayCampeon() {
		if (!this.campeon) {
			this.paso('vacio');
			return false;
		}
		if (this.campeon.v === Infinity) {
			this.paso('agotado', {}, { activo: [this.campeon] });
			return false;
		}
		return true;
	}

	extraer() {
		if (!this.hayCampeon()) {
			return;
		}
		const campeon = this.campeon;
		const f = campeon.lista;
		this.salir();
		this.paso('sacar.sale', { campeon, lista: this.letra(campeon) }, { encontrado: [campeon], borrar: this.restosDe(f) });
		const nuevo = this.reponer(f);
		const partidos = this.caminoDe(f).length;
		const marcas = { nuevo: [nuevo], frontera: this.caminoDe(f).map(i => `n${i}`) };
		if (nuevo.v === Infinity) {
			this.paso('sacar.agota', { campeon, lista: LETRAS[f], partidos }, marcas, { respuesta: 1 });
		}
		else {
			this.paso('sacar.repone', { campeon, nuevo, lista: LETRAS[f], partidos }, marcas, { respuesta: 0 });
		}
		this.repetir(f, true);
	}

	/** Todos fuera, uno detrás de otro, sin detenerse en cada partido. */
	mezclar() {
		if (!this.hayCampeon()) {
			return;
		}
		const antes = this.salida.length;
		while (this.campeon.v !== Infinity) {
			const campeon = this.campeon;
			const f = campeon.lista;
			this.salir();
			const nuevo = this.reponer(f);
			this.paso(nuevo.v === Infinity ? 'mezclar.agota' : 'mezclar.sale', { campeon, nuevo, lista: LETRAS[f] }, { encontrado: [campeon], nuevo: [nuevo] });
			this.repetir(f, false);
			if (this.campeon.v !== Infinity) {
				this.paso('mezclar.repite', { campeon: this.campeon, lista: LETRAS[f] }, { activo: [this.campeon, ...this.enlacesDe(f)] });
			}
		}
		this.paso('mezclar.fin', { cuantos: this.salida.length - antes, comparaciones: this.cuenta.comparaciones }, { encontrado: this.salida });
	}

	/** El siguiente de la lista f ocupa su hoja; si no queda nadie, infinito. */
	reponer(f) {
		this.hojas[f] = this.listas[f].shift() ?? this.jugador(Infinity, f);
		this.contar('movimientos');
		return this.hojas[f];
	}

	/** Los nodos que hay entre la hoja de la lista f y la final. */
	caminoDe(f) {
		const camino = [];
		for (let i = (this.ancho + f) >> 1; i >= 1; i >>= 1) {
			camino.push(i);
		}
		return camino;
	}

	/** Los enlaces de ese mismo camino, desde la hoja. */
	enlacesDe(f) {
		return [this.ancho + f, ...this.caminoDe(f)].map(i => `e${i}`);
	}

	vaciar() {
		this.crear();
		this.paso('vaciar');
	}

	describir() {
		if (this.ancho === 0) {
			return 'Torneo sin jugadores.';
		}
		const hojas = this.listas.map((lista, f) => `${LETRAS[f]}: ${this.hojas[f] && this.hojas[f].v !== Infinity ? [this.hojas[f], ...lista].map(d => d.v).join(', ') : 'agotada'}`);
		const campeon = this.campeon ? (this.campeon.v === Infinity ? 'ninguno' : this.campeon.v) : 'por decidir';
		return `Campeón: ${campeon}. Listas. ${hojas.join('; ')}. Salida: ${this.salida.map(d => d.v).join(', ') || 'vacía'}.`;
	}
}

/** Cada nodo guarda una copia del que ganó allí. La final tiene al campeón. */
export class TorneoGanadores extends Torneo {
	get campeon() {
		return this.nodos[1] ?? null;
	}

	get claveRonda() {
		return 'ganar.ronda';
	}

	pasaDe(i) {
		return this.nodos[i];
	}

	llega(i) {
		return i < this.ancho ? this.nodos[i] : this.hojas[i - this.ancho];
	}

	apuntar(i, ganador) {
		this.nodos[i] = this.copiar(ganador);
	}

	contarPartido(i, { a, b, ganador, perdedor }) {
		const marcas = { comparando: [a, b], activo: [this.nodos[i]] };
		if (perdedor.v === Infinity) {
			this.paso('ganar.solo', { ganador }, { activo: [ganador, this.nodos[i]] });
		}
		else if (a.v === b.v) {
			this.paso(i === 1 ? 'ganar.empateFinal' : 'ganar.empate', { a, b, lista: this.letra(ganador) }, marcas);
		}
		else {
			this.paso(i === 1 ? 'ganar.final' : 'ganar.partido', { a, b, ganador }, marcas);
		}
	}

	/** El campeón deja la final. Sus copias siguen en el camino hasta que se repone. */
	salir() {
		this.salida.push(this.nodos[1]);
		this.nodos[1] = null;
	}

	/** Las copias que el campeón deja atrás: su hoja y los partidos que ganó. */
	restosDe(f) {
		return [this.hojas[f], ...this.caminoDe(f).map(i => this.nodos[i]).filter(Boolean)];
	}

	reponer(f) {
		this.caminoDe(f).forEach(i => { this.nodos[i] = null; });
		return super.reponer(f);
	}

	/** Se repiten los partidos del camino, cada uno contra el ganador de la otra rama. */
	repetir(f, contando) {
		let lugar = this.ancho + f;
		while (lugar > 1) {
			const sube = this.llega(lugar);
			const rival = this.llega(lugar ^ 1);
			lugar >>= 1;
			const { ganador } = this.partido(lugar);
			this.contar('nodos', 2);
			if (contando) {
				this.contarRepetido(lugar, sube, rival, ganador);
			}
		}
	}

	contarRepetido(i, sube, rival, ganador) {
		const marcas = { comparando: [sube, rival], activo: [this.nodos[i]] };
		const datos = { sube, rival, campeon: this.nodos[i] };
		const extra = { respuesta: ganador === sube ? 0 : 1 };
		if (ganador.v === Infinity) {
			this.paso(i === 1 ? 'fin' : 'repetir.nadie', {}, { activo: [this.nodos[i]] });
		}
		else if (sube.v === rival.v) {
			this.paso(i === 1 ? 'repetir.empateFinal' : 'repetir.empate', { ...datos, suya: this.letra(sube), otra: this.letra(rival), lista: this.letra(ganador) }, marcas, extra);
		}
		else if (i === 1) {
			this.paso('repetir.final', datos, marcas, extra);
		}
		else {
			this.paso(ganador === sube ? 'repetir.gana' : 'repetir.pierde', datos, marcas, extra);
		}
	}

	/** Cambiar una hoja cualquiera. En el árbol de perdedores no se puede hacer así. */
	cambiar({ lista, valor }) {
		const f = LETRAS.indexOf(lista);
		const viejo = this.hojas[f];
		if (!viejo || viejo.v === Infinity) {
			this.paso('cambiar.nadie', { lista });
			return;
		}
		if (viejo.v === valor) {
			this.paso('cambiar.igual', { viejo, lista }, { activo: [viejo] });
			return;
		}
		this.caminoDe(f).forEach(i => { this.nodos[i] = null; });
		this.hojas[f] = this.jugador(valor, f);
		this.contar('movimientos');
		this.paso('cambiar.hoja', { viejo: { texto: viejo.v }, nuevo: this.hojas[f], lista, partidos: this.caminoDe(f).length },
			{ nuevo: [this.hojas[f]], frontera: this.caminoDe(f).map(i => `n${i}`) });
		this.avisarDelOrden(f);
		this.repetir(f, true);
	}

	/** Un valor cambiado puede ser mayor que el que espera detrás, o menor que los que ya salieron. */
	avisarDelOrden(f) {
		const nuevo = this.hojas[f];
		const siguiente = this.listas[f][0];
		const ultimo = this.salida.at(-1);
		if (siguiente && siguiente.v < nuevo.v) {
			this.paso('cambiar.desordena', { nuevo, siguiente, lista: LETRAS[f] }, { comparando: [nuevo, siguiente] });
		}
		else if (ultimo && nuevo.v < ultimo.v) {
			this.paso('cambiar.tarde', { nuevo, ultimo }, { comparando: [nuevo, ultimo] });
		}
	}

	sePuedenCambiar() {
		return this.listas.flatMap((_, f) => (this.hojas[f]?.v < Infinity ? [LETRAS[f]] : []));
	}
}

/**
 * Cada nodo guarda al que perdió allí. El que va ganando está en «pasan», a la
 * salida de su último nodo, y el campeón tiene una casilla aparte.
 */
export class TorneoPerdedores extends Torneo {
	crear() {
		super.crear();
		this.pasan = [];
		this.campeon = null;
	}

	get claveRonda() {
		return 'perder.ronda';
	}

	pasaDe(i) {
		return this.pasan[i];
	}

	/** De una hoja sale una copia; de un nodo, el jugador que ganó en él. */
	llega(i) {
		return i < this.ancho ? this.pasan[i] : this.copiar(this.hojas[i - this.ancho]);
	}

	apuntar(i, ganador, perdedor) {
		this.pasan[2 * i] = null;
		this.pasan[2 * i + 1] = null;
		this.pasan[i] = ganador;
		this.nodos[i] = perdedor;
	}

	jugarRondas() {
		super.jugarRondas();
		this.coronar();
		this.paso('perder.campeon', { campeon: this.campeon }, { encontrado: [this.campeon] });
	}

	coronar() {
		this.campeon = this.pasan[1];
		this.pasan[1] = null;
	}

	contarPartido(i, { a, b, ganador, perdedor }) {
		const marcas = { activo: [ganador], comparando: [perdedor] };
		if (perdedor.v === Infinity) {
			this.paso('perder.solo', { ganador }, marcas);
		}
		else if (a.v === b.v) {
			this.paso('perder.empate', { a, b, lista: this.letra(ganador) }, marcas);
		}
		else {
			this.paso('perder.partido', { a, b, ganador, perdedor }, marcas, { respuesta: perdedor === a ? 0 : 1 });
		}
	}

	salir() {
		this.salida.push(this.campeon);
		this.campeon = null;
	}

	/** Solo queda su hoja: quien no ha perdido no está guardado en ningún nodo. */
	restosDe(f) {
		return [this.hojas[f]];
	}

	/** El que llega se mide con el guardado en cada nodo. No hace falta mirar la otra rama. */
	repetir(f, contando) {
		let sube = this.copiar(this.hojas[f]);
		for (const i of this.caminoDe(f)) {
			const guardado = this.nodos[i];
			const pasa = gana(sube, guardado) ? sube : guardado;
			this.contar('comparaciones');
			this.contar('nodos');
			this.apuntar(i, pasa, pasa === sube ? guardado : sube);
			if (contando) {
				this.contarRepetido(sube, guardado, pasa);
			}
			sube = pasa;
		}
		this.coronar();
		if (contando) {
			this.paso(sube.v === Infinity ? 'fin' : 'aspira.campeon', { campeon: sube }, { [sube.v === Infinity ? 'activo' : 'encontrado']: [sube] });
		}
	}

	contarRepetido(sube, guardado, pasa) {
		const sigue = pasa === sube;
		const marcas = { activo: [pasa], comparando: [sigue ? guardado : sube] };
		if (pasa.v === Infinity) {
			this.paso('aspira.nadie', {}, { activo: [pasa] });
		}
		else if (sube.v === guardado.v) {
			this.paso('aspira.empate', { sube, guardado, suya: this.letra(sube), otra: this.letra(guardado), lista: this.letra(pasa) }, marcas, { respuesta: sigue ? 0 : 1 });
		}
		else {
			this.paso(sigue ? 'aspira.gana' : 'aspira.pierde', { sube, guardado }, marcas, { respuesta: sigue ? 0 : 1 });
		}
	}
}
