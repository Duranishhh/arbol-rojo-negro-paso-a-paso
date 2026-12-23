import { Modelo } from '../../../nucleo/modelo.js';
import { mostrar } from '../../../nucleo/textos.js';

export const TOPE = 16;
const BYTES = 4;
// Las operaciones que caben en la gráfica.
export const A_LA_VISTA = 20;

/**
 * Arreglo que, cuando se llena, se muda a un bloque mayor. Un bloque nunca se
 * alarga ni se mueve: se pide otro, se copia todo y se devuelve el viejo. En el
 * dibujo hay dos sitios, y cada mudanza va del ocupado al que está libre.
 */
class ArregloDinamico extends Modelo {
	crear({ inicial = 4 }) {
		this.minima = inicial;
		// La primera dirección de memoria que aún no se ha usado.
		this.libre = 1000;
		this.empezar();
	}

	empezar() {
		this.bloques = [this.reservar(this.minima), null];
		this.actual = 0;
		this.tamano = 0;
		// El valor que espera fuera o que acaba de salir, y qué hace ahí.
		this.aparte = null;
		this.papel = null;
		// Lo que ha costado cada operación, para repartirlo entre todas.
		this.trabajo = [];
		this.operaciones = 0;
		this.escrituras = 0;
		this.copias = 0;
		// Se actualiza al acabar cada operación: a medias, engañaría.
		this.media = 0;
	}

	reservar(capacidad) {
		const direccion = this.libre;
		// Entre un bloque y el siguiente hay memoria de otros.
		this.libre += (capacidad + 3 + this.azar(20)) * BYTES;
		return { id: this.id('b'), direccion, casillas: Array(capacidad).fill(null) };
	}

	get bloque() {
		return this.bloques[this.actual];
	}

	get capacidad() {
		return this.bloque.casillas.length;
	}

	valores() {
		return this.bloque.casillas.slice(0, this.tamano).map(d => d.v);
	}

	// ---- Añadir -----------------------------------------------------------------

	anadir({ valor }) {
		const nuevo = this.dato(valor);
		if (this.tamano === TOPE) {
			this.apartar(nuevo, 'no cabe');
			this.paso('tope', { valor: nuevo, maximo: TOPE }, { error: [nuevo] });
			this.apartar(null);
			return;
		}
		this.abrirCuenta();
		if (this.tamano < this.capacidad) {
			const posicion = this.guardar(nuevo);
			this.cerrarCuenta();
			this.paso(posicion === 0 ? 'anadir.primero' : 'anadir.cabe', { valor: nuevo, posicion, capacidad: this.capacidad }, { nuevo: [nuevo] });
			return;
		}
		this.apartar(nuevo, 'espera');
		this.paso('anadir.lleno', { valor: nuevo }, { frontera: [nuevo] }, { respuesta: 1 });
		this.mudarse(this.crecer());
		const posicion = this.guardar(nuevo);
		this.apartar(null);
		this.paso('anadir.guarda', { valor: nuevo, posicion }, { nuevo: [nuevo] });
		this.hacerCuentas();
	}

	guardar(dato) {
		const posicion = this.tamano;
		this.bloque.casillas[posicion] = dato;
		this.tamano++;
		this.escribir();
		return posicion;
	}

	/** Añade de golpe los que aún caben: son los añadidos baratos. */
	rellenar() {
		if (this.tamano === this.capacidad) {
			this.paso('rellenar.lleno');
			return;
		}
		const nuevos = [];
		while (this.tamano < this.capacidad) {
			nuevos.push(this.dato(10 + this.azar(90)));
			this.abrirCuenta();
			this.guardar(nuevos.at(-1));
		}
		this.cerrarCuenta();
		this.paso('rellenar', { nuevos }, { nuevo: nuevos });
	}

	// ---- Mudarse -----------------------------------------------------------------

	mudarse({ capacidad, clave }) {
		const viejo = this.actual;
		const otro = 1 - viejo;
		const nuevo = this.reservar(capacidad);
		this.bloques[otro] = nuevo;
		this.contar('reservas');
		this.paso(clave, { capacidad, direccion: nuevo.direccion }, { nuevo: nuevo.casillas.map((_, i) => `${nuevo.id}[${i}]`) });
		this.copiarTodo(this.bloques[viejo], nuevo);
		this.actual = otro;
		this.paso('mudanza.apunta', { direccion: nuevo.direccion }, { activo: ['puntero:arreglo'] });
		this.bloques[viejo] = null;
		this.paso('mudanza.libera');
	}

