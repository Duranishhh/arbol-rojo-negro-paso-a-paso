// El plano de cuadros: cómo se guarda, cómo se cambia y quién es vecina de quién.
// Es un grafo que no se guarda: las aristas se calculan mirando alrededor.
// También lo usa A*.

import { Modelo } from '../../../nucleo/modelo.js';
import { elemento, opcion } from '../../../nucleo/definir.js';

/** El orden en que se mira alrededor de una casilla. */
export const LADOS = [
	{ nombre: 'arriba', filas: -1, columnas: 0 },
	{ nombre: 'a la derecha', filas: 0, columnas: 1 },
	{ nombre: 'abajo', filas: 1, columnas: 0 },
	{ nombre: 'a la izquierda', filas: 0, columnas: -1 }
];

export const letraDe = columna => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[columna];
const idDe = (f, c) => `m[${f},${c}]`;
const nombreDe = (f, c) => `${letraDe(c)}${f + 1}`;

export class Rejilla extends Modelo {
	/** Un texto por fila: # es un muro, S la salida y M la meta. Lo demás está libre. */
	cargar(plano) {
		this.filas = plano.length;
		this.columnas = plano[0].length;
		this.casillas = {};
		this.salida = null;
		this.meta = null;
		plano.forEach((fila, f) => [...fila].forEach((letra, c) => {
			// El suelo es la pintura o el terreno que tenga la casilla.
			const casilla = { id: idDe(f, c), v: nombreDe(f, c), f, c, muro: letra === '#', suelo: null };
			this.casillas[casilla.id] = casilla;
			if (letra === 'S') { this.salida = casilla; }
			if (letra === 'M') { this.meta = casilla; }
		}));
		this.limpiar();
	}

	/** Borra lo que dejó la última búsqueda. Lo escribe cada una. */
	limpiar() {}

	// ---- El grafo -------------------------------------------------------------

	/** La casilla de esa fila y esa columna, o undefined si se sale del plano. */
	en(f, c) {
		return this.casillas[idDe(f, c)];
	}

	junto(casilla, lado, distancia = 1) {
		return this.en(casilla.f + lado.filas * distancia, casilla.c + lado.columnas * distancia);
	}

	vecinas(casilla) {
		return LADOS.map(lado => this.junto(casilla, lado)).filter(v => v && !v.muro);
	}

	todas() {
		return Object.values(this.casillas);
	}

	libres() {
		return this.todas().filter(c => !c.muro);
	}

	// ---- Cambiar el plano -----------------------------------------------------

	muro({ casilla }) {
		this.limpiar();
		const c = this.casillas[casilla];
		const ocupada = this.quienEsta(c);
		if (ocupada) {
			this.paso('muro.noAhi', { casilla: c, que: ocupada }, { activo: [c] });
			return;
		}
		c.muro = !c.muro;
		c.suelo = null;
		this.paso(c.muro ? 'muro.pone' : 'muro.quita', { casilla: c }, { nuevo: [c] });
	}

	/** Cambia de sitio la salida o la meta. */
	mover({ que, casilla }) {
		this.limpiar();
		const c = this.casillas[casilla];
		if (c.muro) {
			this.paso('mover.muro', { casilla: c, que }, { activo: [c] });
			return;
		}
		if (this.quienEsta(c)) {
			this.paso('mover.ocupada', { casilla: c, que, otra: this.quienEsta(c) }, { activo: [c] });
			return;
		}
		this[que] = c;
		this.paso('mover.hecho', { casilla: c, que }, { nuevo: [c] });
	}

	quienEsta(casilla) {
		return casilla === this.salida ? 'salida' : casilla === this.meta ? 'meta' : null;
	}

	vaciar() {
		this.limpiar();
		this.alisar(false);
		this.paso('plano.vacio');
	}

	alisar(muro) {
		this.todas().forEach(c => Object.assign(c, { muro, suelo: null }));
	}

	// ---- Un laberinto al azar -------------------------------------------------

	/**
	 * Recorre en profundidad los cuartos, que están a dos casillas uno de otro, y
	 * derriba el muro que separa cada uno del siguiente.
	 */
	generar() {
		this.limpiar();
		this.alisar(true);
		const primero = this.en(0, 0);
		primero.muro = false;
		this.salida = primero;
		this.meta = this.en(this.filas - 1, this.columnas - 1);
		this.paso('generar.inicio', { casilla: primero }, { nuevo: [primero] });
		const pila = [primero];
		for (let i = 0; i < 3; i++) {
			const { lado, nuevas } = this.excavar(pila);
			this.paso('generar.abre', { lado: lado.nombre, hasta: pila.at(-1) }, { nuevo: nuevas });
		}
		while (pila.length > 0) {
			const tramo = this.excavarHastaElFondo(pila);
			this.paso('generar.excava', { hasta: pila.at(-1) }, { nuevo: tramo, activo: [pila.at(-1)] });
			while (pila.length > 0 && this.ladosTapiados(pila.at(-1)).length === 0) {
				pila.pop();
			}
			if (pila.length > 0) {
				this.paso('generar.vuelve', { cruce: pila.at(-1) }, { activo: [pila.at(-1)] });
			}
		}
		this.paso('generar.fin');
	}

