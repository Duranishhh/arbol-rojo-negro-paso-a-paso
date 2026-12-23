import { Rejilla, elegirCasilla, nombres } from '../laberinto/rejilla.js';
import { MAPAS } from './mapas.js';

/** Lo que cuesta entrar en una casilla. */
const COSTES = { arena: 3 };
export const costeDe = casilla => COSTES[casilla.suelo] ?? 1;

// Dijkstra crece por ondas: tras las primeras se cuentan de tres en tres.
const ONDAS_SUELTAS = 2;
const ONDAS_JUNTAS = 3;

/** A*: sale antes la casilla cuya suma de recorrido y estimación es más baja. */
export class AEstrella extends Rejilla {
	crear({ mapa = 'muro' } = {}) {
		const { plano } = MAPAS[mapa];
		this.cargar(plano);
		plano.forEach((fila, f) => [...fila].forEach((letra, c) => {
			if (letra === '~') { this.en(f, c).suelo = 'arena'; }
		}));
	}

	limpiar() {
		// Lo que cuesta llegar a cada casilla por el mejor camino conocido, y desde cuál.
		this.recorrido = {};
		this.previo = {};
		// En espera, con la próxima en salir delante.
		this.espera = [];
		// Las que ya han salido, en orden, con el número que tenían.
		this.salidas = [];
		// Mientras se explica la estimación de la salida.
		this.midiendo = false;
		this.camino = [];
	}

	terreno({ casilla, suelo }) {
		this.limpiar();
		const c = this.casillas[casilla];
		if (suelo === 'muro' && this.quienEsta(c)) {
			this.paso('terreno.ocupada', { casilla: c, que: this.quienEsta(c) }, { activo: [c] });
			return;
		}
		c.muro = suelo === 'muro';
		c.suelo = suelo === 'arena' ? 'arena' : null;
		this.paso(`terreno.${suelo}`, { casilla: c, coste: costeDe(c) }, { nuevo: [c] });
	}

	buscar() {
		this.limpiar();
		this.presentar();
		this.recorrer();
		if (this.salidas.at(-1).casilla !== this.meta) {
			this.contarPaso('sinCamino', { meta: this.meta }, { descartado: [this.meta] });
			return;
		}
		this.leerCamino();
		if (this.grabador) {
			this.comparar();
		}
	}

	// ---- Lo que distingue a cada variante ---------------------------------------

	get nombre() { return 'estrella'; }

	/** Cuántas salen de una en una, además de la primera. Después, por grupos. */
	get despacio() { return 3; }

	/** Con qué número espera su turno. */
	numero(casilla) {
		const { recorrido, falta } = this.partes(casilla);
		return recorrido + falta;
	}

	/** Entre dos con el mismo número, la más cercana a la meta. */
	desempate(casilla) {
		return this.estimar(casilla);
	}

	/** Los números que se ven en cada casilla, con el principal delante. */
	get nombresDeLosNumeros() { return ['suma', 'recorrido', 'estimado']; }

	partes(casilla) {
		return { recorrido: this.recorrido[casilla.id], falta: this.estimar(casilla) };
	}

	/** Columnas y filas que faltan, como si no hubiera nada en medio. */
	estimar({ f, c }) {
		return Math.abs(f - this.meta.f) + Math.abs(c - this.meta.c);
	}

	presentar() {
		this.midiendo = true;
		this.contarPaso('estimar', { salida: this.salida, meta: this.meta, ...this.medidas(this.salida) }, { activo: [this.salida] });
		this.midiendo = false;
		this.esperarSalida();
		this.contarPaso('inicio.estrella', this.cuentas(this.salida), { nuevo: [this.salida] });
	}

	// ---- La espera ------------------------------------------------------------

	esperarSalida() {
		this.recorrido[this.salida.id] = 0;
		this.previo[this.salida.id] = null;
		this.esperar(this.salida);
	}

	/** La pone en su sitio. Si ya esperaba, cambia de sitio con su número nuevo. */
	esperar(casilla) {
		this.espera = this.espera.filter(c => c !== casilla);
		const orden = c => [this.numero(c), this.desempate(c)];
		const [numero, desempate] = orden(casilla);
		const i = this.espera.findIndex(c => numero < orden(c)[0] || (numero === orden(c)[0] && desempate < orden(c)[1]));
		this.espera.splice(i < 0 ? this.espera.length : i, 0, casilla);
	}

	sacar() {
		const casilla = this.espera.shift();
		this.salidas.push({ casilla, numero: this.numero(casilla) });
		this.contar('salidas');
		return casilla;
	}

