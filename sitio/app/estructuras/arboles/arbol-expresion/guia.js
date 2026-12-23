export default {
	idea: 'Una cuenta dibujada como un árbol: los números y las letras son las hojas, y cada signo es el padre de lo que opera.',
	analogia: 'Como una receta con preparaciones. Para montar la tarta hacen falta el bizcocho y la crema, y cada uno tiene debajo sus ingredientes.',
	partes: [
		['Operando', 'Un número o una letra. Siempre es una hoja.'],
		['Operador', 'Un signo. Tiene dos hijos y el orden importa: el izquierdo va delante. El cambio de signo tiene uno solo.'],
		['Raíz', 'La última cuenta que se hace. Su valor es el de toda la expresión.'],
		['Prioridad', 'Qué va antes si no hay paréntesis: primero ^, después el cambio de signo, luego × y ÷, y al final + y −.'],
		['Infija', 'El operador entre sus operandos: 3 + 4. Puede necesitar paréntesis.'],
		['Prefija y postfija', 'El operador delante, + 3 4, o detrás, 3 4 +. No necesitan paréntesis.'],
		['Cambio de signo', 'El menos de −3. Aquí se escribe ~ para distinguirlo de la resta, que tiene dos hijos.']
	],
	costes: [
		{ operacion: 'Construir desde una postfija', medio: 'n', peor: 'n', porque: 'Cada símbolo se lee una vez y crea un nodo. Montar un operador es cambiar uno o dos enlaces.' },
		{ operacion: 'Construir desde una infija', medio: 'n', peor: 'n', porque: 'Un signo puede hacer salir a varios, pero cada uno entra y sale de la pila una sola vez.' },
		{ operacion: 'Evaluar', medio: 'n', peor: 'n', porque: 'Se pasa una vez por cada nodo.' },
		{ operacion: 'Escribir una de las tres notaciones', medio: 'n', peor: 'n', porque: 'Es un recorrido completo del árbol.' }
	],
	memoria: 'un nodo por cada número, letra u operador. Los paréntesis no se guardan.',
	usos: [
		'Compiladores: antes de traducir un programa, convierten sus expresiones en árboles.',
		'Hojas de cálculo: cada fórmula se guarda ya analizada y se vuelve a calcular cuando cambia una celda.',
		'Programas de matemáticas, que simplifican o derivan una fórmula cambiando trozos de su árbol.',
		'Bases de datos, para decidir en qué orden conviene hacer las partes de una consulta.'
	],
	evitar: ['Si la cuenta se hace una sola vez: con dos pilas se calcula directamente, sin guardar el árbol.'],
	errores: [
		'Poner como hijo izquierdo el primero que sale de la pila. Sale antes el derecho, y al revés a − b se convierte en b − a.',
		'Leer el árbol en inorden y olvidar los paréntesis: (3 + 4) × 2 se convertiría en 3 + 4 × 2.',
		'Agrupar las potencias por la izquierda. 2 ^ 3 ^ 2 es 2 ^ 9.',
		'Tratar el menos de −3 como una resta a la que le falta un número.',
		'Pensar que −2 ^ 2 es 4. La potencia va antes que el cambio de signo, así que es −4.',
		'Confundirlo con el árbol de derivación, que dibuja todas las reglas de escritura usadas, paréntesis incluidos. Este guarda solo las cuentas.'
	]
};
