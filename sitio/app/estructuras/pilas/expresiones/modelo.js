import { Modelo } from '../../../nucleo/modelo.js';
import { separar, esNumero, esSigno, prioridad, alturaPostfija, alturasInfija, operar, escribir, enLinea, trasUnSigno } from '../../_comun/expresiones.js';

export const MAXIMO = 15;
/** Lo más lejos de cero que puede quedar un resultado: más allá no cabe en su casilla. */
const TOPE = 9999;

/** Lo que comparten las tres: una cinta que se lee de izquierda a derecha y una cuenta en marcha. */
class Expresion extends Modelo {
	crear() {
		this.preparar([]);
	}

	/** Pone los símbolos en la cinta y deja todo lo demás vacío. */
	preparar(trozos) {
		this.simbolos = trozos.map(trozo => this.simbolo(trozo));
		this.altura = this.medirAltura();
		this.leidos = 0;
		this.leyendo = null;
		this.numeros = [];
		this.signos = [];
		this.salida = [];
		this.cuentaEnMarcha = null;
		this.detenida = false;
		this.terminada = false;
	}

	simbolo(trozo) {
		const dato = this.dato(trozo);
		return /\d/.test(trozo) ? { ...dato, n: Number(trozo), d: 1 } : dato;
	}

	empezar(expresion, clave) {
		const trozos = separar(expresion);
		if (trozos.length > MAXIMO) {
			this.paso('larga', { cuantos: trozos.length, maximo: MAXIMO });
			return false;
		}
		this.preparar(trozos);
		this.paso(clave);
		return true;
	}

	// ---- La cinta ---------------------------------------------------------------

	get quedanSimbolos() {
		return this.leidos < this.simbolos.length;
	}

	/** Señala el siguiente símbolo sin moverlo todavía de la cinta. */
	mirarSiguiente() {
		this.cuentaEnMarcha = null;
		this.leyendo = this.leidos;
		return this.simbolos[this.leidos];
	}

	/** El símbolo señalado sale de la cinta. */
	tomarSimbolo() {
		this.leidos++;
		this.contar('leidos');
	}

	dejarDeLeer() {
		this.cuentaEnMarcha = null;
		this.leyendo = null;
	}

	/** No se puede seguir. Devuelve false, que corta la lectura. */
	detener(clave, datos, culpable) {
		this.detenida = true;
		this.paso(clave, datos, { error: [culpable] });
		return false;
	}

	// ---- Las cuentas ------------------------------------------------------------

	/** Hace la cuenta preparada y guarda el resultado en la pila de números. */
	calcular() {
		const { izq, signo, der } = this.cuentaEnMarcha;
		const fraccion = operar(izq, signo.v, der);
		if (!fraccion) {
			return this.detener('cero', { izq, der }, der);
		}
		if (Math.abs(fraccion.n / fraccion.d) > TOPE) {
			return this.detener('enorme', { izq, signo, der: trasUnSigno(der), tope: TOPE }, signo);
		}
		const { texto, exacto } = escribir(fraccion);
		const deRedondeados = [izq, der].some(numero => !escribir(numero).exacto);
		const clave = !exacto ? 'cuenta.redondeado' : deRedondeados ? 'cuenta.justo' : 'cuenta.resultado';
		const resultado = { ...this.dato(texto), ...fraccion, desde: signo.id };
		this.cuentaEnMarcha.resultado = texto;
		this.numeros.push(resultado);
		this.contar('calculos');
		this.paso(clave, { izq, signo, der: trasUnSigno(der), resultado }, { nuevo: [resultado] });
		return true;
	}

	/** Si el resultado final se lee tal cual es o se ha redondeado al escribirlo. */
	get finalExacto() {
		return escribir(this.numeros[0]).exacto;
	}

	get escrita() {
		return textoDe(this.simbolos);
	}

	describir() {
		if (this.simbolos.length === 0) {
			return 'Todavía no hay ninguna expresión.';
		}
		if (this.detenida) {
			return `La expresión ${this.escrita} no se puede terminar.`;
		}
		return this.terminada ? this.describirFinal() : this.describirMitad();
	}
}

/** Los símbolos en una línea, con los paréntesis pegados a lo que encierran. */
const textoDe = datos => datos.map(d => d.v).join(' ').replaceAll('( ', '(').replaceAll(' )', ')');
const pilaEnPalabras = datos => datos.map(d => d.v).join(', ') || 'vacía';

// ---- Evaluar una postfija -------------------------------------------------------

export class Postfija extends Expresion {
	medirAltura() {
		return alturaPostfija(this.simbolos);
	}

