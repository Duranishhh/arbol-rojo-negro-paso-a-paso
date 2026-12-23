import { Modelo } from '../../../nucleo/modelo.js';
import { trasSigno } from './cuentas.js';

const INICIALES = [
	[3, 7, 4, 8, 5],
	[2, 6, 9, 3, 4],
	[5, 1, 8, 7, 6],
	[4, 9, 2, 5, 3]
];

/**
 * Lo mismo en dos dimensiones. La casilla (f, c) de las sumas guarda todo lo que
 * hay en las f primeras filas y las c primeras columnas de los valores.
 */
export class SumasDelPlano extends Modelo {
	crear({ filas = 3, columnas = 4 }) {
		this.filas = filas;
		this.columnas = columnas;
		this.valores = INICIALES.slice(0, filas).map(fila => fila.slice(0, columnas).map(v => this.dato(v)));
		this.ponerCeros();
		for (let f = 1; f <= filas; f++) {
			this.sumarFila(f, 1);
		}
		this.operacion = null;
	}

	// ---- Construir --------------------------------------------------------------------

	/** La cuenta con todo detalle se enseña una vez, en la primera casilla con tres vecinas. */
	construir() {
		this.ponerCeros();
		this.paso('plano.bordes', {}, { nuevo: [...this.sumas[0], ...this.sumas.slice(1).map(fila => fila[0])] });
		this.sumarFila(1, 1);
		this.paso('plano.primeraFila', {}, { nuevo: this.sumas[1].slice(1) });

		this.sumarCasilla(2, 1);
		this.paso('plano.primeraColumna', { arriba: this.sumas[1][1], valor: this.valores[1][0], suma: this.sumas[2][1] },
			{ nuevo: [this.sumas[2][1]], comparando: [this.sumas[1][1], this.valores[1][0]] });
		this.sumarConDetalle();

		this.sumarFila(2, 3);
		this.paso('plano.fila', { fila: 2 }, { nuevo: this.sumas[2].slice(3) });
		for (let f = 3; f <= this.filas; f++) {
			this.sumarFila(f, 1);
			this.paso('plano.fila', { fila: f }, { nuevo: this.sumas[f].slice(1) });
		}
		const total = this.sumas[this.filas][this.columnas];
		this.paso('plano.lista', { total }, { encontrado: [total] });
	}

	sumarConDetalle() {
		const [arriba, izquierda, esquina, valor] = [this.sumas[1][2], this.sumas[2][1], this.sumas[1][1], this.valores[1][1]];
		const partes = [{ signo: '', dato: this.copia(arriba), pie: 'encima' }, { signo: '+', dato: this.copia(izquierda), pie: 'izquierda' }];
		this.operacion = { partes, total: null, pie: 'suma' };
		this.paso('plano.vecinas', { arriba, izquierda },
			{ comparando: [arriba, izquierda], activo: [this.valores[0][0], this.valores[0][1], this.valores[1][0]] });
		partes.push({ signo: '−', dato: this.copia(esquina), pie: 'esquina' });
		this.paso('plano.repetida', { esquina }, { comparando: [esquina, this.valores[0][0]], activo: [this.valores[0][1], this.valores[1][0]] }, { respuesta: 1 });
		partes.push({ signo: '+', dato: this.copia(valor), pie: 'valor' });
		this.sumarCasilla(2, 2);
		const suma = this.sumas[2][2];
		this.operacion.total = this.copia(suma);
		this.paso('plano.valor', { valor, suma }, { nuevo: [suma], comparando: [valor], activo: [this.valores[0][0], this.valores[0][1], this.valores[1][0]] });
		this.operacion = null;
	}

	/** Todo vacío salvo la fila y la columna de más, que son ceros. */
	ponerCeros() {
		this.sumas = Array.from({ length: this.filas + 1 }, (_, f) => Array.from({ length: this.columnas + 1 }, (__, c) => (f === 0 || c === 0 ? this.dato(0) : null)));
	}

	sumarFila(f, desde) {
		for (let c = desde; c <= this.columnas; c++) {
			this.sumarCasilla(f, c);
		}
	}

	sumarCasilla(f, c) {
		const { sumas, valores } = this;
		sumas[f][c] = this.dato(sumas[f - 1][c].v + sumas[f][c - 1].v - sumas[f - 1][c - 1].v + valores[f - 1][c - 1].v);
		this.contar('calculos');
	}

	// ---- Sumar un rectángulo -----------------------------------------------------------

