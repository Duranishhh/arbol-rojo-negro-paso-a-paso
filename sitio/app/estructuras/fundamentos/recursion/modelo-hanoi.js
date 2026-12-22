import { ConPila } from './modelo.js';

export const POSTES = ['A', 'B', 'C'];
const META = 'C';

const otro = (x, y) => POSTES.find(p => p !== x && p !== y);
export const cuantos = n => (n === 1 ? '1 disco' : `${n} discos`);
/** Lo que pide un marco: llevar una torre entera o, en una pista, un disco concreto. */
export const encargoDe = ({ tipo, n, de, a }) => `${tipo === 'disco' ? `disco ${n}` : cuantos(n)}, de ${de} a ${a}`;

/**
 * Los tres postes y, en la pila, los encargos a medias. Cada marco recuerda por
 * cuál de sus partes va: nulo, aún sin repartir; 0, despejar; 1, mover el grande;
 * 2, montar encima; 3, terminado.
 */
export class Hanoi extends ConPila {
	crear({ discos = 3 }) {
		super.crear();
		this.discos = discos;
		this.colocar();
	}

	/** La torre entera en el poste A, con el mayor abajo. */
	colocar() {
		this.empezar(false);
		this.postes = { A: Array.from({ length: this.discos }, (_, i) => ({ id: `disco${this.discos - i}`, v: this.discos - i })), B: [], C: [] };
		// Movimientos desde que la torre salió del poste A.
		this.jugadas = 0;
	}

	/** La pila solo se dibuja cuando los pasos hablan de ella. */
	empezar(conPila) {
		this.marcos = [];
		this.conPila = conPila;
	}

	get minimo() {
		return 2 ** this.discos - 1;
	}

	/** Pasa el disco de arriba de un poste a otro. Aquí ya se sabe que cabe. */
	trasladar(de, a) {
		const disco = this.postes[de].pop();
		this.postes[a].push(disco);
		this.jugadas++;
		this.contar('movimientos');
		return disco;
	}

	reiniciar() {
		this.colocar();
		this.paso('reiniciar', { n: this.discos });
	}

	// ---- Resolver -------------------------------------------------------------

	resolver() {
		this.solucionar('detalle');
	}

	movimientos() {
		this.solucionar(this.discos > 1 ? 'corto' : 'detalle');
	}

	/**
	 * modo dice cuánto se cuenta: «detalle», cada llamada y cada vuelta; «igual»,
	 * solo los movimientos, porque ya se vio antes; «corto», lo mismo desde el principio.
	 */
	solucionar(modo) {
		const empezada = this.postes.A.length < this.discos;
		this.colocar();
		if (empezada) {
			this.paso('hanoi.desdeA');
		}
		const corto = modo === 'corto';
		this.empezar(!corto);
		// Cuando ya se ha visto cómo se llevan dos discos, no se repite todo.
		this.sabeDos = false;
		const marco = this.llamar(this.discos, 'A', META);
		this.paso(corto ? 'corto.inicio' : 'hanoi.inicio', { discos: cuantos(this.discos) }, { activo: [marco] });
		this.pasar(marco, modo);
		this.desapilar();
		const encima = 2 ** (this.discos - 1) - 1;
		this.paso(corto ? 'corto.fin' : this.discos === 1 ? 'hanoi.finUno' : 'hanoi.fin', { n: this.discos, movimientos: this.jugadas, encima }, { encontrado: this.postes[META] });
	}

	llamar(n, de, a) {
		return this.apilar({ n, de, a, por: otro(de, a), fase: n === 1 ? 1 : null });
	}

	/**
	 * Mover n = llevar n − 1 al poste libre, mover el grande y llevar n − 1 encima.
	 * Devuelve el modo en que se ha contado.
	 */
	pasar(marco, modo) {
		const { n, de, a, por } = marco;
		if (modo === 'detalle' && n === 2 && this.sabeDos) {
			modo = 'igual';
		}
		if (n > 1) {
			this.encargar(marco, de, por, modo);
		}
		const disco = this.trasladar(de, a);
		marco.fase = n > 1 ? 2 : 3;
		const clave = { detalle: n > 1 ? 'hanoi.mueve' : 'hanoi.base', igual: this.claveIgual(n), corto: this.claveCorta(disco) }[modo];
		// El primer movimiento es el único que hay que pensar: decide todos los demás.
		this.paso(clave, { d: disco, de, a, k: this.jugadas, total: this.minimo, n: this.discos }, { activo: [disco, marco] }, clave === 'corto.primero' ? { respuesta: a === 'B' ? 0 : 1 } : {});
		if (n > 1) {
			this.encargar(marco, por, a, modo);
		}
		this.sabeDos ||= n === 2;
		return modo;
	}

