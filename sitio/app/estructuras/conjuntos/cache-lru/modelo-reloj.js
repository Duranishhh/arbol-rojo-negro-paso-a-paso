import { Cache } from './modelo.js';

/**
 * Reloj, o segunda oportunidad: las entradas no se mueven de su casilla. Usarlas
 * solo les pone una marca, y una manecilla busca a quién olvidar quitando marcas.
 */
export class CacheReloj extends Cache {
	crear(parametros) {
		super.crear(parametros);
		this.casillas = this.tabla.map(() => null);
		this.mano = 0;
	}

	nombre() {
		return 'reloj';
	}

	entradas() {
		return this.casillas.filter(Boolean);
	}

	contarAcierto(x) {
		this.paso('reloj.acierto', { x, i: this.casillas.indexOf(x), dato: x.valor }, { encontrado: [x] });
	}

	usar(x) {
		if (x.usada) {
			this.paso('reloj.yaMarcada', { x }, { encontrado: [x] });
			return;
		}
		x.usada = true;
		this.paso('reloj.marca', { x }, { encontrado: [x], activo: [`${x.id}.marca`] }, { respuesta: 0 });
	}

	avanzar() {
		this.mano = (this.mano + 1) % this.casillas.length;
	}

	expulsar() {
		let perdonadas = 0;
		while (this.casillas[this.mano].usada) {
			this.perdonar(this.casillas[this.mano]);
			perdonadas++;
			this.avanzar();
		}
		const x = this.casillas[this.mano];
		this.contar('visitas');
		const vueltaEntera = perdonadas === this.casillas.length;
		this.paso(vueltaEntera ? 'reloj.vuelta' : 'reloj.elige', { x }, { borrar: [x] }, vueltaEntera ? {} : { respuesta: 1 });
		this.casillas[this.mano] = null;
		this.borrarDeTabla(x.v);
		this.paso('reloj.borra', { x: { texto: x.v }, i: this.mano }, { activo: [`c[${this.mano}]`] });
		return x.v;
	}

	perdonar(x) {
		x.usada = false;
		this.contar('visitas');
		this.paso('reloj.perdona', { x }, { comparando: [x], activo: [`${x.id}.marca`] }, { respuesta: 0 });
	}

	/** Mientras quedan huecos, la manecilla señala siempre al primero. */
	anadir(clave, valor) {
		const i = this.mano;
		const x = { id: this.id(), v: clave, valor: this.dato(valor), usada: true, desde: this.peticion.id };
		this.casillas[i] = x;
		this.paso('reloj.entra', { x, i, dato: x.valor }, { nuevo: [x] });
		const anotada = this.tabla[this.anotar(x)];
		this.paso('reloj.anota', { x, i }, { nuevo: [x], activo: [anotada] });
		this.avanzar();
		this.paso('reloj.avanza', { x, i: this.mano }, { activo: ['manecilla'] });
	}

	describirEntradas() {
		const partes = this.casillas.map((e, i) => (e ? `casilla ${i}, ${e.v} ${e.valor.v}${e.usada ? ' con marca' : ' sin marca'}` : null));
		return `En el anillo: ${partes.filter(Boolean).join('; ')}. La manecilla señala a la casilla ${this.mano}.`;
	}
}
