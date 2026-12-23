import { Modelo } from '../../../nucleo/modelo.js';

export const MAX_PALABRAS = 8;

/** Qué le hace cada acción al documento... */
const HACER = {
	escribir: (documento, { palabra }) => { documento.push(palabra); },
	borrar: documento => { documento.pop(); },
	cambiar: (documento, { palabra }) => { documento[documento.length - 1] = palabra; }
};

/** ...y cómo se deja todo como estaba, con lo que la acción guardó al hacerse. */
const REVERTIR = {
	escribir: documento => { documento.pop(); },
	borrar: (documento, { palabra }) => { documento.push(palabra); },
	cambiar: (documento, { antes }) => { documento[documento.length - 1] = antes; }
};

const ROTULO = {
	escribir: ({ palabra }) => `Escribir ${palabra.v}`,
	borrar: ({ palabra }) => `Borrar ${palabra.v}`,
	cambiar: ({ antes, palabra }) => `${antes.v} → ${palabra.v}`
};

/** Al preguntar cómo se deshace cada acción, en qué lugar está la respuesta correcta. */
const OPCION_BUENA = { escribir: 1, borrar: 0, cambiar: 1 };

/** Un documento y dos pilas de acciones: las que se pueden deshacer y las que se pueden rehacer. */
export class Editor extends Modelo {
	crear({ limite = 5 }) {
		this.limite = limite;
		this.empezarHoja();
	}

	empezarHoja() {
		this.documento = [];
		this.hechas = [];
		this.deshechas = [];
		// La acción que ha salido de una pila y aún no ha entrado en la otra.
		this.enCurso = null;
		this.acabaDeHacer = false;
		// Lo que quedaría al deshacer todo: en blanco, salvo que se hayan olvidado acciones.
		this.partida = [];
		this.olvidadas = 0;
	}

	// ---- Acciones nuevas --------------------------------------------------------

	escribir({ valor }) {
		if (this.documento.length === MAX_PALABRAS) {
			this.paso('escribir.lleno', { maximo: MAX_PALABRAS });
			return;
		}
		this.hacer('escribir', { palabra: this.dato(valor) });
	}

	borrar() {
		if (this.documento.length === 0) {
			this.paso('borrar.nada');
			return;
		}
		this.hacer('borrar', { palabra: this.documento.at(-1) });
	}

	cambiar({ valor }) {
		if (this.documento.length === 0) {
			this.paso('cambiar.nada');
			return;
		}
		const antes = this.documento.at(-1);
		if (antes.v === valor) {
			this.paso('cambiar.igual', { palabra: antes }, { activo: [antes] });
			return;
		}
		this.hacer('cambiar', { antes, palabra: this.dato(valor) });
	}

	/** Cambia el documento, apunta la acción y tira lo que se podía rehacer. */
	hacer(tipo, palabras) {
		const accion = { ...this.dato(ROTULO[tipo](palabras)), tipo, ...palabras };
		HACER[tipo](this.documento, accion);
		this.acabaDeHacer = true;
		this.contar('cambios');
		this.paso(`hacer.${tipo}`, palabrasDe(accion), { nuevo: tipo === 'borrar' ? [] : [accion.palabra] });

		if (this.hechas.length === this.limite) {
			this.olvidarLaMasAntigua();
		}
		this.hechas.push(accion);
		this.contar('movimientos');
		this.paso(`apuntar.${tipo}`, palabrasDe(accion), { nuevo: [accion] });

		if (this.deshechas.length > 0) {
			const perdidas = this.deshechas;
			this.deshechas = [];
			this.paso('hacer.tira', { perdidas: perdidas.map(p => p.v).reverse().join(', ') }, {}, { respuesta: 1 });
		}
	}

	olvidarLaMasAntigua() {
		const accion = this.hechas.shift();
		HACER[accion.tipo](this.partida, accion);
		this.olvidadas++;
		this.paso('hacer.olvida', { limite: this.limite, accion });
	}

	// ---- Deshacer y rehacer -----------------------------------------------------

	deshacer() {
		this.pasarDePila('deshacer', this.hechas, this.deshechas, REVERTIR);
	}

	rehacer() {
		this.pasarDePila('rehacer', this.deshechas, this.hechas, HACER);
	}

	/** Las dos operaciones son la misma, con las pilas cambiadas y el efecto contrario. */
	pasarDePila(nombre, origen, destino, efecto) {
		if (origen.length === 0) {
			this.paso(`${nombre}.nada`);
			return;
		}
		const flecha = `flecha.${nombre}`;
		const pregunta = preguntarCual(origen);
		const accion = origen.pop();
		this.enCurso = accion;
		this.acabaDeHacer = false;
		this.contar('movimientos');
		this.paso(`${nombre}.saca`, { accion }, { activo: [accion, flecha] }, pregunta);

		efecto[accion.tipo](this.documento, accion);
		this.contar('cambios');
		const ultima = this.documento.at(-1);
		const aparece = [accion.palabra, accion.antes].includes(ultima) ? ultima : null;
		this.paso(`${nombre}.${accion.tipo}`, palabrasDe(accion), { activo: [accion, flecha], nuevo: [aparece] }, nombre === 'deshacer' ? { respuesta: OPCION_BUENA[accion.tipo] } : {});

		this.enCurso = null;
		destino.push(accion);
		this.paso(`${nombre}.guarda`, { accion }, { activo: [accion, flecha] });
	}

	vaciar() {
		this.empezarHoja();
		this.paso('vaciar');
	}

	// ---- En palabras ------------------------------------------------------------

	/** El documento que sale de hacer, en orden, las acciones de la pila de deshacer. */
	get reconstruido() {
		const documento = [...this.partida];
		this.hechas.forEach(accion => HACER[accion.tipo](documento, accion));
		return documento;
	}

	get texto() {
		return this.documento.map(p => p.v).join(' ');
	}

	describir() {
		const deCima = pila => pila.map(a => a.v).reverse().join(', ') || 'nada';
		const documento = this.documento.length ? `El documento dice «${this.texto}».` : 'El documento está en blanco.';
		return `${documento} Para deshacer, de cima a base: ${deCima(this.hechas)}. Para rehacer: ${deCima(this.deshechas)}.`;
	}
}

/** Las palabras que nombra una acción; solo los cambios tienen dos. */
function palabrasDe({ palabra, antes }) {
	return antes ? { palabra, antes } : { palabra };
}

/** ¿Sale la de arriba o la de abajo? Solo tiene gracia si son distintas. */
function preguntarCual(pila) {
	const [base, cima] = [pila[0].v, pila.at(-1).v];
	if (base === cima) {
		return {};
	}
	const primero = pila.length % 2;
	return { respuesta: { correcta: primero ? 0 : 1, opciones: primero ? [cima, base] : [base, cima] } };
}
