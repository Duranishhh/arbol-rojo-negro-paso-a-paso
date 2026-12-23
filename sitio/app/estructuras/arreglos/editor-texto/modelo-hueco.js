import { Modelo } from '../../../nucleo/modelo.js';
import { separar, decir, decirLetra, describirTexto } from './escritura.js';

export const MAX_LETRAS = 24;

/**
 * Un arreglo de letras con todas las casillas libres juntas, en el hueco. El
 * texto es lo que hay antes del hueco seguido de lo que hay después.
 *
 * El hueco va de «inicio» (su primera casilla libre) a «fin» (la primera que
 * vuelve a tener letra). Dentro quedan restos de lo que hubo: no cuentan.
 */
export class BuferDeHueco extends Modelo {
	crear({ capacidad = 12 }) {
		this.minima = capacidad;
		this.empezar();
	}

	empezar() {
		this.arreglo = this.reservar(this.minima);
		this.inicio = 0;
		this.fin = this.minima;
		this.cursor = 0;
		// El arreglo mayor, mientras dura la mudanza, y lo que falta por escribir.
		this.nuevo = null;
		this.pendientes = [];
		// Letras cambiadas de casilla, y las que se habrían cambiado sin hueco.
		this.copias = 0;
		this.copiasSinHueco = 0;
	}

	reservar(capacidad) {
		return { id: this.id('b'), casillas: Array(capacidad).fill(null) };
	}

	// ---- Escribir ---------------------------------------------------------------

	escribir({ valor }) {
		const letras = separar(valor).map(v => this.dato(v));
		if (this.largo + letras.length > MAX_LETRAS) {
			this.paso('hueco.escribir.tope', { texto: decir(letras), maximo: MAX_LETRAS });
			return;
		}
		this.pendientes = letras;
		if (this.libres > 0) {
			this.escribirPrimera();
			this.escribirLasQueCaben('hueco.escribir.resto');
		}
		if (this.pendientes.length > 0) {
			this.crecer();
			this.escribirLasQueCaben('hueco.escribir.sigue');
		}
	}

	escribirPrimera() {
		const detras = this.largo - this.inicio;
		const casilla = this.inicio;
		const letra = this.guardar();
		const datos = { letra: decirLetra(letra), casilla, detras };
		if (detras === 0) {
			this.paso('hueco.escribir.final', datos, { nuevo: [letra] });
		}
		else {
			this.paso('hueco.escribir.medio', datos, { nuevo: [letra] }, { respuesta: 1 });
		}
	}

	escribirLasQueCaben(clave) {
		const escritas = [];
		while (this.pendientes.length > 0 && this.libres > 0) {
			escritas.push(this.guardar());
		}
		if (escritas.length > 0) {
			this.paso(clave, { texto: decir(escritas), libres: this.libres }, { nuevo: escritas });
		}
	}

	/** La siguiente letra pendiente ocupa la primera casilla del hueco. */
	guardar() {
		const letra = this.pendientes.shift();
		this.copiasSinHueco += this.largo - this.inicio;
		this.arreglo.casillas[this.inicio] = letra;
		this.inicio++;
		this.cursor++;
		return letra;
	}

	// ---- Cuando el hueco se acaba -------------------------------------------------

	crecer() {
		this.paso('hueco.crecer.lleno', { texto: decir(this.pendientes) }, { frontera: this.pendientes });
		const { casillas } = this.arreglo;
		let capacidad = casillas.length * 2;
		while (capacidad < this.largo + this.pendientes.length) {
			capacidad *= 2;
		}
		this.nuevo = this.reservar(capacidad);
		this.paso('hueco.crecer.reserva', { capacidad, antes: casillas.length });

		const fin = capacidad - (casillas.length - this.fin);
		this.mudar('hueco.crecer.antes', 0, this.inicio, 0);
		this.mudar('hueco.crecer.despues', this.fin, casillas.length, fin);

		this.arreglo = this.nuevo;
		this.nuevo = null;
		this.fin = fin;
		this.paso('hueco.crecer.cambia', { libres: this.libres });
	}

	/** Copia un tramo del arreglo viejo en el nuevo, a partir de la casilla destino. */
	mudar(clave, desde, hasta, destino) {
		const letras = [];
		for (let i = desde; i < hasta; i++) {
			const letra = this.arreglo.casillas[i];
			this.nuevo.casillas[destino + i - desde] = letra;
			this.arreglo.casillas[i] = this.resto(letra);
			letras.push(letra);
		}
		this.anotarCopias(letras.length);
		this.copiasSinHueco += letras.length;
		if (letras.length > 0) {
			this.paso(clave, { texto: decir(letras), casilla: destino }, { activo: letras }, clave.endsWith('despues') && this.inicio > 0 ? { respuesta: 1 } : {});
		}
	}

	/** Lo que se queda escrito en una casilla cuando su letra se copia en otra. */
	resto(letra) {
		return { id: this.id('r'), v: letra.v, letra };
	}

	anotarCopias(cuantas) {
		this.copias += cuantas;
		if (cuantas > 0) {
			this.contar('copias', cuantas);
		}
	}