	/** Derriba, al azar, uno de los muros que dan a un cuarto cerrado, y entra en él. */
	excavar(pila) {
		const lados = this.ladosTapiados(pila.at(-1));
		const lado = lados[this.azar(lados.length)];
		const nuevas = [1, 2].map(distancia => this.junto(pila.at(-1), lado, distancia));
		nuevas.forEach(c => { c.muro = false; });
		pila.push(nuevas[1]);
		return { lado, nuevas };
	}

	excavarHastaElFondo(pila) {
		const abiertas = [];
		while (this.ladosTapiados(pila.at(-1)).length > 0) {
			abiertas.push(...this.excavar(pila).nuevas);
		}
		return abiertas;
	}

	ladosTapiados(casilla) {
		return LADOS.filter(lado => this.junto(casilla, lado, 2)?.muro);
	}

	// ---- En palabras ----------------------------------------------------------

	describirPlano() {
		const muros = this.todas().length - this.libres().length;
		return `Plano de ${this.filas} filas y ${this.columnas} columnas. Muros: ${muros}. Salida en ${this.salida.v} y meta en ${this.meta.v}.`;
	}
}

export const nombres = casillas => casillas.map(c => c.v).join(', ');

/**
 * Una pregunta cuyas opciones son casillas, en el orden en que se leen. Devuelve
 * los datos y el extra que hay que darle a paso(), o nada si no hay qué elegir.
 */
export function elegirCasilla(candidatas, correcta) {
	const opciones = [...new Set([correcta, ...candidatas])].slice(0, 4).sort((a, b) => a.f - b.f || a.c - b.c);
	if (opciones.length < 2) {
		return { datos: {}, extra: {} };
	}
	return {
		datos: Object.fromEntries(opciones.map((c, i) => [`opcion${i}`, c])),
		extra: { respuesta: { correcta: opciones.indexOf(correcta), opciones: opciones.map((_, i) => `{opcion${i}}`) } }
	};
}

// ---- Piezas para index.js -----------------------------------------------------

/** Una casilla cualquiera. Con el formulario abierto, basta con tocarla. */
export function campoCasilla(filas, columnas) {
	const opciones = Array.from({ length: filas * columnas }, (_, i) => [Math.floor(i / columnas), i % columnas]);
	return elemento('casilla', 'Casilla', opciones.map(([f, c]) => [idDe(f, c), nombreDe(f, c)]));
}

export const operacionMover = casilla => ({
	titulo: 'Mover', campos: [opcion('que', 'Qué', [['salida', 'La salida'], ['meta', 'La meta']]), casilla], frecuencia: 3,
	ayuda: 'Lleva la salida o la meta a otra casilla. Puedes tocarla en el plano.'
});

export const operacionGenerar = { titulo: 'Laberinto nuevo', ayuda: 'Excava uno al azar.', frecuencia: 1 };

export const elegirMapa = (mapas, inicial) => ({ titulo: 'Plano', opciones: Object.entries(mapas).map(([id, { titulo }]) => [id, titulo]), inicial });

export const textosMover = {
	'mover.hecho': { t: 'La {que} pasa a {casilla}.' },
	'mover.muro': { t: '{casilla} es un muro. La {que} tiene que estar en una casilla libre.' },
	'mover.ocupada': { t: 'En {casilla} ya está la {otra}, así que la {que} no se mueve. Elige otra casilla.' }
};

export const textosGenerar = {
	'generar.inicio': {
		t: 'Se tapia todo el plano menos {casilla}. Desde ahí se excava al azar, avanzando de dos en dos casillas.',
		porque: 'Yendo de dos en dos, entre un pasillo y el de al lado siempre queda un muro.'
	},
	'generar.abre': { t: 'Al azar sale ir {lado}. Se derriba el muro y se abre {hasta}.' },
	'generar.excava': { t: 'Se sigue igual, siempre al azar, hasta {hasta}. Ahí hay que parar: a dos casillas ya está todo abierto.' },
	'generar.vuelve': { t: 'Se vuelve por el pasillo hasta {cruce}, que aún tiene cerca una parte sin excavar.' },
	'generar.fin': {
		t: 'Ya está. Entre dos casillas libres cualesquiera hay un solo camino, porque nunca se ha abierto un paso hacia un sitio ya excavado.',
		porque: 'Es un recorrido en profundidad que elige el lado al azar. Lo que deja abierto es un árbol: todo unido y sin vueltas en círculo.'
	}
};
