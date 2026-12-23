import { Modelo } from '../../../nucleo/modelo.js';
import { mostrar } from '../../../nucleo/textos.js';

/** Valores que caben en el dibujo. */
export const MAXIMO = 6;

/**
 * Lo que comparten las tres variantes. La pila va de la base a la cima. Un apunte
 * es una copia de un valor, guardada para no tener que buscarlo.
 */
class PilaConMinimo extends Modelo {
	crear() {
		this.pila = [];
		this.sinApuntes = false;
	}

	/** El menor de verdad, mirándolos todos. Solo sirve para comprobar los apuntes. */
	get menorReal() {
		return this.pila.reduceRight((menor, d) => (menor && menor.v <= d.v ? menor : d), null);
	}

	get valores() {
		return this.pila.map(d => d.v);
	}

	noCabe() {
		if (this.pila.length < MAXIMO) {
			return false;
		}
		this.paso('tope', { maximo: MAXIMO });
		return true;
	}

	estaVacia(clave) {
		if (this.pila.length > 0) {
			return false;
		}
		this.paso(clave);
		return true;
	}

	mirar() {
		if (this.estaVacia('vacia.mirar')) {
			return;
		}
		const [cima, menor] = [this.pila.at(-1), this.menorReal];
		this.paso(cima.v === menor.v ? 'mirar.esElMenor' : 'mirar.noEsElMenor', { cima, menor }, { encontrado: [cima] });
	}

	/** Lo que costaría saber el menor sin apuntes. Mientras tanto se dibujan apagados. */
	aMano() {
		if (this.estaVacia('vacia.minimo')) {
			return;
		}
		const menor = this.menorReal;
		this.contar('leidos', this.pila.length);
		this.contar('comparaciones', this.pila.length - 1);
		this.sinApuntes = true;
		this.paso('aMano.mira', {}, { visitado: this.pila });
		this.paso(this.claveAMano(), { menor, cuantos: this.pila.length }, { visitado: this.pila.filter(d => d !== menor), encontrado: [menor] });
		this.sinApuntes = false;
	}

	claveAMano() {
		return 'aMano.fin';
	}

	describir() {
		return this.pila.length === 0 ? 'Pila vacía: no hay ningún mínimo.' : `Pila con ${this.pila.length} ${this.pila.length === 1 ? 'valor' : 'valores'}, de la cima a la base: ${deArribaAbajo(this.pila)}. ${this.describirApuntes()}`;
	}
}

const deArribaAbajo = datos => [...datos].reverse().map(d => mostrar(d.v)).join(', ');

// ---- Con pares ----------------------------------------------------------------

/**
 * Cada valor lleva a su lado un apunte: el menor desde la base hasta él. «llega» es
 * el valor que está a punto de entrar.
 */
export class PilaDePares extends PilaConMinimo {
	crear() {
		super.crear();
		this.llega = null;
	}

	get apuntes() {
		return this.pila.map(d => d.apunte);
	}

	apilar({ valor }) {
		if (this.noCabe()) {
			return;
		}
		const nuevo = { ...this.dato(valor), apunte: null };
		this.llega = nuevo;
		this.paso('pares.llega', { valor: nuevo }, { nuevo: [nuevo] });
		this.apuntar(nuevo);
		this.pila.push(nuevo);
		this.llega = null;
		this.paso('pares.entra', { valor: nuevo, menor: nuevo.apunte }, { nuevo: [nuevo, nuevo.apunte] });
	}

	apuntar(nuevo) {
		const antes = this.apuntes.at(-1);
		if (!antes) {
			nuevo.apunte = this.copia(nuevo);
			this.paso('pares.apunta.primero', { valor: nuevo }, { activo: [nuevo.apunte] });
			return;
		}
		this.contar('comparaciones');
		const mejora = nuevo.v < antes.v;
		nuevo.apunte = this.copia(mejora ? nuevo : antes);
		const marcas = { comparando: [nuevo, antes], activo: [nuevo.apunte] };
		if (nuevo.v === antes.v) {
			this.paso('pares.apunta.igual', { valor: nuevo, antes }, marcas);
		}
		else {
			this.paso(mejora ? 'pares.apunta.menor' : 'pares.apunta.mayor', { valor: nuevo, antes }, marcas, { respuesta: mejora ? 0 : 1 });
		}
	}