	/** Llevar dos discos son tres movimientos: apartar el pequeño, mover el otro y volver a montar. */
	claveIgual(n) {
		return n > 1 ? 'igual.mueve' : this.marcos.at(-2)?.fase === 0 ? 'igual.aparta' : 'igual.monta';
	}

	/** Los movimientos se reparten en tres: los de antes del disco mayor, el suyo y los de después. */
	claveCorta(disco) {
		return this.jugadas === 1 ? 'corto.primero' : disco.v === this.discos ? 'corto.mayor' : this.jugadas <= this.minimo / 2 ? 'corto.despeja' : 'corto.monta';
	}

	/** Encarga los n − 1 de encima y, cuando vuelve, sigue por la parte siguiente. */
	encargar(marco, de, a, modo) {
		const { n } = marco;
		marco.fase ??= 0;
		const hijo = this.llamar(n - 1, de, a);
		const despeja = marco.fase === 0;
		if (modo === 'detalle') {
			this.paso(despeja ? 'hanoi.despeja' : 'hanoi.monta', { n, discos: cuantos(n - 1), de: marco.de, a: marco.a, desde: de, hasta: a }, { activo: [hijo] }, despeja ? { respuesta: 1 } : {});
		}
		// Contado deprisa, el marco de un disco y el de dos se quitan a la vez.
		const vuelve = this.pasar(hijo, modo) === 'igual' ? 'hanoi.vuelven' : 'hanoi.vuelve';
		this.desapilar();
		marco.fase++;
		if (modo === 'detalle') {
			this.paso(vuelve + (despeja ? 'Mueve' : 'Acaba'), { n, discos: cuantos(n) }, { activo: [marco] }, { respuesta: despeja ? 1 : 2 });
		}
	}

	// ---- A mano ---------------------------------------------------------------

	mover({ de, a }) {
		this.empezar(false);
		const disco = this.postes[de].at(-1);
		const debajo = this.postes[a].at(-1);
		if (de === a) {
			this.paso('mover.mismo');
			return;
		}
		if (!disco) {
			this.paso('mover.vacio', { de });
			return;
		}
		if (debajo && debajo.v < disco.v) {
			this.paso('mover.noCabe', { d: disco, de, a, otro: debajo }, { error: [disco], comparando: [debajo] }, { respuesta: 1 });
			return;
		}
		this.trasladar(de, a);
		if (debajo) {
			this.paso('mover.encima', { d: disco, de, a, otro: debajo }, { activo: [disco] }, { respuesta: 0 });
		}
		else {
			this.paso('mover.va', { d: disco, de, a }, { activo: [disco] });
		}
		if (this.postes[META].length === this.discos) {
			this.paso(this.jugadas === this.minimo ? 'mover.perfecto' : 'mover.listo', { movimientos: this.jugadas, minimo: this.minimo }, { encontrado: this.postes[META] });
		}
	}

	/** El poste donde está un disco. */
	posteDe(v) {
		return POSTES.find(p => this.postes[p].some(d => d.v === v));
	}

	/**
	 * El siguiente movimiento, esté como esté la partida. Se razona desde el disco
	 * mayor: para moverlo, los menores tienen que esperar en el poste que sobra.
	 */
	pista() {
		this.empezar(true);
		let meta = META;
		for (let v = this.discos; v > 0; v--) {
			const de = this.posteDe(v);
			if (de === meta) {
				continue;
			}
			const anterior = this.cima;
			const por = otro(de, meta);
			const marco = this.apilar({ tipo: 'disco', n: v, de, a: meta, por, fase: v === 1 ? 1 : 0 });
			const disco = this.postes[de].find(d => d.v === v);
			this.paso(anterior ? 'pista.antes' : 'pista.mayor', { d: disco, a: meta, grande: anterior ? anterior.n : v }, { activo: [marco], comparando: [disco] });
			meta = por;
		}
		if (!this.cima) {
			this.paso('pista.nada', {}, { encontrado: this.postes[META] });
			return;
		}
		const marco = this.cima;
		marco.fase = 1;
		const disco = this.postes[marco.de].at(-1);
		this.paso('pista.ahora', { d: disco, de: marco.de, a: marco.a }, { activo: [marco], encontrado: [disco] });
	}

	describir() {
		const postes = POSTES.map(p => `${p}: ${this.postes[p].map(d => d.v).join(', ') || 'vacío'}`).join('; ');
		const pila = this.conPila && this.marcos.length ? ` Pila de llamadas, de cima a base: ${this.marcos.map(encargoDe).reverse().join('; ')}.` : '';
		return `Postes, de abajo arriba. ${postes}. Movimientos: ${this.jugadas}.${pila}`;
	}
}