	/** El primero se ve solo; los demás van juntos, porque hacen lo mismo. */
	copiarTodo(viejo, nuevo) {
		const copiar = i => {
			const original = viejo.casillas[i];
			nuevo.casillas[i] = this.copia(original);
			viejo.casillas[i] = { ...original, viejo: true };
			this.copias++;
			this.contar('copias');
			this.escribir();
			return nuevo.casillas[i];
		};
		const primera = copiar(0);
		this.paso('copia.primera', { dato: primera }, { activo: [primera] }, { respuesta: 0 });
		const resto = Array.from({ length: this.tamano - 1 }, (_, i) => copiar(i + 1));
		if (resto.length > 0) {
			this.paso(resto.length === 1 ? 'copia.otra' : 'copia.resto', { dato: resto[0], cuantos: resto.length }, { activo: resto });
		}
	}

	// ---- Quitar ------------------------------------------------------------------

	quitar() {
		if (this.tamano === 0) {
			this.paso('vacio');
			return;
		}
		this.abrirCuenta();
		this.tamano--;
		const dato = this.bloque.casillas[this.tamano];
		this.bloque.casillas[this.tamano] = null;
		this.apartar(dato, 'sale');
		if (!this.sobra) {
			this.cerrarCuenta();
		}
		this.trasQuitar(dato);
		this.apartar(null);
	}

	/** ¿Está tan vacío que toca encoger? Por defecto, nunca: el bloque se queda como está. */
	get sobra() {
		return false;
	}

	trasQuitar(dato) {
		this.paso('quitar.queda', { valor: dato, tamano: this.tamano, capacidad: this.capacidad }, { borrar: [dato] });
	}

	vaciar() {
		this.empezar();
		this.paso('vaciar', { capacidad: this.capacidad });
	}

	apartar(dato, papel = null) {
		this.aparte = dato;
		this.papel = papel;
	}

	// ---- Las cuentas ----------------------------------------------------------------

	abrirCuenta() {
		this.operaciones++;
		this.trabajo.push({ id: this.id('t'), escrituras: 0 });
		this.trabajo = this.trabajo.slice(-A_LA_VISTA);
	}

	/** Cada valor escrito en una casilla cuenta uno, sea nuevo o copiado. */
	escribir() {
		this.escrituras++;
		this.trabajo.at(-1).escrituras++;
		this.contar('escrituras');
	}

	cerrarCuenta() {
		this.media = this.escrituras / this.operaciones;
	}

	hacerCuentas() {
		this.cerrarCuenta();
		const esta = this.trabajo.at(-1);
		this.paso(this.claveCuentas, { escrituras: esta.escrituras, operaciones: this.operaciones, media: this.media }, { activo: [esta] });
	}

	describir() {
		const contenido = this.tamano > 0 ? `: ${this.valores().map(mostrar).join(', ')}` : '';
		return `Arreglo dinámico con tamaño ${this.tamano} en un bloque de ${this.capacidad}${contenido}. Escrituras por operación, de media: ${mostrar(this.media)}.`;
	}
}

export class DuplicaCapacidad extends ArregloDinamico {
	get claveCuentas() { return 'cuenta.doble'; }

	crecer() {
		return { capacidad: this.capacidad * 2, clave: 'reserva.doble' };
	}
}

export class SumaCuatro extends ArregloDinamico {
	get claveCuentas() { return 'cuenta.cuatro'; }

	crecer() {
		return { capacidad: this.capacidad + 4, clave: 'reserva.cuatro' };
	}
}

/** También se muda a un bloque menor cuando sobra demasiado sitio. */
export class TambienEncoge extends ArregloDinamico {
	crear({ umbral = 4 }) {
		// 4: al bajar de un cuarto. 2: en cuanto queda medio lleno, que es mala idea.
		this.umbral = umbral;
		super.crear({});
	}

	get claveCuentas() { return this.umbral === 4 ? 'cuenta.cuarto' : 'cuenta.mitad'; }

	get sobra() {
		const ocupa = this.tamano * this.umbral;
		return this.capacidad > this.minima && (this.umbral === 4 ? ocupa < this.capacidad : ocupa <= this.capacidad);
	}

	crecer() {
		return { capacidad: this.capacidad * 2, clave: 'reserva.doble' };
	}

	trasQuitar(dato) {
		const datos = { valor: dato, tamano: this.tamano, capacidad: this.capacidad };
		const marcas = { borrar: [dato] };
		const regla = this.umbral === 4 ? 'Cuarto' : 'Mitad';
		if (this.capacidad === this.minima) {
			this.paso('quitar.minima', datos, marcas);
		}
		else if (this.sobra) {
			this.paso(`quitar.sobra${regla}`, datos, marcas, { respuesta: 0 });
			this.apartar(null);
			this.mudarse({ capacidad: this.capacidad / 2, clave: 'reserva.mitad' });
			this.hacerCuentas();
		}
		else {
			this.paso(`quitar.aguanta${regla}`, datos, marcas, { respuesta: 1 });
		}
	}
}