	evaluar({ expresion }) {
		if (!this.empezar(expresion, 'evaluar.inicio')) {
			return;
		}
		while (this.quedanSimbolos) {
			const simbolo = this.mirarSiguiente();
			const sigue = esNumero(simbolo) ? this.guardarNumero(simbolo) : this.aplicar(simbolo);
			if (!sigue) {
				return;
			}
		}
		this.dejarDeLeer();
		if (this.numeros.length > 1) {
			this.detener('evaluar.sobran', { numeros: this.numeros }, this.numeros.at(-1));
			return;
		}
		this.terminada = true;
		this.paso('evaluar.fin', { es: this.finalExacto ? 'es' : 'redondeado es', resultado: this.numeros[0] }, { encontrado: [this.numeros[0]] });
	}

	guardarNumero(numero) {
		this.tomarSimbolo();
		this.numeros.push(numero);
		this.paso('evaluar.numero', { numero }, { nuevo: [numero] });
		return true;
	}

	/** Saca los dos números de la cima y los opera. El primero que sale es el de la derecha. */
	aplicar(signo) {
		if (this.numeros.length < 2) {
			return this.detener('evaluar.faltan', { signo, hay: this.numeros.length ? 'solo hay uno' : 'no hay ninguno' }, signo);
		}
		const pregunta = this.preguntarCuenta(signo);
		this.tomarSimbolo();
		const der = this.numeros.pop();
		this.cuentaEnMarcha = { izq: null, signo, der };
		this.paso('evaluar.derecho', { signo, der }, { activo: [der] }, pregunta);

		const izq = this.numeros.pop();
		this.cuentaEnMarcha.izq = izq;
		this.paso('evaluar.izquierdo', { izq, signo, der: trasUnSigno(der) }, { activo: [izq] });
		return this.calcular();
	}

	/** Al restar y dividir se duda del orden; al sumar y multiplicar, de qué dos números son. */
	preguntarCuenta(signo) {
		const [der, izq, debajo] = this.numeros.slice(-3).reverse();
		const buena = enLinea(izq, signo, der);
		const importaElOrden = signo.v === '−' || signo.v === '÷';
		const mala = importaElOrden ? enLinea(der, signo, izq) : debajo && enLinea(debajo, signo, izq);
		// Con 2, 4 y 2 en la pila, 2 × 4 y 4 × 2 serían la misma cuenta.
		const mismaCuenta = importaElOrden ? izq.v === der.v : debajo?.v === der.v;
		if (!mala || mismaCuenta) {
			return {};
		}
		const primero = this.leidos % 2;
		return { respuesta: { correcta: primero ? 0 : 1, opciones: primero ? [buena, mala] : [mala, buena] } };
	}

	describirMitad() {
		return `Pila de números, de base a cima: ${pilaEnPalabras(this.numeros)}.`;
	}

	describirFinal() {
		return `${this.escrita} da ${this.numeros[0].v}${this.finalExacto ? '' : ', redondeado'}.`;
	}
}

// ---- Leer una infija ------------------------------------------------------------

/**
 * Lectura de una expresión normal con una pila de signos en espera. Las dos
 * variantes hacen lo mismo salvo en un punto: cuando a un signo le llega el
 * turno, una lo escribe en la salida y la otra hace la cuenta (sacarSigno).
 */
class Infija extends Expresion {
	resolver({ expresion }) {
		if (!this.empezar(expresion, `${this.nombre}.inicio`)) {
			return;
		}
		while (this.quedanSimbolos) {
			const simbolo = this.mirarSiguiente();
			if (!this.encaja(simbolo) || !this.colocar(simbolo)) {
				return;
			}
		}
		this.acabar();
	}

	get enCima() {
		return this.signos.at(-1);
	}

	/** Al empezar, tras un signo y tras abrir un paréntesis solo puede venir un número. */
	get tocaNumero() {
		const anterior = this.simbolos[this.leidos - 1];
		return !anterior || esSigno(anterior) || anterior.v === '(';
	}

	encaja(simbolo) {
		const abreNumero = esNumero(simbolo) || simbolo.v === '(';
		if (abreNumero === this.tocaNumero) {
			return true;
		}
		return this.detener(this.tocaNumero ? 'mal.faltaNumero' : 'mal.faltaSigno', { simbolo }, simbolo);
	}

	colocar(simbolo) {
		if (esNumero(simbolo)) {
			return this.recibirNumero(simbolo);
		}
		if (simbolo.v === '(') {
			return this.abrir(simbolo);
		}
		return simbolo.v === ')' ? this.cerrar(simbolo) : this.recibirSigno(simbolo);
	}

	/** Antes de entrar, salen de la cima los signos que van antes que él. */
	recibirSigno(signo) {
		while (esSigno(this.enCima) && prioridad(this.enCima) >= prioridad(signo)) {
			this.contar('comparaciones');
			const caso = prioridad(this.enCima) > prioridad(signo) ? 'mayor' : 'igual';
			if (!this.sacarSigno(caso, { signo }, { comparando: [signo] }, { respuesta: 0 })) {
				return false;
			}
		}
		this.ponerEnEspera(signo);
		return true;
	}