	desapilar() {
		if (this.estaVacia('vacia.desapilar')) {
			return;
		}
		const sale = this.pila.at(-1);
		this.paso('pares.sale', { valor: sale }, { borrar: [sale, sale.apunte] });
		this.pila.pop();
		const cima = this.pila.at(-1);
		if (!cima) {
			this.paso('queda.vacia');
			return;
		}
		const cambia = cima.apunte.v !== sale.apunte.v;
		this.paso(cambia ? 'pares.queda.vuelve' : 'pares.queda.sigue', { sale: { texto: sale.v }, cima, menor: cima.apunte, base: this.pila[0], antes: { texto: sale.apunte.v } },
			{ encontrado: [cima.apunte] }, this.preguntarMenor(sale));
	}

	/** Se ofrecen el que era el menor, el de la cima, el de la base y el correcto, sin repetir. */
	preguntarMenor(sale) {
		const cima = this.pila.at(-1);
		const posibles = [['{base}', this.pila[0].v], ['{menor}', cima.apunte.v], ['{cima}', cima.v], ['{antes}', sale.apunte.v]];
		const distintos = posibles.filter(([, v], i) => posibles.findIndex(p => p[1] === v) === i);
		if (distintos.length < 2) {
			return {};
		}
		return { respuesta: { correcta: distintos.findIndex(p => p[1] === cima.apunte.v), opciones: distintos.map(p => p[0]) } };
	}

	minimo() {
		if (this.estaVacia('vacia.minimo')) {
			return;
		}
		const menor = this.apuntes.at(-1);
		this.contar('leidos');
		this.paso('pares.minimo', { menor }, { encontrado: [menor] });
	}

	describirApuntes() {
		return `Sus apuntes: ${deArribaAbajo(this.apuntes)}. El menor es ${mostrar(this.apuntes.at(-1).v)}.`;
	}
}

// ---- Con una pila auxiliar ----------------------------------------------------

/**
 * Los apuntes van en otra pila, y solo se añade uno cuando hace falta. Cada apunte
 * recuerda de quién es («dueno»). «sale» y «apunteQueSale» acaban de salir de sus
 * pilas, y se ven encima de ellas hasta que termina la operación.
 */
export class PilaConAuxiliar extends PilaConMinimo {
	crear() {
		super.crear();
		this.apuntes = [];
		this.sale = null;
		this.apunteQueSale = null;
	}

	/** El «o igual» es imprescindible: sin él, dos iguales compartirían un solo apunte. */
	seApunta(valor, ultimo) {
		return valor <= ultimo;
	}

	apilar({ valor }) {
		if (this.noCabe()) {
			return;
		}
		const nuevo = this.dato(valor);
		this.pila.push(nuevo);
		this.paso('aux.entra', { valor: nuevo }, { nuevo: [nuevo] });
		this.decidirApunte(nuevo);
	}

	decidirApunte(nuevo) {
		const ultimo = this.apuntes.at(-1);
		if (!ultimo) {
			this.apuntar(nuevo);
			this.paso(this.claveDelPrimero(), { valor: nuevo }, { nuevo: [this.apuntes.at(-1)] });
			return;
		}
		this.contar('comparaciones');
		const datos = { valor: nuevo, ultimo };
		if (!this.seApunta(nuevo.v, ultimo.v)) {
			this.paso(this.claveSinApunte(nuevo, ultimo), datos, { comparando: [nuevo, ultimo] }, { respuesta: 1 });
			return;
		}
		this.apuntar(nuevo);
		this.paso(this.claveConApunte(nuevo, ultimo), datos, { comparando: [nuevo, ultimo], nuevo: [this.apuntes.at(-1)] }, { respuesta: 0 });
	}

	claveDelPrimero() {
		return 'aux.apunta.primero';
	}

	claveConApunte(nuevo, ultimo) {
		return nuevo.v === ultimo.v ? 'aux.apunta.igual' : 'aux.apunta.menor';
	}

	claveSinApunte() {
		return 'aux.noApunta';
	}

	apuntar(dueno) {
		this.apuntes.push({ ...this.copia(dueno), dueno: dueno.id });
	}

	desapilar() {
		if (this.estaVacia('vacia.desapilar')) {
			return;
		}
		this.sale = this.pila.pop();
		const quitado = this.quitarApunteDe(this.sale);
		this.sale = null;
		this.apunteQueSale = null;
		if (this.pila.length === 0) {
			this.paso('queda.vacia');
		}
		else if (quitado) {
			this.contarElQueQueda(quitado);
		}
	}