	haSalido(casilla) {
		return this.salidas.some(s => s.casilla === casilla);
	}

	/**
	 * Hace la cuenta de las vecinas. Devuelve las que quedan en espera por primera
	 * vez y las que ya tenían un camino, pero peor.
	 */
	mirarVecinas(actual) {
		const nuevas = [];
		const mejoradas = [];
		for (const vecina of this.vecinas(actual)) {
			const coste = this.recorrido[actual.id] + costeDe(vecina);
			const antes = this.recorrido[vecina.id];
			this.contar('aristas');
			if (antes === undefined) {
				this.apuntar(vecina, actual, coste);
				nuevas.push(vecina);
			}
			else if (coste < antes && this.corrige) {
				mejoradas.push({ vecina, antes, coste });
			}
		}
		return { nuevas, mejoradas };
	}

	/** Si vale la pena cambiar el camino de una casilla que ya tenía uno. */
	get corrige() { return true; }

	apuntar(casilla, desde, coste) {
		this.recorrido[casilla.id] = coste;
		this.previo[casilla.id] = desde.id;
		this.esperar(casilla);
	}

	// ---- Recorrer -------------------------------------------------------------

	recorrer() {
		this.empezar();
		while (this.espera.length > 0) {
			if (this.espera[0] === this.meta) {
				this.sacarMeta();
				return;
			}
			if (this.salidas.length <= this.despacio) {
				this.sacarUna();
			}
			else {
				this.sacarGrupo();
			}
		}
	}

	/** Si no espera nadie más no se pregunta: parar o seguir vendría a ser lo mismo. */
	sacarMeta() {
		const meta = this.sacar();
		const clave = !this.garantiza ? 'llega.sinMas' : this.espera.length > 0 ? 'llega' : 'llega.sola';
		this.contarPaso(clave, { meta, coste: this.recorrido[meta.id] }, { encontrado: [meta] }, clave === 'llega' ? { respuesta: 0 } : {});
	}

	/** Si el camino que se da es siempre el más barato. */
	get garantiza() { return true; }

	/** La salida: un paso por cada vecina, con su cuenta. Solo se preguntan las dos primeras. */
	empezar() {
		const actual = this.sacar();
		this.contarPaso('sale.primera', { actual }, { activo: [actual] });
		for (const [i, vecina] of this.vecinas(actual).entries()) {
			this.contar('aristas');
			this.apuntar(vecina, actual, costeDe(vecina));
			this.contarPaso(`nueva.${this.nombre}`, this.cuentas(vecina), { activo: [actual], nuevo: [vecina] }, i < 2 ? this.preguntarNumero(vecina) : {});
		}
	}

	/** Opciones cercanas a la buena: sin contar el paso, contándolo dos veces... */
	preguntarNumero(vecina) {
		const bueno = this.numero(vecina);
		const opciones = [...new Set([bueno, Math.max(0, bueno - 1), bueno + 1, bueno + 2])].slice(0, 3).sort((a, b) => a - b);
		return { respuesta: { correcta: opciones.indexOf(bueno), opciones: opciones.map(String) } };
	}

	sacarUna() {
		const clave = this.explicarTurno();
		const actual = this.sacar();
		this.contarPaso(clave, { actual, numero: this.numero(actual) }, { activo: [actual] });
		const siguiente = this.espera[0];
		const { nuevas, mejoradas } = this.mirarVecinas(actual);
		if (nuevas.length > 0) {
			const { datos, extra } = this.preguntarPrimera(nuevas, siguiente);
			this.contarPaso('vecinas', { actual, nuevas, cuantas: nuevas.length, ...datos }, { activo: [actual], nuevo: nuevas }, extra);
		}
		else if (mejoradas.length === 0) {
			this.contarPaso('vecinas.nada', { actual }, { activo: [actual] });
		}
		this.corregir(actual, mejoradas);
	}

	/** Quién queda delante: una de las nuevas o la que ya lo estaba. Con empate no se pregunta. */
	preguntarPrimera(nuevas, siguiente) {
		const [primera, segunda] = this.espera;
		if (segunda && this.numero(segunda) === this.numero(primera)) {
			return { datos: {}, extra: {} };
		}
		return elegirCasilla(siguiente ? [...nuevas, siguiente] : nuevas, primera);
	}