	// ---- Mover el cursor ------------------------------------------------------------

	mover({ posicion }) {
		const hasta = Math.min(posicion, this.largo);
		const desde = this.cursor;
		if (hasta === desde) {
			this.paso('hueco.mover.igual', { hasta });
			return;
		}
		this.cursor = hasta;
		if (this.libres === 0) {
			this.inicio = this.fin = hasta;
			this.paso('hueco.mover.agotado', { desde, hasta });
			return;
		}
		const cuantas = Math.abs(hasta - desde);
		this.paso('hueco.mover.cursor', { desde, hasta, cuantas, total: this.largo }, {}, this.preguntarCuantas(cuantas));
		this.traerHueco(cuantas);
	}

	preguntarCuantas(cuantas) {
		const opciones = ['Ninguna: el cursor es solo una marca', '{cuantas}: {cuantas|la que queda|las que quedan} por medio'];
		return { respuesta: { correcta: 1, opciones: cuantas < this.largo ? [...opciones, '{total}: todo el texto'] : opciones } };
	}

	/** Las letras que hay entre el cursor y el hueco cruzan al otro lado, de una en una. */
	traerHueco(cuantas) {
		const atras = this.cursor < this.inicio;
		const clave = atras ? 'hueco.mover.alFinal' : 'hueco.mover.alPrincipio';
		const pregunta = this.libres > 1 ? { respuesta: atras ? 1 : 0 } : {};
		const primera = this.cruzar(atras);
		this.paso(clave, { letra: decirLetra(primera), casilla: atras ? this.fin : this.inicio - 1 }, { activo: [primera] }, pregunta);

		const demas = Array.from({ length: cuantas - 1 }, () => this.cruzar(atras));
		if (demas.length > 0) {
			const texto = decir(atras ? demas.toReversed() : demas);
			this.paso('hueco.mover.resto', { texto, cuantas }, { activo: demas });
		}
	}

	cruzar(atras) {
		const { casillas } = this.arreglo;
		if (atras) {
			this.inicio--;
			this.fin--;
		}
		const [origen, destino] = atras ? [this.inicio, this.fin] : [this.fin, this.inicio];
		const letra = casillas[origen];
		casillas[destino] = letra;
		casillas[origen] = this.resto(letra);
		if (!atras) {
			this.inicio++;
			this.fin++;
		}
		this.anotarCopias(1);
		return letra;
	}

	// ---- Borrar ---------------------------------------------------------------------

	borrar() {
		if (this.cursor === 0) {
			this.paso('hueco.borrar.nada');
			return;
		}
		this.inicio--;
		this.cursor--;
		this.contarBorrado('hueco.borrar.atras', this.inicio);
	}

	suprimir() {
		if (this.cursor === this.largo) {
			this.paso('hueco.suprimir.nada');
			return;
		}
		this.fin++;
		this.contarBorrado('hueco.suprimir.delante', this.fin - 1);
	}

	/** La letra sigue escrita en su casilla, pero la casilla ya es del hueco. */
	contarBorrado(clave, casilla) {
		const detras = this.largo - this.inicio;
		this.copiasSinHueco += detras;
		const letra = { texto: decirLetra(this.arreglo.casillas[casilla]).texto };
		this.paso(clave, { letra, casilla, detras }, { borrar: [`${this.arreglo.id}[${casilla}]`] }, detras > 0 ? { respuesta: 1 } : {});
	}

	// ---- Leer -------------------------------------------------------------------------

	leer({ posicion }) {
		if (posicion >= this.largo) {
			this.paso('hueco.leer.fuera', { posicion });
			return;
		}
		const antes = posicion < this.inicio;
		const saltada = posicion + this.libres;
		const letra = this.arreglo.casillas[antes ? posicion : saltada];
		this.contar('accesos');
		if (this.libres === 0) {
			this.paso('hueco.leer.agotado', { posicion, letra: decirLetra(letra) }, { encontrado: [letra] });
			return;
		}
		this.paso(antes ? 'hueco.leer.antes' : 'hueco.leer.despues', { posicion, saltada, libres: this.libres, letra: decirLetra(letra) }, { encontrado: [letra] }, { respuesta: antes ? 0 : 1 });
	}

	vaciar() {
		this.empezar();
		this.paso('hueco.vaciar', { capacidad: this.minima });
	}

	// ---- Consultas ----------------------------------------------------------------------

	/** El texto, letra a letra. Durante una mudanza, las del arreglo viejo son restos. */
	get letras() {
		const { casillas } = this.arreglo;
		return [...casillas.slice(0, this.inicio), ...casillas.slice(this.fin)].map(casilla => casilla.letra ?? casilla);
	}

	get capacidad() {
		return this.arreglo.casillas.length;
	}

	get libres() {
		return this.fin - this.inicio;
	}

	get largo() {
		return this.capacidad - this.libres;
	}

	describir() {
		const hueco = this.libres > 0 ? `el hueco ocupa ${this.libres}, a partir de la ${this.inicio}` : 'el hueco está agotado';
		return `${describirTexto(this.letras, this.cursor)} El arreglo tiene ${this.capacidad} casillas y ${hueco}.`;
	}
}