	/** Devuelve el apunte que se ha ido, o null si no se ha ido ninguno. */
	quitarApunteDe(sale) {
		const ultimo = this.apuntes.at(-1);
		const datos = { valor: sale, ultimo };
		this.paso('aux.sale', datos, { borrar: [sale] });
		this.contar('comparaciones');
		if (sale.v !== ultimo.v) {
			this.paso('aux.sale.deOtro', datos, { comparando: [sale, ultimo] }, { respuesta: 1 });
			return null;
		}
		this.apunteQueSale = this.apuntes.pop();
		this.paso(ultimo.dueno === sale.id ? 'aux.sale.suyo' : 'estricta.sale.ajeno', datos, { borrar: [sale, ultimo] }, { respuesta: 0 });
		return ultimo;
	}

	contarElQueQueda(quitado) {
		const menor = this.apuntes.at(-1);
		this.paso(menor.v === quitado.v ? 'aux.queda.igual' : 'aux.queda', { menor }, { encontrado: [menor] });
	}

	minimo() {
		if (this.estaVacia('vacia.minimo')) {
			return;
		}
		this.contar('leidos');
		this.contestar(this.apuntes.at(-1));
	}

	contestar(menor) {
		this.paso('aux.minimo', { menor }, { encontrado: [menor] });
	}

	describirApuntes() {
		return `En la auxiliar: ${deArribaAbajo(this.apuntes) || 'nada todavía'}. El menor es ${mostrar(this.menorReal.v)}.`;
	}
}

// ---- El fallo de siempre ------------------------------------------------------

/**
 * Lo mismo, pero solo se apunta si es menor, sin el «o igual». Con dos iguales
 * dentro se guarda un solo apunte, y el primero que sale se lo lleva.
 */
export class PilaConFallo extends PilaConAuxiliar {
	seApunta(valor, ultimo) {
		return valor < ultimo;
	}

	/** ¿Dice la verdad la auxiliar? */
	get acierta() {
		return this.apuntes.at(-1)?.v === this.menorReal?.v;
	}

	claveDelPrimero() {
		return this.pila.length === 1 ? 'aux.apunta.primero' : 'estricta.apunta.primero';
	}

	/** Si la auxiliar ya se equivocaba, ser menor que su último apunte no es ser el mínimo. */
	claveConApunte(nuevo, ultimo) {
		const yaFallaba = this.pila.some(d => d !== nuevo && d.v < ultimo.v);
		return yaFallaba ? 'estricta.apunta.menor' : 'aux.apunta.menor';
	}

	claveAMano() {
		return this.acierta ? 'aMano.fin' : 'estricta.aMano.fin';
	}

	claveSinApunte(nuevo, ultimo) {
		return nuevo.v === ultimo.v ? 'estricta.noApunta.igual' : 'aux.noApunta';
	}

	apilar(campos) {
		const cabe = this.pila.length < MAXIMO;
		super.apilar(campos);
		if (cabe) {
			this.comprobar();
		}
	}

	desapilar() {
		super.desapilar();
		this.comprobar();
	}

	/** Si ya se perdió algún apunte, puede que no quede ninguno que quitar. */
	quitarApunteDe(sale) {
		if (this.apuntes.length > 0) {
			return super.quitarApunteDe(sale);
		}
		this.paso('estricta.sale.sinApuntes', { valor: sale }, { borrar: [sale] });
		return null;
	}

	contarElQueQueda(quitado) {
		if (this.acierta) {
			super.contarElQueQueda(quitado);
		}
	}

	comprobar() {
		if (this.acierta) {
			return;
		}
		const [dice, real] = [this.apuntes.at(-1), this.menorReal];
		this.paso(dice ? 'estricta.falla' : 'estricta.falla.sinApuntes', { dice, real }, { error: [real] });
	}

	contestar(dice) {
		const real = this.menorReal;
		if (!dice) {
			this.paso('estricta.minimo.nadie', { real }, { error: [real] });
		}
		else if (this.acierta) {
			this.paso('estricta.minimo.bien', { dice }, { encontrado: [dice] }, { respuesta: 0 });
		}
		else {
			this.paso('estricta.minimo.mal', { dice, real }, { comparando: [dice], error: [real] }, { respuesta: 1 });
		}
	}

	describirApuntes() {
		const dice = this.apuntes.at(-1);
		return `El menor es ${mostrar(this.menorReal.v)}, y la auxiliar ${dice ? `dice ${mostrar(dice.v)}` : 'está vacía'}.`;
	}
}