	ponerEnEspera(signo) {
		const cima = this.enCima;
		this.cuentaEnMarcha = null;
		this.tomarSimbolo();
		this.signos.push(signo);
		if (!cima) {
			this.paso('signo.solo', { signo }, { nuevo: [signo] });
		}
		else if (cima.v === '(') {
			this.paso('signo.tope', { signo }, { nuevo: [signo] });
		}
		else {
			this.contar('comparaciones');
			this.paso('signo.encima', { signo, cima }, { nuevo: [signo], comparando: [cima] }, { respuesta: 1 });
		}
	}

	abrir(apertura) {
		this.tomarSimbolo();
		this.signos.push(apertura);
		this.paso('abre', {}, { nuevo: [apertura] });
		return true;
	}

	cerrar(cierre) {
		while (esSigno(this.enCima)) {
			if (!this.sacarSigno('cierra', {}, { comparando: [cierre] })) {
				return false;
			}
		}
		this.cuentaEnMarcha = null;
		if (this.signos.length === 0) {
			return this.detener('cierre.sobra', {}, cierre);
		}
		const pareja = this.signos.pop();
		this.tomarSimbolo();
		// Ya no están en ningún sitio: se señala de qué casillas de la cinta eran.
		const casillas = [pareja, cierre].map(p => `cinta[${this.simbolos.indexOf(p)}]`);
		this.paso(`${this.nombre}.pareja`, {}, { activo: casillas });
		return true;
	}

	acabar() {
		this.dejarDeLeer();
		if (this.tocaNumero) {
			const ultimo = this.simbolos.at(-1);
			this.detener('mal.acaba', { ultimo }, `cinta[${this.simbolos.length - 1}]`);
			return;
		}
		while (esSigno(this.enCima)) {
			if (!this.sacarSigno('final')) {
				return;
			}
		}
		this.cuentaEnMarcha = null;
		if (this.signos.length > 0) {
			this.detener('cierre.falta', {}, this.enCima);
			return;
		}
		this.terminada = true;
		this.terminar();
	}
}

export class Conversion extends Infija {
	get nombre() {
		return 'convertir';
	}

	medirAltura() {
		return alturasInfija(this.simbolos).signos;
	}

	recibirNumero(numero) {
		this.tomarSimbolo();
		this.salida.push(numero);
		this.paso('convertir.numero', { numero }, { nuevo: [numero] });
		return true;
	}

	/** El signo de la cima pasa a la salida. */
	sacarSigno(caso, datos = {}, marcas = {}, extra = {}) {
		const cima = this.signos.pop();
		this.salida.push(cima);
		this.paso(`convertir.${caso}`, { cima, ...datos }, { activo: [cima], ...marcas }, extra);
		return true;
	}

	terminar() {
		this.paso('convertir.fin', { postfija: textoDe(this.salida) });
	}

	describirMitad() {
		return `Salida: ${textoDe(this.salida) || 'vacía'}. Pila de signos, de base a cima: ${pilaEnPalabras(this.signos)}.`;
	}

	describirFinal() {
		return `${this.escrita} es, en postfija, ${textoDe(this.salida)}.`;
	}
}

export class Calculo extends Infija {
	get nombre() {
		return 'calcular';
	}

	/** Las dos pilas se dibujan igual de altas. */
	medirAltura() {
		const { signos, numeros } = alturasInfija(this.simbolos);
		return Math.max(signos, numeros);
	}

	recibirNumero(numero) {
		this.tomarSimbolo();
		this.numeros.push(numero);
		this.paso('calcular.numero', { numero }, { nuevo: [numero] });
		return true;
	}

	/** El signo de la cima se aplica a los dos últimos números. */
	sacarSigno(caso, datos = {}, marcas = {}, extra = {}) {
		const cima = this.signos.pop();
		this.cuentaEnMarcha = { izq: null, signo: cima, der: null };
		this.paso(`calcular.${caso}`, { cima, ...datos }, { activo: [cima], ...marcas }, extra);

		const der = this.numeros.pop();
		const izq = this.numeros.pop();
		Object.assign(this.cuentaEnMarcha, { izq, der });
		this.paso('calcular.numeros', { izq, der }, { activo: [izq, der] });
		return this.calcular();
	}

	terminar() {
		this.paso('calcular.fin', { es: this.finalExacto ? 'es' : 'redondeado es', resultado: this.numeros[0] }, { encontrado: [this.numeros[0]] });
	}

	describirMitad() {
		return `Pila de números, de base a cima: ${pilaEnPalabras(this.numeros)}. Pila de signos: ${pilaEnPalabras(this.signos)}.`;
	}

	describirFinal() {
		return `${this.escrita} da ${this.numeros[0].v}${this.finalExacto ? '' : ', redondeado'}.`;
	}
}