	sumar({ arriba, izquierda, abajo, derecha }) {
		[arriba, abajo] = [Math.min(arriba, abajo), Math.max(arriba, abajo)];
		[izquierda, derecha] = [Math.min(izquierda, derecha), Math.max(izquierda, derecha)];
		const zonas = this.zonas(arriba, izquierda, abajo, derecha);
		const usadas = {
			todo: this.sumas[abajo + 1][derecha + 1], encima: this.sumas[arriba][derecha + 1], lado: this.sumas[abajo + 1][izquierda], esquina: this.sumas[arriba][izquierda]
		};
		const partes = [['', 'todo'], ['−', 'encima'], ['−', 'izquierda']].map(([signo, pie]) => ({ signo, dato: null, pie }));
		this.operacion = { partes, total: null, pie: 'rectángulo' };
		const usar = (i, dato) => {
			partes[i].dato = this.copia(dato);
			this.contar('accesos');
		};
		this.paso('rectangulo.pide', { arriba, izquierda, abajo, derecha }, { activo: zonas.dentro });

		usar(0, usadas.todo);
		this.paso('rectangulo.todo', { todo: usadas.todo, fila: abajo + 1, columna: derecha + 1 },
			{ activo: [usadas.todo, ...zonas.dentro, ...zonas.encima, ...zonas.lado, ...zonas.esquina] });

		usar(1, usadas.encima);
		this.paso(arriba === 0 ? 'rectangulo.sinEncima' : 'rectangulo.encima', { encima: usadas.encima, fila: arriba, columna: derecha + 1 },
			{ activo: [usadas.encima, ...zonas.dentro, ...zonas.lado], descartado: [...zonas.encima, ...zonas.esquina] });

		usar(2, usadas.lado);
		this.paso(izquierda === 0 ? 'rectangulo.sinLado' : 'rectangulo.lado', { lado: usadas.lado, fila: abajo + 1, columna: izquierda },
			{ activo: [usadas.lado, ...zonas.dentro], descartado: [...zonas.encima, ...zonas.lado, ...zonas.esquina] });

		// La esquina no se dibuja antes, para no adelantar la respuesta de la pregunta.
		partes.push({ signo: '+', dato: null, pie: 'esquina' });
		usar(3, usadas.esquina);
		const hayEsquina = zonas.esquina.length > 0;
		this.paso(hayEsquina ? 'rectangulo.esquina' : 'rectangulo.sinEsquina', { esquina: usadas.esquina, fila: arriba, columna: izquierda },
			{ activo: [usadas.esquina, ...zonas.dentro], descartado: [...zonas.encima, ...zonas.lado], nuevo: zonas.esquina }, hayEsquina ? { respuesta: 1 } : {});

		const total = this.dato(usadas.todo.v - usadas.encima.v - usadas.lado.v + usadas.esquina.v);
		this.operacion.total = total;
		this.contar('calculos');
		this.paso('rectangulo.total', { todo: usadas.todo, encima: trasSigno(usadas.encima), lado: trasSigno(usadas.lado), esquina: trasSigno(usadas.esquina), total }, { solucion: [...zonas.dentro, total] });
		this.operacion = null;
	}

	/** Los valores, repartidos según dónde caen respecto al rectángulo. */
	zonas(arriba, izquierda, abajo, derecha) {
		const zonas = { dentro: [], encima: [], lado: [], esquina: [] };
		for (let f = 0; f <= abajo; f++) {
			for (let c = 0; c <= derecha; c++) {
				const zona = f < arriba ? (c < izquierda ? 'esquina' : 'encima') : c < izquierda ? 'lado' : 'dentro';
				zonas[zona].push(this.valores[f][c]);
			}
		}
		return zonas;
	}

	// ---- Cambiar un valor -----------------------------------------------------------------

	cambiar({ valor, fila, columna }) {
		const viejo = this.valores[fila][columna];
		if (viejo.v === valor) {
			this.paso('cambiar.yaEstaba', { valor: viejo, fila, columna }, { activo: [viejo] });
			return;
		}
		const nuevo = this.dato(valor);
		this.valores[fila][columna] = nuevo;
		const afectadas = () => this.sumas.slice(fila + 1).flatMap(f => f.slice(columna + 1));
		this.paso('plano.cambia', { valor: nuevo, viejo: { texto: viejo.v }, fila, columna }, { nuevo: [nuevo], error: afectadas() });
		for (let f = fila + 1; f <= this.filas; f++) {
			this.sumarFila(f, columna + 1);
		}
		this.paso('plano.rehace', { cuantas: afectadas().length }, { encontrado: afectadas() });
	}

	describir() {
		const tabla = t => t.map(fila => fila.map(d => d?.v ?? 'sin calcular').join(', ')).join('; ');
		return `Valores: ${tabla(this.valores)}. Sumas: ${tabla(this.sumas)}.`;
	}
}