	/** Por qué le toca a la primera. */
	explicarTurno() {
		const [primera, ...resto] = this.espera;
		if (resto.length === 0) {
			return 'sale.primera';
		}
		const empatadas = resto.filter(c => this.numero(c) === this.numero(primera));
		const iguales = empatadas.filter(c => this.desempate(c) === this.desempate(primera));
		if (iguales.length > 0) {
			return 'sale.igual';
		}
		return empatadas.length > 0 ? 'sale.empate' : 'sale';
	}

	/** Cada mejora tiene su paso: es lo que hace que el camino acabe siendo el bueno. */
	corregir(actual, mejoradas) {
		for (const { vecina, antes, coste } of mejoradas) {
			const habiaSalido = this.haSalido(vecina);
			this.apuntar(vecina, actual, coste);
			this.contar('mejoras');
			this.contarPaso(habiaSalido ? 'reabre' : 'mejora', { vecina, actual, antes, coste }, { activo: [actual], nuevo: [vecina] });
		}
	}

	// ---- Por grupos -----------------------------------------------------------

	sacarGrupo() {
		const { clave, sigue } = this.abrirGrupo();
		const antes = this.salidas.at(-1).numero;
		const salen = [];
		const nuevas = [];
		let final = null;
		while (this.espera.length > 0 && this.espera[0] !== this.meta && !final && sigue(this.espera[0])) {
			const actual = this.sacar();
			salen.push(actual);
			const vistas = this.mirarVecinas(actual);
			nuevas.push(...vistas.nuevas);
			if (vistas.mejoradas.length > 0) {
				final = () => this.corregir(actual, vistas.mejoradas);
			}
		}
		this.contarPaso(clave, { numero: this.salidas.at(-1).numero, antes, salen: listar(salen), cuantas: salen.length }, { activo: salen, nuevo: nuevas });
		final?.();
	}

	/** Un grupo son las que salen seguidas con el mismo número. */
	abrirGrupo() {
		const numero = this.numero(this.espera[0]);
		const [primero, ultimo] = [this.salidas[0].numero, this.salidas.at(-1).numero];
		const clave = numero === ultimo ? 'grupo.igual' : ultimo === primero ? 'grupo.sube' : 'grupo.otraVez';
		return { clave, sigue: c => this.numero(c) === numero };
	}

	// ---- El camino ------------------------------------------------------------

	leerCamino() {
		this.camino = [this.meta];
		while (this.previo[this.camino[0].id]) {
			this.camino.unshift(this.casillas[this.previo[this.camino[0].id]]);
		}
		this.contarPaso('camino', { salida: this.salida, coste: this.recorrido[this.meta.id] });
	}

	/** Repite la búsqueda con otra variante, sin contarla, para comparar. */
	repetirCon(Variante) {
		const otra = new Variante();
		otra.restaurar(this.fotografiar());
		otra.buscar();
		return { salidas: otra.salidas.length, coste: otra.recorrido[otra.meta.id], camino: otra.camino.map(c => c.id) };
	}

	comparar() {
		const otras = this.repetirCon(Dijkstra).salidas;
		const mias = this.salidas.length;
		this.contarPaso(mias < otras ? 'balance.estrella' : 'balance.igual', { mias, otras });
	}

	/**
	 * Lo que cuesta de verdad ir de cada casilla a la meta, para comprobar la
	 * estimación. Sale de la meta hacia atrás y repasa cada casilla que mejora.
	 */
	loQueFalta() {
		const falta = Object.fromEntries(this.libres().map(c => [c.id, Infinity]));
		falta[this.meta.id] = 0;
		const pendientes = [this.meta];
		for (const casilla of pendientes) {
			const coste = falta[casilla.id] + costeDe(casilla);
			for (const vecina of this.vecinas(casilla).filter(v => coste < falta[v.id])) {
				falta[vecina.id] = coste;
				pendientes.push(vecina);
			}
		}
		return falta;
	}

	// ---- Lo que se cuenta y se señala -------------------------------------------

	medidas(casilla) {
		return { filas: Math.abs(casilla.f - this.meta.f), columnas: Math.abs(casilla.c - this.meta.c), estimado: this.estimar(casilla) };
	}

	cuentas(vecina) {
		return { vecina, coste: this.recorrido[vecina.id], estimado: this.estimar(vecina), numero: this.numero(vecina) };
	}

	contarPaso(clave, datos, marcas = {}, extra = {}) {
		this.paso(clave, datos, { ...this.marcas(), ...marcas }, extra);
	}

	marcas() {
		return { visitado: this.salidas.map(s => s.casilla), frontera: this.espera, solucion: this.camino };
	}

