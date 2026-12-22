import { mostrar } from '../../../nucleo/textos.js';
import { ConPila } from './modelo.js';

/** Marcos que caben. Son pocos para que se pueda ver la pila llena. */
export const TOPE = 6;

export const nombre = n => `factorial de ${mostrar(n)}`;

export class Factorial extends ConPila {
	crear() {
		super.crear();
		// Lo que se ha pedido desde fuera, y su respuesta cuando llega.
		this.pedido = null;
		// La cuenta entera, tal como va quedando escrita en cada momento.
		this.lineas = [];
	}

	// ---- Con recursión --------------------------------------------------------

	calcular({ n }) {
		const marco = this.empezar(n);
		this.paso(n > 1 ? 'factorial.pide' : 'factorial.pidePoco', { n: ficha(marco) }, { activo: [marco] });
		if (!this.resolver(marco)) {
			this.perderlo('desborda.grande', { marcos: n, tope: TOPE });
			return;
		}
		this.pedido.respuesta = this.desapilar().resultado;
		this.paso('factorial.fin', { resultado: this.pedido.respuesta, altura: this.cuenta.altura }, { encontrado: [this.pedido.respuesta] });
	}

	empezar(n, sinBase = false) {
		this.marcos = [];
		this.lineas = [];
		this.pedido = { n, sinBase, respuesta: null };
		return this.llamar(n);
	}

	llamar(n) {
		const marco = this.apilar(this.marcoDe(n));
		this.escribir();
		return marco;
	}

	/** «multiplica»: si la llamada pedirá otra. En el caso base, no, salvo que se haya olvidado. */
	marcoDe(n) {
		return { n, multiplica: n > 1 || this.pedido.sinBase, recibido: null, resultado: null };
	}

	/** Deja el marco con su resultado. Devuelve false si la pila se desborda. */
	resolver(marco) {
		if (marco.n <= 1) {
			this.responder(marco);
			return true;
		}
		// Se pregunta la primera vez y la última antes del caso base.
		const { n } = marco;
		const menor = this.encargar(marco, 'factorial.encarga', n === this.pedido.n || n === 2 ? { respuesta: 0 } : {});
		if (!menor || !this.resolver(menor)) {
			return false;
		}
		this.entregar(marco);
		this.multiplicar(marco);
		return true;
	}

	/** El caso base: se contesta sin llamar a nadie. */
	responder(marco) {
		marco.resultado = this.dato(1);
		this.escribir();
		const cero = marco.n === 0;
		this.paso(cero ? 'factorial.cero' : 'factorial.base', { n: ficha(marco), menos: marco.n - 1 }, { activo: [marco], nuevo: [marco.resultado] }, cero ? {} : { respuesta: 1 });
	}

	/** La cima pide el número anterior. Devuelve el marco nuevo, o null si no cabe. */
	encargar(marco, clave, extra) {
		const menos = marco.n - 1;
		if (this.marcos.length === TOPE) {
			const fuera = { id: this.id('m'), ...this.marcoDe(menos) };
			this.marcos.push(fuera);
			this.paso('desborda', { n: ficha(marco), menos: ficha(fuera), tope: TOPE }, { error: [fuera] }, { respuesta: 1 });
			return null;
		}
		const menor = this.llamar(menos);
		this.paso(clave, { n: ficha(marco), menos: ficha(menor) }, { activo: [menor] }, extra);
		return menor;
	}

	/** El resultado de la cima baja al hueco que lo esperaba. */
	entregar(marco) {
		const { n, resultado } = this.desapilar();
		marco.recibido = resultado;
		// Con la primera vuelta basta para preguntar: las demás son iguales.
		this.paso('factorial.entrega', { n: ficha(marco), menos: n, r: resultado }, { activo: [marco], nuevo: [resultado] }, n === 1 ? { respuesta: 0 } : {});
	}

	multiplicar(marco) {
		const { n, recibido } = marco;
		marco.resultado = this.dato(n * recibido.v);
		this.contar('calculos');
		this.escribir();
		this.paso('factorial.multiplica', { n: ficha(marco), r: recibido, resultado: marco.resultado, suma: n + recibido.v },
			{ activo: [marco], nuevo: [marco.resultado] }, n > 2 ? { respuesta: { correcta: 1, opciones: ['{r}', '{resultado}', '{suma}'] } } : {});
	}

	// ---- Lo que pasa si no hay dónde parar ------------------------------------

	sinBase() {
		let marco = this.empezar(3, true);
		this.paso('sinBase.pide', { n: ficha(marco) }, { activo: [marco] });
		while (marco) {
			const { n } = marco;
			marco = this.encargar(marco, n > 1 ? 'sinBase.encarga' : n === 1 ? 'sinBase.pasa' : 'sinBase.baja', n === 1 ? { respuesta: 1 } : {});
		}
		this.perderlo('desborda.sinBase');
	}

	/** El programa se para: no queda ningún marco y no hay respuesta. */
	perderlo(clave, datos) {
		this.marcos = [];
		this.paso(clave, datos);
	}

	// ---- Sin recursión --------------------------------------------------------

	/** Un solo marco que va apuntando lo que lleva multiplicado. */
	bucle({ n }) {
		this.marcos = [];
		this.pedido = { n, sinBase: false, respuesta: null };
		const marco = this.apilar({ n, lleva: this.dato(1) });
		this.lineas = ['1'];
		this.paso('bucle.pide', { n: ficha(marco) }, { activo: [marco] });
		for (let i = 2; i <= n; i++) {
			const antes = marco.lleva;
			marco.lleva = this.dato(antes.v * i);
			this.contar('calculos');
			this.lineas.push(`${antes.v} × ${i} = ${marco.lleva.v}`);
			this.paso('bucle.vuelta', { i, antes: antes.v, ahora: marco.lleva }, { activo: [marco], nuevo: [marco.lleva] });
		}
		this.pedido.respuesta = this.desapilar().lleva;
		this.paso('bucle.fin', { n, resultado: this.pedido.respuesta }, { encontrado: [this.pedido.respuesta] });
	}

	// ---- La cuenta escrita ----------------------------------------------------

	/** Se lee en la pila, de abajo arriba: lo pendiente de cada marco y la cima. */
	escribir() {
		const { n, resultado } = this.cima;
		const pendiente = this.marcos.slice(0, -1).map(m => `${mostrar(m.n)} × `).join('');
		this.lineas.push(pendiente + (resultado ? mostrar(resultado.v) : nombre(n)));
	}

	describir() {
		if (this.marcos.length > 0) {
			return `Pila de llamadas, de cima a base: ${this.marcos.map(m => nombre(m.n)).reverse().join(', ')}.`;
		}
		if (!this.pedido) {
			return 'Pila de llamadas vacía. No se ha pedido nada.';
		}
		const { n, respuesta } = this.pedido;
		return `Pila de llamadas vacía. ${respuesta ? `El ${nombre(n)} es ${respuesta.v}.` : `El ${nombre(n)} se ha quedado sin respuesta.`}`;
	}
}

/** Un marco, citado en una frase por su número. */
const ficha = marco => ({ texto: marco.n, id: marco.id });
