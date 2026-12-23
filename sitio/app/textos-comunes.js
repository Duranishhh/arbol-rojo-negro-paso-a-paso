// Textos que comparten todas las estructuras.

export const CONTADORES = {
	comparaciones: 'Comparaciones', movimientos: 'Movimientos', intercambios: 'Intercambios', enlaces: 'Enlaces cambiados', visitas: 'Visitas',
	accesos: 'Accesos', rotaciones: 'Rotaciones', colores: 'Cambios de color', sondeos: 'Sondeos', copias: 'Copias', calculos: 'Cálculos', divisiones: 'Divisiones',
	fusiones: 'Fusiones', saltos: 'Saltos', aristas: 'Aristas revisadas', reservas: 'Reservas de memoria', llamadas: 'Llamadas', lecturas: 'Lecturas de disco'
};

export const NIVELES = { 1: 'Básica', 2: 'Intermedia', 3: 'Avanzada' };

/** Cómo crece el trabajo, en palabras. La barra va de 1 a 6. */
export const COSTES = {
	'n√n': ['algo más que lineal', 5],
	'largo': ['lo que mide la palabra', 2], 'grado': ['tantos como vecinos', 3], 'C': ['tantos como cubetas', 3], 'V': ['tantos como vértices', 4], 'V + A': ['vértices más aristas', 4], 'V²': ['vértices al cuadrado', 6], 'A²': ['aristas al cuadrado', 6], 'V³': ['vértices al cubo', 6],
	'(V + A) log V': ['algo más que vértices y aristas', 5], 'A log A': ['ordenar las aristas', 5], 'V·A': ['vértices por aristas', 6], 'k': ['tantos como se piden', 3], 'log n + k': ['bajar y listar', 3],
	'1': ['constante', 1], '1 amortizado': ['constante de media', 1], 'α(n)': ['casi constante', 1], 'log log n': ['casi constante', 1], 'log n': ['logarítmico', 2], 'log n amortizado': ['logarítmico de media', 2],
	'log² n': ['logarítmico al cuadrado', 2], '√n': ['raíz cuadrada', 3], 'n': ['lineal', 4], 'n log n': ['casi lineal', 5], 'n²': ['cuadrático', 6], 'n³': ['cúbico', 6], '2ⁿ': ['exponencial', 6], 'n!': ['factorial', 6]
};

export const LEYENDA = [
	['activo', 'Aquí estamos ahora'], ['comparando', 'Se comparan'], ['encontrado', 'Encontrado'], ['nuevo', 'Recién añadido'], ['borrar', 'A punto de borrarse'],
	['frontera', 'En espera'], ['visitado', 'Ya visitado'], ['descartado', 'Descartado'], ['solucion', 'Parte de la solución'], ['error', 'Rompe una regla']
];