	describir() {
		const plano = this.describirPlano();
		if (this.camino.length > 0) {
			return `${plano} Camino encontrado, con coste ${this.recorrido[this.meta.id]}: ${nombres(this.camino)}. Casillas que han salido: ${this.salidas.length}.`;
		}
		return this.salidas.length > 0 ? `${plano} En espera: ${this.espera.map(c => `${c.v} con ${this.numero(c)}`).join(', ') || 'nadie'}.` : plano;
	}
}

/** Sin estimación: solo cuenta lo recorrido, así que crece hacia todos los lados. */
export class Dijkstra extends AEstrella {
	get nombre() { return 'dijkstra'; }

	get nombresDeLosNumeros() { return ['recorrido']; }

	get despacio() { return 1; }

	numero(casilla) { return this.recorrido[casilla.id]; }

	desempate() { return 0; }

	presentar() {
		this.esperarSalida();
		this.contarPaso('inicio.dijkstra', { salida: this.salida }, { nuevo: [this.salida] });
	}

	abrirGrupo() {
		const primero = this.numero(this.espera[0]);
		const ondas = primero <= ONDAS_SUELTAS ? 1 : ONDAS_JUNTAS;
		return { clave: ondas === 1 ? 'grupo.anillo' : 'grupo.onda', sigue: c => this.numero(c) < primero + ondas };
	}

	comparar() {
		const mias = this.salidas.length;
		const otras = this.repetirCon(AEstrella).salidas;
		this.contarPaso(mias > otras ? 'balance.dijkstra' : 'balance.dijkstraIgual', { mias, otras });
	}
}

/** Lo que comparten las dos que tienen prisa: no garantizan el camino más barato. */
class ConPrisa extends AEstrella {
	get garantiza() { return false; }

	/** O se va ganando terreno, o se está atascado: dos clases de grupo. */
	abrirGrupo() {
		const estimados = this.salidas.map(s => this.estimar(s.casilla));
		let record = Math.min(...estimados);
		// La última que salió, ¿acercaba más que todas las anteriores?
		const avanzaba = estimados.indexOf(record) === estimados.length - 1;
		const seAcerca = c => this.estimar(c) < record;
		if (seAcerca(this.espera[0])) {
			return { clave: avanzaba ? 'grupo.acerca' : 'grupo.paso', sigue: c => {
				const mejor = seAcerca(c);
				record = Math.min(record, this.estimar(c));
				return mejor;
			} };
		}
		// Una corrección parte el grupo en dos, pero el atasco sigue siendo el mismo.
		return { clave: avanzaba ? 'grupo.atasco' : 'grupo.sigueAtasco', sigue: c => !seAcerca(c) };
	}

	comparar() {
		const mejor = this.repetirCon(AEstrella);
		const coste = this.recorrido[this.meta.id];
		const datos = { mias: this.salidas.length, otras: mejor.salidas, coste, corto: mejor.coste };
		if (coste > mejor.coste) {
			this.contarPaso('balance.largo', datos, { comparando: mejor.camino });
		}
		else {
			this.contarPaso('balance.suerte', datos);
		}
	}
}

/** Voraz: solo mira lo que parece faltar y se olvida de lo recorrido. */
export class Voraz extends ConPrisa {
	get nombre() { return 'voraz'; }

	get nombresDeLosNumeros() { return ['estimado']; }

	get corrige() { return false; }

	numero(casilla) { return this.estimar(casilla); }

	desempate() { return 0; }

	presentar() {
		this.midiendo = true;
		this.esperarSalida();
		this.contarPaso('inicio.voraz', { salida: this.salida, meta: this.meta, ...this.medidas(this.salida) }, { nuevo: [this.salida] });
		this.midiendo = false;
	}
}

export const VECES = 3;

/** A* con la estimación multiplicada: se pasa de lo que falta de verdad. */
export class Exagerada extends ConPrisa {
	get nombre() { return 'exagerada'; }

	get nombresDeLosNumeros() { return ['suma', 'recorrido', `${VECES} × estimado`]; }

	partes(casilla) {
		return { ...super.partes(casilla), falta: VECES * this.estimar(casilla) };
	}

	presentar() {
		this.midiendo = true;
		this.esperarSalida();
		this.contarPaso('inicio.exagerada', { salida: this.salida, ...this.medidas(this.salida), numero: this.numero(this.salida) }, { nuevo: [this.salida] });
		this.midiendo = false;
	}
}

const listar = casillas => (casillas.length > 6 ? `${nombres(casillas.slice(0, 5))} y ${casillas.length - 5} más` : casillas);
